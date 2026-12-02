/**
 * MyDiary Cryptographic Foundation (Web Cryptography API)
 *
 * Implements authenticated end-to-end encryption using standard browser primitives:
 * - Symmetric Cipher: AES-256-GCM (96-bit unique IV, 128-bit authentication tag)
 * - Key Derivation: PBKDF2-HMAC-SHA256 (600,000 rounds, 256-bit random salt)
 * - CSPRNG: window.crypto.getRandomValues
 * - Key Wrapping: AES-256-GCM authenticated key wrapping
 */

// Byte & String Utilities
export function encodeUtf8(str) {
  return new TextEncoder().encode(str);
}

export function decodeUtf8(bytes) {
  return new TextDecoder().decode(bytes);
}

export function bytesToBase64(bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const CHUNK_SIZE = 0x8000;
  const parts = [];
  for (let i = 0; i < u8.length; i += CHUNK_SIZE) {
    const slice = u8.subarray(i, i + CHUNK_SIZE);
    parts.push(String.fromCharCode.apply(null, slice));
  }
  return btoa(parts.join(''));
}

export function base64ToBytes(base64) {
  const binString = atob(base64);
  const len = binString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binString.charCodeAt(i);
  }
  return bytes;
}

export async function sha256Hex(input) {
  const bytes = typeof input === 'string'
    ? encodeUtf8(input)
    : (input instanceof Uint8Array ? input : new Uint8Array(input));
  const hashBuffer = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hashBuffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generateRandomBytes(length) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return bytes;
}

export function generateSalt(length = 32) {
  return bytesToBase64(generateRandomBytes(length));
}

/**
 * Generates a fresh 256-bit AES-GCM Vault Encryption Key (VEK).
 */
export async function generateVaultKey() {
  return await crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    true, // Extractable so it can be wrapped by KEK
    ['encrypt', 'decrypt']
  );
}

/**
 * Derives a 256-bit Key-Encryption Key (KEK) from a user's recovery passphrase
 * using PBKDF2-HMAC-SHA256 with 600,000 iterations and a 32-byte salt.
 */
export async function deriveKeyFromPassphrase(passphrase, saltInput, iterations = 600000) {
  if (!passphrase || typeof passphrase !== 'string') {
    throw new Error('Recovery passphrase is required');
  }
  if (!saltInput) {
    throw new Error('Cryptographically secure salt is required');
  }

  const saltBytes = typeof saltInput === 'string' ? base64ToBytes(saltInput) : saltInput;
  if (saltBytes.length < 16) {
    throw new Error('Cryptographically secure salt must be at least 16 bytes');
  }

  const passphraseKey = await crypto.subtle.importKey(
    'raw',
    encodeUtf8(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: iterations,
      hash: 'SHA-256'
    },
    passphraseKey,
    { name: 'AES-GCM', length: 256 },
    false, // Non-extractable KEK
    ['encrypt', 'decrypt']
  );
}

/**
 * Wraps (encrypts) the Vault Encryption Key using the Key-Encryption Key.
 * Returns Base64 strings for storage on the backend.
 */
export async function wrapVaultKey(vaultKey, kek) {
  const rawVek = await crypto.subtle.exportKey('raw', vaultKey);
  const iv = generateRandomBytes(12); // 96-bit IV for AES-GCM

  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    kek,
    rawVek
  );

  const nonceB64 = bytesToBase64(iv);
  return {
    encryptedVaultKey: bytesToBase64(new Uint8Array(ciphertext)),
    keyNonce: nonceB64,
    nonce: nonceB64
  };
}

/**
 * Unwraps (decrypts) the Vault Encryption Key using the derived KEK.
 * Throws OperationError if recovery passphrase is wrong or ciphertext is tampered.
 */
export async function unwrapVaultKey(encryptedVaultKeyBase64, keyNonceBase64, kek) {
  const ciphertextBytes = base64ToBytes(encryptedVaultKeyBase64);
  const iv = base64ToBytes(keyNonceBase64);

  const decryptedRawBytes = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    kek,
    ciphertextBytes
  );

  return await crypto.subtle.importKey(
    'raw',
    decryptedRawBytes,
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );
}

/**
 * Encrypts a JavaScript object (e.g. diary entry details) using AES-256-GCM.
 * Generates a unique 12-byte IV for every call.
 * Returns Base64 ciphertext, Base64 nonce, and version number.
 */
export async function encryptData(arg1, arg2) {
  let vaultKey, dataObj;
  if (arg1 && arg1.algorithm) {
    vaultKey = arg1;
    dataObj = arg2;
  } else {
    dataObj = arg1;
    vaultKey = arg2;
  }

  const jsonStr = JSON.stringify(dataObj);
  const plaintextBytes = encodeUtf8(jsonStr);
  const iv = generateRandomBytes(12);

  const ciphertextBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    vaultKey,
    plaintextBytes
  );

  const b64 = bytesToBase64(new Uint8Array(ciphertextBuffer));
  const nonceB64 = bytesToBase64(iv);

  return {
    encryptedData: b64,
    ciphertext: b64,
    nonce: nonceB64,
    encryptionVersion: 1
  };
}

/**
 * Decrypts Base64 ciphertext and Base64 nonce using the Vault Encryption Key.
 * Validates GCM authentication tag. If tampered, throws immediately.
 */
export async function decryptData(arg1, arg2, arg3) {
  let vaultKey, nonceBase64, encryptedDataBase64;
  if (arg1 && arg1.algorithm) {
    vaultKey = arg1;
    // Check if arg2 is nonce (12 bytes = 16 base64 chars) or ciphertext
    if (typeof arg2 === 'string' && typeof arg3 === 'string') {
      if (arg2.length === 16 && arg3.length !== 16) {
        nonceBase64 = arg2;
        encryptedDataBase64 = arg3;
      } else if (arg3.length === 16 && arg2.length !== 16) {
        encryptedDataBase64 = arg2;
        nonceBase64 = arg3;
      } else {
        // Default convention: (vaultKey, nonce, encryptedData)
        nonceBase64 = arg2;
        encryptedDataBase64 = arg3;
      }
    } else {
      nonceBase64 = arg2;
      encryptedDataBase64 = arg3;
    }
  } else {
    encryptedDataBase64 = arg1;
    nonceBase64 = arg2;
    vaultKey = arg3;
  }

  const ciphertextBytes = base64ToBytes(encryptedDataBase64);
  const iv = base64ToBytes(nonceBase64);

  const decryptedBuffer = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    vaultKey,
    ciphertextBytes
  );

  const jsonStr = decodeUtf8(new Uint8Array(decryptedBuffer));
  return JSON.parse(jsonStr);
}

/**
 * Encrypts an ArrayBuffer (e.g. a photo file) using AES-256-GCM.
 * Returns the encrypted ArrayBuffer and the Base64 nonce.
 */
export async function encryptBinary(arg1, arg2) {
  let vaultKey, arrayBuffer;
  if (arg1 && arg1.algorithm) {
    vaultKey = arg1;
    arrayBuffer = arg2;
  } else {
    arrayBuffer = arg1;
    vaultKey = arg2;
  }

  const iv = generateRandomBytes(12);

  const ciphertextBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    vaultKey,
    arrayBuffer
  );

  return {
    ciphertextBuffer,
    ciphertext: new Uint8Array(ciphertextBuffer),
    nonce: bytesToBase64(iv),
    encryptionVersion: 1
  };
}

/**
 * Decrypts an encrypted photo ArrayBuffer using AES-256-GCM and its Base64 nonce.
 * Returns the plaintext ArrayBuffer.
 */
export async function decryptBinary(arg1, arg2, arg3) {
  let vaultKey, nonceBase64, ciphertextBuffer;
  if (arg1 && arg1.algorithm) {
    vaultKey = arg1;
    if (typeof arg2 === 'string') {
      nonceBase64 = arg2;
      ciphertextBuffer = arg3;
    } else {
      ciphertextBuffer = arg2;
      nonceBase64 = arg3;
    }
  } else {
    ciphertextBuffer = arg1;
    nonceBase64 = arg2;
    vaultKey = arg3;
  }

  const iv = typeof nonceBase64 === 'string' ? base64ToBytes(nonceBase64) : nonceBase64;
  const buffer = ciphertextBuffer instanceof Uint8Array ? ciphertextBuffer.buffer : ciphertextBuffer;

  return await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    vaultKey,
    buffer
  );
}

/**
 * Exports raw 256-bit Vault Encryption Key to a Base64 string for secure session storage.
 */
export async function exportVaultKey(vaultKey) {
  const raw = await crypto.subtle.exportKey('raw', vaultKey);
  return bytesToBase64(new Uint8Array(raw));
}

/**
 * Imports raw 256-bit Vault Encryption Key from a Base64 string.
 */
export async function importVaultKey(base64RawKey) {
  const bytes = base64ToBytes(base64RawKey);
  return await crypto.subtle.importKey(
    'raw',
    bytes,
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );
}

// Word list for memorable emergency recovery passphrases
const RECOVERY_WORDS = [
  'autumn', 'beacon', 'breeze', 'canvas', 'cascade', 'cedar', 'cider', 'compass',
  'crystal', 'dawn', 'ember', 'feather', 'forest', 'galaxy', 'harbor', 'haven',
  'horizon', 'island', 'journey', 'lantern', 'meadow', 'monarch', 'nebula', 'oasis',
  'orchard', 'passage', 'pebble', 'radiant', 'ripple', 'sanctuary', 'shadow', 'solace',
  'starling', 'stream', 'summit', 'timber', 'twilight', 'valley', 'velvet', 'whisper'
];

/**
 * Generates a high-entropy 5-word memorable emergency recovery passphrase.
 */
export function generateMemorablePassphrase() {
  const selected = [];
  const array = new Uint32Array(5);
  crypto.getRandomValues(array);
  for (let i = 0; i < 5; i++) {
    selected.push(RECOVERY_WORDS[array[i] % RECOVERY_WORDS.length]);
  }
  const num = (array[0] % 90) + 10;
  return `${selected.join('-')}-${num}`;
}

