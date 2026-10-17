package com.mydiary.dto;

import jakarta.validation.constraints.NotBlank;
import java.time.Instant;

public class VaultDto {

    public static class SetupRequest {
        @NotBlank(message = "Encrypted vault key is required")
        private String encryptedVaultKey;

        @NotBlank(message = "Key nonce is required")
        private String keyNonce;

        @NotBlank(message = "KDF salt is required")
        private String kdfSalt;

        private String kdfAlgorithm = "PBKDF2-SHA256";
        private Integer kdfIterations = 600000;
        private Integer vaultVersion = 1;

        public SetupRequest() {}

        public SetupRequest(String encryptedVaultKey, String keyNonce, String kdfSalt, String kdfAlgorithm, Integer kdfIterations, Integer vaultVersion) {
            this.encryptedVaultKey = encryptedVaultKey;
            this.keyNonce = keyNonce;
            this.kdfSalt = kdfSalt;
            if (kdfAlgorithm != null) this.kdfAlgorithm = kdfAlgorithm;
            if (kdfIterations != null) this.kdfIterations = kdfIterations;
            if (vaultVersion != null) this.vaultVersion = vaultVersion;
        }

        public String getEncryptedVaultKey() { return encryptedVaultKey; }
        public void setEncryptedVaultKey(String encryptedVaultKey) { this.encryptedVaultKey = encryptedVaultKey; }

        public String getKeyNonce() { return keyNonce; }
        public void setKeyNonce(String keyNonce) { this.keyNonce = keyNonce; }

        public String getKdfSalt() { return kdfSalt; }
        public void setKdfSalt(String kdfSalt) { this.kdfSalt = kdfSalt; }

        public String getKdfAlgorithm() { return kdfAlgorithm; }
        public void setKdfAlgorithm(String kdfAlgorithm) { this.kdfAlgorithm = kdfAlgorithm; }

        public Integer getKdfIterations() { return kdfIterations; }
        public void setKdfIterations(Integer kdfIterations) { this.kdfIterations = kdfIterations; }

        public Integer getVaultVersion() { return vaultVersion; }
        public void setVaultVersion(Integer vaultVersion) { this.vaultVersion = vaultVersion; }
    }

    public static class RewrapRequest {
        @NotBlank(message = "New encrypted vault key is required")
        private String encryptedVaultKey;

        @NotBlank(message = "New key nonce is required")
        private String keyNonce;

        @NotBlank(message = "New KDF salt is required")
        private String kdfSalt;

        private String kdfAlgorithm = "PBKDF2-SHA256";
        private Integer kdfIterations = 600000;
        private Integer vaultVersion = 1;

        public RewrapRequest() {}

        public String getEncryptedVaultKey() { return encryptedVaultKey; }
        public void setEncryptedVaultKey(String encryptedVaultKey) { this.encryptedVaultKey = encryptedVaultKey; }

        public String getKeyNonce() { return keyNonce; }
        public void setKeyNonce(String keyNonce) { this.keyNonce = keyNonce; }

        public String getKdfSalt() { return kdfSalt; }
        public void setKdfSalt(String kdfSalt) { this.kdfSalt = kdfSalt; }

        public String getKdfAlgorithm() { return kdfAlgorithm; }
        public void setKdfAlgorithm(String kdfAlgorithm) { this.kdfAlgorithm = kdfAlgorithm; }

        public Integer getKdfIterations() { return kdfIterations; }
        public void setKdfIterations(Integer kdfIterations) { this.kdfIterations = kdfIterations; }

        public Integer getVaultVersion() { return vaultVersion; }
        public void setVaultVersion(Integer vaultVersion) { this.vaultVersion = vaultVersion; }
    }

    public static class Response {
        private boolean hasVault;
        private String encryptedVaultKey;
        private String keyNonce;
        private String kdfSalt;
        private String kdfAlgorithm;
        private Integer kdfIterations;
        private Integer vaultVersion;
        private Instant updatedAt;

        public Response() {}

        public Response(boolean hasVault) {
            this.hasVault = hasVault;
        }

        public Response(boolean hasVault, String encryptedVaultKey, String keyNonce, String kdfSalt, String kdfAlgorithm, Integer kdfIterations, Integer vaultVersion, Instant updatedAt) {
            this.hasVault = hasVault;
            this.encryptedVaultKey = encryptedVaultKey;
            this.keyNonce = keyNonce;
            this.kdfSalt = kdfSalt;
            this.kdfAlgorithm = kdfAlgorithm;
            this.kdfIterations = kdfIterations;
            this.vaultVersion = vaultVersion;
            this.updatedAt = updatedAt;
        }

        public boolean isHasVault() { return hasVault; }
        public void setHasVault(boolean hasVault) { this.hasVault = hasVault; }

        public String getEncryptedVaultKey() { return encryptedVaultKey; }
        public void setEncryptedVaultKey(String encryptedVaultKey) { this.encryptedVaultKey = encryptedVaultKey; }

        public String getKeyNonce() { return keyNonce; }
        public void setKeyNonce(String keyNonce) { this.keyNonce = keyNonce; }

        public String getKdfSalt() { return kdfSalt; }
        public void setKdfSalt(String kdfSalt) { this.kdfSalt = kdfSalt; }

        public String getKdfAlgorithm() { return kdfAlgorithm; }
        public void setKdfAlgorithm(String kdfAlgorithm) { this.kdfAlgorithm = kdfAlgorithm; }

        public Integer getKdfIterations() { return kdfIterations; }
        public void setKdfIterations(Integer kdfIterations) { this.kdfIterations = kdfIterations; }

        public Integer getVaultVersion() { return vaultVersion; }
        public void setVaultVersion(Integer vaultVersion) { this.vaultVersion = vaultVersion; }

        public Instant getUpdatedAt() { return updatedAt; }
        public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
    }
}
