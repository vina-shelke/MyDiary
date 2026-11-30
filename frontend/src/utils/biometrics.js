/**
 * Biometric Quick-Unlock (WebAuthn / Touch ID / Face ID / Windows Hello)
 * Allows zero-knowledge quick unlock using platform authenticators.
 */

export async function isBiometricsAvailable() {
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
    return !!localStorage.getItem(`mydiary_bio_key_${userId}`);
  } catch (e) {
    return false;
  }
}

export function removeBiometrics(userId) {
  if (!userId) return;
  try {
    localStorage.removeItem(`mydiary_bio_key_${userId}`);
    localStorage.removeItem(`mydiary_bio_cred_${userId}`);
  } catch (e) {
    // ignore
  }
}

/**
 * Registers WebAuthn credential and stores client-side protected key
 */
export async function registerBiometrics(userId, rawMasterKeyHex) {
  if (!userId || !rawMasterKeyHex) {
    throw new Error('User ID and master key are required.');
  }

  const available = await isBiometricsAvailable();
  if (!available) {
    throw new Error('Biometric authentication is not supported on this device.');
  }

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
        { type: 'public-key', alg: -7 }, // ES256
        { type: 'public-key', alg: -257 } // RS256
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

  // Derive a wrapping key using the credential ID & challenge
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
    enc.encode(rawMasterKeyHex)
  );

  // Store wrapped record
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
 * Prompts user for biometric verification and unpacks master key
 */
export async function unlockWithBiometrics(userId) {
  if (!userId) throw new Error('User not identified.');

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

  // Decrypt master key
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
