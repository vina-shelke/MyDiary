package com.mydiary.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;

import androidx.annotation.NonNull;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import androidx.fragment.app.FragmentActivity;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.concurrent.Executor;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/**
 * Hardware-backed Android Keystore + BiometricPrompt Capacitor plugin.
 * Seals the 256-bit Vault Encryption Key using AES-256-GCM keys generated
 * inside AndroidKeyStore so raw encryption keys never touch ordinary storage.
 */
@CapacitorPlugin(name = "SecureVault")
public class SecureVaultPlugin extends Plugin {

    private static final String ANDROID_KEYSTORE = "AndroidKeyStore";
    private static final String PREFS_NAME = "mydiary_keystore_vault";
    private static final String TRANSFORMATION = "AES/GCM/NoPadding";
    private static final int GCM_TAG_BITS = 128;

    private SharedPreferences getPrefs() {
        return getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
    }

    private SecretKey getOrCreateKey(String keystoreAlias, boolean requireBiometric) throws Exception {
        KeyStore keyStore = KeyStore.getInstance(ANDROID_KEYSTORE);
        keyStore.load(null);

        if (keyStore.containsAlias(keystoreAlias)) {
            KeyStore.Entry entry = keyStore.getEntry(keystoreAlias, null);
            if (entry instanceof KeyStore.SecretKeyEntry) {
                return ((KeyStore.SecretKeyEntry) entry).getSecretKey();
            }
        }

        KeyGenerator keyGenerator = KeyGenerator.getInstance(
                KeyProperties.KEY_ALGORITHM_AES,
                ANDROID_KEYSTORE
        );

        KeyGenParameterSpec.Builder builder = new KeyGenParameterSpec.Builder(
                keystoreAlias,
                KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT
        )
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .setRandomizedEncryptionRequired(true);

        if (requireBiometric) {
            builder.setUserAuthenticationRequired(true);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                builder.setUserAuthenticationParameters(0, KeyProperties.AUTH_BIOMETRIC_STRONG);
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                builder.setInvalidatedByBiometricEnrollment(true);
            }
        }

        keyGenerator.init(builder.build());
        return keyGenerator.generateKey();
    }

    @PluginMethod
    public void isBiometricAvailable(PluginCall call) {
        BiometricManager manager = BiometricManager.from(getContext());
        int status = manager.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_STRONG);
        JSObject ret = new JSObject();
        ret.put("available", status == BiometricManager.BIOMETRIC_SUCCESS);
        ret.put("status", status);
        ret.put("biometryType", "biometric");
        call.resolve(ret);
    }

    @PluginMethod
    public void hasSecret(PluginCall call) {
        String alias = call.getString("alias");
        JSObject ret = new JSObject();
        if (alias == null || alias.isEmpty()) {
            ret.put("exists", false);
            call.resolve(ret);
            return;
        }
        boolean exists = getPrefs().contains(alias + "_ct") && getPrefs().contains(alias + "_iv");
        ret.put("exists", exists);
        call.resolve(ret);
    }

    @PluginMethod
    public void sealWithBiometrics(PluginCall call) {
        String alias = call.getString("alias");
        String secret = call.getString("secret");
        String title = call.getString("title", "Protect Your Diary");
        String subtitle = call.getString("subtitle", "Authenticate to enable biometric unlock");

        if (alias == null || alias.isEmpty() || secret == null || secret.isEmpty()) {
            call.reject("Alias and secret are required.");
            return;
        }

        FragmentActivity activity = getActivity();
        if (activity == null) {
            call.reject("Activity unavailable.");
            return;
        }

        activity.runOnUiThread(() -> {
            try {
                String keystoreAlias = "bio_" + alias;
                // Recreate key cleanly on enrollment
                KeyStore keyStore = KeyStore.getInstance(ANDROID_KEYSTORE);
                keyStore.load(null);
                if (keyStore.containsAlias(keystoreAlias)) {
                    keyStore.deleteEntry(keystoreAlias);
                }
                SecretKey key = getOrCreateKey(keystoreAlias, true);

                Cipher cipher = Cipher.getInstance(TRANSFORMATION);
                cipher.init(Cipher.ENCRYPT_MODE, key);

                Executor executor = ContextCompat.getMainExecutor(getContext());
                BiometricPrompt prompt = new BiometricPrompt(activity, executor, new BiometricPrompt.AuthenticationCallback() {
                    @Override
                    public void onAuthenticationSucceeded(@NonNull BiometricPrompt.AuthenticationResult result) {
                        try {
                            Cipher authCipher = result.getCryptoObject() != null ? result.getCryptoObject().getCipher() : cipher;
                            byte[] encrypted = authCipher.doFinal(secret.getBytes(StandardCharsets.UTF_8));
                            byte[] iv = authCipher.getIV();

                            getPrefs().edit()
                                    .putString(alias + "_ct", Base64.encodeToString(encrypted, Base64.NO_WRAP))
                                    .putString(alias + "_iv", Base64.encodeToString(iv, Base64.NO_WRAP))
                                    .apply();

                            JSObject ret = new JSObject();
                            ret.put("sealed", true);
                            call.resolve(ret);
                        } catch (Exception ex) {
                            call.reject("Failed to seal secret in Android Keystore: " + ex.getMessage());
                        }
                    }

                    @Override
                    public void onAuthenticationError(int errorCode, @NonNull CharSequence errString) {
                        call.reject(errString.toString());
                    }

                    @Override
                    public void onAuthenticationFailed() {
                        // BiometricPrompt stays open for retry
                    }
                });

                BiometricPrompt.PromptInfo promptInfo = new BiometricPrompt.PromptInfo.Builder()
                        .setTitle(title)
                        .setSubtitle(subtitle)
                        .setNegativeButtonText("Cancel")
                        .setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_STRONG)
                        .build();

                prompt.authenticate(promptInfo, new BiometricPrompt.CryptoObject(cipher));
            } catch (Exception e) {
                call.reject("Biometric Keystore error: " + e.getMessage());
            }
        });
    }

    @PluginMethod
    public void unsealWithBiometrics(PluginCall call) {
        String alias = call.getString("alias");
        String title = call.getString("title", "Unlock MyDiary");
        String subtitle = call.getString("subtitle", "Verify your identity to open your encrypted journal");

        if (alias == null || alias.isEmpty()) {
            call.reject("Alias is required.");
            return;
        }

        String ctB64 = getPrefs().getString(alias + "_ct", null);
        String ivB64 = getPrefs().getString(alias + "_iv", null);
        if (ctB64 == null || ivB64 == null) {
            call.reject("No biometric key sealed for this account.");
            return;
        }

        FragmentActivity activity = getActivity();
        if (activity == null) {
            call.reject("Activity unavailable.");
            return;
        }

        activity.runOnUiThread(() -> {
            try {
                String keystoreAlias = "bio_" + alias;
                SecretKey key = getOrCreateKey(keystoreAlias, true);
                byte[] iv = Base64.decode(ivB64, Base64.NO_WRAP);
                byte[] ciphertext = Base64.decode(ctB64, Base64.NO_WRAP);

                Cipher cipher = Cipher.getInstance(TRANSFORMATION);
                cipher.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(GCM_TAG_BITS, iv));

                Executor executor = ContextCompat.getMainExecutor(getContext());
                BiometricPrompt prompt = new BiometricPrompt(activity, executor, new BiometricPrompt.AuthenticationCallback() {
                    @Override
                    public void onAuthenticationSucceeded(@NonNull BiometricPrompt.AuthenticationResult result) {
                        try {
                            Cipher authCipher = result.getCryptoObject() != null ? result.getCryptoObject().getCipher() : cipher;
                            byte[] decrypted = authCipher.doFinal(ciphertext);
                            JSObject ret = new JSObject();
                            ret.put("secret", new String(decrypted, StandardCharsets.UTF_8));
                            call.resolve(ret);
                        } catch (Exception ex) {
                            call.reject("Failed to decrypt key from Android Keystore: " + ex.getMessage());
                        }
                    }

                    @Override
                    public void onAuthenticationError(int errorCode, @NonNull CharSequence errString) {
                        call.reject(errString.toString());
                    }

                    @Override
                    public void onAuthenticationFailed() {
                        // Allow user retry
                    }
                });

                BiometricPrompt.PromptInfo promptInfo = new BiometricPrompt.PromptInfo.Builder()
                        .setTitle(title)
                        .setSubtitle(subtitle)
                        .setNegativeButtonText("Use Passphrase / PIN")
                        .setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_STRONG)
                        .build();

                prompt.authenticate(promptInfo, new BiometricPrompt.CryptoObject(cipher));
            } catch (Exception e) {
                call.reject("Biometric unlock error (re-enable biometrics in Settings if device biometrics changed): " + e.getMessage());
            }
        });
    }

    @PluginMethod
    public void sealDeviceSecret(PluginCall call) {
        String alias = call.getString("alias");
        String secret = call.getString("secret");
        if (alias == null || secret == null) {
            call.reject("Alias and secret are required.");
            return;
        }
        try {
            SecretKey key = getOrCreateKey("dev_" + alias, false);
            Cipher cipher = Cipher.getInstance(TRANSFORMATION);
            cipher.init(Cipher.ENCRYPT_MODE, key);
            byte[] encrypted = cipher.doFinal(secret.getBytes(StandardCharsets.UTF_8));
            byte[] iv = cipher.getIV();

            getPrefs().edit()
                    .putString("dev_" + alias + "_ct", Base64.encodeToString(encrypted, Base64.NO_WRAP))
                    .putString("dev_" + alias + "_iv", Base64.encodeToString(iv, Base64.NO_WRAP))
                    .apply();

            JSObject ret = new JSObject();
            ret.put("sealed", true);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Device Keystore seal error: " + e.getMessage());
        }
    }

    @PluginMethod
    public void unsealDeviceSecret(PluginCall call) {
        String alias = call.getString("alias");
        if (alias == null) {
            call.reject("Alias is required.");
            return;
        }
        String ctB64 = getPrefs().getString("dev_" + alias + "_ct", null);
        String ivB64 = getPrefs().getString("dev_" + alias + "_iv", null);
        if (ctB64 == null || ivB64 == null) {
            JSObject ret = new JSObject();
            ret.put("secret", (Object) null);
            call.resolve(ret);
            return;
        }
        try {
            SecretKey key = getOrCreateKey("dev_" + alias, false);
            Cipher cipher = Cipher.getInstance(TRANSFORMATION);
            cipher.init(
                    Cipher.DECRYPT_MODE,
                    key,
                    new GCMParameterSpec(GCM_TAG_BITS, Base64.decode(ivB64, Base64.NO_WRAP))
            );
            byte[] decrypted = cipher.doFinal(Base64.decode(ctB64, Base64.NO_WRAP));
            JSObject ret = new JSObject();
            ret.put("secret", new String(decrypted, StandardCharsets.UTF_8));
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Device Keystore unseal error: " + e.getMessage());
        }
    }

    @PluginMethod
    public void deleteSecret(PluginCall call) {
        String alias = call.getString("alias");
        if (alias != null) {
            getPrefs().edit()
                    .remove(alias + "_ct")
                    .remove(alias + "_iv")
                    .remove("dev_" + alias + "_ct")
                    .remove("dev_" + alias + "_iv")
                    .apply();
            try {
                KeyStore keyStore = KeyStore.getInstance(ANDROID_KEYSTORE);
                keyStore.load(null);
                keyStore.deleteEntry("bio_" + alias);
                keyStore.deleteEntry("dev_" + alias);
            } catch (Exception ignored) {
            }
        }
        call.resolve();
    }
}
