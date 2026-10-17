package com.mydiary.service;

import com.mydiary.exception.BadRequestException;
import com.mydiary.exception.ResourceNotFoundException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.net.MalformedURLException;
import java.nio.file.*;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

@Service
public class PhotoStorageService {

    private final Path storageLocation;
    private final List<String> allowedMimeTypes = Arrays.asList(
            "image/jpeg",
            "image/png",
            "image/webp",
            "image/heic",
            "image/gif",
            "application/octet-stream"
    );

    public PhotoStorageService(@Value("${app.storage.upload-dir:./uploads/photos}") String uploadDir) {
        this.storageLocation = Paths.get(uploadDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.storageLocation);
        } catch (IOException e) {
            throw new RuntimeException("Could not create photo storage directory: " + storageLocation, e);
        }
    }

    public String storePhoto(MultipartFile file) {
        if (file.isEmpty()) {
            throw new BadRequestException("Cannot upload empty file");
        }

        String mimeType = file.getContentType();
        if (mimeType == null || !allowedMimeTypes.contains(mimeType.toLowerCase())) {
            throw new BadRequestException("Unsupported image type: " + mimeType + ". Allowed: JPEG, PNG, WEBP, GIF");
        }

        String originalFilename = StringUtils.cleanPath(file.getOriginalFilename() != null ? file.getOriginalFilename() : "photo.jpg");
        String extension = "";
        int dotIndex = originalFilename.lastIndexOf('.');
        if (dotIndex > 0) {
            extension = originalFilename.substring(dotIndex);
        } else {
            if ("image/png".equalsIgnoreCase(mimeType)) extension = ".png";
            else if ("image/webp".equalsIgnoreCase(mimeType)) extension = ".webp";
            else if ("application/octet-stream".equalsIgnoreCase(mimeType)) extension = ".bin";
            else extension = ".jpg";
        }

        String storageKey = UUID.randomUUID().toString() + extension.toLowerCase();
        Path targetLocation = this.storageLocation.resolve(storageKey);

        try (InputStream inputStream = file.getInputStream()) {
            Files.copy(inputStream, targetLocation, StandardCopyOption.REPLACE_EXISTING);
            return storageKey;
        } catch (IOException e) {
            throw new RuntimeException("Failed to store file " + originalFilename, e);
        }
    }

    public void storeBytes(String storageKey, byte[] data) {
        Path targetLocation = this.storageLocation.resolve(storageKey);
        try {
            Files.write(targetLocation, data, StandardOpenOption.CREATE, StandardOpenOption.TRUNCATE_EXISTING);
        } catch (IOException e) {
            throw new RuntimeException("Failed to store photo bytes for key " + storageKey, e);
        }
    }

    public byte[] loadBytes(String storageKey) {
        Path filePath = this.storageLocation.resolve(storageKey).normalize();
        try {
            return Files.readAllBytes(filePath);
        } catch (IOException e) {
            throw new ResourceNotFoundException("Photo file not found on disk");
        }
    }

    public Resource loadPhotoAsResource(String storageKey) {
        try {
            Path filePath = this.storageLocation.resolve(storageKey).normalize();
            Resource resource = new UrlResource(filePath.toUri());
            if (resource.exists() && resource.isReadable()) {
                return resource;
            } else {
                throw new ResourceNotFoundException("Photo not found: " + storageKey);
            }
        } catch (MalformedURLException e) {
            throw new ResourceNotFoundException("Photo not found: " + storageKey);
        }
    }

    public boolean deletePhoto(String storageKey) {
        try {
            Path filePath = this.storageLocation.resolve(storageKey).normalize();
            return Files.deleteIfExists(filePath);
        } catch (IOException e) {
            return false;
        }
    }
}
