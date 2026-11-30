package com.mydiary.service;

import com.mydiary.dto.PreferenceDto;
import com.mydiary.entity.User;
import com.mydiary.entity.UserPreference;
import com.mydiary.exception.ResourceNotFoundException;
import com.mydiary.repository.UserPreferenceRepository;
import com.mydiary.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserPreferenceService {

    private final UserPreferenceRepository userPreferenceRepository;
    private final UserRepository userRepository;

    public UserPreferenceService(UserPreferenceRepository userPreferenceRepository, UserRepository userRepository) {
        this.userPreferenceRepository = userPreferenceRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public PreferenceDto getPreferences(Long userId) {
        UserPreference pref = userPreferenceRepository.findByUserId(userId)
                .orElseGet(() -> {
                    User user = userRepository.findById(userId)
                            .orElseThrow(() -> new ResourceNotFoundException("User not found"));
                    return new UserPreference(user);
                });
        return AuthService.toPreferenceDto(pref);
    }

    @Transactional
    public PreferenceDto updatePreferences(Long userId, PreferenceDto request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        UserPreference pref = userPreferenceRepository.findByUserId(userId)
                .orElseGet(() -> new UserPreference(user));

        if (request.getTheme() != null) pref.setTheme(request.getTheme());
        if (request.getAccentColor() != null) pref.setAccentColor(request.getAccentColor());
        if (request.getFontSize() != null) pref.setFontSize(request.getFontSize());
        if (request.getPageStyle() != null) pref.setPageStyle(request.getPageStyle());
        if (request.getWallpaperConfig() != null) pref.setWallpaperConfig(request.getWallpaperConfig());
        if (request.getCustomFilters() != null) pref.setCustomFilters(request.getCustomFilters());

        UserPreference saved = userPreferenceRepository.save(pref);
        return AuthService.toPreferenceDto(saved);
    }
}
