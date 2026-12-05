import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { App as CapApp } from '@capacitor/app';
import { api } from '../services/api';
import { useAuth } from './AuthContext';
import {
  generateVaultKey,
  deriveKeyFromPassphrase,
  generateSalt,
  wrapVaultKey,
  unwrapVaultKey,
  encryptData,
  decryptData,
  encryptBinary,
  decryptBinary,
  exportVaultKey,
  importVaultKey
} from '../crypto/cryptoUtils';
import {
  setActiveVaultKey,
  getActiveVaultKey,
  clearActiveVaultKey,
  listEntries as storageListEntries
} from '../storage/diaryStorageEngine';
import { isNativePlatform } from '../storage/secureKeyStore';
import {
  isBiometricsAvailable,
  hasRegisteredBiometrics,
  hasRegisteredBiometricsAsync,
  registerBiometrics,
  unlockWithBiometrics,
  removeBiometrics
} from '../utils/biometrics';

const VaultContext = createContext(null);

const AUTOLOCK_STORAGE_KEY = 'mydiary_autolock_minutes';
const LOCK_ON_BG_KEY = 'mydiary_lock_on_background';

export function VaultProvider({ children }) {
  const { currentUser, isAuthenticated } = useAuth();

  // Status: 'loading' | 'uninitialized' | 'locked' | 'unlocked'
  const [vaultStatus, setVaultStatus] = useState('loading');
  const [vaultMetadata, setVaultMetadata] = useState(null);
  const [error, setError] = useState(null);
  const [autoLockMinutes, setAutoLockMinutesState] = useState(() => {
    try {
      const saved = localStorage.getItem(AUTOLOCK_STORAGE_KEY);
      if (saved !== null) {
        const n = Number(saved);
        if ([0, 1, 5, 15, 30, 60].includes(n)) return n;
      }
    } catch {
      // ignore
    }
    return 15;
  });
  const [lockOnBackground, setLockOnBackgroundState] = useState(() => {
    try {
      return localStorage.getItem(LOCK_ON_BG_KEY) === 'true';
    } catch {
      return false;
    }
  });

  // Sensitive CryptoKey stored strictly in memory — NEVER written to localStorage/sessionStorage/IndexedDB
  const vaultKeyRef = useRef(null);
  const [hasKey, setHasKey] = useState(false);
  const inactivityTimerRef = useRef(null);

  const lockVault = useCallback(() => {
    vaultKeyRef.current = null;
    clearActiveVaultKey();
    setHasKey(false);
    try {
      sessionStorage.removeItem('mydiary_session_vek');
    } catch {
      // ignore
    }
    setVaultStatus(prev => (prev === 'uninitialized' ? 'uninitialized' : 'locked'));
    window.dispatchEvent(new CustomEvent('mydiary:locked'));
  }, []);

  const resetInactivityTimer = useCallback(() => {
    if (inactivityTimerRef.current) {
      clearTimeout(inactivityTimerRef.current);
      inactivityTimerRef.current = null;
    }
    if (vaultKeyRef.current && autoLockMinutes > 0) {
      inactivityTimerRef.current = setTimeout(() => {
        lockVault();
      }, autoLockMinutes * 60 * 1000);
    }
  }, [lockVault, autoLockMinutes]);

  const setAutoLockMinutes = useCallback((mins) => {
    const val = [0, 1, 5, 15, 30, 60].includes(Number(mins)) ? Number(mins) : 15;
    setAutoLockMinutesState(val);
    try {
      localStorage.setItem(AUTOLOCK_STORAGE_KEY, String(val));
    } catch {
      // ignore
    }
  }, []);

  const setLockOnBackground = useCallback((enabled) => {
    const next = Boolean(enabled);
    setLockOnBackgroundState(next);
    try {
      localStorage.setItem(LOCK_ON_BG_KEY, String(next));
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    resetInactivityTimer();
  }, [autoLockMinutes, resetInactivityTimer]);

  // Monitor user activity to reset inactivity timer
  useEffect(() => {
    const handleActivity = () => {
      if (vaultKeyRef.current) {
        resetInactivityTimer();
      }
    };

    window.addEventListener('mousemove', handleActivity);
    window.addEventListener('keydown', handleActivity);
    window.addEventListener('touchstart', handleActivity);
    window.addEventListener('click', handleActivity);

    return () => {
      window.removeEventListener('mousemove', handleActivity);
      window.removeEventListener('keydown', handleActivity);
      window.removeEventListener('touchstart', handleActivity);
      window.removeEventListener('click', handleActivity);
      if (inactivityTimerRef.current) {
        clearTimeout(inactivityTimerRef.current);
      }
    };
  }, [resetInactivityTimer]);

  // Optional auto-lock when app moves to background on Android
  useEffect(() => {
    if (!lockOnBackground || !isNativePlatform()) return;
    let listenerHandle = null;
    CapApp.addListener('appStateChange', ({ isActive }) => {
      if (!isActive && vaultKeyRef.current) {
        lockVault();
      }
    }).then(handle => {
      listenerHandle = handle;
    }).catch(() => {});

    return () => {
      if (listenerHandle) {
        listenerHandle.remove().catch(() => {});
      }
    };
  }, [lockOnBackground, lockVault]);

  const adoptUnlockedKey = useCallback((key) => {
    vaultKeyRef.current = key;
    setActiveVaultKey(key);
    setVaultStatus('unlocked');
    setHasKey(true);
    setError(null);
    resetInactivityTimer();
  }, [resetInactivityTimer]);

  // Fetch vault metadata on auth state changes
  const checkVault = useCallback(async () => {
    if (!isAuthenticated) {
      vaultKeyRef.current = null;
      clearActiveVaultKey();
      setVaultMetadata(null);
      setVaultStatus('locked');
      setHasKey(false);
      return;
    }

    try {
      setVaultStatus('loading');
      const data = await api.getVault();
      setVaultMetadata(data);

      if (!data.hasVault) {
        vaultKeyRef.current = null;
        clearActiveVaultKey();
        setHasKey(false);
        setVaultStatus('uninitialized');
        return;
      }

      // 1. If key is already in memory (e.g. just signed in/registered)
      const memKey = vaultKeyRef.current || getActiveVaultKey();
      if (memKey) {
        vaultKeyRef.current = memKey;
        setActiveVaultKey(memKey);
        setVaultStatus('unlocked');
        setHasKey(true);
        resetInactivityTimer();
        return;
      }

      // 2. Vault exists on device, waiting for PIN / Biometric / Passphrase unlock
      setVaultStatus('locked');
      setHasKey(false);
    } catch (err) {
      console.error('Failed to check vault status:', err);
      setError('Unable to load security vault status');
      setVaultStatus('locked');
    }
  }, [isAuthenticated, resetInactivityTimer]);

  useEffect(() => {
    checkVault();
  }, [checkVault, currentUser]);

  // Automatic Vault Initialization
  const autoInitializeVault = async (password) => {
    const existingMeta = await api.getVault();
    const memKey = vaultKeyRef.current || getActiveVaultKey();
    if (existingMeta?.hasVault && memKey) {
      setVaultMetadata(existingMeta);
      adoptUnlockedKey(memKey);
      return existingMeta;
    }

    if (!password || password.length < 6) {
      throw new Error('Valid credentials are required to initialize private encryption.');
    }

    const newVaultKey = await generateVaultKey();
    const salt = generateSalt(32);
    const kek = await deriveKeyFromPassphrase(password, salt, 600000);
    const { encryptedVaultKey, nonce: keyNonce } = await wrapVaultKey(newVaultKey, kek);

    const payload = {
      encryptedVaultKey,
      keyNonce,
      kdfSalt: salt,
      kdfIterations: 600000,
      kdfAlgorithm: 'PBKDF2-HMAC-SHA256',
      vaultVersion: 1
    };

    const res = await api.setupVault(payload);
    setVaultMetadata(res);
    adoptUnlockedKey(newVaultKey);
    return res;
  };

  // Automatic Vault Unlocking
  const autoUnlockVault = async (password) => {
    const memKey = getActiveVaultKey();
    if (memKey) {
      const meta = await api.getVault();
      setVaultMetadata(meta);
      adoptUnlockedKey(memKey);
      return true;
    }

    if (!password) {
      throw new Error('Password required to unlock private vault.');
    }

    let meta = vaultMetadata;
    if (!meta || !meta.hasVault) {
      meta = await api.getVault();
      setVaultMetadata(meta);
    }

    if (!meta.hasVault) {
      return await autoInitializeVault(password);
    }

    try {
      const kek = await deriveKeyFromPassphrase(
        password,
        meta.kdfSalt,
        meta.kdfIterations || 600000
      );

      const unwrappedKey = await unwrapVaultKey(
        meta.encryptedVaultKey,
        meta.keyNonce,
        kek
      );

      adoptUnlockedKey(unwrappedKey);
      return true;
    } catch {
      throw new Error('Could not unlock private vault. Please verify your passphrase.');
    }
  };

  const setupVault = async (passphrase) => {
    return await autoInitializeVault(passphrase);
  };

  const unlockVault = async (passphrase) => {
    return await autoUnlockVault(passphrase);
  };

  // Quick PIN setup / unlock / disable
  const setupPin = async (pin) => {
    if (!vaultKeyRef.current) {
      throw new Error('Unlock your diary first before setting a Quick PIN.');
    }
    await api.setupQuickPin(pin, vaultKeyRef.current);
    const updatedMeta = await api.getVault();
    setVaultMetadata(updatedMeta);
    return true;
  };

  const removePin = async () => {
    await api.disableQuickPin();
    const updatedMeta = await api.getVault();
    setVaultMetadata(updatedMeta);
  };

  const unlockWithPin = async (pin) => {
    const vek = await api.unlockWithQuickPin(pin);
    adoptUnlockedKey(vek);
    return true;
  };

  // Pattern lock setup / unlock / disable
  const setupPattern = async (patternSeq) => {
    if (!vaultKeyRef.current) {
      throw new Error('Unlock your diary first before setting a Pattern lock.');
    }
    await api.setupPatternLock(patternSeq, vaultKeyRef.current);
    const updatedMeta = await api.getVault();
    setVaultMetadata(updatedMeta);
    return true;
  };

  const removePattern = async () => {
    await api.disablePatternLock();
    const updatedMeta = await api.getVault();
    setVaultMetadata(updatedMeta);
  };

  const unlockWithPattern = async (patternSeq) => {
    const vek = await api.unlockWithPatternLock(patternSeq);
    adoptUnlockedKey(vek);
    return true;
  };

  // Emergency Recovery Key unlock (with optional passphrase reset)
  const unlockWithRecoveryKey = async (rawBase64Key, newPassphrase = '') => {
    const cleanKey = String(rawBase64Key || '').trim();
    if (!cleanKey) {
      throw new Error('Please enter your 256-bit Base64 Recovery Key.');
    }

    let importedKey;
    try {
      importedKey = await importVaultKey(cleanKey);
    } catch {
      throw new Error('Invalid Recovery Key format. Please check your Recovery Sheet.');
    }

    // Verify imported key actually decrypts an existing encrypted entry (if any exist)
    const entries = await storageListEntries({});
    const encryptedEntry = entries.find(e => e.isEncrypted && e.encryptedData && e.nonce);
    if (encryptedEntry) {
      try {
        await decryptData(importedKey, encryptedEntry.nonce, encryptedEntry.encryptedData);
      } catch {
        throw new Error('This Recovery Key does not match your encrypted diary entries.');
      }
    }

    // If user also provided a new passphrase, rewrap the vault metadata cleanly
    if (newPassphrase && newPassphrase.trim().length >= 6) {
      const newSalt = generateSalt(32);
      const newKek = await deriveKeyFromPassphrase(newPassphrase.trim(), newSalt, 600000);
      const { encryptedVaultKey, nonce: keyNonce } = await wrapVaultKey(importedKey, newKek);
      const res = await api.rewrapVault({
        encryptedVaultKey,
        keyNonce,
        kdfSalt: newSalt,
        kdfIterations: 600000,
        kdfAlgorithm: 'PBKDF2-HMAC-SHA256',
        vaultVersion: 1
      });
      setVaultMetadata(res);
    }

    adoptUnlockedKey(importedKey);
    return true;
  };

  // Biometric Quick Unlock (Android Keystore BiometricPrompt / WebAuthn)
  const unlockWithBiometric = async (userId) => {
    const rawKeyBase64 = await unlockWithBiometrics(userId || currentUser?.id);
    const unwrappedKey = await importVaultKey(rawKeyBase64);
    adoptUnlockedKey(unwrappedKey);
    return true;
  };

  const enableBiometricUnlock = async (userId) => {
    if (!vaultKeyRef.current) throw new Error('Vault must be unlocked first.');
    const rawKeyBase64 = await exportVaultKey(vaultKeyRef.current);
    return await registerBiometrics(userId || currentUser?.id, rawKeyBase64);
  };

  const disableBiometricUnlock = (userId) => {
    removeBiometrics(userId || currentUser?.id);
  };

  // Rewrap vault key with a new passphrase
  const rewrapVault = async (oldPassphrase, newPassphrase) => {
    if (!newPassphrase || newPassphrase.length < 8) {
      throw new Error('New passphrase must be at least 8 characters long');
    }

    let activeKey = vaultKeyRef.current;
    if (!activeKey) {
      const kek = await deriveKeyFromPassphrase(
        oldPassphrase,
        vaultMetadata.kdfSalt,
        vaultMetadata.kdfIterations || 600000
      );
      activeKey = await unwrapVaultKey(
        vaultMetadata.encryptedVaultKey,
        vaultMetadata.keyNonce,
        kek
      );
    }

    const newSalt = generateSalt(32);
    const newKek = await deriveKeyFromPassphrase(newPassphrase, newSalt, 600000);
    const { encryptedVaultKey, nonce: keyNonce } = await wrapVaultKey(activeKey, newKek);

    const res = await api.rewrapVault({
      encryptedVaultKey,
      keyNonce,
      kdfSalt: newSalt,
      kdfIterations: 600000,
      kdfAlgorithm: 'PBKDF2-HMAC-SHA256'
    });
    setVaultMetadata(res);
    adoptUnlockedKey(activeKey);
    return res;
  };

  // Cryptographic Helper: Encrypt Diary Entry Payload
  const encryptEntryData = async (entryData) => {
    if (!vaultKeyRef.current) {
      throw new Error('Vault is locked. Cannot encrypt entry.');
    }

    const payload = {
      title: entryData.title || '',
      content: entryData.content || '',
      mood: entryData.mood || null,
      tags: entryData.tags || [],
      isFavorite: !!entryData.isFavorite,
      entryDate: entryData.entryDate,
      sealedUntil: entryData.sealedUntil || null,
      waxSeal: entryData.waxSeal || null,
      subMoods: Array.isArray(entryData.subMoods) ? entryData.subMoods : [],
      stickers: Array.isArray(entryData.stickers) ? entryData.stickers : [],
      linkedEntryIds: Array.isArray(entryData.linkedEntryIds) ? entryData.linkedEntryIds : [],
      isHidden: Boolean(entryData.isHidden)
    };

    const { ciphertext, nonce } = await encryptData(vaultKeyRef.current, payload);

    return {
      encryptedData: ciphertext,
      nonce,
      encryptionVersion: 1
    };
  };

  // Cryptographic Helper: Decrypt Diary Entry
  const decryptEntryData = useCallback(async (entry) => {
    if (!entry.isEncrypted || !entry.encryptedData) {
      return {
        ...entry,
        isDecrypted: true
      };
    }

    if (!vaultKeyRef.current) {
      return {
        ...entry,
        title: 'Encrypted Entry',
        content: 'This entry is encrypted. Unlock your private vault to read.',
        isDecrypted: false
      };
    }

    try {
      const decrypted = await decryptData(vaultKeyRef.current, entry.nonce, entry.encryptedData);
      return {
        ...entry,
        title: decrypted.title || '',
        content: decrypted.content || '',
        mood: decrypted.mood !== undefined ? decrypted.mood : entry.mood,
        tags: decrypted.tags || entry.tags || [],
        isFavorite: decrypted.isFavorite !== undefined ? decrypted.isFavorite : entry.isFavorite,
        sealedUntil: decrypted.sealedUntil || entry.sealedUntil || null,
        waxSeal: decrypted.waxSeal || entry.waxSeal || null,
        subMoods: Array.isArray(decrypted.subMoods) ? decrypted.subMoods : [],
        stickers: Array.isArray(decrypted.stickers) ? decrypted.stickers : [],
        linkedEntryIds: Array.isArray(decrypted.linkedEntryIds) ? decrypted.linkedEntryIds : [],
        isHidden: Boolean(decrypted.isHidden),
        isDecrypted: true
      };
    } catch (err) {
      console.error('Decryption failed for entry ID:', entry.id, err);
      return {
        ...entry,
        title: 'Decryption Error',
        content: 'Failed to decrypt this entry with the current vault key.',
        isDecrypted: false,
        decryptionError: true
      };
    }
  }, []);

  // General Cryptographic Helper: Encrypt any attachment AND its metadata
  const encryptAttachment = async (fileOrBlob, filename = 'attachment.bin', mimeType = 'application/octet-stream', customMetadata = {}) => {
    if (!vaultKeyRef.current) {
      throw new Error('Vault is locked. Cannot encrypt attachment.');
    }

    const arrayBuffer = await fileOrBlob.arrayBuffer();
    const { ciphertext, nonce, encryptionVersion } = await encryptBinary(vaultKeyRef.current, arrayBuffer);
    const encryptedBlob = new Blob([ciphertext], { type: 'application/octet-stream' });

    const metaObj = {
      originalFilename: filename,
      mimeType: mimeType || fileOrBlob.type || 'application/octet-stream',
      ...customMetadata
    };
    const encMeta = await encryptData(vaultKeyRef.current, metaObj);

    return {
      encryptedBlob,
      nonce,
      encryptionVersion,
      mimeType: metaObj.mimeType,
      originalFilename: filename,
      encryptedMetadata: JSON.stringify({
        encryptedData: encMeta.encryptedData,
        nonce: encMeta.nonce,
        encryptionVersion: 1
      })
    };
  };

  const encryptPhoto = async (file) => {
    return encryptAttachment(file, file.name, file.type || 'image/jpeg');
  };

  const decryptPhoto = useCallback(async (arrayBuffer, nonce, mimeType = 'image/jpeg') => {
    if (!vaultKeyRef.current) {
      throw new Error('Vault is locked. Cannot decrypt photo.');
    }
    const decryptedBuffer = await decryptBinary(vaultKeyRef.current, nonce, arrayBuffer);
    return new Blob([decryptedBuffer], { type: mimeType });
  }, []);

  const decryptAttachment = useCallback(async (arrayBuffer, nonce, mimeType = 'application/octet-stream') => {
    return decryptPhoto(arrayBuffer, nonce, mimeType);
  }, [decryptPhoto]);

  // Safe migration helper: seamlessly encrypts existing legacy plaintext entries
  const migratePlaintextEntries = useCallback(async (entries) => {
    if (!vaultKeyRef.current || !entries || !entries.length) return 0;
    let migratedCount = 0;

    for (const entry of entries) {
      if (!entry.isEncrypted && entry.id) {
        try {
          const enc = await encryptEntryData({
            entryDate: entry.entryDate,
            title: entry.title || '',
            content: entry.content || '',
            mood: entry.mood || null,
            tags: entry.tags || [],
            isFavorite: !!entry.isFavorite,
            sealedUntil: entry.sealedUntil || null,
            waxSeal: entry.waxSeal || null
          });

          const updatePayload = {
            entryDate: entry.entryDate,
            isFavorite: !!entry.isFavorite,
            encryptedData: enc.encryptedData,
            nonce: enc.nonce,
            encryptionVersion: enc.encryptionVersion,
            title: '',
            content: '',
            mood: null,
            tags: []
          };

          await api.updateEntry(entry.id, updatePayload);
          migratedCount++;
        } catch (err) {
          console.error('Failed to migrate entry ID:', entry.id, err);
        }
      }
    }

    return migratedCount;
  }, []);

  const exportActiveVaultKeyForRecovery = useCallback(async () => {
    if (!vaultKeyRef.current) {
      throw new Error('Unlock your journal first to generate a recovery key.');
    }
    return await exportVaultKey(vaultKeyRef.current);
  }, []);

  const value = {
    vaultStatus,
    vaultMetadata,
    error,
    autoLockMinutes,
    setAutoLockMinutes,
    lockOnBackground,
    setLockOnBackground,
    exportActiveVaultKeyForRecovery,
    isUnlocked: vaultStatus === 'unlocked' && hasKey,
    hasPin: Boolean(vaultMetadata?.hasPin),
    pinLength: vaultMetadata?.pinLength || null,
    hasPattern: Boolean(vaultMetadata?.hasPattern),
    patternLength: vaultMetadata?.patternLength || null,
    autoInitializeVault,
    autoUnlockVault,
    setupVault,
    unlockVault,
    unlockWithPin,
    setupPin,
    removePin,
    unlockWithPattern,
    setupPattern,
    removePattern,
    unlockWithRecoveryKey,
    lockVault,
    rewrapVault,
    checkVault,
    encryptEntryData,
    decryptEntryData,
    encryptPhoto,
    decryptPhoto,
    encryptAttachment,
    decryptAttachment,
    migratePlaintextEntries,
    unlockWithBiometric,
    enableBiometricUnlock,
    disableBiometricUnlock,
    isBiometricsAvailable,
    hasRegisteredBiometrics,
    hasRegisteredBiometricsAsync
  };

  return (
    <VaultContext.Provider value={value}>
      {children}
    </VaultContext.Provider>
  );
}

export function useVault() {
  const context = useContext(VaultContext);
  if (!context) {
    throw new Error('useVault must be used within a VaultProvider');
  }
  return context;
}
