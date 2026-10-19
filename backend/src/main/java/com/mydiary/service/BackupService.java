package com.mydiary.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.mydiary.dto.PreferenceDto;
import com.mydiary.entity.*;
import com.mydiary.exception.BadRequestException;
import com.mydiary.exception.ResourceNotFoundException;
import com.mydiary.repository.DiaryEntryRepository;
import com.mydiary.repository.DiaryPhotoRepository;
import com.mydiary.repository.DiaryTagRepository;
import com.mydiary.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.util.*;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import java.util.zip.ZipOutputStream;

@Service
public class BackupService {

    private final UserRepository userRepository;
    private final DiaryEntryRepository entryRepository;
    private final DiaryPhotoRepository photoRepository;
    private final DiaryTagRepository tagRepository;
    private final PhotoStorageService photoStorageService;
    private final UserPreferenceService preferenceService;
    private final com.mydiary.repository.UserVaultRepository vaultRepository;
    private final ObjectMapper objectMapper;

    public BackupService(UserRepository userRepository,
                         DiaryEntryRepository entryRepository,
                         DiaryPhotoRepository photoRepository,
                         DiaryTagRepository tagRepository,
                         PhotoStorageService photoStorageService,
                         UserPreferenceService preferenceService,
                         com.mydiary.repository.UserVaultRepository vaultRepository) {
        this.userRepository = userRepository;
        this.entryRepository = entryRepository;
        this.photoRepository = photoRepository;
        this.tagRepository = tagRepository;
        this.photoStorageService = photoStorageService;
        this.preferenceService = preferenceService;
        this.vaultRepository = vaultRepository;
        this.objectMapper = new ObjectMapper();
        this.objectMapper.registerModule(new JavaTimeModule());
    }

    @Transactional(readOnly = true)
    public byte[] exportBackup(Long userId) throws IOException {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        List<DiaryEntry> entries = entryRepository.findByUserIdOrderByEntryDateDescCreatedAtDesc(userId);
        PreferenceDto preferences = preferenceService.getPreferences(userId);
        Optional<UserVault> userVaultOpt = vaultRepository.findByUserId(userId);

        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        try (ZipOutputStream zos = new ZipOutputStream(baos, StandardCharsets.UTF_8)) {

            // 1. Manifest
            Map<String, Object> manifest = new LinkedHashMap<>();
            manifest.put("version", "1.0");
            manifest.put("application", "MyDiary");
            manifest.put("exportedAt", Instant.now().toString());
            manifest.put("totalEntries", entries.size());
            manifest.put("userEmail", user.getEmail());
            manifest.put("displayName", user.getDisplayName());
            manifest.put("hasVault", userVaultOpt.isPresent());

            zos.putNextEntry(new ZipEntry("manifest.json"));
            zos.write(objectMapper.writerWithDefaultPrettyPrinter().writeValueAsBytes(manifest));
            zos.closeEntry();

            // 2. Preferences
            zos.putNextEntry(new ZipEntry("preferences.json"));
            zos.write(objectMapper.writerWithDefaultPrettyPrinter().writeValueAsBytes(preferences));
            zos.closeEntry();

            // 2b. Vault Metadata (if configured)
            if (userVaultOpt.isPresent()) {
                UserVault uv = userVaultOpt.get();
                Map<String, Object> vaultMap = new LinkedHashMap<>();
                vaultMap.put("encryptedVaultKey", uv.getEncryptedVaultKey());
                vaultMap.put("keyNonce", uv.getKeyNonce());
                vaultMap.put("kdfSalt", uv.getKdfSalt());
                vaultMap.put("kdfAlgorithm", uv.getKdfAlgorithm());
                vaultMap.put("kdfIterations", uv.getKdfIterations());
                vaultMap.put("vaultVersion", uv.getVaultVersion());

                zos.putNextEntry(new ZipEntry("vault.json"));
                zos.write(objectMapper.writerWithDefaultPrettyPrinter().writeValueAsBytes(vaultMap));
                zos.closeEntry();
            }

            // 3. Entries
            List<Map<String, Object>> entriesData = new ArrayList<>();
            for (DiaryEntry e : entries) {
                Map<String, Object> eMap = new LinkedHashMap<>();
                eMap.put("entryDate", e.getEntryDate().toString());
                eMap.put("title", e.getTitle());
                eMap.put("content", e.getContent());
                eMap.put("mood", e.getMood());
                eMap.put("isFavorite", e.isFavorite());
                eMap.put("createdAt", e.getCreatedAt().toString());
                eMap.put("updatedAt", e.getUpdatedAt().toString());
                eMap.put("encryptedData", e.getEncryptedData());
                eMap.put("nonce", e.getNonce());
                eMap.put("encryptionVersion", e.getEncryptionVersion());
                eMap.put("isEncrypted", e.isEncrypted());

                List<String> tagNames = e.getTags().stream().map(DiaryTag::getName).toList();
                eMap.put("tags", tagNames);

                List<Map<String, Object>> photosData = new ArrayList<>();
                for (DiaryPhoto p : e.getPhotos()) {
                    Map<String, Object> pMap = new LinkedHashMap<>();
                    pMap.put("storageKey", p.getStorageKey());
                    pMap.put("originalFilename", p.getOriginalFilename());
                    pMap.put("mimeType", p.getMimeType());
                    pMap.put("fileSize", p.getFileSize());
                    pMap.put("caption", p.getCaption());
                    pMap.put("attachmentType", p.getAttachmentType());
                    pMap.put("displayOrder", p.getDisplayOrder());
                    pMap.put("nonce", p.getNonce());
                    pMap.put("encryptedMetadata", p.getEncryptedMetadata());
                    pMap.put("encryptionVersion", p.getEncryptionVersion());
                    pMap.put("isEncrypted", p.isEncrypted());
                    photosData.add(pMap);

                    // Add image file to attachments/
                    try {
                        byte[] photoBytes = photoStorageService.loadBytes(p.getStorageKey());
                        zos.putNextEntry(new ZipEntry("attachments/" + p.getStorageKey()));
                        zos.write(photoBytes);
                        zos.closeEntry();
                    } catch (Exception ex) {
                        // Ignore individual missing files during export
                    }
                }
                eMap.put("photos", photosData);
                entriesData.add(eMap);
            }

            zos.putNextEntry(new ZipEntry("entries.json"));
            zos.write(objectMapper.writerWithDefaultPrettyPrinter().writeValueAsBytes(entriesData));
            zos.closeEntry();
        }

        return baos.toByteArray();
    }

    @Transactional
    public Map<String, Object> restoreBackup(Long userId, MultipartFile zipFile) throws IOException {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (zipFile.isEmpty()) {
            throw new BadRequestException("Backup file is empty");
        }

        byte[] manifestBytes = null;
        byte[] preferencesBytes = null;
        byte[] vaultBytes = null;
        byte[] entriesBytes = null;
        Map<String, byte[]> attachments = new HashMap<>();

        try (ZipInputStream zis = new ZipInputStream(zipFile.getInputStream(), StandardCharsets.UTF_8)) {
            ZipEntry entry;
            while ((entry = zis.getNextEntry()) != null) {
                if (entry.isDirectory()) continue;

                String name = entry.getName();
                ByteArrayOutputStream entryBaos = new ByteArrayOutputStream();
                byte[] buffer = new byte[8192];
                int len;
                while ((len = zis.read(buffer)) > 0) {
                    entryBaos.write(buffer, 0, len);
                }
                byte[] fileData = entryBaos.toByteArray();

                if ("manifest.json".equalsIgnoreCase(name)) {
                    manifestBytes = fileData;
                } else if ("preferences.json".equalsIgnoreCase(name)) {
                    preferencesBytes = fileData;
                } else if ("vault.json".equalsIgnoreCase(name)) {
                    vaultBytes = fileData;
                } else if ("entries.json".equalsIgnoreCase(name)) {
                    entriesBytes = fileData;
                } else if (name.startsWith("attachments/")) {
                    String filename = name.substring("attachments/".length());
                    if (StringUtils.hasText(filename)) {
                        attachments.put(filename, fileData);
                    }
                }
            }
        }

        if (manifestBytes == null || entriesBytes == null) {
            throw new BadRequestException("Invalid backup archive: missing manifest.json or entries.json");
        }

        // Restore preferences if present
        if (preferencesBytes != null) {
            try {
                PreferenceDto prefDto = objectMapper.readValue(preferencesBytes, PreferenceDto.class);
                preferenceService.updatePreferences(userId, prefDto);
            } catch (Exception ignored) {}
        }

        // Restore vault if present
        if (vaultBytes != null) {
            try {
                Map<String, Object> vMap = objectMapper.readValue(vaultBytes, new TypeReference<Map<String, Object>>() {});
                Optional<UserVault> existingVault = vaultRepository.findByUserId(userId);
                UserVault vaultToSave = existingVault.orElseGet(() -> {
                    UserVault v = new UserVault();
                    v.setUser(user);
                    return v;
                });
                vaultToSave.setEncryptedVaultKey((String) vMap.get("encryptedVaultKey"));
                vaultToSave.setKeyNonce((String) vMap.get("keyNonce"));
                vaultToSave.setKdfSalt((String) vMap.get("kdfSalt"));
                vaultToSave.setKdfAlgorithm((String) vMap.getOrDefault("kdfAlgorithm", "PBKDF2-HMAC-SHA256"));
                Object iter = vMap.get("kdfIterations");
                if (iter instanceof Number n) {
                    vaultToSave.setKdfIterations(n.intValue());
                }
                Object ver = vMap.get("vaultVersion");
                if (ver instanceof Number n) {
                    vaultToSave.setVaultVersion(n.intValue());
                }
                vaultRepository.save(vaultToSave);
            } catch (Exception ignored) {}
        }

        // Restore entries
        List<Map<String, Object>> entriesList = objectMapper.readValue(entriesBytes, new TypeReference<List<Map<String, Object>>>() {});
        int restoredEntriesCount = 0;
        int restoredPhotosCount = 0;

        for (Map<String, Object> eMap : entriesList) {
            String dateStr = (String) eMap.get("entryDate");
            LocalDate entryDate = (dateStr != null) ? LocalDate.parse(dateStr) : LocalDate.now();

            String title = (String) eMap.getOrDefault("title", "");
            String content = (String) eMap.getOrDefault("content", "");
            String mood = (String) eMap.get("mood");
            boolean isFavorite = Boolean.TRUE.equals(eMap.get("isFavorite"));

            DiaryEntry newEntry = new DiaryEntry(user, entryDate, title, content, mood, isFavorite);
            newEntry.setEncryptedData((String) eMap.get("encryptedData"));
            newEntry.setNonce((String) eMap.get("nonce"));
            Object encVer = eMap.get("encryptionVersion");
            if (encVer instanceof Number num) {
                newEntry.setEncryptionVersion(num.intValue());
            }

            // Tags
            Object rawTags = eMap.get("tags");
            if (rawTags instanceof List<?> tagList) {
                List<DiaryTag> resolvedTags = new ArrayList<>();
                for (Object item : tagList) {
                    if (item instanceof String tagName && StringUtils.hasText(tagName)) {
                        String cleanName = tagName.trim();
                        DiaryTag tag = tagRepository.findByUserIdAndNameIgnoreCase(userId, cleanName)
                                .orElseGet(() -> tagRepository.save(new DiaryTag(user, cleanName)));
                        resolvedTags.add(tag);
                    }
                }
                newEntry.setTags(resolvedTags);
            }

            DiaryEntry savedEntry = entryRepository.save(newEntry);
            restoredEntriesCount++;

            // Photos
            Object rawPhotos = eMap.get("photos");
            if (rawPhotos instanceof List<?> photoList) {
                for (Object item : photoList) {
                    if (item instanceof Map<?, ?> rawMap) {
                        @SuppressWarnings("unchecked")
                        Map<String, Object> pMap = (Map<String, Object>) rawMap;
                        String oldStorageKey = (String) pMap.get("storageKey");
                        String originalFilename = (String) pMap.getOrDefault("originalFilename", "photo.jpg");
                        String mimeType = (String) pMap.getOrDefault("mimeType", "image/jpeg");
                        Number fileSizeNum = (Number) pMap.getOrDefault("fileSize", 0);
                        String caption = (String) pMap.get("caption");

                        byte[] photoBytes = attachments.get(oldStorageKey);
                        if (photoBytes != null) {
                            // Assign unique storage key to avoid clobbering
                            String extension = "";
                            int dotIndex = originalFilename.lastIndexOf('.');
                            if (dotIndex > 0) extension = originalFilename.substring(dotIndex);
                            else extension = ".jpg";

                            String newStorageKey = UUID.randomUUID().toString() + extension;
                            photoStorageService.storeBytes(newStorageKey, photoBytes);

                            DiaryPhoto newPhoto = new DiaryPhoto(
                                    savedEntry,
                                    user,
                                    newStorageKey,
                                    originalFilename,
                                    mimeType,
                                    fileSizeNum.longValue(),
                                    caption
                            );
                            String attachmentType = (String) pMap.getOrDefault("attachmentType", "photo");
                            Number displayOrderNum = (Number) pMap.getOrDefault("displayOrder", 0);
                            newPhoto.setAttachmentType(attachmentType != null ? attachmentType : "photo");
                            newPhoto.setDisplayOrder(displayOrderNum != null ? displayOrderNum.intValue() : 0);
                            newPhoto.setNonce((String) pMap.get("nonce"));
                            newPhoto.setEncryptedMetadata((String) pMap.get("encryptedMetadata"));
                            Object photoEncVer = pMap.get("encryptionVersion");
                            if (photoEncVer instanceof Number num) {
                                newPhoto.setEncryptionVersion(num.intValue());
                            }
                            photoRepository.save(newPhoto);
                            restoredPhotosCount++;
                        }
                    }
                }
            }
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("message", "Backup successfully restored");
        result.put("restoredEntries", restoredEntriesCount);
        result.put("restoredPhotos", restoredPhotosCount);
        return result;
    }
}
