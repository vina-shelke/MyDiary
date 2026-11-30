package com.mydiary;

import com.mydiary.dto.*;
import com.mydiary.exception.UnauthorizedException;
import com.mydiary.service.AuthService;
import com.mydiary.service.BackupService;
import com.mydiary.service.DiaryEntryService;
import com.mydiary.service.UserPreferenceService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@Transactional
class MyDiaryApplicationTests {

    @Autowired
    private AuthService authService;

    @Autowired
    private DiaryEntryService entryService;

    @Autowired
    private BackupService backupService;

    @Autowired
    private UserPreferenceService preferenceService;

    private String randomEmail() {
        return "user_" + UUID.randomUUID().toString().substring(0, 8) + "@test.com";
    }

    @Test
    @DisplayName("Scenario 1: Register and login user successfully")
    void testRegisterAndLogin() {
        String email = randomEmail();
        AuthResponse registered = authService.register(new RegisterRequest("Elena Rostova", email, "secretPass123!"));
        assertThat(registered.getToken()).isNotBlank();
        assertThat(registered.getUser().getDisplayName()).isEqualTo("Elena Rostova");
        assertThat(registered.getUser().getEmail()).isEqualTo(email);

        AuthResponse loggedIn = authService.login(new LoginRequest(email, "secretPass123!"), "127.0.0.1");
        assertThat(loggedIn.getToken()).isNotBlank();
        assertThat(loggedIn.getUser().getId()).isEqualTo(registered.getUser().getId());
    }

    @Test
    @DisplayName("Scenario 2 & 3: Create entry with past date and confirm only created entries exist")
    void testCustomPastDate() {
        String email = randomEmail();
        AuthResponse user = authService.register(new RegisterRequest("Elena", email, "password123"));
        Long userId = user.getUser().getId();

        LocalDate pastDate = LocalDate.of(2022, 5, 14);
        EntryRequestDto req = new EntryRequestDto(pastDate, "A walk in the rain", "The streets were quiet.", "calm", true, List.of("walk", "rain"));
        EntryResponseDto created = entryService.createEntry(userId, req);

        assertThat(created.getId()).isNotNull();
        assertThat(created.getEntryDate()).isEqualTo(pastDate);
        assertThat(created.getTitle()).isEqualTo("A walk in the rain");
        assertThat(created.getMood()).isEqualTo("calm");
        assertThat(created.isFavorite()).isTrue();

        // Ensure user has exactly 1 entry, no empty dummy entries created for any dates
        List<EntryResponseDto> allEntries = entryService.listEntries(userId, null, null, null, null, null, null);
        assertThat(allEntries).hasSize(1);
        assertThat(allEntries.get(0).getId()).isEqualTo(created.getId());
    }

    @Test
    @DisplayName("Scenario 4 & 5: Multiple entries on same date and editing entry date")
    void testMultipleEntriesSameDateAndEditDate() {
        String email = randomEmail();
        AuthResponse user = authService.register(new RegisterRequest("Marco", email, "password123"));
        Long userId = user.getUser().getId();

        LocalDate date = LocalDate.of(2024, 7, 10);
        EntryResponseDto entry1 = entryService.createEntry(userId, new EntryRequestDto(date, "Morning coffee", "Fresh brew by the window", "happy", false, List.of("morning")));
        EntryResponseDto entry2 = entryService.createEntry(userId, new EntryRequestDto(date, "Evening thoughts", "Night was cool and starry", "grateful", false, List.of("night")));

        List<EntryResponseDto> entries = entryService.listEntries(userId, null, null, null, null, null, null);
        assertThat(entries).hasSize(2);
        assertThat(entries.stream().map(EntryResponseDto::getTitle))
                .containsExactlyInAnyOrder("Morning coffee", "Evening thoughts");

        // Edit date of entry1
        LocalDate newDate = LocalDate.of(2024, 7, 11);
        EntryRequestDto updateReq = new EntryRequestDto(newDate, "Morning coffee (Edited)", "Fresh brew by the window", "happy", false, List.of("morning"));
        EntryResponseDto updated = entryService.updateEntry(userId, entry1.getId(), updateReq);
        assertThat(updated.getEntryDate()).isEqualTo(newDate);
        assertThat(updated.getTitle()).isEqualTo("Morning coffee (Edited)");
    }

    @Test
    @DisplayName("Scenario 6: Search words inside title and content")
    void testSearchEntries() {
        String email = randomEmail();
        AuthResponse user = authService.register(new RegisterRequest("Sophia", email, "password123"));
        Long userId = user.getUser().getId();

        entryService.createEntry(userId, new EntryRequestDto(LocalDate.now(), "Mountain hike", "We climbed up the steep pine ridge.", "calm", false, null));
        entryService.createEntry(userId, new EntryRequestDto(LocalDate.now().minusDays(1), "City reading", "Found a quiet corner with espresso.", "happy", false, null));

        List<EntryResponseDto> searchPine = entryService.listEntries(userId, "pine", null, null, null, null, null);
        assertThat(searchPine).hasSize(1);
        assertThat(searchPine.get(0).getTitle()).isEqualTo("Mountain hike");

        List<EntryResponseDto> searchEspresso = entryService.listEntries(userId, "espresso", null, null, null, null, null);
        assertThat(searchEspresso).hasSize(1);
        assertThat(searchEspresso.get(0).getTitle()).isEqualTo("City reading");
    }

    @Test
    @DisplayName("Scenario 7: Favorites and Memory Box")
    void testFavorites() {
        String email = randomEmail();
        AuthResponse user = authService.register(new RegisterRequest("Claire", email, "password123"));
        Long userId = user.getUser().getId();

        EntryResponseDto entry = entryService.createEntry(userId, new EntryRequestDto(LocalDate.now(), "Treasured moment", "A memory to keep forever", "grateful", false, null));
        assertThat(entry.isFavorite()).isFalse();

        // Toggle to true
        EntryResponseDto fav = entryService.toggleFavorite(userId, entry.getId());
        assertThat(fav.isFavorite()).isTrue();

        List<EntryResponseDto> favorites = entryService.listEntries(userId, null, null, null, null, null, true);
        assertThat(favorites).hasSize(1);

        // Toggle back to false
        EntryResponseDto unfav = entryService.toggleFavorite(userId, entry.getId());
        assertThat(unfav.isFavorite()).isFalse();

        List<EntryResponseDto> favsAfter = entryService.listEntries(userId, null, null, null, null, null, true);
        assertThat(favsAfter).isEmpty();
    }

    @Test
    @DisplayName("Scenario 9: Confirm User B cannot access User A's data")
    void testDataIsolationBetweenUsers() {
        AuthResponse userA = authService.register(new RegisterRequest("Alice", randomEmail(), "password123"));
        AuthResponse userB = authService.register(new RegisterRequest("Bob", randomEmail(), "password123"));

        EntryResponseDto aliceEntry = entryService.createEntry(userA.getUser().getId(),
                new EntryRequestDto(LocalDate.now(), "Alice Secret Thoughts", "Private diary content", "calm", true, null));

        // Bob listing his entries sees 0 entries
        List<EntryResponseDto> bobEntries = entryService.listEntries(userB.getUser().getId(), null, null, null, null, null, null);
        assertThat(bobEntries).isEmpty();

        // Bob attempting to fetch Alice's entry throws exception
        assertThatThrownBy(() -> entryService.getEntry(userB.getUser().getId(), aliceEntry.getId()))
                .isInstanceOf(RuntimeException.class);

        // Bob attempting to update Alice's entry throws exception
        assertThatThrownBy(() -> entryService.updateEntry(userB.getUser().getId(), aliceEntry.getId(),
                new EntryRequestDto(LocalDate.now(), "Hacked", "Hacked", null, false, null)))
                .isInstanceOf(RuntimeException.class);
    }

    @Test
    @DisplayName("Scenario 12: Export and Restore diary backup preserving metadata")
    void testExportAndRestore() throws IOException {
        String emailA = randomEmail();
        AuthResponse userA = authService.register(new RegisterRequest("Traveler", emailA, "password123"));
        Long userAId = userA.getUser().getId();

        entryService.createEntry(userAId, new EntryRequestDto(LocalDate.of(2023, 3, 15), "Florence travel", "Visited the cathedral and gardens.", "grateful", true, List.of("travel", "italy")));
        entryService.createEntry(userAId, new EntryRequestDto(LocalDate.of(2024, 6, 20), "Kyoto gardens", "Moss gardens in the morning mist.", "calm", false, List.of("travel", "japan")));

        byte[] exportZip = backupService.exportBackup(userAId);
        assertThat(exportZip).isNotEmpty();

        // Restore into new user B
        String emailB = randomEmail();
        AuthResponse userB = authService.register(new RegisterRequest("RestoredUser", emailB, "password123"));
        Long userBId = userB.getUser().getId();

        MockMultipartFile zipFile = new MockMultipartFile("file", "backup.zip", "application/zip", exportZip);
        Map<String, Object> restoreResult = backupService.restoreBackup(userBId, zipFile);

        assertThat(restoreResult.get("restoredEntries")).isEqualTo(2);

        List<EntryResponseDto> restoredEntries = entryService.listEntries(userBId, null, null, null, null, null, null);
        assertThat(restoredEntries).hasSize(2);
        assertThat(restoredEntries.stream().map(EntryResponseDto::getTitle))
                .containsExactlyInAnyOrder("Florence travel", "Kyoto gardens");
        assertThat(restoredEntries.stream().filter(EntryResponseDto::isFavorite)).hasSize(1);
    }

    @Test
    @DisplayName("Scenario 13: Save and backup/restore wallpaperConfig and customFilters preferences")
    void testPreferencesWallpaperAndCustomFiltersBackup() throws IOException {
        AuthResponse userA = authService.register(new RegisterRequest("Aria", randomEmail(), "password123"));
        Long userAId = userA.getUser().getId();

        PreferenceDto updateReq = new PreferenceDto();
        updateReq.setTheme("starry-night");
        updateReq.setWallpaperConfig("{\"type\":\"preset\",\"presetId\":\"starry-observatory\",\"opacity\":85}");
        updateReq.setCustomFilters("[{\"id\":\"cf_1\",\"name\":\"Travel\",\"icon\":\"📸\",\"pinned\":true}]");

        PreferenceDto saved = preferenceService.updatePreferences(userAId, updateReq);
        assertThat(saved.getWallpaperConfig()).contains("starry-observatory");
        assertThat(saved.getCustomFilters()).contains("Travel");

        byte[] exportZip = backupService.exportBackup(userAId);
        AuthResponse userB = authService.register(new RegisterRequest("AriaRestored", randomEmail(), "password123"));
        Long userBId = userB.getUser().getId();

        MockMultipartFile zipFile = new MockMultipartFile("file", "backup.zip", "application/zip", exportZip);
        backupService.restoreBackup(userBId, zipFile);

        PreferenceDto restoredPref = preferenceService.getPreferences(userBId);
        assertThat(restoredPref.getTheme()).isEqualTo("starry-night");
        assertThat(restoredPref.getWallpaperConfig()).contains("starry-observatory");
        assertThat(restoredPref.getCustomFilters()).contains("Travel");
    }
}
