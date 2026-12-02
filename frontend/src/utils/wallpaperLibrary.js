/**
 * Custom Wallpaper Library (Encrypted File-Based Storage)
 * Replaces IndexedDB with MyDiary/metadata/wallpapers/*.enc via diaryStorageEngine.
 */

import {
  listCustomWallpapers,
  getCustomWallpaper,
  saveCustomWallpaper,
  deleteCustomWallpaper
} from '../storage/diaryStorageEngine';

export async function listLibraryWallpapers() {
  return await listCustomWallpapers();
}

export async function getLibraryWallpaper(id) {
  return await getCustomWallpaper(id);
}

export async function saveLibraryWallpaper({ name, dataUrl }) {
  return await saveCustomWallpaper({ name, dataUrl });
}

export async function deleteLibraryWallpaper(id) {
  return await deleteCustomWallpaper(id);
}
