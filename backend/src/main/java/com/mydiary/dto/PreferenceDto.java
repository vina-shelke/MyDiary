package com.mydiary.dto;

import java.time.Instant;

public class PreferenceDto {
    private String theme;
    private String accentColor;
    private String fontSize;
    private String pageStyle;
    private Instant updatedAt;

    public PreferenceDto() {}

    public PreferenceDto(String theme, String accentColor, String fontSize, String pageStyle, Instant updatedAt) {
        this.theme = theme;
        this.accentColor = accentColor;
        this.fontSize = fontSize;
        this.pageStyle = pageStyle;
        this.updatedAt = updatedAt;
    }

    public String getTheme() { return theme; }
    public void setTheme(String theme) { this.theme = theme; }

    public String getAccentColor() { return accentColor; }
    public void setAccentColor(String accentColor) { this.accentColor = accentColor; }

    public String getFontSize() { return fontSize; }
    public void setFontSize(String fontSize) { this.fontSize = fontSize; }

    public String getPageStyle() { return pageStyle; }
    public void setPageStyle(String pageStyle) { this.pageStyle = pageStyle; }

    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
