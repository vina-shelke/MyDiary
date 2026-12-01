import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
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
  importVaultKey,
  generateMemorablePassphrase
} from '../crypto/cryptoUtils';
import {
  isBiometricsAvailable,
  hasRegisteredBiometrics,
  registerBiometrics,
  unlockWithBiometrics,
  removeBiometrics
} from '../utils/biometrics';

const VaultContext = createContext(null);

const AUTOLOCK_STORAGE_KEY = 'mydiary_autolock_minutes';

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
        if ([0, 5, 15, 30].includes(n)) return n;
      }
    } catch {}
    return 15;
  });

  // Sensitive CryptoKey stored strictly in memory - NEVER in localStorage/sessionStorage/IndexedDB
  const vaultKeyRef = useRef(null);
  const [hasKey, setHasKey] = useState(false);

  const inactivityTimerRef = useRef(null);

  const SESSION_VAULT_KEY = 'mydiary_session_vek';

  const lockVault = useCallback(() => {
    vaultKeyRef.current = null;
    setHasKey(false);
    try {
      sessionStorage.removeItem(SESSION_VAULT_KEY);
    } catch {
      // Ignore sessionStorage exceptions
    }
    setVaultStatus(prev => (prev === 'uninitialized' ? 'uninitialized' : 'locked'));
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
    const val = [0, 5, 15, 30].includes(Number(mins)) ? Number(mins) : 15;
    setAutoLockMinutesState(val);
    try {
      localStorage.setItem(AUTOLOCK_STORAGE_KEY, String(val));
    } catch {}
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

    // Note: session key stays in sessionStorage across page refreshes within the tab,
    // but is destroyed by the browser when the tab/window is closed.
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

  // Fetch vault metadata on auth state changes and restore session if available
  const checkVault = useCallback(async () => {
    if (!isAuthenticated) {
      vaultKeyRef.current = null;
      setVaultMetadata(null);
      setVaultStatus('locked');
      setHasKey(false);
      try {
        sessionStorage.removeItem(SESSION_VAULT_KEY);
      } catch {}
      return;
    }

    try {
      setVaultStatus('loading');
      const data = await api.getVault();
      setVaultMetadata(data);

      if (!data.hasVault) {
        vaultKeyRef.current = null;
        setHasKey(false);
        setVaultStatus('uninitialized');
        return;
      }

      // 1. If key is already in memory, remain unlocked
      if (vaultKeyRef.current) {
        setVaultStatus('unlocked');
        setHasKey(true);
        return;
      }

      // 2. Check tab sessionStorage for active session key (enables transparent page refreshes)
      const savedSessionKey = sessionStorage.getItem(SESSION_VAULT_KEY);
      if (savedSessionKey) {
        try {
          const imported = await importVaultKey(savedSessionKey);
          vaultKeyRef.current = imported;
          setVaultStatus('unlocked');
          setHasKey(true);
          resetInactivityTimer();
          return;
        } catch (e) {
          console.warn('Could not restore session vault key from storage:', e);
          sessionStorage.removeItem(SESSION_VAULT_KEY);
        }
      }

      // Vault exists on server but not yet unlocked in this session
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

  // Automatic Vault Initialization (called transparently during registration or on first login)
  const autoInitializeVault = async (password) => {
    if (!password || password.length < 6) {
      throw new Error('Valid credentials are required to initialize private encryption.');
    }

    // 1. Generate fresh 256-bit AES-GCM Vault Encryption Key (VEK)
    const newVaultKey = await generateVaultKey();

    // 2. Derive Key-Encryption Key (KEK) using PBKDF2-HMAC-SHA256 with 600,000 iterations
    const salt = generateSalt(32);
    const kek = await deriveKeyFromPassphrase(password, salt, 600000);

    // 3. Wrap VEK with KEK
    const { encryptedVaultKey, nonce: keyNonce } = await wrapVaultKey(newVaultKey, kek);

    // 4. Send encrypted wrapped key + salt + KDF metadata to server
    const payload = {
      encryptedVaultKey,
      keyNonce,
      kdfSalt: salt,
      kdfIterations: 600000,
      kdfAlgorithm: 'PBKDF2-HMAC-SHA256',
      vaultVersion: 1
    };

    const res = await api.setupVault(payload);

    // 5. Store VEK in memory & sessionStorage for active tab
    vaultKeyRef.current = newVaultKey;
    try {
      const exported = await exportVaultKey(newVaultKey);
      sessionStorage.setItem(SESSION_VAULT_KEY, exported);
    } catch (e) {
      console.warn('Failed to save session key', e);
    }

    setVaultMetadata(res);
    setVaultStatus('unlocked');
    setHasKey(true);
    resetInactivityTimer();

    return res;
  };

  // Automatic Vault Unlocking (called transparently during login)
  const autoUnlockVault = async (password) => {
    if (!password) {
      throw new Error('Password required to unlock private vault.');
    }

    let meta = vaultMetadata;
    if (!meta || !meta.hasVault) {
      meta = await api.getVault();
      setVaultMetadata(meta);
    }

    if (!meta.hasVault) {
      // Existing user account created before automatic vaulting -> automatically initialize!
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

      vaultKeyRef.current = unwrappedKey;
      try {
        const exported = await exportVaultKey(unwrappedKey);
        sessionStorage.setItem(SESSION_VAULT_KEY, exported);
      } catch (e) {
        console.warn('Failed to save session key', e);
      }

      setVaultStatus('unlocked');
      setHasKey(true);
      resetInactivityTimer();
      return true;
    } catch {
      throw new Error('Could not unlock private vault. Please verify your password.');
    }
  };

  // Setup a new vault with a recovery passphrase (kept for emergency recovery cards)
  const setupVault = async (passphrase) => {
    return await autoInitializeVault(passphrase);
  };

  // Unlock existing vault with recovery passphrase
  const unlockVault = async (passphrase) => {
    return await autoUnlockVault(passphrase);
  };

  // Biometric Quick Unlock (Touch ID / Face ID)
  const unlockWithBiometric = async (userId) => {
    const rawKeyHex = await unlockWithBiometrics(userId || currentUser?.id);
    const unwrappedKey = await importVaultKey(rawKeyHex);
    vaultKeyRef.current = unwrappedKey;
    try {
      const exported = await exportVaultKey(unwrappedKey);
      sessionStorage.setItem(SESSION_VAULT_KEY, exported);
    } catch (e) {
      console.warn('Failed to save session key', e);
    }
    setVaultStatus('unlocked');
    setHasKey(true);
    resetInactivityTimer();
    return true;
  };

  const enableBiometricUnlock = async (userId) => {
    if (!vaultKeyRef.current) throw new Error('Vault must be unlocked first.');
    const rawKeyHex = await exportVaultKey(vaultKeyRef.current);
    return await registerBiometrics(userId || currentUser?.id, rawKeyHex);
  };

  const disableBiometricUnlock = (userId) => {
    removeBiometrics(userId || currentUser?.id);
  };

  // Rewrap vault key with a new recovery passphrase
  const rewrapVault = async (oldPassphrase, newPassphrase) => {
    if (!newPassphrase || newPassphrase.length < 8) {
      throw new Error('New passphrase must be at least 8 characters long');
    }

    let activeKey = vaultKeyRef.current;
    if (!activeKey) {
      // Try unlocking first with oldPassphrase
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

    // Wrap the active key with new passphrase
    const newSalt = generateSalt(32);
    const newKek = await deriveKeyFromPassphrase(newPassphrase, newSalt, 600000);
    const { encryptedVaultKey, nonce: keyNonce } = await wrapVaultKey(activeKey, newKek);

    const payload = {
      encryptedVaultKey,
      keyNonce,
      kdfSalt: newSalt,
      kdfIterations: 600000,
      kdfAlgorithm: 'PBKDF2-HMAC-SHA256'
    };

    const res = await api.rewrapVault(payload);
    vaultKeyRef.current = activeKey;
    setVaultMetadata(res);
    setVaultStatus('unlocked');
    setHasKey(true);
    resetInactivityTimer();
    return res;
  };

  // Cryptographic Helper: Encrypt Diary Entry Payload
  const encryptEntryData = async (entryData) => {
    if (!vaultKeyRef.current) {
      throw new Error('Vault is locked. Cannot encrypt entry.');
    }

    // Pack title, content, mood, tags, isFavorite, sealedUntil, waxSeal & rich metadata into payload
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
    // If not encrypted, return as-is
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

  // Cryptographic Helper: Encrypt Photo file
  const encryptPhoto = async (file) => {
    return encryptAttachment(file, file.name, file.type || 'image/jpeg');
  };

  // General Cryptographic Helper: Encrypt any attachment (photo, audio, drawing, diagram)
  const encryptAttachment = async (fileOrBlob, filename = 'attachment.bin', mimeType = 'application/octet-stream', customMetadata = {}) => {
    if (!vaultKeyRef.current) {
      throw new Error('Vault is locked. Cannot encrypt attachment.');
    }

    const arrayBuffer = await fileOrBlob.arrayBuffer();
    const { ciphertext, nonce, encryptionVersion } = await encryptBinary(vaultKeyRef.current, arrayBuffer);
    const encryptedBlob = new Blob([ciphertext], { type: 'application/octet-stream' });

    return {
      encryptedBlob,
      nonce,
      encryptionVersion,
      mimeType: mimeType || fileOrBlob.type || 'application/octet-stream',
      originalFilename: filename,
      encryptedMetadata: JSON.stringify({
        originalFilename: filename,
        mimeType: mimeType || fileOrBlob.type,
        ...customMetadata
      })
    };
  };

  // Cryptographic Helper: Decrypt Photo binary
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
    exportActiveVaultKeyForRecovery,
    isUnlocked: vaultStatus === 'unlocked' && hasKey,
    autoInitializeVault,
    autoUnlockVault,
    setupVault,
    unlockVault,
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
    hasRegisteredBiometrics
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
