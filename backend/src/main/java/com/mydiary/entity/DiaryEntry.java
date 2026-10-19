package com.mydiary.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "diary_entries", indexes = {
    @Index(name = "idx_entry_user_date", columnList = "user_id, entry_date"),
    @Index(name = "idx_entry_favorite", columnList = "user_id, is_favorite")
})
public class DiaryEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "entry_date", nullable = false)
    private LocalDate entryDate;

    @Column(length = 500)
    private String title = "";

    @Column(columnDefinition = "LONGTEXT")
    private String content = "";

    @Column(name = "encrypted_data", columnDefinition = "LONGTEXT")
    private String encryptedData;

    @Column(length = 64)
    private String nonce;

    @Column(name = "encryption_version")
    private Integer encryptionVersion = 1;

    @Column(length = 50)
    private String mood;

    @Column(name = "is_favorite", nullable = false)
    private boolean isFavorite = false;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @OneToMany(mappedBy = "entry", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("displayOrder ASC, createdAt ASC")
    private List<DiaryPhoto> photos = new ArrayList<>();

    @ManyToMany(cascade = {CascadeType.PERSIST, CascadeType.MERGE})
    @JoinTable(
        name = "entry_tags",
        joinColumns = @JoinColumn(name = "entry_id"),
        inverseJoinColumns = @JoinColumn(name = "tag_id")
    )
    private List<DiaryTag> tags = new ArrayList<>();

    public DiaryEntry() {}

    public DiaryEntry(User user, LocalDate entryDate, String title, String content, String mood, boolean isFavorite) {
        this.user = user;
        this.entryDate = entryDate;
        this.title = title;
        this.content = content;
        this.mood = mood;
        this.isFavorite = isFavorite;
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

    public LocalDate getEntryDate() { return entryDate; }
    public void setEntryDate(LocalDate entryDate) { this.entryDate = entryDate; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }

    public String getEncryptedData() { return encryptedData; }
    public void setEncryptedData(String encryptedData) { this.encryptedData = encryptedData; }

    public String getNonce() { return nonce; }
    public void setNonce(String nonce) { this.nonce = nonce; }

    public Integer getEncryptionVersion() { return encryptionVersion; }
    public void setEncryptionVersion(Integer encryptionVersion) { this.encryptionVersion = encryptionVersion; }

    public boolean isEncrypted() { return encryptedData != null && !encryptedData.isEmpty(); }

    public String getMood() { return mood; }
    public void setMood(String mood) { this.mood = mood; }

    public boolean isFavorite() { return isFavorite; }
    public void setFavorite(boolean favorite) { isFavorite = favorite; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }

    public List<DiaryPhoto> getPhotos() { return photos; }
    public void setPhotos(List<DiaryPhoto> photos) { this.photos = photos; }

    public List<DiaryTag> getTags() { return tags; }
    public void setTags(List<DiaryTag> tags) { this.tags = tags; }

    public void addPhoto(DiaryPhoto photo) {
        photos.add(photo);
        photo.setEntry(this);
        photo.setUser(this.user);
    }

    public void removePhoto(DiaryPhoto photo) {
        photos.remove(photo);
        photo.setEntry(null);
    }
}
