package com.mydiary.service;

import com.mydiary.dto.PhotoDto;
import com.mydiary.entity.DiaryEntry;
import com.mydiary.entity.DiaryPhoto;
import com.mydiary.entity.User;
import com.mydiary.exception.ResourceNotFoundException;
import com.mydiary.exception.UnauthorizedException;
import com.mydiary.repository.DiaryEntryRepository;
import com.mydiary.repository.DiaryPhotoRepository;
import com.mydiary.repository.UserRepository;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.util.ArrayList;
import java.util.List;

@Service
public class PhotoService {

    private final DiaryPhotoRepository photoRepository;
    private final DiaryEntryRepository entryRepository;
    private final UserRepository userRepository;
    private final PhotoStorageService photoStorageService;

    public PhotoService(DiaryPhotoRepository photoRepository,
                        DiaryEntryRepository entryRepository,
                        UserRepository userRepository,
                        PhotoStorageService photoStorageService) {
        this.photoRepository = photoRepository;
        this.entryRepository = entryRepository;
        this.userRepository = userRepository;
        this.photoStorageService = photoStorageService;
    }

    @Transactional
    public List<PhotoDto> uploadPhotos(Long userId, Long entryId, List<MultipartFile> files, List<String> captions, List<String> nonces, List<String> encryptedMetadataList) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        DiaryEntry entry = entryRepository.findByIdAndUserId(entryId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Diary entry not found"));

        List<PhotoDto> result = new ArrayList<>();

        for (int i = 0; i < files.size(); i++) {
            MultipartFile file = files.get(i);
            String caption = (captions != null && i < captions.size()) ? captions.get(i) : null;
            String nonce = (nonces != null && i < nonces.size()) ? nonces.get(i) : null;
            String encryptedMetadata = (encryptedMetadataList != null && i < encryptedMetadataList.size()) ? encryptedMetadataList.get(i) : null;

            String storageKey = photoStorageService.storePhoto(file);

            DiaryPhoto photo;
            if (StringUtils.hasText(nonce)) {
                photo = new DiaryPhoto(
                        entry,
                        user,
                        storageKey,
                        file.getSize(),
                        nonce,
                        encryptedMetadata,
                        1
                );
            } else {
                photo = new DiaryPhoto(
                        entry,
                        user,
                        storageKey,
                        file.getOriginalFilename() != null ? file.getOriginalFilename() : "photo.jpg",
                        file.getContentType() != null ? file.getContentType() : "image/jpeg",
                        file.getSize(),
                        caption
                );
            }

            DiaryPhoto saved = photoRepository.save(photo);
            if (saved.isEncrypted()) {
                result.add(new PhotoDto(
                        saved.getId(),
                        saved.getFileSize(),
                        saved.getNonce(),
                        saved.getEncryptedMetadata(),
                        saved.getEncryptionVersion(),
                        saved.getCreatedAt(),
                        "/api/photos/" + saved.getId()
                ));
            } else {
                result.add(new PhotoDto(
                        saved.getId(),
                        saved.getOriginalFilename(),
                        saved.getMimeType(),
                        saved.getFileSize(),
                        saved.getCaption(),
                        saved.getCreatedAt(),
                        "/api/photos/" + saved.getId()
                ));
            }
        }

        return result;
    }

    // Overload for backward compatibility
    @Transactional
    public List<PhotoDto> uploadPhotos(Long userId, Long entryId, List<MultipartFile> files, List<String> captions) {
        return uploadPhotos(userId, entryId, files, captions, null, null);
    }

    @Transactional(readOnly = true)
    public PhotoResource getPhotoResource(Long userId, Long photoId) {
        DiaryPhoto photo = photoRepository.findById(photoId)
                .orElseThrow(() -> new ResourceNotFoundException("Photo not found"));

        if (!photo.getUser().getId().equals(userId)) {
            throw new UnauthorizedException("You do not have permission to access this photo");
        }

        Resource resource = photoStorageService.loadPhotoAsResource(photo.getStorageKey());
        return new PhotoResource(resource, photo.getMimeType(), photo.getOriginalFilename());
    }

    @Transactional
    public PhotoDto updateCaption(Long userId, Long photoId, String newCaption) {
        DiaryPhoto photo = photoRepository.findById(photoId)
                .orElseThrow(() -> new ResourceNotFoundException("Photo not found"));

        if (!photo.getUser().getId().equals(userId)) {
            throw new UnauthorizedException("You do not have permission to update this photo");
        }

        photo.setCaption(newCaption);
        DiaryPhoto updated = photoRepository.save(photo);

        return new PhotoDto(
                updated.getId(),
                updated.getOriginalFilename(),
                updated.getMimeType(),
                updated.getFileSize(),
                updated.getCaption(),
                updated.getCreatedAt(),
                "/api/photos/" + updated.getId()
        );
    }

    @Transactional
    public void deletePhoto(Long userId, Long photoId) {
        DiaryPhoto photo = photoRepository.findById(photoId)
                .orElseThrow(() -> new ResourceNotFoundException("Photo not found"));

        if (!photo.getUser().getId().equals(userId)) {
            throw new UnauthorizedException("You do not have permission to delete this photo");
        }

        photoStorageService.deletePhoto(photo.getStorageKey());
        photoRepository.delete(photo);
    }

    public static class PhotoResource {
        private final Resource resource;
        private final String mimeType;
        private final String filename;

        public PhotoResource(Resource resource, String mimeType, String filename) {
            this.resource = resource;
            this.mimeType = mimeType;
            this.filename = filename;
        }

        public Resource getResource() { return resource; }
        public String getMimeType() { return mimeType; }
        public String getFilename() { return filename; }
    }
}
