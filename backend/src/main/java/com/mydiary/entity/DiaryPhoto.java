package com.mydiary.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "diary_photos")
public class DiaryPhoto {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "entry_id", nullable = false)
    private DiaryEntry entry;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "storage_key", nullable = false)
    private String storageKey;

    @Column(name = "original_filename")
    private String originalFilename;

    @Column(name = "mime_type")
    private String mimeType;

    @Column(name = "file_size", nullable = false)
    private Long fileSize;

    @Column(length = 1000)
    private String caption;

    // Encrypted photo metadata & IV
    @Column(length = 64)
    private String nonce; // Base64 12-byte IV for the encrypted binary

    @Column(name = "encrypted_metadata", columnDefinition = "TEXT")
    private String encryptedMetadata; // Base64 encrypted JSON { originalFilename, mimeType, caption }

    @Column(name = "encryption_version")
    private Integer encryptionVersion = 1;

    @Column(name = "attachment_type", length = 50)
    private String attachmentType = "photo"; // photo, audio, drawing, diagram

    @Column(name = "display_order")
    private Integer displayOrder = 0;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    public DiaryPhoto() {}

    public DiaryPhoto(DiaryEntry entry, User user, String storageKey, String originalFilename, String mimeType, Long fileSize, String caption) {
        this.entry = entry;
        this.user = user;
        this.storageKey = storageKey;
        this.originalFilename = originalFilename;
        this.mimeType = mimeType;
        this.fileSize = fileSize;
        this.caption = caption;
        this.createdAt = Instant.now();
    }

    public DiaryPhoto(DiaryEntry entry, User user, String storageKey, Long fileSize, String nonce, String encryptedMetadata, Integer encryptionVersion) {
        this.entry = entry;
        this.user = user;
        this.storageKey = storageKey;
        this.fileSize = fileSize;
        this.nonce = nonce;
        this.encryptedMetadata = encryptedMetadata;
        this.encryptionVersion = encryptionVersion != null ? encryptionVersion : 1;
        this.originalFilename = "encrypted.bin";
        this.mimeType = "application/octet-stream";
        this.caption = "";
        this.createdAt = Instant.now();
    }

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public DiaryEntry getEntry() { return entry; }
    public void setEntry(DiaryEntry entry) { this.entry = entry; }

    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }

    public String getStorageKey() { return storageKey; }
    public void setStorageKey(String storageKey) { this.storageKey = storageKey; }

    public String getOriginalFilename() { return originalFilename; }
    public void setOriginalFilename(String originalFilename) { this.originalFilename = originalFilename; }

    public String getMimeType() { return mimeType; }
    public void setMimeType(String mimeType) { this.mimeType = mimeType; }

    public Long getFileSize() { return fileSize; }
    public void setFileSize(Long fileSize) { this.fileSize = fileSize; }

    public String getCaption() { return caption; }
    public void setCaption(String caption) { this.caption = caption; }

    public String getNonce() { return nonce; }
    public void setNonce(String nonce) { this.nonce = nonce; }

    public String getEncryptedMetadata() { return encryptedMetadata; }
    public void setEncryptedMetadata(String encryptedMetadata) { this.encryptedMetadata = encryptedMetadata; }

    public Integer getEncryptionVersion() { return encryptionVersion; }
    public void setEncryptionVersion(Integer encryptionVersion) { this.encryptionVersion = encryptionVersion; }

    public boolean isEncrypted() { return nonce != null && !nonce.isEmpty(); }

    public String getAttachmentType() { return attachmentType != null ? attachmentType : "photo"; }
    public void setAttachmentType(String attachmentType) { this.attachmentType = attachmentType; }

    public Integer getDisplayOrder() { return displayOrder != null ? displayOrder : 0; }
    public void setDisplayOrder(Integer displayOrder) { this.displayOrder = displayOrder; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
