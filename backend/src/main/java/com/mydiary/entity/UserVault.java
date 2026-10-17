package com.mydiary.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "user_vaults", indexes = {
    @Index(name = "idx_user_vault_user", columnList = "user_id")
})
public class UserVault {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(name = "encrypted_vault_key", columnDefinition = "TEXT", nullable = false)
    private String encryptedVaultKey;

    @Column(name = "key_nonce", length = 64, nullable = false)
    private String keyNonce;

    @Column(name = "kdf_salt", length = 64, nullable = false)
    private String kdfSalt;

    @Column(name = "kdf_algorithm", length = 32, nullable = false)
    private String kdfAlgorithm = "PBKDF2-SHA256";

    @Column(name = "kdf_iterations", nullable = false)
    private Integer kdfIterations = 600000;

    @Column(name = "vault_version", nullable = false)
    private Integer vaultVersion = 1;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public UserVault() {}

    public UserVault(User user, String encryptedVaultKey, String keyNonce, String kdfSalt, String kdfAlgorithm, Integer kdfIterations, Integer vaultVersion) {
        this.user = user;
        this.encryptedVaultKey = encryptedVaultKey;
        this.keyNonce = keyNonce;
        this.kdfSalt = kdfSalt;
        this.kdfAlgorithm = kdfAlgorithm != null ? kdfAlgorithm : "PBKDF2-SHA256";
        this.kdfIterations = kdfIterations != null ? kdfIterations : 600000;
        this.vaultVersion = vaultVersion != null ? vaultVersion : 1;
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) createdAt = Instant.now();
        if (updatedAt == null) updatedAt = Instant.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }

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

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
