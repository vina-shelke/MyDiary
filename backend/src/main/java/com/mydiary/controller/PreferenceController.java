package com.mydiary.controller;

import com.mydiary.dto.PreferenceDto;
import com.mydiary.security.UserPrincipal;
import com.mydiary.service.UserPreferenceService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/preferences")
public class PreferenceController {

    private final UserPreferenceService preferenceService;

    public PreferenceController(UserPreferenceService preferenceService) {
        this.preferenceService = preferenceService;
    }

    @GetMapping
    public ResponseEntity<PreferenceDto> getPreferences(@AuthenticationPrincipal UserPrincipal currentUser) {
        PreferenceDto preferences = preferenceService.getPreferences(currentUser.getId());
        return ResponseEntity.ok(preferences);
    }

    @PutMapping
    public ResponseEntity<PreferenceDto> updatePreferences(
            @AuthenticationPrincipal UserPrincipal currentUser,
            @RequestBody PreferenceDto request) {
        PreferenceDto updated = preferenceService.updatePreferences(currentUser.getId(), request);
        return ResponseEntity.ok(updated);
    }
}
