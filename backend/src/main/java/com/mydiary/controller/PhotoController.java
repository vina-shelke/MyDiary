package com.mydiary.controller;

import com.mydiary.dto.PhotoDto;
import com.mydiary.security.UserPrincipal;
import com.mydiary.service.PhotoService;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class PhotoController {

    private final PhotoService photoService;

    public PhotoController(PhotoService photoService) {
        this.photoService = photoService;
    }

    @PostMapping({"/entries/{entryId}/photos", "/entries/{entryId}/attachments"})
    public ResponseEntity<List<PhotoDto>> uploadPhotos(
            @AuthenticationPrincipal UserPrincipal currentUser,
            @PathVariable Long entryId,
            @RequestParam("files") List<MultipartFile> files,
            @RequestParam(value = "captions", required = false) List<String> captions,
            @RequestParam(value = "nonces", required = false) List<String> nonces,
            @RequestParam(value = "encryptedMetadata", required = false) List<String> encryptedMetadata,
            @RequestParam(value = "types", required = false) List<String> types,
            @RequestParam(value = "displayOrders", required = false) List<Integer> displayOrders) {

        List<PhotoDto> uploaded = photoService.uploadPhotos(currentUser.getId(), entryId, files, captions, nonces, encryptedMetadata, types, displayOrders);
        return ResponseEntity.status(HttpStatus.CREATED).body(uploaded);
    }

    @PutMapping({"/entries/{entryId}/photos/reorder", "/entries/{entryId}/attachments/reorder"})
    public ResponseEntity<List<PhotoDto>> reorderAttachments(
            @AuthenticationPrincipal UserPrincipal currentUser,
            @PathVariable Long entryId,
            @RequestBody List<Long> attachmentIds) {

        List<PhotoDto> reordered = photoService.reorderAttachments(currentUser.getId(), entryId, attachmentIds);
        return ResponseEntity.ok(reordered);
    }

    @GetMapping({"/photos/{id}", "/attachments/{id}"})
    public ResponseEntity<Resource> getPhoto(
            @AuthenticationPrincipal UserPrincipal currentUser,
            @PathVariable Long id) {

        PhotoService.PhotoResource photoResource = photoService.getPhotoResource(currentUser.getId(), id);

        MediaType mediaType = MediaType.IMAGE_JPEG;
        if (photoResource.getMimeType() != null) {
            try {
                mediaType = MediaType.parseMediaType(photoResource.getMimeType());
            } catch (Exception ignored) {}
        }

        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + photoResource.getFilename() + "\"")
                .header(HttpHeaders.CACHE_CONTROL, "private, max-age=86400")
                .body(photoResource.getResource());
    }

    @PatchMapping({"/photos/{id}/caption", "/attachments/{id}/caption"})
    public ResponseEntity<PhotoDto> updateCaption(
            @AuthenticationPrincipal UserPrincipal currentUser,
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {

        String caption = body.getOrDefault("caption", "");
        PhotoDto updated = photoService.updateCaption(currentUser.getId(), id, caption);
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping({"/photos/{id}", "/attachments/{id}"})
    public ResponseEntity<Map<String, String>> deletePhoto(
            @AuthenticationPrincipal UserPrincipal currentUser,
            @PathVariable Long id) {

        photoService.deletePhoto(currentUser.getId(), id);
        return ResponseEntity.ok(Map.of("message", "Attachment deleted successfully"));
    }
}
