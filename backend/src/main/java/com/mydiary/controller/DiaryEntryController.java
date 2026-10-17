package com.mydiary.controller;

import com.mydiary.dto.EntryRequestDto;
import com.mydiary.dto.EntryResponseDto;
import com.mydiary.security.UserPrincipal;
import com.mydiary.service.DiaryEntryService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/entries")
public class DiaryEntryController {

    private final DiaryEntryService entryService;

    public DiaryEntryController(DiaryEntryService entryService) {
        this.entryService = entryService;
    }

    @GetMapping
    public ResponseEntity<List<EntryResponseDto>> listEntries(
            @AuthenticationPrincipal UserPrincipal currentUser,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String mood,
            @RequestParam(required = false) String tag,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) Boolean favoriteOnly) {

        List<EntryResponseDto> entries = entryService.listEntries(
                currentUser.getId(), search, mood, tag, startDate, endDate, favoriteOnly
        );
        return ResponseEntity.ok(entries);
    }

    @GetMapping("/{id}")
    public ResponseEntity<EntryResponseDto> getEntry(
            @AuthenticationPrincipal UserPrincipal currentUser,
            @PathVariable Long id) {
        EntryResponseDto entry = entryService.getEntry(currentUser.getId(), id);
        return ResponseEntity.ok(entry);
    }

    @PostMapping
    public ResponseEntity<EntryResponseDto> createEntry(
            @AuthenticationPrincipal UserPrincipal currentUser,
            @Valid @RequestBody EntryRequestDto request) {
        EntryResponseDto created = entryService.createEntry(currentUser.getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public ResponseEntity<EntryResponseDto> updateEntry(
            @AuthenticationPrincipal UserPrincipal currentUser,
            @PathVariable Long id,
            @Valid @RequestBody EntryRequestDto request) {
        EntryResponseDto updated = entryService.updateEntry(currentUser.getId(), id, request);
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> deleteEntry(
            @AuthenticationPrincipal UserPrincipal currentUser,
            @PathVariable Long id) {
        entryService.deleteEntry(currentUser.getId(), id);
        return ResponseEntity.ok(Map.of("message", "Entry deleted successfully"));
    }

    @PatchMapping("/{id}/favorite")
    public ResponseEntity<EntryResponseDto> toggleFavorite(
            @AuthenticationPrincipal UserPrincipal currentUser,
            @PathVariable Long id) {
        EntryResponseDto updated = entryService.toggleFavorite(currentUser.getId(), id);
        return ResponseEntity.ok(updated);
    }

    @GetMapping("/on-this-day")
    public ResponseEntity<List<EntryResponseDto>> getOnThisDay(
            @AuthenticationPrincipal UserPrincipal currentUser,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        List<EntryResponseDto> memories = entryService.getOnThisDayMemories(currentUser.getId(), date);
        return ResponseEntity.ok(memories);
    }

    @GetMapping("/moods")
    public ResponseEntity<List<String>> getMoods(@AuthenticationPrincipal UserPrincipal currentUser) {
        List<String> moods = entryService.getDistinctMoods(currentUser.getId());
        return ResponseEntity.ok(moods);
    }

    @GetMapping("/tags")
    public ResponseEntity<List<String>> getTags(@AuthenticationPrincipal UserPrincipal currentUser) {
        List<String> tags = entryService.getDistinctTags(currentUser.getId());
        return ResponseEntity.ok(tags);
    }
}
