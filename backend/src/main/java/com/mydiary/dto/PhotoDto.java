package com.mydiary.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.time.Instant;

public class PhotoDto {
    private Long id;
    private String originalFilename;
    private String mimeType;
    private Long fileSize;
    private String caption;

    // Encrypted fields
    private String nonce;
    private String encryptedMetadata;
    private Integer encryptionVersion;

    private String attachmentType = "photo";
    private Integer displayOrder = 0;

    @JsonProperty("isEncrypted")
    private boolean isEncrypted;

    private Instant createdAt;
    private String url;

    public PhotoDto() {}

    public PhotoDto(Long id, String originalFilename, String mimeType, Long fileSize, String caption, Instant createdAt, String url) {
        this(id, originalFilename, mimeType, fileSize, caption, createdAt, url, "photo", 0);
    }

    public PhotoDto(Long id, String originalFilename, String mimeType, Long fileSize, String caption, Instant createdAt, String url, String attachmentType, Integer displayOrder) {
        this.id = id;
        this.originalFilename = originalFilename;
        this.mimeType = mimeType;
        this.fileSize = fileSize;
        this.caption = caption;
        this.createdAt = createdAt;
        this.url = url;
        this.isEncrypted = false;
        this.attachmentType = attachmentType != null ? attachmentType : "photo";
        this.displayOrder = displayOrder != null ? displayOrder : 0;
    }

    public PhotoDto(Long id, Long fileSize, String nonce, String encryptedMetadata, Integer encryptionVersion, Instant createdAt, String url) {
        this(id, fileSize, nonce, encryptedMetadata, encryptionVersion, createdAt, url, "photo", 0);
    }

    public PhotoDto(Long id, Long fileSize, String nonce, String encryptedMetadata, Integer encryptionVersion, Instant createdAt, String url, String attachmentType, Integer displayOrder) {
        this.id = id;
        this.fileSize = fileSize;
        this.nonce = nonce;
        this.encryptedMetadata = encryptedMetadata;
        this.encryptionVersion = encryptionVersion != null ? encryptionVersion : 1;
        this.createdAt = createdAt;
        this.url = url;
        this.isEncrypted = true;
        this.originalFilename = "encrypted.bin";
        this.mimeType = "application/octet-stream";
        this.caption = "";
        this.attachmentType = attachmentType != null ? attachmentType : "photo";
        this.displayOrder = displayOrder != null ? displayOrder : 0;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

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

    public boolean isEncrypted() { return isEncrypted; }
    public void setEncrypted(boolean encrypted) { isEncrypted = encrypted; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    public String getAttachmentType() { return attachmentType != null ? attachmentType : "photo"; }
    public void setAttachmentType(String attachmentType) { this.attachmentType = attachmentType; }

    public Integer getDisplayOrder() { return displayOrder != null ? displayOrder : 0; }
    public void setDisplayOrder(Integer displayOrder) { this.displayOrder = displayOrder; }

    public String getUrl() { return url; }
    public void setUrl(String url) { this.url = url; }
}
