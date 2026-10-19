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
  decryptBinary
} from '../crypto/cryptoUtils';

const VaultContext = createContext(null);

const INACTIVITY_TIMEOUT_MS = 15 * 60 * 1000; // 15 minutes

export function VaultProvider({ children }) {
  const { currentUser, isAuthenticated } = useAuth();
  
  // Status: 'loading' | 'uninitialized' | 'locked' | 'unlocked'
  const [vaultStatus, setVaultStatus] = useState('loading');
  const [vaultMetadata, setVaultMetadata] = useState(null);
  const [error, setError] = useState(null);

  // Sensitive CryptoKey stored strictly in memory - NEVER in localStorage/sessionStorage/IndexedDB
  const vaultKeyRef = useRef(null);
  const [hasKey, setHasKey] = useState(false);

  const inactivityTimerRef = useRef(null);

  const lockVault = useCallback(() => {
    vaultKeyRef.current = null;
    setHasKey(false);
    setVaultStatus(prev => (prev === 'uninitialized' ? 'uninitialized' : 'locked'));
  }, []);

  const resetInactivityTimer = useCallback(() => {
    if (inactivityTimerRef.current) {
      clearTimeout(inactivityTimerRef.current);
    }
    if (vaultKeyRef.current) {
      inactivityTimerRef.current = setTimeout(() => {
        lockVault();
      }, INACTIVITY_TIMEOUT_MS);
    }
  }, [lockVault]);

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

    // Lock on unload / page close
    const handleUnload = () => {
      vaultKeyRef.current = null;
    };
    window.addEventListener('beforeunload', handleUnload);

    return () => {
      window.removeEventListener('mousemove', handleActivity);
      window.removeEventListener('keydown', handleActivity);
      window.removeEventListener('touchstart', handleActivity);
      window.removeEventListener('click', handleActivity);
      window.removeEventListener('beforeunload', handleUnload);
      if (inactivityTimerRef.current) {
        clearTimeout(inactivityTimerRef.current);
      }
    };
  }, [resetInactivityTimer]);

  // Fetch vault metadata on auth state changes
  const checkVault = useCallback(async () => {
    if (!isAuthenticated) {
      vaultKeyRef.current = null;
      setVaultMetadata(null);
      setVaultStatus('locked');
      return;
    }

    try {
      setVaultStatus('loading');
      const data = await api.getVault();
      if (!data.hasVault) {
        vaultKeyRef.current = null;
        setVaultMetadata(null);
        setVaultStatus('uninitialized');
      } else {
        setVaultMetadata(data);
        // If we already have the unlocked key in memory (e.g. from setup), stay unlocked
        if (vaultKeyRef.current) {
          setVaultStatus('unlocked');
        } else {
          setVaultStatus('locked');
        }
      }
    } catch (err) {
      console.error('Failed to check vault status:', err);
      setError('Unable to load security vault status');
      setVaultStatus('locked');
    }
  }, [isAuthenticated]);

  useEffect(() => {
    checkVault();
  }, [checkVault, currentUser]);

  // Setup a new vault with a recovery passphrase
  const setupVault = async (passphrase) => {
    if (!passphrase || passphrase.length < 8) {
      throw new Error('Passphrase must be at least 8 characters long');
    }

    // 1. Generate fresh 256-bit AES-GCM Vault Encryption Key (VEK)
    const newVaultKey = await generateVaultKey();

    // 2. Derive Key Encryption Key (KEK) using PBKDF2-HMAC-SHA256 with 600,000 iterations
    const salt = generateSalt(32);
    const kek = await deriveKeyFromPassphrase(passphrase, salt, 600000);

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

    // 5. Keep VEK in memory and set unlocked
    vaultKeyRef.current = newVaultKey;
    setVaultMetadata(res);
    setVaultStatus('unlocked');
    setHasKey(true);
    resetInactivityTimer();

    return res;
  };

  // Unlock existing vault with recovery passphrase
  const unlockVault = async (passphrase) => {
    if (!vaultMetadata) {
      throw new Error('Vault metadata not loaded');
    }

    try {
      const kek = await deriveKeyFromPassphrase(
        passphrase,
        vaultMetadata.kdfSalt,
        vaultMetadata.kdfIterations || 600000
      );

      const unwrappedKey = await unwrapVaultKey(
        vaultMetadata.encryptedVaultKey,
        vaultMetadata.keyNonce,
        kek
      );

      vaultKeyRef.current = unwrappedKey;
      setVaultStatus('unlocked');
      setHasKey(true);
      resetInactivityTimer();
      return true;
    } catch {
      throw new Error('Incorrect recovery passphrase. Please verify your passphrase.');
    }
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

    // Pack title, content, mood, tags, and isFavorite into payload
    const payload = {
      title: entryData.title || '',
      content: entryData.content || '',
      mood: entryData.mood || null,
      tags: entryData.tags || [],
      isFavorite: !!entryData.isFavorite,
      entryDate: entryData.entryDate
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

  const value = {
    vaultStatus,
    vaultMetadata,
    error,
    isUnlocked: vaultStatus === 'unlocked' && hasKey,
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
    decryptAttachment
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
