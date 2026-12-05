/**
 * Local File Store Abstraction (Android App-Private Filesystem + Web OPFS)
 *
 * Strict NO-SQL / NO-SQLite / NO-IndexedDB file-based storage engine.
 * - On Android/iOS (Capacitor): uses @capacitor/filesystem Directory.Data (app-private internal storage)
 * - On Web Browser: uses Origin Private File System (OPFS: navigator.storage.getDirectory())
 * - In Headless/Unit Tests: supports injectable custom driver or memory VFS fallback
 */

import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';

const ROOT_DIR = 'MyDiary';

let customDriver = null;
const memoryVfs = new Map();

export function setCustomFileDriver(driver) {
  customDriver = driver || null;
}

export function resetMemoryVfs() {
  memoryVfs.clear();
}

export function isNativeCapacitor() {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function isOpfsSupported() {
  return typeof navigator !== 'undefined' &&
    typeof navigator.storage?.getDirectory === 'function';
}

function normalizeRelPath(relPath) {
  const cleaned = String(relPath || '')
    .replace(/\\/g, '/')
    .replace(/^\/+/, '')
    .replace(/\/+/g, '/');
  if (!cleaned || cleaned.split('/').some(seg => seg === '..')) {
    throw new Error(`Invalid storage path: ${relPath}`);
  }
  return cleaned.startsWith(`${ROOT_DIR}/`) || cleaned === ROOT_DIR
    ? cleaned
    : `${ROOT_DIR}/${cleaned}`;
}

function splitDirAndName(fullRelPath) {
  const idx = fullRelPath.lastIndexOf('/');
  if (idx === -1) return { dir: '', name: fullRelPath };
  return {
    dir: fullRelPath.slice(0, idx),
    name: fullRelPath.slice(idx + 1)
  };
}

export function uint8ArrayToBase64(bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const CHUNK_SIZE = 0x8000; // 32KB chunks prevent call stack overflow
  const parts = [];
  for (let i = 0; i < u8.length; i += CHUNK_SIZE) {
    const slice = u8.subarray(i, i + CHUNK_SIZE);
    parts.push(String.fromCharCode.apply(null, slice));
  }
  return btoa(parts.join(''));
}

export function base64ToUint8Array(base64) {
  const clean = String(base64 || '').replace(/\s+/g, '');
  const bin = atob(clean);
  const len = bin.length;
  const u8 = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    u8[i] = bin.charCodeAt(i);
  }
  return u8;
}

// ---------------------------------------------------------------------------
// Capacitor Filesystem Driver (Android App-Private Directory.Data)
// ---------------------------------------------------------------------------
let capDirQueue = Promise.resolve();

async function capEnsureDirSingle(relDir) {
  if (!relDir) return;
  const parts = String(relDir).split('/').filter(Boolean);
  let current = '';
  for (const part of parts) {
    current = current ? `${current}/${part}` : part;
    try {
      await Filesystem.stat({ path: current, directory: Directory.Data });
      continue;
    } catch {
      // Directory does not exist yet; create this segment cleanly
    }
    try {
      await Filesystem.mkdir({
        path: current,
        directory: Directory.Data,
        recursive: true
      });
    } catch (err) {
      try {
        await Filesystem.stat({ path: current, directory: Directory.Data });
      } catch {
        throw err;
      }
    }
  }
}

async function capEnsureDir(relDir) {
  if (!relDir) return;
  const run = capDirQueue.then(() => capEnsureDirSingle(relDir), () => capEnsureDirSingle(relDir));
  capDirQueue = run.catch(() => {});
  return run;
}

async function capWriteTextAtomic(fullPath, text) {
  const { dir } = splitDirAndName(fullPath);
  await capEnsureDir(dir);
  const tmpPath = `${fullPath}.tmp.${Date.now()}.${Math.random().toString(36).slice(2, 7)}`;
  try {
    await Filesystem.writeFile({
      path: tmpPath,
      data: text,
      directory: Directory.Data,
      encoding: Encoding.UTF8,
      recursive: true
    });
    await Filesystem.rename({
      from: tmpPath,
      to: fullPath,
      directory: Directory.Data
    });
  } catch (err) {
    try {
      await Filesystem.deleteFile({ path: tmpPath, directory: Directory.Data });
    } catch {
      // ignore cleanup failure
    }
    throw err;
  }
}

async function capWriteBytesAtomic(fullPath, u8) {
  const { dir } = splitDirAndName(fullPath);
  await capEnsureDir(dir);
  const tmpPath = `${fullPath}.tmp.${Date.now()}.${Math.random().toString(36).slice(2, 7)}`;
  try {
    await Filesystem.writeFile({
      path: tmpPath,
      data: uint8ArrayToBase64(u8),
      directory: Directory.Data,
      recursive: true
    });
    await Filesystem.rename({
      from: tmpPath,
      to: fullPath,
      directory: Directory.Data
    });
  } catch (err) {
    try {
      await Filesystem.deleteFile({ path: tmpPath, directory: Directory.Data });
    } catch {
      // ignore cleanup failure
    }
    throw err;
  }
}

async function capReadText(fullPath) {
  const res = await Filesystem.readFile({
    path: fullPath,
    directory: Directory.Data,
    encoding: Encoding.UTF8
  });
  return typeof res.data === 'string' ? res.data : await res.data.text();
}

async function capReadBytes(fullPath) {
  const res = await Filesystem.readFile({
    path: fullPath,
    directory: Directory.Data
  });
  if (typeof res.data === 'string') {
    return base64ToUint8Array(res.data);
  }
  const ab = await res.data.arrayBuffer();
  return new Uint8Array(ab);
}

async function capExists(fullPath) {
  try {
    await Filesystem.stat({ path: fullPath, directory: Directory.Data });
    return true;
  } catch {
    return false;
  }
}

async function capDeleteFile(fullPath) {
  try {
    await Filesystem.deleteFile({ path: fullPath, directory: Directory.Data });
  } catch (err) {
    const msg = String(err?.message || '').toLowerCase();
    if (!msg.includes('exist') && !msg.includes('not found')) {
      throw err;
    }
  }
}

async function capListFiles(relDir) {
  try {
    const res = await Filesystem.readdir({ path: relDir, directory: Directory.Data });
    return (res.files || [])
      .map(f => (typeof f === 'string' ? { name: f, type: 'file' } : f))
      .filter(f => !f.name.includes('.tmp.'));
  } catch {
    return [];
  }
}

async function capDeleteDirRecursive(relDir) {
  try {
    await Filesystem.rmdir({
      path: relDir,
      directory: Directory.Data,
      recursive: true
    });
  } catch {
    // ignore if missing
  }
}

// ---------------------------------------------------------------------------
// Web OPFS Driver (Origin Private File System — pure file-based, no DB)
// ---------------------------------------------------------------------------
async function opfsGetDirHandle(relDir, create = false) {
  let dir = await navigator.storage.getDirectory();
  if (!relDir) return dir;
  const parts = relDir.split('/').filter(Boolean);
  for (const part of parts) {
    dir = await dir.getDirectoryHandle(part, { create });
  }
  return dir;
}

async function opfsWriteAtomic(fullPath, data) {
  const { dir, name } = splitDirAndName(fullPath);
  const dirHandle = await opfsGetDirHandle(dir, true);
  const fileHandle = await dirHandle.getFileHandle(name, { create: true });
  const writable = await fileHandle.createWritable();
  try {
    await writable.write(data);
    await writable.close();
  } catch (err) {
    try {
      await writable.abort();
    } catch {
      // ignore
    }
    throw err;
  }
}

async function opfsReadFile(fullPath) {
  const { dir, name } = splitDirAndName(fullPath);
  const dirHandle = await opfsGetDirHandle(dir, false);
  const fileHandle = await dirHandle.getFileHandle(name, { create: false });
  return await fileHandle.getFile();
}

async function opfsExists(fullPath) {
  try {
    await opfsReadFile(fullPath);
    return true;
  } catch {
    return false;
  }
}

async function opfsDeleteFile(fullPath) {
  try {
    const { dir, name } = splitDirAndName(fullPath);
    const dirHandle = await opfsGetDirHandle(dir, false);
    await dirHandle.removeEntry(name);
  } catch {
    // ignore if not found
  }
}

async function opfsListFiles(relDir) {
  try {
    const dirHandle = await opfsGetDirHandle(relDir, false);
    const results = [];
    for await (const [name, handle] of dirHandle.entries()) {
      if (!name.includes('.tmp.')) {
        results.push({ name, type: handle.kind === 'directory' ? 'directory' : 'file' });
      }
    }
    return results;
  } catch {
    return [];
  }
}

async function opfsDeleteDirRecursive(relDir) {
  try {
    const { dir, name } = splitDirAndName(relDir);
    const parent = await opfsGetDirHandle(dir, false);
    await parent.removeEntry(name, { recursive: true });
  } catch {
    // ignore
  }
}

// ---------------------------------------------------------------------------
// Public Unified File Store API
// ---------------------------------------------------------------------------
export const localFileStore = {
  getBackendType() {
    if (customDriver) return 'custom';
    if (isNativeCapacitor()) return 'capacitor-filesystem';
    if (isOpfsSupported()) return 'opfs';
    return 'memory-vfs';
  },

  async ensureDir(relPath) {
    const fullPath = normalizeRelPath(relPath);
    if (customDriver) return customDriver.ensureDir(fullPath);
    if (isNativeCapacitor()) return capEnsureDir(fullPath);
    if (isOpfsSupported()) {
      await opfsGetDirHandle(fullPath, true);
      return;
    }
  },

  async writeTextAtomic(relPath, text) {
    const fullPath = normalizeRelPath(relPath);
    if (customDriver) return customDriver.writeTextAtomic(fullPath, text);
    if (isNativeCapacitor()) return capWriteTextAtomic(fullPath, text);
    if (isOpfsSupported()) return opfsWriteAtomic(fullPath, String(text));
    memoryVfs.set(fullPath, new TextEncoder().encode(String(text)));
  },

  async readText(relPath) {
    const fullPath = normalizeRelPath(relPath);
    if (customDriver) return customDriver.readText(fullPath);
    if (isNativeCapacitor()) return capReadText(fullPath);
    if (isOpfsSupported()) {
      const file = await opfsReadFile(fullPath);
      return await file.text();
    }
    const bytes = memoryVfs.get(fullPath);
    if (!bytes) throw new Error(`File not found: ${fullPath}`);
    return new TextDecoder().decode(bytes);
  },

  async writeBytesAtomic(relPath, bytes) {
    const fullPath = normalizeRelPath(relPath);
    const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    if (customDriver) return customDriver.writeBytesAtomic(fullPath, u8);
    if (isNativeCapacitor()) return capWriteBytesAtomic(fullPath, u8);
    if (isOpfsSupported()) return opfsWriteAtomic(fullPath, u8);
    memoryVfs.set(fullPath, new Uint8Array(u8));
  },

  async readBytes(relPath) {
    const fullPath = normalizeRelPath(relPath);
    if (customDriver) return customDriver.readBytes(fullPath);
    if (isNativeCapacitor()) return capReadBytes(fullPath);
    if (isOpfsSupported()) {
      const file = await opfsReadFile(fullPath);
      return new Uint8Array(await file.arrayBuffer());
    }
    const bytes = memoryVfs.get(fullPath);
    if (!bytes) throw new Error(`File not found: ${fullPath}`);
    return new Uint8Array(bytes);
  },

  async exists(relPath) {
    const fullPath = normalizeRelPath(relPath);
    if (customDriver) return customDriver.exists(fullPath);
    if (isNativeCapacitor()) return capExists(fullPath);
    if (isOpfsSupported()) return opfsExists(fullPath);
    return memoryVfs.has(fullPath);
  },

  async deleteFile(relPath) {
    const fullPath = normalizeRelPath(relPath);
    if (customDriver) return customDriver.deleteFile(fullPath);
    if (isNativeCapacitor()) return capDeleteFile(fullPath);
    if (isOpfsSupported()) return opfsDeleteFile(fullPath);
    memoryVfs.delete(fullPath);
  },

  async listFiles(relDir) {
    const fullDir = normalizeRelPath(relDir);
    if (customDriver) return customDriver.listFiles(fullDir);
    if (isNativeCapacitor()) return capListFiles(fullDir);
    if (isOpfsSupported()) return opfsListFiles(fullDir);
    const prefix = `${fullDir}/`;
    const seen = new Set();
    const out = [];
    for (const key of memoryVfs.keys()) {
      if (key.startsWith(prefix)) {
        const rest = key.slice(prefix.length);
        const firstSeg = rest.split('/')[0];
        if (firstSeg && !seen.has(firstSeg)) {
          seen.add(firstSeg);
          out.push({
            name: firstSeg,
            type: rest.includes('/') ? 'directory' : 'file'
          });
        }
      }
    }
    return out;
  },

  async deleteDirRecursive(relDir) {
    const fullDir = normalizeRelPath(relDir);
    if (customDriver) return customDriver.deleteDirRecursive(fullDir);
    if (isNativeCapacitor()) return capDeleteDirRecursive(fullDir);
    if (isOpfsSupported()) return opfsDeleteDirRecursive(fullDir);
    const prefix = `${fullDir}/`;
    for (const key of Array.from(memoryVfs.keys())) {
      if (key === fullDir || key.startsWith(prefix)) {
        memoryVfs.delete(key);
      }
    }
  },

  async getStorageStats() {
    try {
      if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
        const est = await navigator.storage.estimate();
        const quota = est.quota || 0;
        const usage = est.usage || 0;
        const available = Math.max(0, quota - usage);
        return {
          backend: this.getBackendType(),
          quotaBytes: quota,
          usedBytes: usage,
          availableBytes: available,
          lowStorage: quota > 0 && available < 20 * 1024 * 1024 // < 20 MB warning threshold
        };
      }
    } catch {
      // ignore
    }
    return {
      backend: this.getBackendType(),
      quotaBytes: null,
      usedBytes: null,
      availableBytes: null,
      lowStorage: false
    };
  },

  async getNativeFileUri(relPath) {
    const fullPath = normalizeRelPath(relPath);
    if (!isNativeCapacitor()) return null;
    const res = await Filesystem.getUri({
      path: fullPath,
      directory: Directory.Data
    });
    return res.uri;
  }
};
