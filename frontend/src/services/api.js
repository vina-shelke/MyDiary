/**
 * MyDiary Offline-First Local API Facade
 *
 * Preserves the exact interface expected by React contexts & components while
 * routing all operations through the encrypted file-based storage engine
 * (`diaryStorageEngine.js`) — NO backend, NO SQL, NO IndexedDB.
 */

import {
  generateVaultKey,
  deriveKeyFromPassphrase,
  generateSalt,
  wrapVaultKey
} from '../crypto/cryptoUtils.js';
import { localFileStore } from '../storage/localFileStore.js';
import * as storage from '../storage/diaryStorageEngine.js';

export class ApiError extends Error {
  constructor(message, status = 500, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export function getAuthToken() {
  try {
    return localStorage.getItem('mydiary_token');
  } catch {
    return null;
  }
}

export function setAuthToken(token) {
  try {
    if (token) {
      localStorage.setItem('mydiary_token', token);
    } else {
      localStorage.removeItem('mydiary_token');
    }
  } catch {
    // ignore
  }
}

export const api = {
  // Local profile inspection
  hasLocalProfile: () => storage.hasLocalProfile(),
  getLocalProfileSummary: async () => {
    const profile = await storage.readProfile().catch(() => null);
    return profile ? {
      user: profile.user,
      hasVault: Boolean(profile.vault?.encryptedVaultKey),
      hasPin: Boolean(profile.pinVault?.enabled),
      pinLength: profile.pinVault?.pinLength || null
    } : null;
  },

  // Auth (100% local zero-knowledge)
  register: async (data) => {
    const existing = await storage.hasLocalProfile();
    if (existing) {
      throw new ApiError('A local diary already exists on this device. Please sign in to unlock it.', 400);
    }
    if (!data?.password || data.password.length < 6) {
      throw new ApiError('Passphrase must be at least 6 characters long.', 400);
    }

    const vek = await generateVaultKey();
    const salt = generateSalt(32);
    const kek = await deriveKeyFromPassphrase(data.password, salt, 600000);
    const wrapped = await wrapVaultKey(vek, kek);

    const vaultPayload = {
      encryptedVaultKey: wrapped.encryptedVaultKey,
      keyNonce: wrapped.keyNonce,
      kdfSalt: salt,
      kdfAlgorithm: 'PBKDF2-HMAC-SHA256',
      kdfIterations: 600000,
      vaultVersion: 1
    };

    const profile = await storage.createLocalProfile({
      displayName: data.displayName,
      email: data.email,
      password: data.password,
      pin: data.pin || '',
      vaultKey: vek,
      vaultPayload
    });

    storage.setActiveVaultKey(vek);
    const preferences = await storage.writePreferences({});
    const token = 'local_session';
    setAuthToken(token);

    return {
      token,
      user: profile.user,
      preferences,
      _vek: vek
    };
  },

  login: async (data) => {
    const profileCheck = await storage.readProfile().catch(() => null);
    if (!profileCheck) {
      throw new ApiError('No local diary found on this device yet. Create an account to begin.', 404);
    }

    if (data?.email && profileCheck.user?.email) {
      const enteredEmail = data.email.trim().toLowerCase();
      const storedEmail = profileCheck.user.email.trim().toLowerCase();
      if (enteredEmail && storedEmail && enteredEmail !== storedEmail) {
        throw new ApiError(`Email does not match the local diary (${storedEmail}).`, 401);
      }
    }

    try {
      const { profile, vek } = await storage.verifyPassphraseAndGetProfile(data.password);
      storage.setActiveVaultKey(vek);
      const preferences = await storage.readPreferences();
      const token = 'local_session';
      setAuthToken(token);
      return {
        token,
        user: profile.user,
        preferences,
        _vek: vek
      };
    } catch (err) {
      throw new ApiError(err.message || 'Invalid credentials', 401);
    }
  },

  getMe: async () => {
    const profile = await storage.readProfile().catch(() => null);
    if (!profile) {
      throw new ApiError('No local diary profile found', 401);
    }
    const preferences = await storage.readPreferences();
    return {
      token: getAuthToken() || 'local_session',
      user: profile.user,
      preferences
    };
  },

  deleteAccount: async (password) => {
    try {
      await storage.deleteAllLocalData(password);
      setAuthToken(null);
      return null;
    } catch (err) {
      throw new ApiError(err.message || 'Incorrect password confirmation', 401);
    }
  },

  // Entries
  listEntries: (params = {}) => storage.listEntries(params),
  getEntry: (id) => storage.getEntry(id),
  createEntry: (data) => storage.createEntry(data),
  updateEntry: (id, data) => storage.updateEntry(id, data),
  deleteEntry: (id) => storage.deleteEntry(id),
  toggleFavorite: (id) => storage.toggleFavorite(id),
  getOnThisDay: async (date) => {
    const target = date || new Date().toISOString().split('T')[0];
    const mmdd = target.slice(5);
    const all = await storage.listEntries({});
    return all.filter(e => e.entryDate && e.entryDate.slice(5) === mmdd && e.entryDate !== target);
  },
  getMoods: async () => {
    const history = await storage.readMoodHistory();
    return Array.from(new Set(history.map(h => h.mood).filter(Boolean)));
  },
  getTags: async () => {
    const all = await storage.listEntries({});
    const set = new Set();
    for (const e of all) {
      for (const t of e.tags || []) {
        const name = typeof t === 'string' ? t : t.name;
        if (name) set.add(name);
      }
    }
    return Array.from(set).sort();
  },
  getMoodHistory: () => storage.readMoodHistory(),

  // Attachments
  uploadPhotos: (entryId, files, captions = [], nonces = [], encryptedMetadata = [], types = [], displayOrders = []) =>
    storage.uploadAttachments(entryId, files, captions, nonces, encryptedMetadata, types, displayOrders),
  uploadAttachments: (entryId, files, captions = [], nonces = [], encryptedMetadata = [], types = [], displayOrders = []) =>
    storage.uploadAttachments(entryId, files, captions, nonces, encryptedMetadata, types, displayOrders),
  reorderAttachments: (entryId, attachmentIds) => storage.reorderAttachments(entryId, attachmentIds),
  updatePhotoCaption: (photoId, caption) => storage.updateAttachmentCaption(photoId, caption),
  deletePhoto: (photoId) => storage.deleteAttachment(photoId),
  deleteAttachment: (photoId) => storage.deleteAttachment(photoId),
  loadAttachmentBytes: (attachmentOrUrl) => storage.loadAttachmentBytes(attachmentOrUrl),
  resolveAttachmentMetadata: (photo) => storage.resolveAttachmentMetadata(photo),

  // Vault & PIN
  getVault: () => storage.getVaultMetadata(),
  setupVault: (data) => storage.saveVaultMetadata(data),
  rewrapVault: (data) => storage.saveVaultMetadata(data),
  setupQuickPin: (pin, vek) => storage.setupQuickPin(pin, vek),
  disableQuickPin: () => storage.disableQuickPin(),
  unlockWithQuickPin: (pin) => storage.unlockWithQuickPin(pin),
  setupPatternLock: (patternSeq, vek) => storage.setupPatternLock(patternSeq, vek),
  disablePatternLock: () => storage.disablePatternLock(),
  unlockWithPatternLock: (patternSeq) => storage.unlockWithPatternLock(patternSeq),

  // Preferences
  getPreferences: () => storage.readPreferences(),
  updatePreferences: (data) => storage.writePreferences(data),

  // Backup & Restore
  exportBackup: async () => {
    const res = await storage.exportBackupArchive();
    return res.blob;
  },
  exportBackupDetailed: () => storage.exportBackupArchive(),
  inspectBackup: (file) => storage.inspectBackupArchive(file),
  restoreBackup: (file, options) => storage.restoreBackupArchive(file, options),

  // Storage health & migration
  getStorageStats: () => localFileStore.getStorageStats(),
  migrateLegacyBrowserData: (userId) => storage.migrateLegacyBrowserData(userId)
};
