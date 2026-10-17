package com.mydiary.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

public class EntryRequestDto {

    @NotNull(message = "Entry date is required")
    private LocalDate entryDate;

    // Plaintext fields (optional for E2EE entries)
    private String title;
    private String content;
    private String mood;

    // Encrypted fields
    private String encryptedData;
    private String nonce;
    private Integer encryptionVersion = 1;

    @JsonProperty("isFavorite")
    private boolean isFavorite = false;

    private List<String> tags = new ArrayList<>();

    public EntryRequestDto() {}

    public EntryRequestDto(LocalDate entryDate, String title, String content, String mood, boolean isFavorite, List<String> tags) {
        this.entryDate = entryDate;
        this.title = title;
        this.content = content;
        this.mood = mood;
        this.isFavorite = isFavorite;
        if (tags != null) this.tags = tags;
    }

    public EntryRequestDto(LocalDate entryDate, String encryptedData, String nonce, Integer encryptionVersion, boolean isFavorite) {
        this.entryDate = entryDate;
        this.encryptedData = encryptedData;
        this.nonce = nonce;
        this.encryptionVersion = encryptionVersion != null ? encryptionVersion : 1;
        this.isFavorite = isFavorite;
    }

    public LocalDate getEntryDate() { return entryDate; }
    public void setEntryDate(LocalDate entryDate) { this.entryDate = entryDate; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }

    public String getMood() { return mood; }
    public void setMood(String mood) { this.mood = mood; }

    public String getEncryptedData() { return encryptedData; }
    public void setEncryptedData(String encryptedData) { this.encryptedData = encryptedData; }

    public String getNonce() { return nonce; }
    public void setNonce(String nonce) { this.nonce = nonce; }

    public Integer getEncryptionVersion() { return encryptionVersion; }
    public void setEncryptionVersion(Integer encryptionVersion) { this.encryptionVersion = encryptionVersion; }

    public boolean isFavorite() { return isFavorite; }
    public void setFavorite(boolean favorite) { isFavorite = favorite; }

    public List<String> getTags() { return tags; }
    public void setTags(List<String> tags) { this.tags = tags != null ? tags : new ArrayList<>(); }
}
