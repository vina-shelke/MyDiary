package com.mydiary.service;

import com.mydiary.dto.*;
import com.mydiary.entity.DiaryPhoto;
import com.mydiary.entity.User;
import com.mydiary.entity.UserPreference;
import com.mydiary.exception.BadRequestException;
import com.mydiary.exception.RateLimitExceededException;
import com.mydiary.exception.ResourceNotFoundException;
import com.mydiary.exception.UnauthorizedException;
import com.mydiary.repository.DiaryPhotoRepository;
import com.mydiary.repository.UserPreferenceRepository;
import com.mydiary.repository.UserRepository;
import com.mydiary.security.JwtTokenProvider;
import com.mydiary.security.RateLimiterService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final UserPreferenceRepository userPreferenceRepository;
    private final DiaryPhotoRepository photoRepository;
    private final PhotoStorageService photoStorageService;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;
    private final RateLimiterService rateLimiterService;

    public AuthService(UserRepository userRepository,
                       UserPreferenceRepository userPreferenceRepository,
                       DiaryPhotoRepository photoRepository,
                       PhotoStorageService photoStorageService,
                       PasswordEncoder passwordEncoder,
                       JwtTokenProvider tokenProvider,
                       RateLimiterService rateLimiterService) {
        this.userRepository = userRepository;
        this.userPreferenceRepository = userPreferenceRepository;
        this.photoRepository = photoRepository;
        this.photoStorageService = photoStorageService;
        this.passwordEncoder = passwordEncoder;
        this.tokenProvider = tokenProvider;
        this.rateLimiterService = rateLimiterService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new BadRequestException("An account with this email already exists");
        }

        User user = new User(
                request.getDisplayName().trim(),
                normalizedEmail,
                passwordEncoder.encode(request.getPassword())
        );

        User savedUser = userRepository.save(user);

        UserPreference preference = new UserPreference(savedUser);
        preference.setTheme("light");
        preference.setAccentColor("mauve");
        preference.setFontSize("normal");
        preference.setPageStyle("clean");
        UserPreference savedPref = userPreferenceRepository.save(preference);
        savedUser.setPreference(savedPref);

        String token = tokenProvider.generateToken(savedUser.getId(), savedUser.getEmail());

        return new AuthResponse(
                token,
                new UserSummaryDto(savedUser.getId(), savedUser.getDisplayName(), savedUser.getEmail(), savedUser.getCreatedAt()),
                toPreferenceDto(savedPref)
        );
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request, String clientIp) {
        if (!rateLimiterService.isAllowed(clientIp)) {
            throw new RateLimitExceededException("Too many login attempts. Please wait a moment and try again.");
        }

        String normalizedEmail = request.getEmail().trim().toLowerCase();
        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new UnauthorizedException("Invalid email or password"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new UnauthorizedException("Invalid email or password");
        }

        String token = tokenProvider.generateToken(user.getId(), user.getEmail());

        UserPreference pref = userPreferenceRepository.findByUserId(user.getId())
                .orElseGet(() -> {
                    UserPreference defaultPref = new UserPreference(user);
                    return userPreferenceRepository.save(defaultPref);
                });

        return new AuthResponse(
                token,
                new UserSummaryDto(user.getId(), user.getDisplayName(), user.getEmail(), user.getCreatedAt()),
                toPreferenceDto(pref)
        );
    }

    @Transactional(readOnly = true)
    public AuthResponse getCurrentUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        UserPreference pref = userPreferenceRepository.findByUserId(userId)
                .orElseGet(() -> new UserPreference(user));

        String token = tokenProvider.generateToken(user.getId(), user.getEmail());

        return new AuthResponse(
                token,
                new UserSummaryDto(user.getId(), user.getDisplayName(), user.getEmail(), user.getCreatedAt()),
                toPreferenceDto(pref)
        );
    }

    @Transactional
    public void deleteAccount(Long userId, String passwordConfirmation) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (!passwordEncoder.matches(passwordConfirmation, user.getPasswordHash())) {
            throw new UnauthorizedException("Incorrect password confirmation");
        }

        // Clean up all photo files on disk for this user
        List<DiaryPhoto> photos = user.getPhotos();
        for (DiaryPhoto photo : photos) {
            photoStorageService.deletePhoto(photo.getStorageKey());
        }

        userRepository.delete(user);
    }

    public static PreferenceDto toPreferenceDto(UserPreference p) {
        if (p == null) return new PreferenceDto("light", "mauve", "normal", "clean", null, null, null);
        return new PreferenceDto(
                p.getTheme(),
                p.getAccentColor(),
                p.getFontSize(),
                p.getPageStyle(),
                p.getWallpaperConfig(),
                p.getCustomFilters(),
                p.getUpdatedAt()
        );
    }
}
