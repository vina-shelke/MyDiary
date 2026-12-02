/**
 * Biometric Quick-Unlock
 *
 * - On Android (Capacitor Native): uses Android Keystore + androidx.biometric.BiometricPrompt
 *   via SecureVaultPlugin. The raw VEK is sealed inside Android Keystore hardware-backed
 *   AES-256-GCM encryption and NEVER touches localStorage or plaintext files.
 * - On Web Browser: uses WebAuthn (Touch ID / Face ID / Windows Hello).
 */

import {
  isNativePlatform,
  checkNativeBiometrics,
  hasNativeKeystoreSecret,
  sealBiometricSecret,
  unsealBiometricSecret,
  deleteNativeSecret
} from '../storage/secureKeyStore';

function getBioAlias(userId) {
  return `mydiary_vek_${String(userId || 'local').replace(/[^a-zA-Z0-9_-]/g, '_')}`;
}

export async function isBiometricsAvailable() {
  if (isNativePlatform()) {
    const res = await checkNativeBiometrics();
    return Boolean(res?.available);
  }
  if (typeof window === 'undefined') return false;
  if (!window.PublicKeyCredential) return false;
  try {
    if (typeof PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function') {
      return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    }
  } catch (e) {
    console.warn('Biometrics check error:', e);
  }
  return false;
}

export function hasRegisteredBiometrics(userId) {
  if (!userId) return false;
  try {
    if (isNativePlatform()) {
      // Synchronous flag only indicates preference; actual secret lives inside Android Keystore
      return localStorage.getItem(`mydiary_native_bio_${userId}`) === 'true';
    }
    return !!localStorage.getItem(`mydiary_bio_key_${userId}`);
  } catch {
    return false;
  }
}

export async function hasRegisteredBiometricsAsync(userId) {
  if (!userId) return false;
  if (isNativePlatform()) {
    const exists = await hasNativeKeystoreSecret(getBioAlias(userId));
    try {
      if (exists) {
        localStorage.setItem(`mydiary_native_bio_${userId}`, 'true');
      } else {
        localStorage.removeItem(`mydiary_native_bio_${userId}`);
      }
    } catch {
      // ignore
    }
    return exists;
  }
  return hasRegisteredBiometrics(userId);
}

export function removeBiometrics(userId) {
  if (!userId) return;
  if (isNativePlatform()) {
    deleteNativeSecret(getBioAlias(userId)).catch(() => {});
  }
  try {
    localStorage.removeItem(`mydiary_native_bio_${userId}`);
    localStorage.removeItem(`mydiary_bio_key_${userId}`);
    localStorage.removeItem(`mydiary_bio_cred_${userId}`);
  } catch {
    // ignore
  }
}

/**
 * Registers biometric credential / Android Keystore sealed VEK
 */
export async function registerBiometrics(userId, rawMasterKeyBase64) {
  if (!userId || !rawMasterKeyBase64) {
    throw new Error('User ID and master key are required.');
  }

  const available = await isBiometricsAvailable();
  if (!available) {
    throw new Error('Biometric authentication is not supported or enrolled on this device.');
  }

  // Android Native: seal inside hardware-backed Android Keystore gated by BiometricPrompt
  if (isNativePlatform()) {
    await sealBiometricSecret(
      getBioAlias(userId),
      rawMasterKeyBase64,
      'Enable Fingerprint / Biometric Unlock'
    );
    try {
      localStorage.setItem(`mydiary_native_bio_${userId}`, 'true');
    } catch {
      // ignore
    }
    return true;
  }

  // WebAuthn Browser Fallback
  const challenge = new Uint8Array(32);
  window.crypto.getRandomValues(challenge);
  const userIdBytes = new TextEncoder().encode(String(userId));

  const createOptions = {
    publicKey: {
      challenge,
      rp: {
        name: 'MyDiary Private Journal',
        id: window.location.hostname
      },
      user: {
        id: userIdBytes,
        name: `user-${userId}`,
        displayName: 'MyDiary Keeper'
      },
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 },
        { type: 'public-key', alg: -257 }
      ],
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        userVerification: 'required',
        requireResidentKey: false
      },
      timeout: 60000,
      attestation: 'none'
    }
  };

  const credential = await navigator.credentials.create(createOptions);
  if (!credential) {
    throw new Error('Biometric setup was cancelled.');
  }

  const credIdBase64 = btoa(String.fromCharCode(...new Uint8Array(credential.rawId)));
  const salt = window.crypto.getRandomValues(new Uint8Array(16));
  const enc = new TextEncoder();
  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    enc.encode(credIdBase64),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  const wrappingKey = await window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: 100000,
      hash: 'SHA-256'
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );

  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const encryptedKey = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    wrappingKey,
    enc.encode(rawMasterKeyBase64)
  );

  const bioRecord = {
    credId: credIdBase64,
    salt: Array.from(salt),
    iv: Array.from(iv),
    encrypted: Array.from(new Uint8Array(encryptedKey))
  };

  localStorage.setItem(`mydiary_bio_key_${userId}`, JSON.stringify(bioRecord));
  return true;
}

/**
 * Prompts user for biometric verification and returns unwrapped master key (Base64)
 */
export async function unlockWithBiometrics(userId) {
  if (!userId) throw new Error('User not identified.');

  if (isNativePlatform()) {
    return await unsealBiometricSecret(getBioAlias(userId), 'Unlock MyDiary');
  }

  const stored = localStorage.getItem(`mydiary_bio_key_${userId}`);
  if (!stored) {
    throw new Error('No biometric credential found on this device.');
  }

  const bioRecord = JSON.parse(stored);
  const credIdBytes = Uint8Array.from(atob(bioRecord.credId), c => c.charCodeAt(0));

  const challenge = new Uint8Array(32);
  window.crypto.getRandomValues(challenge);

  const getOptions = {
    publicKey: {
      challenge,
      allowCredentials: [
        {
          id: credIdBytes,
          type: 'public-key'
        }
      ],
      userVerification: 'required',
      timeout: 60000
    }
  };

  const assertion = await navigator.credentials.get(getOptions);
  if (!assertion) {
    throw new Error('Biometric verification cancelled.');
  }

  const enc = new TextEncoder();
  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    enc.encode(bioRecord.credId),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  const wrappingKey = await window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: new Uint8Array(bioRecord.salt),
      iterations: 100000,
      hash: 'SHA-256'
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );

  const decryptedBytes = await window.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: new Uint8Array(bioRecord.iv) },
    wrappingKey,
    new Uint8Array(bioRecord.encrypted)
  );

  return new TextDecoder().decode(decryptedBytes);
}
