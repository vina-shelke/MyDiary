package com.mydiary.controller;

import com.mydiary.security.UserPrincipal;
import com.mydiary.service.BackupService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Map;

@RestController
@RequestMapping("/api/backup")
public class BackupController {

    private final BackupService backupService;

    public BackupController(BackupService backupService) {
        this.backupService = backupService;
    }

    @GetMapping("/export")
    public ResponseEntity<byte[]> exportBackup(@AuthenticationPrincipal UserPrincipal currentUser) throws IOException {
        byte[] zipBytes = backupService.exportBackup(currentUser.getId());

        String dateStr = LocalDate.now().format(DateTimeFormatter.BASIC_ISO_DATE);
        String filename = "mydiary-backup-" + dateStr + ".zip";

        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .body(zipBytes);
    }

    @PostMapping("/restore")
    public ResponseEntity<Map<String, Object>> restoreBackup(
            @AuthenticationPrincipal UserPrincipal currentUser,
            @RequestParam("file") MultipartFile file) throws IOException {

        Map<String, Object> result = backupService.restoreBackup(currentUser.getId(), file);
        return ResponseEntity.ok(result);
    }
}
