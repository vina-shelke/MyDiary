package com.mydiary.dto;

public class AuthResponse {
    private String token;
    private UserSummaryDto user;
    private PreferenceDto preferences;

    public AuthResponse() {}

    public AuthResponse(String token, UserSummaryDto user, PreferenceDto preferences) {
        this.token = token;
        this.user = user;
        this.preferences = preferences;
    }

    public String getToken() { return token; }
    public void setToken(String token) { this.token = token; }

    public UserSummaryDto getUser() { return user; }
    public void setUser(UserSummaryDto user) { this.user = user; }

    public PreferenceDto getPreferences() { return preferences; }
    public void setPreferences(PreferenceDto preferences) { this.preferences = preferences; }
}
