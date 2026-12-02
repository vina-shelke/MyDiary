/**
 * Secure Key Store Bridge
 *
 * Bridges to the native Android Keystore + BiometricPrompt plugin (`SecureVault`)
 * when running inside Capacitor on Android, and falls back to WebAuthn / Web Crypto
 * on standard browsers.
 *
 * Raw encryption keys (VEK) are NEVER written to plaintext storage or localStorage.
 * On Android, the VEK is encrypted with a hardware-backed Android Keystore AES-256-GCM key
 * gated by BiometricPrompt authentication.
 */

import { Capacitor, registerPlugin } from '@capacitor/core';

const SecureVault = registerPlugin('SecureVault');

export function isNativePlatform() {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export async function checkNativeBiometrics() {
  if (!isNativePlatform()) {
    return { available: false, reason: 'not-native' };
  }
  try {
    const res = await SecureVault.isBiometricAvailable();
    return {
      available: Boolean(res?.available),
      biometryType: res?.biometryType || 'biometric',
      reason: res?.reason || ''
    };
  } catch (err) {
    return { available: false, reason: err?.message || 'unavailable' };
  }
}

export async function hasNativeKeystoreSecret(alias) {
  if (!isNativePlatform()) return false;
  try {
    const res = await SecureVault.hasSecret({ alias });
    return Boolean(res?.exists);
  } catch {
    return false;
  }
}

/**
 * Seals a secret (e.g., Base64 VEK) inside Android Keystore with BiometricPrompt protection.
 */
export async function sealBiometricSecret(alias, secret, title = 'Enable Biometric Unlock') {
  if (!isNativePlatform()) {
    throw new Error('Native Android Keystore is only available on device.');
  }
  return await SecureVault.sealWithBiometrics({
    alias,
    secret,
    title,
    subtitle: 'Confirm your fingerprint or face to protect your diary key'
  });
}

/**
 * Prompts Android BiometricPrompt and decrypts the sealed secret from Android Keystore.
 */
export async function unsealBiometricSecret(alias, title = 'Unlock MyDiary') {
  if (!isNativePlatform()) {
    throw new Error('Native Android Keystore is only available on device.');
  }
  const res = await SecureVault.unsealWithBiometrics({
    alias,
    title,
    subtitle: 'Verify your identity to unlock your encrypted journal'
  });
  if (!res?.secret) {
    throw new Error('Could not retrieve key from Android Keystore.');
  }
  return res.secret;
}

export async function deleteNativeSecret(alias) {
  if (!isNativePlatform()) return;
  try {
    await SecureVault.deleteSecret({ alias });
  } catch {
    // Ignore cleanup errors
  }
}

/**
 * Seals a non-biometric secret using a hardware-backed Android Keystore key (for device-bound protection).
 */
export async function sealDeviceSecret(alias, secret) {
  if (!isNativePlatform()) return false;
  try {
    await SecureVault.sealDeviceSecret({ alias, secret });
    return true;
  } catch {
    return false;
  }
}

export async function unsealDeviceSecret(alias) {
  if (!isNativePlatform()) return null;
  try {
    const res = await SecureVault.unsealDeviceSecret({ alias });
    return res?.secret || null;
  } catch {
    return null;
  }
}
