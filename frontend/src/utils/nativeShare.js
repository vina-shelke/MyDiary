/**
 * Cross-platform file export & share helper (Android Capacitor Share + Web download)
 */

import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { uint8ArrayToBase64 } from '../storage/localFileStore';

export function isNativeApp() {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export async function exportOrShareFile({
  filename,
  blob = null,
  text = null,
  mimeType = 'application/octet-stream',
  title = 'MyDiary Export'
}) {
  if (isNativeApp()) {
    const safeName = String(filename || 'mydiary-export').replace(/[^a-zA-Z0-9._-]/g, '_');
    const cachePath = `exports/${safeName}`;

    try {
      await Filesystem.mkdir({
        path: 'exports',
        directory: Directory.Cache,
        recursive: true
      });
    } catch {
      // Directory may already exist
    }

    if (text !== null && text !== undefined && !blob) {
      await Filesystem.writeFile({
        path: cachePath,
        data: text,
        directory: Directory.Cache,
        encoding: Encoding.UTF8
      });
    } else if (blob) {
      const ab = await blob.arrayBuffer();
      await Filesystem.writeFile({
        path: cachePath,
        data: uint8ArrayToBase64(new Uint8Array(ab)),
        directory: Directory.Cache
      });
    } else {
      throw new Error('No data provided for export');
    }

    const { uri } = await Filesystem.getUri({
      path: cachePath,
      directory: Directory.Cache
    });

    await Share.share({
      title,
      text: title,
      url: uri,
      dialogTitle: title
    });
    return { shared: true, uri };
  }

  // Web Browser download fallback
  const targetBlob = blob || new Blob([text ?? ''], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(targetBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { shared: false };
}
