package com.mydiary.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "user_preferences")
public class UserPreference {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(nullable = false)
    private String theme = "light";

    @Column(name = "accent_color", nullable = false)
    private String accentColor = "mauve";

    @Column(name = "font_size", nullable = false)
    private String fontSize = "normal";

    @Column(name = "page_style", nullable = false)
    private String pageStyle = "clean";

    @Column(name = "wallpaper_config", columnDefinition = "LONGTEXT")
    private String wallpaperConfig;

    @Column(name = "custom_filters", columnDefinition = "LONGTEXT")
    private String customFilters;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public UserPreference() {}

    public UserPreference(User user) {
        this.user = user;
        this.updatedAt = Instant.now();
    }

    @PrePersist
    @PreUpdate
    protected void onSave() {
        this.updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }

    public String getTheme() { return theme; }
    public void setTheme(String theme) { this.theme = theme; }

    public String getAccentColor() { return accentColor; }
    public void setAccentColor(String accentColor) { this.accentColor = accentColor; }

    public String getFontSize() { return fontSize; }
    public void setFontSize(String fontSize) { this.fontSize = fontSize; }

    public String getPageStyle() { return pageStyle; }
    public void setPageStyle(String pageStyle) { this.pageStyle = pageStyle; }

    public String getWallpaperConfig() { return wallpaperConfig; }
    public void setWallpaperConfig(String wallpaperConfig) { this.wallpaperConfig = wallpaperConfig; }

    public String getCustomFilters() { return customFilters; }
    public void setCustomFilters(String customFilters) { this.customFilters = customFilters; }

    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
