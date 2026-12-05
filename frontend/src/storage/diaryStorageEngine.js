/**
 * MyDiary Encrypted Local File Storage Engine
 *
 * File tree inside Android app-private storage (Directory.Data) or Web OPFS:
 * MyDiary/
 *   diary/
 *     entries/
 *       entry_<id>.enc
 *   media/
 *     photos/
 *     voice-notes/
 *     attachments/
 *   metadata/
 *     profile.enc
 *     index.enc
 *     settings.enc
 *     mood-history.enc
 *     wallpapers/
 *   backups/
 *     encrypted-backup-<date>.zip
 *
 * Strict NO-SQL / NO-SQLite / NO-IndexedDB architecture.
 */

import { zipSync, unzipSync, strToU8, strFromU8 } from 'fflate';
import {
  encryptData,
  decryptData,
  deriveKeyFromPassphrase,
  generateSalt,
  wrapVaultKey,
  unwrapVaultKey,
  sha256Hex
} from '../crypto/cryptoUtils.js';
import { localFileStore } from './localFileStore.js';

const PATHS = {
  entriesDir: 'diary/entries',
  photosDir: 'media/photos',
  voiceDir: 'media/voice-notes',
  attachmentsDir: 'media/attachments',
  metadataDir: 'metadata',
  wallpapersDir: 'metadata/wallpapers',
  backupsDir: 'backups',
  profileFile: 'metadata/profile.enc',
  indexFile: 'metadata/index.enc',
  settingsFile: 'metadata/settings.enc',
  moodHistoryFile: 'metadata/mood-history.enc'
};

const MAX_PIN_ATTEMPTS = 5;
const PIN_LOCKOUT_MS = 60_000; // 1 minute cooldown after 5 consecutive failed PIN attempts

let activeVaultKey = null;
let storageWriteQueue = Promise.resolve();

function enqueueWrite(fn) {
  const next = storageWriteQueue.then(fn, fn);
  storageWriteQueue = next.catch(() => {});
  return next;
}

export function setActiveVaultKey(vaultKey) {
  activeVaultKey = vaultKey || null;
}

export function getActiveVaultKey() {
  return activeVaultKey;
}

export function clearActiveVaultKey() {
  activeVaultKey = null;
}

function makeUniqueId(prefix = 'id') {
  const rand = new Uint8Array(6);
  crypto.getRandomValues(rand);
  const hex = Array.from(rand).map(b => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}_${Date.now()}_${hex}`;
}

function getMediaFolderForType(attachmentType) {
  if (attachmentType === 'audio') return PATHS.voiceDir;
  if (!attachmentType || attachmentType === 'photo' || attachmentType === 'drawing' || attachmentType === 'diagram') {
    return PATHS.photosDir;
  }
  return PATHS.attachmentsDir;
}

function parseLocalUrlToPath(url) {
  if (!url || typeof url !== 'string') return null;
  if (url.startsWith('local://')) {
    return url.slice('local://'.length);
  }
  return null;
}

async function computeEnvelopeChecksum(obj) {
  const copy = { ...obj };
  delete copy.checksum;
  return await sha256Hex(JSON.stringify(copy));
}

async function signEnvelope(obj) {
  const checksum = await computeEnvelopeChecksum(obj);
  return { ...obj, checksum };
}

async function verifyEnvelope(obj) {
  if (!obj || typeof obj !== 'object') return false;
  if (!obj.checksum) return true; // Backward compatible with unsigned legacy payloads
  const expected = await computeEnvelopeChecksum(obj);
  return expected === obj.checksum;
}

async function ensureAllDirectories() {
  await Promise.all([
    localFileStore.ensureDir(PATHS.entriesDir),
    localFileStore.ensureDir(PATHS.photosDir),
    localFileStore.ensureDir(PATHS.voiceDir),
    localFileStore.ensureDir(PATHS.attachmentsDir),
    localFileStore.ensureDir(PATHS.metadataDir),
    localFileStore.ensureDir(PATHS.wallpapersDir),
    localFileStore.ensureDir(PATHS.backupsDir)
  ]);
}

async function checkLowStorageWarning() {
  const stats = await localFileStore.getStorageStats();
  if (stats.lowStorage) {
    console.warn('[MyDiary Storage] Device storage is running low (< 20 MB free).');
  }
  return stats;
}

// ---------------------------------------------------------------------------
// Profile & Key Wrapping Metadata (profile.enc)
// ---------------------------------------------------------------------------
export async function readProfile() {
  if (!(await localFileStore.exists(PATHS.profileFile))) {
    return null;
  }
  try {
    const raw = await localFileStore.readText(PATHS.profileFile);
    const parsed = JSON.parse(raw);
    const valid = await verifyEnvelope(parsed);
    if (!valid) {
      throw new Error('Profile integrity verification failed.');
    }
    return parsed;
  } catch (err) {
    console.error('[MyDiary Storage] Failed to read profile.enc:', err);
    throw err;
  }
}

async function writeProfile(profileObj) {
  await ensureAllDirectories();
  const signed = await signEnvelope({
    ...profileObj,
    schemaVersion: 2,
    updatedAt: new Date().toISOString()
  });
  await localFileStore.writeTextAtomic(PATHS.profileFile, JSON.stringify(signed, null, 2));
  return signed;
}

export async function hasLocalProfile() {
  return await localFileStore.exists(PATHS.profileFile);
}

export async function createLocalProfile({
  displayName,
  email,
  password: _password,
  pin = '',
  vaultKey,
  vaultPayload
}) {
  return enqueueWrite(async () => {
    const existing = await readProfile().catch(() => null);
    if (existing) {
      throw new Error('A local diary profile already exists on this device. Please sign in or unlock.');
    }

    const user = {
      id: makeUniqueId('usr'),
      displayName: String(displayName || 'Journaler').trim(),
      email: String(email || 'local@mydiary.device').trim().toLowerCase(),
      createdAt: new Date().toISOString()
    };

    let pinVault = null;
    if (pin && String(pin).trim().length >= 4 && vaultKey) {
      const pinSalt = generateSalt(32);
      const pinKek = await deriveKeyFromPassphrase(String(pin).trim(), pinSalt, 600000);
      const wrappedPin = await wrapVaultKey(vaultKey, pinKek);
      pinVault = {
        enabled: true,
        encryptedVaultKey: wrappedPin.encryptedVaultKey,
        keyNonce: wrappedPin.keyNonce,
        kdfSalt: pinSalt,
        kdfAlgorithm: 'PBKDF2-HMAC-SHA256',
        kdfIterations: 600000,
        pinLength: String(pin).trim().length
      };
    }

    const profile = await writeProfile({
      user,
      vault: vaultPayload || null,
      pinVault,
      pinLockout: { failedAttempts: 0, lockedUntil: 0 }
    });

    return profile;
  });
}

export async function verifyPassphraseAndGetProfile(password) {
  const profile = await readProfile();
  if (!profile) {
    throw new Error('No local diary account found on this device. Please create your journal first.');
  }
  if (!profile.vault?.encryptedVaultKey) {
    throw new Error('Vault key metadata is missing from local profile.');
  }
  try {
    const kek = await deriveKeyFromPassphrase(
      password,
      profile.vault.kdfSalt,
      profile.vault.kdfIterations || 600000
    );
    const vek = await unwrapVaultKey(
      profile.vault.encryptedVaultKey,
      profile.vault.keyNonce,
      kek
    );
    return { profile, vek };
  } catch {
    throw new Error('Invalid passphrase. Please verify your password and try again.');
  }
}

export async function saveVaultMetadata(vaultPayload) {
  return enqueueWrite(async () => {
    const profile = await readProfile();
    if (!profile) {
      throw new Error('Local profile not found');
    }
    const updated = await writeProfile({
      ...profile,
      vault: {
        ...vaultPayload,
        updatedAt: new Date().toISOString()
      }
    });
    return {
      hasVault: true,
      ...updated.vault,
      hasPin: Boolean(updated.pinVault?.enabled),
      hasPattern: Boolean(updated.patternVault?.enabled)
    };
  });
}

export async function getVaultMetadata() {
  const profile = await readProfile().catch(() => null);
  if (!profile || !profile.vault?.encryptedVaultKey) {
    return {
      hasVault: false,
      hasPin: Boolean(profile?.pinVault?.enabled),
      hasPattern: Boolean(profile?.patternVault?.enabled)
    };
  }
  return {
    hasVault: true,
    ...profile.vault,
    hasPin: Boolean(profile.pinVault?.enabled),
    pinLength: profile.pinVault?.pinLength || null,
    hasPattern: Boolean(profile.patternVault?.enabled),
    patternLength: profile.patternVault?.patternLength || null
  };
}

const QUICK_UNLOCK_CONFIG = {
  pin: {
    vaultField: 'pinVault',
    lockoutField: 'pinLockout',
    lengthField: 'pinLength',
    label: 'PIN',
    validate: (raw) => {
      const clean = String(raw || '').trim();
      if (!/^\d{4,8}$/.test(clean)) {
        throw new Error('PIN must be 4 to 8 digits.');
      }
      return { clean, length: clean.length };
    }
  },
  pattern: {
    vaultField: 'patternVault',
    lockoutField: 'patternLockout',
    lengthField: 'patternLength',
    label: 'Pattern',
    validate: (raw) => {
      const nodes = Array.isArray(raw)
        ? raw.map(n => Number(n))
        : String(raw || '')
            .split('-')
            .filter(Boolean)
            .map(n => Number(n));
      const unique = new Set(nodes);
      if (
        nodes.length < 4 ||
        nodes.length > 9 ||
        unique.size !== nodes.length ||
        nodes.some(n => !Number.isInteger(n) || n < 0 || n > 8)
      ) {
        throw new Error('Pattern must connect at least 4 unique dots.');
      }
      return { clean: `pattern:${nodes.join('-')}`, length: nodes.length };
    }
  }
};

async function setupQuickSecret(kind, secret, vaultKey) {
  const cfg = QUICK_UNLOCK_CONFIG[kind];
  const { clean, length } = cfg.validate(secret);
  if (!vaultKey) {
    throw new Error(`Unlock your vault before setting a ${cfg.label}.`);
  }
  return enqueueWrite(async () => {
    const profile = await readProfile();
    if (!profile) throw new Error('Local profile not found.');

    const salt = generateSalt(32);
    const kek = await deriveKeyFromPassphrase(clean, salt, 600000);
    const wrapped = await wrapVaultKey(vaultKey, kek);

    await writeProfile({
      ...profile,
      [cfg.vaultField]: {
        enabled: true,
        encryptedVaultKey: wrapped.encryptedVaultKey,
        keyNonce: wrapped.keyNonce,
        kdfSalt: salt,
        kdfAlgorithm: 'PBKDF2-HMAC-SHA256',
        kdfIterations: 600000,
        [cfg.lengthField]: length
      },
      [cfg.lockoutField]: { failedAttempts: 0, lockedUntil: 0 }
    });
    return true;
  });
}

async function disableQuickSecret(kind) {
  const cfg = QUICK_UNLOCK_CONFIG[kind];
  return enqueueWrite(async () => {
    const profile = await readProfile();
    if (!profile) return;
    await writeProfile({
      ...profile,
      [cfg.vaultField]: null,
      [cfg.lockoutField]: { failedAttempts: 0, lockedUntil: 0 }
    });
  });
}

async function unlockWithQuickSecret(kind, secret) {
  const cfg = QUICK_UNLOCK_CONFIG[kind];
  const { clean } = cfg.validate(secret);
  const profile = await readProfile();
  const vaultObj = profile?.[cfg.vaultField];
  if (!profile || !vaultObj?.enabled) {
    throw new Error(`${cfg.label} lock is not configured.`);
  }

  const now = Date.now();
  const lockout = profile[cfg.lockoutField] || { failedAttempts: 0, lockedUntil: 0 };
  if (lockout.lockedUntil && now < lockout.lockedUntil) {
    const secs = Math.ceil((lockout.lockedUntil - now) / 1000);
    throw new Error(`Too many incorrect ${cfg.label} attempts. Try again in ${secs}s.`);
  }

  try {
    const kek = await deriveKeyFromPassphrase(
      clean,
      vaultObj.kdfSalt,
      vaultObj.kdfIterations || 600000
    );
    const vek = await unwrapVaultKey(
      vaultObj.encryptedVaultKey,
      vaultObj.keyNonce,
      kek
    );

    if (lockout.failedAttempts > 0) {
      await enqueueWrite(async () => {
        const latest = await readProfile();
        if (latest) {
          await writeProfile({
            ...latest,
            [cfg.lockoutField]: { failedAttempts: 0, lockedUntil: 0 }
          });
        }
      });
    }
    return vek;
  } catch {
    const nextAttempts = (lockout.failedAttempts || 0) + 1;
    const lockedUntil = nextAttempts >= MAX_PIN_ATTEMPTS ? now + PIN_LOCKOUT_MS : 0;
    await enqueueWrite(async () => {
      const latest = await readProfile();
      if (latest) {
        await writeProfile({
          ...latest,
          [cfg.lockoutField]: {
            failedAttempts: nextAttempts >= MAX_PIN_ATTEMPTS ? 0 : nextAttempts,
            lockedUntil
          }
        });
      }
    });
    if (lockedUntil > 0) {
      throw new Error(`Too many incorrect ${cfg.label} attempts. Locked for 60 seconds.`);
    }
    throw new Error(`Incorrect ${cfg.label} (${MAX_PIN_ATTEMPTS - nextAttempts} attempts remaining before cooldown).`);
  }
}

export async function setupQuickPin(pin, vaultKey) {
  return setupQuickSecret('pin', pin, vaultKey);
}

export async function disableQuickPin() {
  return disableQuickSecret('pin');
}

export async function unlockWithQuickPin(pin) {
  return unlockWithQuickSecret('pin', pin);
}

export async function setupPatternLock(patternSeq, vaultKey) {
  return setupQuickSecret('pattern', patternSeq, vaultKey);
}

export async function disablePatternLock() {
  return disableQuickSecret('pattern');
}

export async function unlockWithPatternLock(patternSeq) {
  return unlockWithQuickSecret('pattern', patternSeq);
}

export async function deleteAllLocalData(password) {
  await verifyPassphraseAndGetProfile(password);
  await enqueueWrite(async () => {
    clearActiveVaultKey();
    await localFileStore.deleteDirRecursive('diary');
    await localFileStore.deleteDirRecursive('media');
    await localFileStore.deleteDirRecursive('metadata');
    await localFileStore.deleteDirRecursive('backups');
  });
}

// ---------------------------------------------------------------------------
// Encrypted Settings & Preferences (metadata/settings.enc)
// ---------------------------------------------------------------------------
const PUBLIC_APPEARANCE_CACHE_KEY = 'mydiary_appearance_cache';

const DEFAULT_PREFERENCES = {
  theme: 'soft-aesthetic',
  accentColor: 'mauve',
  fontSize: 'normal',
  pageStyle: 'clean',
  fontFamily: 'cormorant',
  decorationsEnabled: true,
  wallpaperConfig: null,
  customFilters: null,
  customMoods: [],
  customTemplates: [],
  reminderSettings: null,
  updatedAt: null
};

export async function readPreferences() {
  let cached = null;
  try {
    const raw = localStorage.getItem(PUBLIC_APPEARANCE_CACHE_KEY);
    if (raw) cached = JSON.parse(raw);
  } catch {
    // ignore
  }

  if (!(await localFileStore.exists(PATHS.settingsFile))) {
    return { ...DEFAULT_PREFERENCES, ...(cached || {}) };
  }

  try {
    const raw = await localFileStore.readText(PATHS.settingsFile);
    const env = JSON.parse(raw);
    if (!(await verifyEnvelope(env))) {
      throw new Error('Settings checksum mismatch');
    }

    if (env.isEncrypted && env.encryptedData && env.nonce) {
      if (!activeVaultKey) {
        return { ...DEFAULT_PREFERENCES, ...(cached || {}) };
      }
      const decrypted = await decryptData(activeVaultKey, env.nonce, env.encryptedData);
      return { ...DEFAULT_PREFERENCES, ...decrypted };
    }

    return { ...DEFAULT_PREFERENCES, ...(env.data || env) };
  } catch (err) {
    console.warn('[MyDiary Storage] Could not read settings.enc, using defaults/cache:', err?.message);
    return { ...DEFAULT_PREFERENCES, ...(cached || {}) };
  }
}

async function writePreferencesInternal(updates = {}) {
  await ensureAllDirectories();
  const current = await readPreferences();
  const merged = {
    ...current,
    ...updates,
    updatedAt: new Date().toISOString()
  };

  // Cache non-sensitive visual appearance for lock screen / pre-unlock boot
  try {
    localStorage.setItem(PUBLIC_APPEARANCE_CACHE_KEY, JSON.stringify({
      theme: merged.theme,
      accentColor: merged.accentColor,
      fontSize: merged.fontSize,
      pageStyle: merged.pageStyle,
      fontFamily: merged.fontFamily,
      decorationsEnabled: merged.decorationsEnabled
    }));
  } catch {
    // ignore
  }

  let envelope;
  if (activeVaultKey) {
    const enc = await encryptData(activeVaultKey, merged);
    envelope = await signEnvelope({
      schemaVersion: 2,
      isEncrypted: true,
      encryptedData: enc.encryptedData,
      nonce: enc.nonce,
      encryptionVersion: 1,
      updatedAt: merged.updatedAt
    });
  } else {
    envelope = await signEnvelope({
      schemaVersion: 2,
      isEncrypted: false,
      data: merged,
      updatedAt: merged.updatedAt
    });
  }

  await localFileStore.writeTextAtomic(PATHS.settingsFile, JSON.stringify(envelope));
  return merged;
}

export async function writePreferences(updates = {}) {
  return enqueueWrite(() => writePreferencesInternal(updates));
}

// ---------------------------------------------------------------------------
// Encrypted Index & Mood History (metadata/index.enc & mood-history.enc)
// ---------------------------------------------------------------------------
async function buildSummaryForEntry(entryEnvelope) {
  let mood = entryEnvelope.mood || null;
  let tags = Array.isArray(entryEnvelope.tags) ? entryEnvelope.tags : [];
  let title = entryEnvelope.title || '';
  let subMoods = [];
  let isFavorite = Boolean(entryEnvelope.isFavorite);

  if (entryEnvelope.isEncrypted && entryEnvelope.encryptedData && entryEnvelope.nonce && activeVaultKey) {
    try {
      const dec = await decryptData(activeVaultKey, entryEnvelope.nonce, entryEnvelope.encryptedData);
      mood = dec.mood || null;
      tags = Array.isArray(dec.tags) ? dec.tags : [];
      title = dec.title || '';
      subMoods = Array.isArray(dec.subMoods) ? dec.subMoods : [];
      if (dec.isFavorite !== undefined) isFavorite = Boolean(dec.isFavorite);
    } catch {
      // Keep structural summary if key does not match
    }
  }

  return {
    id: entryEnvelope.id,
    entryDate: entryEnvelope.entryDate,
    isFavorite,
    mood,
    subMoods,
    tags,
    titleSnippet: title.slice(0, 80),
    attachmentCount: Array.isArray(entryEnvelope.photos) ? entryEnvelope.photos.length : 0,
    createdAt: entryEnvelope.createdAt,
    updatedAt: entryEnvelope.updatedAt,
    fileName: `entry_${entryEnvelope.id}.enc`
  };
}

async function writeEncryptedMetadataFile(relPath, payloadObj) {
  await ensureAllDirectories();
  const now = new Date().toISOString();
  let envelope;
  if (activeVaultKey) {
    const enc = await encryptData(activeVaultKey, payloadObj);
    envelope = await signEnvelope({
      schemaVersion: 2,
      isEncrypted: true,
      encryptedData: enc.encryptedData,
      nonce: enc.nonce,
      encryptionVersion: 1,
      updatedAt: now
    });
  } else {
    envelope = await signEnvelope({
      schemaVersion: 2,
      isEncrypted: false,
      data: payloadObj,
      updatedAt: now
    });
  }
  await localFileStore.writeTextAtomic(relPath, JSON.stringify(envelope));
}

async function readEncryptedMetadataFile(relPath) {
  if (!(await localFileStore.exists(relPath))) return null;
  const raw = await localFileStore.readText(relPath);
  const env = JSON.parse(raw);
  if (!(await verifyEnvelope(env))) {
    throw new Error(`Checksum verification failed for ${relPath}`);
  }
  if (env.isEncrypted && env.encryptedData && env.nonce) {
    if (!activeVaultKey) return null;
    return await decryptData(activeVaultKey, env.nonce, env.encryptedData);
  }
  return env.data || null;
}

async function persistIndexAndMoodHistory(entryEnvelopes) {
  const summaries = [];
  const moodHistory = [];

  for (const env of entryEnvelopes) {
    const summary = await buildSummaryForEntry(env);
    summaries.push(summary);
    if (summary.mood || (summary.subMoods && summary.subMoods.length > 0)) {
      moodHistory.push({
        entryId: summary.id,
        entryDate: summary.entryDate,
        mood: summary.mood,
        subMoods: summary.subMoods
      });
    }
  }

  summaries.sort((a, b) => {
    const d = String(b.entryDate || '').localeCompare(String(a.entryDate || ''));
    if (d !== 0) return d;
    return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
  });

  await writeEncryptedMetadataFile(PATHS.indexFile, {
    entries: summaries,
    totalCount: summaries.length,
    updatedAt: new Date().toISOString()
  });

  await writeEncryptedMetadataFile(PATHS.moodHistoryFile, {
    history: moodHistory,
    updatedAt: new Date().toISOString()
  });

  return summaries;
}

export async function readMoodHistory() {
  try {
    const data = await readEncryptedMetadataFile(PATHS.moodHistoryFile);
    return Array.isArray(data?.history) ? data.history : [];
  } catch {
    return [];
  }
}

async function readAllEntryEnvelopesFromDisk() {
  await ensureAllDirectories();
  const files = await localFileStore.listFiles(PATHS.entriesDir);
  const entryFiles = files.filter(f => f.type !== 'directory' && f.name.startsWith('entry_') && f.name.endsWith('.enc'));

  const entries = [];
  const corrupted = [];

  // Bounded batch reading prevents memory/FD spikes even with thousands of entries
  const BATCH_SIZE = 32;
  for (let i = 0; i < entryFiles.length; i += BATCH_SIZE) {
    const batch = entryFiles.slice(i, i + BATCH_SIZE);
    const loaded = await Promise.all(
      batch.map(async (f) => {
        const relPath = `${PATHS.entriesDir}/${f.name}`;
        try {
          const raw = await localFileStore.readText(relPath);
          const parsed = JSON.parse(raw);
          const valid = await verifyEnvelope(parsed);
          if (!valid || !parsed.id) {
            corrupted.push({ file: f.name, reason: 'integrity_mismatch' });
            return null;
          }
          return parsed;
        } catch (err) {
          corrupted.push({ file: f.name, reason: err?.message || 'parse_error' });
          return null;
        }
      })
    );
    for (const item of loaded) {
      if (item) entries.push(item);
    }
  }

  if (corrupted.length > 0) {
    console.warn('[MyDiary Storage] Skipped corrupted entry files:', corrupted);
  }

  entries.sort((a, b) => {
    const d = String(b.entryDate || '').localeCompare(String(a.entryDate || ''));
    if (d !== 0) return d;
    return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
  });

  return entries;
}

export async function rebuildIndex() {
  return enqueueWrite(async () => {
    const entries = await readAllEntryEnvelopesFromDisk();
    return await persistIndexAndMoodHistory(entries);
  });
}

async function readOrRebuildIndex() {
  try {
    const idx = await readEncryptedMetadataFile(PATHS.indexFile);
    if (idx && Array.isArray(idx.entries)) {
      return idx.entries;
    }
  } catch (err) {
    console.warn('[MyDiary Storage] Index corrupted or unreadable, rebuilding from entry files:', err?.message);
  }
  return await rebuildIndex();
}

// ---------------------------------------------------------------------------
// Diary Entry CRUD (diary/entries/entry_<id>.enc)
// ---------------------------------------------------------------------------
function entryFilePath(id) {
  return `${PATHS.entriesDir}/entry_${id}.enc`;
}

function normalizeEntryEnvelope(raw) {
  return {
    ...raw,
    isEncrypted: Boolean(raw.encryptedData),
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    photos: Array.isArray(raw.photos) ? raw.photos : []
  };
}

export async function listEntries(params = {}) {
  await ensureAllDirectories();

  // Ensure index exists & is valid (rebuilds if missing/corrupted)
  if (activeVaultKey) {
    await readOrRebuildIndex().catch(() => {});
  }

  let entries = await readAllEntryEnvelopesFromDisk();

  if (params.favoriteOnly) {
    entries = entries.filter(e => Boolean(e.isFavorite));
  }
  if (params.startDate) {
    entries = entries.filter(e => String(e.entryDate || '') >= params.startDate);
  }
  if (params.endDate) {
    entries = entries.filter(e => String(e.entryDate || '') <= params.endDate);
  }

  return entries.map(normalizeEntryEnvelope);
}

export async function getEntry(entryId) {
  const path = entryFilePath(entryId);
  if (!(await localFileStore.exists(path))) {
    throw new Error('Diary entry not found');
  }
  const raw = await localFileStore.readText(path);
  const parsed = JSON.parse(raw);
  if (!(await verifyEnvelope(parsed))) {
    throw new Error('Entry integrity verification failed');
  }
  return normalizeEntryEnvelope(parsed);
}

export async function createEntry(request) {
  return enqueueWrite(async () => {
    await ensureAllDirectories();
    await checkLowStorageWarning();

    let id = makeUniqueId('ent');
    while (await localFileStore.exists(entryFilePath(id))) {
      id = makeUniqueId('ent');
    }

    const now = new Date().toISOString();
    const hasEncrypted = Boolean(request.encryptedData && String(request.encryptedData).trim());

    const envelope = await signEnvelope({
      schemaVersion: 2,
      id,
      entryDate: request.entryDate || now.split('T')[0],
      isFavorite: Boolean(request.isFavorite),
      isEncrypted: hasEncrypted,
      encryptedData: hasEncrypted ? request.encryptedData : null,
      nonce: hasEncrypted ? request.nonce : null,
      encryptionVersion: hasEncrypted ? (request.encryptionVersion || 1) : null,
      title: hasEncrypted ? '' : (request.title || '').trim(),
      content: hasEncrypted ? '' : (request.content || '').trim(),
      mood: hasEncrypted ? null : (request.mood ? String(request.mood).trim().toLowerCase() : null),
      tags: hasEncrypted ? [] : (Array.isArray(request.tags) ? request.tags : []),
      photos: [],
      createdAt: now,
      updatedAt: now
    });

    await localFileStore.writeTextAtomic(entryFilePath(id), JSON.stringify(envelope));

    const all = await readAllEntryEnvelopesFromDisk();
    await persistIndexAndMoodHistory(all);

    return normalizeEntryEnvelope(envelope);
  });
}

export async function updateEntry(entryId, request) {
  return enqueueWrite(async () => {
    await ensureAllDirectories();
    await checkLowStorageWarning();

    const existing = await getEntry(entryId);
    const now = new Date().toISOString();
    const hasEncrypted = Boolean(request.encryptedData && String(request.encryptedData).trim());

    const updated = await signEnvelope({
      ...existing,
      schemaVersion: 2,
      entryDate: request.entryDate || existing.entryDate,
      isFavorite: request.isFavorite !== undefined ? Boolean(request.isFavorite) : Boolean(existing.isFavorite),
      isEncrypted: hasEncrypted,
      encryptedData: hasEncrypted ? request.encryptedData : null,
      nonce: hasEncrypted ? request.nonce : null,
      encryptionVersion: hasEncrypted ? (request.encryptionVersion || 1) : null,
      title: hasEncrypted ? '' : (request.title !== undefined ? String(request.title).trim() : existing.title),
      content: hasEncrypted ? '' : (request.content !== undefined ? String(request.content).trim() : existing.content),
      mood: hasEncrypted ? null : (request.mood ? String(request.mood).trim().toLowerCase() : null),
      tags: hasEncrypted ? [] : (Array.isArray(request.tags) ? request.tags : existing.tags),
      updatedAt: now
    });

    await localFileStore.writeTextAtomic(entryFilePath(entryId), JSON.stringify(updated));

    const all = await readAllEntryEnvelopesFromDisk();
    await persistIndexAndMoodHistory(all);

    return normalizeEntryEnvelope(updated);
  });
}

export async function toggleFavorite(entryId) {
  return enqueueWrite(async () => {
    const existing = await getEntry(entryId);
    const nextFav = !existing.isFavorite;
    let encryptedData = existing.encryptedData;
    let nonce = existing.nonce;

    if (existing.isEncrypted && existing.encryptedData && existing.nonce && activeVaultKey) {
      try {
        const dec = await decryptData(activeVaultKey, existing.nonce, existing.encryptedData);
        const reEnc = await encryptData(activeVaultKey, { ...dec, isFavorite: nextFav });
        encryptedData = reEnc.encryptedData;
        nonce = reEnc.nonce;
      } catch {
        // Keep structural isFavorite toggle even if key unavailable
      }
    }

    const updated = await signEnvelope({
      ...existing,
      isFavorite: nextFav,
      encryptedData,
      nonce,
      updatedAt: new Date().toISOString()
    });

    await localFileStore.writeTextAtomic(entryFilePath(entryId), JSON.stringify(updated));

    const all = await readAllEntryEnvelopesFromDisk();
    await persistIndexAndMoodHistory(all);

    return normalizeEntryEnvelope(updated);
  });
}

export async function deleteEntry(entryId) {
  return enqueueWrite(async () => {
    const existing = await getEntry(entryId).catch(() => null);
    if (existing && Array.isArray(existing.photos)) {
      for (const photo of existing.photos) {
        const mediaPath = parseLocalUrlToPath(photo.url) ||
          `${getMediaFolderForType(photo.attachmentType)}/${photo.storageKey}`;
        await localFileStore.deleteFile(mediaPath).catch(() => {});
      }
    }

    await localFileStore.deleteFile(entryFilePath(entryId));
    const all = await readAllEntryEnvelopesFromDisk();
    await persistIndexAndMoodHistory(all);
  });
}

// ---------------------------------------------------------------------------
// Attachments (media/photos, media/voice-notes, media/attachments)
// ---------------------------------------------------------------------------
export async function uploadAttachments(
  entryId,
  files = [],
  captions = [],
  nonces = [],
  encryptedMetadataList = [],
  types = [],
  displayOrders = []
) {
  return enqueueWrite(async () => {
    await ensureAllDirectories();
    await checkLowStorageWarning();

    const entry = await getEntry(entryId);
    const newPhotos = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const attachmentType = (types[i] && String(types[i]).trim()) || 'photo';
      const folder = getMediaFolderForType(attachmentType);
      const attId = makeUniqueId('att');
      const nonce = nonces[i] || '';
      const isEncrypted = Boolean(nonce);
      const ext = isEncrypted ? 'enc' : ((file.name && file.name.includes('.')) ? file.name.split('.').pop() : 'bin');
      const storageKey = `${attId}.${ext}`;
      const mediaPath = `${folder}/${storageKey}`;

      const ab = await file.arrayBuffer();
      const bytes = new Uint8Array(ab);
      await localFileStore.writeBytesAtomic(mediaPath, bytes);

      let storedEncryptedMeta = encryptedMetadataList[i] || '';
      if (isEncrypted && activeVaultKey && storedEncryptedMeta) {
        try {
          // Encrypt attachment metadata if it was passed as plaintext JSON
          const maybeParsed = JSON.parse(storedEncryptedMeta);
          if (maybeParsed && !maybeParsed.encryptedData) {
            const encMeta = await encryptData(activeVaultKey, maybeParsed);
            storedEncryptedMeta = JSON.stringify({
              encryptedData: encMeta.encryptedData,
              nonce: encMeta.nonce,
              encryptionVersion: 1
            });
          }
        } catch {
          // Already encrypted or opaque string
        }
      }

      const photoDto = {
        id: attId,
        storageKey,
        originalFilename: isEncrypted ? 'encrypted.bin' : (file.name || 'media.bin'),
        mimeType: isEncrypted ? 'application/octet-stream' : (file.type || 'application/octet-stream'),
        fileSize: bytes.byteLength,
        caption: isEncrypted ? '' : (captions[i] || ''),
        nonce: nonce || null,
        encryptedMetadata: storedEncryptedMeta || null,
        encryptionVersion: isEncrypted ? 1 : null,
        attachmentType,
        displayOrder: displayOrders[i] !== undefined ? Number(displayOrders[i]) : (entry.photos.length + i),
        isEncrypted,
        createdAt: new Date().toISOString(),
        url: `local://${mediaPath}`
      };

      newPhotos.push(photoDto);
    }

    const updated = await signEnvelope({
      ...entry,
      photos: [...(entry.photos || []), ...newPhotos],
      updatedAt: new Date().toISOString()
    });
    await localFileStore.writeTextAtomic(entryFilePath(entryId), JSON.stringify(updated));

    const all = await readAllEntryEnvelopesFromDisk();
    await persistIndexAndMoodHistory(all);

    return newPhotos;
  });
}

export async function reorderAttachments(entryId, attachmentIds = []) {
  return enqueueWrite(async () => {
    const entry = await getEntry(entryId);
    const byId = new Map((entry.photos || []).map(p => [String(p.id), p]));
    const reordered = [];

    attachmentIds.forEach((id, idx) => {
      const found = byId.get(String(id));
      if (found) {
        reordered.push({ ...found, displayOrder: idx });
        byId.delete(String(id));
      }
    });
    for (const remaining of byId.values()) {
      reordered.push({ ...remaining, displayOrder: reordered.length });
    }

    const updated = await signEnvelope({
      ...entry,
      photos: reordered,
      updatedAt: new Date().toISOString()
    });
    await localFileStore.writeTextAtomic(entryFilePath(entryId), JSON.stringify(updated));
    return reordered;
  });
}

export async function updateAttachmentCaption(photoId, caption) {
  return enqueueWrite(async () => {
    const entries = await readAllEntryEnvelopesFromDisk();
    for (const entry of entries) {
      const idx = (entry.photos || []).findIndex(p => String(p.id) === String(photoId));
      if (idx !== -1) {
        const photos = [...entry.photos];
        const target = { ...photos[idx] };
        if (target.isEncrypted && activeVaultKey) {
          let metaObj = {};
          if (target.encryptedMetadata) {
            try {
              const parsed = JSON.parse(target.encryptedMetadata);
              if (parsed.encryptedData && parsed.nonce) {
                metaObj = await decryptData(activeVaultKey, parsed.nonce, parsed.encryptedData);
              } else {
                metaObj = parsed;
              }
            } catch {
              metaObj = {};
            }
          }
          metaObj.caption = caption;
          const encMeta = await encryptData(activeVaultKey, metaObj);
          target.encryptedMetadata = JSON.stringify({
            encryptedData: encMeta.encryptedData,
            nonce: encMeta.nonce,
            encryptionVersion: 1
          });
          target.caption = '';
        } else {
          target.caption = caption;
        }
        photos[idx] = target;
        const updated = await signEnvelope({
          ...entry,
          photos,
          updatedAt: new Date().toISOString()
        });
        await localFileStore.writeTextAtomic(entryFilePath(entry.id), JSON.stringify(updated));
        return target;
      }
    }
    throw new Error('Attachment not found');
  });
}

export async function deleteAttachment(photoId) {
  return enqueueWrite(async () => {
    const entries = await readAllEntryEnvelopesFromDisk();
    for (const entry of entries) {
      const target = (entry.photos || []).find(p => String(p.id) === String(photoId));
      if (target) {
        const mediaPath = parseLocalUrlToPath(target.url) ||
          `${getMediaFolderForType(target.attachmentType)}/${target.storageKey}`;
        await localFileStore.deleteFile(mediaPath).catch(() => {});

        const updated = await signEnvelope({
          ...entry,
          photos: entry.photos.filter(p => String(p.id) !== String(photoId)),
          updatedAt: new Date().toISOString()
        });
        await localFileStore.writeTextAtomic(entryFilePath(entry.id), JSON.stringify(updated));

        const all = await readAllEntryEnvelopesFromDisk();
        await persistIndexAndMoodHistory(all);
        return;
      }
    }
  });
}

export async function loadAttachmentBytes(attachmentOrUrl) {
  const url = typeof attachmentOrUrl === 'string' ? attachmentOrUrl : attachmentOrUrl?.url;
  const relPath = parseLocalUrlToPath(url);
  if (relPath) {
    const bytes = await localFileStore.readBytes(relPath);
    return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  }
  if (typeof attachmentOrUrl === 'object' && attachmentOrUrl?.storageKey) {
    const fallbackPath = `${getMediaFolderForType(attachmentOrUrl.attachmentType)}/${attachmentOrUrl.storageKey}`;
    const bytes = await localFileStore.readBytes(fallbackPath);
    return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  }
  throw new Error('Attachment location not found on local device.');
}

export async function resolveAttachmentMetadata(photo) {
  if (!photo) return {};
  if (!photo.encryptedMetadata) {
    return {
      caption: photo.caption || '',
      mimeType: photo.mimeType,
      originalFilename: photo.originalFilename
    };
  }
  try {
    const parsed = JSON.parse(photo.encryptedMetadata);
    if (parsed && parsed.encryptedData && parsed.nonce) {
      if (!activeVaultKey) return {};
      return await decryptData(activeVaultKey, parsed.nonce, parsed.encryptedData);
    }
    return parsed;
  } catch {
    return {};
  }
}

// ---------------------------------------------------------------------------
// Custom Wallpapers (metadata/wallpapers/<id>.enc — replaces IndexedDB)
// ---------------------------------------------------------------------------
export async function listCustomWallpapers() {
  await ensureAllDirectories();
  const files = await localFileStore.listFiles(PATHS.wallpapersDir);
  const items = [];
  for (const f of files) {
    if (f.type === 'directory' || !f.name.endsWith('.enc')) continue;
    try {
      const raw = await localFileStore.readText(`${PATHS.wallpapersDir}/${f.name}`);
      const env = JSON.parse(raw);
      if (env.isEncrypted && env.encryptedData && env.nonce) {
        if (activeVaultKey) {
          items.push(await decryptData(activeVaultKey, env.nonce, env.encryptedData));
        }
      } else if (env.data) {
        items.push(env.data);
      }
    } catch {
      // Skip corrupt wallpaper item
    }
  }
  items.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  return items;
}

export async function getCustomWallpaper(id) {
  if (!id) return null;
  const path = `${PATHS.wallpapersDir}/${id}.enc`;
  if (!(await localFileStore.exists(path))) return null;
  try {
    const raw = await localFileStore.readText(path);
    const env = JSON.parse(raw);
    if (env.isEncrypted && env.encryptedData && env.nonce) {
      if (!activeVaultKey) return null;
      return await decryptData(activeVaultKey, env.nonce, env.encryptedData);
    }
    return env.data || null;
  } catch {
    return null;
  }
}

export async function saveCustomWallpaper({ name, dataUrl }) {
  return enqueueWrite(async () => {
    await ensureAllDirectories();
    const item = {
      id: makeUniqueId('wp'),
      name: String(name || 'Custom Wallpaper').slice(0, 48),
      dataUrl,
      createdAt: Date.now()
    };
    await writeEncryptedMetadataFile(`${PATHS.wallpapersDir}/${item.id}.enc`, item);
    return item;
  });
}

export async function deleteCustomWallpaper(id) {
  if (!id) return;
  await localFileStore.deleteFile(`${PATHS.wallpapersDir}/${id}.enc`);
}

// ---------------------------------------------------------------------------
// Backup & Restore (backups/encrypted-backup-<date>.zip)
// ---------------------------------------------------------------------------
export async function exportBackupArchive() {
  await ensureAllDirectories();
  const profile = await readProfile().catch(() => null);
  const preferences = await readPreferences();
  const entries = await readAllEntryEnvelopesFromDisk();

  const filesMap = {};

  const manifest = {
    version: '2.0',
    format: 'mydiary-local-encrypted-v2',
    application: 'MyDiary',
    exportedAt: new Date().toISOString(),
    totalEntries: entries.length,
    userEmail: profile?.user?.email || 'local@mydiary.device',
    displayName: profile?.user?.displayName || 'Journaler',
    hasVault: Boolean(profile?.vault?.encryptedVaultKey)
  };
  filesMap['manifest.json'] = strToU8(JSON.stringify(manifest, null, 2));
  filesMap['preferences.json'] = strToU8(JSON.stringify(preferences, null, 2));

  if (profile?.vault) {
    filesMap['vault.json'] = strToU8(JSON.stringify(profile.vault, null, 2));
  }

  const exportedEntries = [];
  for (const e of entries) {
    const entryCopy = { ...e };
    delete entryCopy.checksum;

    if (Array.isArray(e.photos)) {
      for (const p of e.photos) {
        try {
          const bytes = await loadAttachmentBytes(p);
          filesMap[`attachments/${p.storageKey}`] = new Uint8Array(bytes);
        } catch {
          // Skip missing individual attachment
        }
      }
    }
    exportedEntries.push(entryCopy);
  }

  filesMap['entries.json'] = strToU8(JSON.stringify(exportedEntries, null, 2));

  const zipped = zipSync(filesMap, { level: 6 });
  const dateStr = new Date().toISOString().split('T')[0];
  const filename = `encrypted-backup-${dateStr}.zip`;
  const backupRelPath = `${PATHS.backupsDir}/${filename}`;

  await localFileStore.writeBytesAtomic(backupRelPath, zipped);

  return {
    blob: new Blob([zipped], { type: 'application/zip' }),
    bytes: zipped,
    filename,
    backupRelPath
  };
}

export async function inspectBackupArchive(fileOrBytes) {
  const rawBytes = fileOrBytes instanceof Uint8Array
    ? fileOrBytes
    : new Uint8Array(await fileOrBytes.arrayBuffer());

  let files;
  try {
    files = unzipSync(rawBytes);
  } catch {
    throw new Error('Invalid backup archive: file is corrupted or not a valid ZIP.');
  }

  if (!files['manifest.json'] || !files['entries.json']) {
    throw new Error('Invalid backup archive: missing manifest.json or entries.json.');
  }

  let manifest, incomingEntries;
  try {
    manifest = JSON.parse(strFromU8(files['manifest.json']));
    incomingEntries = JSON.parse(strFromU8(files['entries.json']));
  } catch {
    throw new Error('Corrupted backup JSON inside archive.');
  }

  if (!Array.isArray(incomingEntries)) {
    throw new Error('Invalid backup entries format.');
  }

  const existingEntries = await readAllEntryEnvelopesFromDisk();
  const existingIds = new Set(existingEntries.map(e => String(e.id)));
  const existingSignatures = new Set(
    existingEntries.map(e => `${e.entryDate || ''}_${e.createdAt || ''}`)
  );

  let duplicateCount = 0;
  let attachmentCount = 0;
  for (const e of incomingEntries) {
    if (e.id && existingIds.has(String(e.id))) {
      duplicateCount++;
    } else if (e.entryDate && e.createdAt && existingSignatures.has(`${e.entryDate}_${e.createdAt}`)) {
      duplicateCount++;
    }
    if (Array.isArray(e.photos)) {
      attachmentCount += e.photos.length;
    }
  }

  return {
    valid: true,
    manifest,
    totalEntries: incomingEntries.length,
    totalAttachments: attachmentCount,
    duplicateCount,
    hasVault: Boolean(files['vault.json'])
  };
}

export async function restoreBackupArchive(fileOrBytes, options = {}) {
  const { conflictStrategy = 'skip', restoreVaultIfEmpty = true } = options;

  const rawBytes = fileOrBytes instanceof Uint8Array
    ? fileOrBytes
    : new Uint8Array(await fileOrBytes.arrayBuffer());

  let files;
  try {
    files = unzipSync(rawBytes);
  } catch {
    throw new Error('Invalid backup archive: file is corrupted or not a valid ZIP.');
  }

  if (!files['manifest.json'] || !files['entries.json']) {
    throw new Error('Invalid backup archive: missing manifest.json or entries.json.');
  }

  const incomingEntries = JSON.parse(strFromU8(files['entries.json']));
  if (!Array.isArray(incomingEntries)) {
    throw new Error('Invalid entries.json inside backup archive.');
  }

  return enqueueWrite(async () => {
    await ensureAllDirectories();

    // Restore preferences if present
    if (files['preferences.json']) {
      try {
        const pref = JSON.parse(strFromU8(files['preferences.json']));
        await writePreferencesInternal(pref);
      } catch {
        // Ignore non-fatal preferences parse error
      }
    }

    // Restore vault metadata ONLY if device doesn't already have one (never clobber active key!)
    if (restoreVaultIfEmpty && files['vault.json']) {
      try {
        const profile = await readProfile().catch(() => null);
        const vMap = JSON.parse(strFromU8(files['vault.json']));
        if (profile && !profile.vault?.encryptedVaultKey && vMap.encryptedVaultKey) {
          await writeProfile({ ...profile, vault: vMap });
        }
      } catch {
        // Ignore
      }
    }

    const existingEntries = await readAllEntryEnvelopesFromDisk();
    const existingIds = new Set(existingEntries.map(e => String(e.id)));
    const existingBySig = new Map(
      existingEntries.map(e => [`${e.entryDate || ''}_${e.createdAt || ''}`, e.id])
    );

    let restoredEntries = 0;
    let restoredPhotos = 0;
    let skippedDuplicates = 0;

    for (const rawEntry of incomingEntries) {
      const sig = `${rawEntry.entryDate || ''}_${rawEntry.createdAt || ''}`;
      const isDupId = rawEntry.id && existingIds.has(String(rawEntry.id));
      const matchedSigId = existingBySig.get(sig);
      const isDuplicate = isDupId || Boolean(matchedSigId);

      if (isDuplicate && conflictStrategy === 'skip') {
        skippedDuplicates++;
        continue;
      }

      let targetId;
      if (isDuplicate && conflictStrategy === 'overwrite') {
        targetId = isDupId ? String(rawEntry.id) : String(matchedSigId);
      } else if (!isDuplicate && rawEntry.id && !existingIds.has(String(rawEntry.id))) {
        targetId = String(rawEntry.id).replace(/[^a-zA-Z0-9_-]/g, '_');
      } else {
        targetId = makeUniqueId('ent');
      }

      const restoredPhotosList = [];
      if (Array.isArray(rawEntry.photos)) {
        for (let i = 0; i < rawEntry.photos.length; i++) {
          const p = rawEntry.photos[i];
          const attachEntry = files[`attachments/${p.storageKey}`];
          if (!attachEntry) continue;

          const attId = makeUniqueId('att');
          const attType = p.attachmentType || 'photo';
          const folder = getMediaFolderForType(attType);
          const isEnc = Boolean(p.isEncrypted || p.nonce);
          const ext = isEnc ? 'enc' : (p.originalFilename?.includes('.') ? p.originalFilename.split('.').pop() : 'bin');
          const newStorageKey = `${attId}.${ext}`;
          const mediaPath = `${folder}/${newStorageKey}`;

          await localFileStore.writeBytesAtomic(mediaPath, attachEntry);

          restoredPhotosList.push({
            id: attId,
            storageKey: newStorageKey,
            originalFilename: p.originalFilename || (isEnc ? 'encrypted.bin' : 'photo.jpg'),
            mimeType: p.mimeType || (isEnc ? 'application/octet-stream' : 'image/jpeg'),
            fileSize: attachEntry.byteLength,
            caption: p.caption || '',
            nonce: p.nonce || null,
            encryptedMetadata: p.encryptedMetadata || null,
            encryptionVersion: p.encryptionVersion || (isEnc ? 1 : null),
            attachmentType: attType,
            displayOrder: p.displayOrder !== undefined ? p.displayOrder : i,
            isEncrypted: isEnc,
            createdAt: p.createdAt || new Date().toISOString(),
            url: `local://${mediaPath}`
          });
          restoredPhotos++;
        }
      }

      const hasEnc = Boolean(rawEntry.encryptedData);
      const envelope = await signEnvelope({
        schemaVersion: 2,
        id: targetId,
        entryDate: rawEntry.entryDate || new Date().toISOString().split('T')[0],
        isFavorite: Boolean(rawEntry.isFavorite),
        isEncrypted: hasEnc,
        encryptedData: hasEnc ? rawEntry.encryptedData : null,
        nonce: hasEnc ? rawEntry.nonce : null,
        encryptionVersion: hasEnc ? (rawEntry.encryptionVersion || 1) : null,
        title: hasEnc ? '' : (rawEntry.title || ''),
        content: hasEnc ? '' : (rawEntry.content || ''),
        mood: hasEnc ? null : (rawEntry.mood || null),
        tags: hasEnc ? [] : (Array.isArray(rawEntry.tags) ? rawEntry.tags : []),
        photos: restoredPhotosList,
        createdAt: rawEntry.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });

      await localFileStore.writeTextAtomic(entryFilePath(targetId), JSON.stringify(envelope));
      existingIds.add(targetId);
      restoredEntries++;
    }

    const all = await readAllEntryEnvelopesFromDisk();
    await persistIndexAndMoodHistory(all);

    return {
      message: 'Backup successfully restored',
      restoredEntries,
      restoredPhotos,
      skippedDuplicates
    };
  });
}

// ---------------------------------------------------------------------------
// Legacy Web Storage Migration (drafts, custom moods/templates, IndexedDB wallpapers)
// ---------------------------------------------------------------------------
export async function migrateLegacyBrowserData(userId) {
  const migratedFlagKey = 'mydiary_legacy_fs_migrated_v2';
  try {
    if (localStorage.getItem(migratedFlagKey) === 'true') return 0;
  } catch {
    return 0;
  }

  let migratedCount = 0;
  try {
    const prefs = await readPreferences();
    const updates = {};

    const legacyTheme = localStorage.getItem('mydiary_theme');
    if (legacyTheme && !prefs.theme) updates.theme = legacyTheme;
    const legacyAccent = localStorage.getItem('mydiary_accent');
    if (legacyAccent) updates.accentColor = legacyAccent;
    const legacyFontSize = localStorage.getItem('mydiary_fontSize');
    if (legacyFontSize) updates.fontSize = legacyFontSize;
    const legacyPageStyle = localStorage.getItem('mydiary_pageStyle');
    if (legacyPageStyle) updates.pageStyle = legacyPageStyle;
    const legacyFontFamily = localStorage.getItem('mydiary_fontFamily');
    if (legacyFontFamily) updates.fontFamily = legacyFontFamily;

    if (userId) {
      const customMoodsRaw = localStorage.getItem(`mydiary_custom_moods_${userId}`);
      if (customMoodsRaw) {
        try {
          updates.customMoods = JSON.parse(customMoodsRaw);
          migratedCount++;
        } catch {}
      }
      const customTemplatesRaw = localStorage.getItem(`mydiary_custom_templates_${userId}`);
      if (customTemplatesRaw) {
        try {
          updates.customTemplates = JSON.parse(customTemplatesRaw);
          migratedCount++;
        } catch {}
      }
    }

    if (Object.keys(updates).length > 0) {
      await writePreferences(updates);
    }

    localStorage.setItem(migratedFlagKey, 'true');
  } catch {
    // Non-fatal
  }

  return migratedCount;
}
