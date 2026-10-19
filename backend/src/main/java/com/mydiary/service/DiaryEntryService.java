package com.mydiary.service;

import com.mydiary.dto.*;
import com.mydiary.entity.DiaryEntry;
import com.mydiary.entity.DiaryPhoto;
import com.mydiary.entity.DiaryTag;
import com.mydiary.entity.User;
import com.mydiary.exception.ResourceNotFoundException;
import com.mydiary.repository.DiaryEntryRepository;
import com.mydiary.repository.DiaryTagRepository;
import com.mydiary.repository.UserRepository;
import jakarta.persistence.criteria.*;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class DiaryEntryService {

    private final DiaryEntryRepository entryRepository;
    private final UserRepository userRepository;
    private final DiaryTagRepository tagRepository;
    private final PhotoStorageService photoStorageService;

    public DiaryEntryService(DiaryEntryRepository entryRepository,
                             UserRepository userRepository,
                             DiaryTagRepository tagRepository,
                             PhotoStorageService photoStorageService) {
        this.entryRepository = entryRepository;
        this.userRepository = userRepository;
        this.tagRepository = tagRepository;
        this.photoStorageService = photoStorageService;
    }

    @Transactional
    public EntryResponseDto createEntry(Long userId, EntryRequestDto request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        DiaryEntry entry = new DiaryEntry();
        entry.setUser(user);
        entry.setEntryDate(request.getEntryDate());
        entry.setFavorite(request.isFavorite());

        if (StringUtils.hasText(request.getEncryptedData())) {
            entry.setEncryptedData(request.getEncryptedData());
            entry.setNonce(request.getNonce());
            entry.setEncryptionVersion(request.getEncryptionVersion() != null ? request.getEncryptionVersion() : 1);
            entry.setTitle("");
            entry.setContent("");
            entry.setMood(null);
        } else {
            entry.setTitle(request.getTitle() != null ? request.getTitle().trim() : "");
            entry.setContent(request.getContent() != null ? request.getContent().trim() : "");
            entry.setMood(StringUtils.hasText(request.getMood()) ? request.getMood().trim().toLowerCase() : null);
        }

        if (request.getTags() != null && !request.getTags().isEmpty()) {
            List<DiaryTag> tags = resolveTags(user, request.getTags());
            entry.setTags(tags);
        }

        DiaryEntry saved = entryRepository.save(entry);
        return toDto(saved);
    }

    @Transactional(readOnly = true)
    public EntryResponseDto getEntry(Long userId, Long entryId) {
        DiaryEntry entry = entryRepository.findByIdAndUserId(entryId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Diary entry not found"));
        return toDto(entry);
    }

    @Transactional
    public EntryResponseDto updateEntry(Long userId, Long entryId, EntryRequestDto request) {
        DiaryEntry entry = entryRepository.findByIdAndUserId(entryId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Diary entry not found"));

        if (request.getEntryDate() != null) {
            entry.setEntryDate(request.getEntryDate());
        }
        entry.setFavorite(request.isFavorite());

        if (StringUtils.hasText(request.getEncryptedData())) {
            entry.setEncryptedData(request.getEncryptedData());
            entry.setNonce(request.getNonce());
            if (request.getEncryptionVersion() != null) {
                entry.setEncryptionVersion(request.getEncryptionVersion());
            }
            entry.setTitle("");
            entry.setContent("");
            entry.setMood(null);
        } else {
            if (request.getTitle() != null) {
                entry.setTitle(request.getTitle().trim());
            }
            if (request.getContent() != null) {
                entry.setContent(request.getContent().trim());
            }
            entry.setMood(StringUtils.hasText(request.getMood()) ? request.getMood().trim().toLowerCase() : null);
        }

        if (request.getTags() != null) {
            List<DiaryTag> tags = resolveTags(entry.getUser(), request.getTags());
            entry.setTags(tags);
        }

        DiaryEntry updated = entryRepository.save(entry);
        return toDto(updated);
    }

    @Transactional
    public void deleteEntry(Long userId, Long entryId) {
        DiaryEntry entry = entryRepository.findByIdAndUserId(entryId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Diary entry not found"));

        // Delete all photo files from disk
        if (entry.getPhotos() != null) {
            for (DiaryPhoto photo : entry.getPhotos()) {
                photoStorageService.deletePhoto(photo.getStorageKey());
            }
        }

        entryRepository.delete(entry);
    }

    @Transactional
    public EntryResponseDto toggleFavorite(Long userId, Long entryId) {
        DiaryEntry entry = entryRepository.findByIdAndUserId(entryId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Diary entry not found"));

        entry.setFavorite(!entry.isFavorite());
        DiaryEntry updated = entryRepository.save(entry);
        return toDto(updated);
    }

    @Transactional(readOnly = true)
    public List<EntryResponseDto> listEntries(Long userId,
                                             String search,
                                             String mood,
                                             String tag,
                                             LocalDate startDate,
                                             LocalDate endDate,
                                             Boolean favoriteOnly) {

        Specification<DiaryEntry> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            // Strictly filter by current authenticated user
            predicates.add(cb.equal(root.get("user").get("id"), userId));

            if (StringUtils.hasText(search)) {
                String searchPattern = "%" + search.trim().toLowerCase() + "%";
                Predicate titleMatch = cb.like(cb.lower(root.get("title")), searchPattern);
                Predicate contentMatch = cb.like(cb.lower(root.get("content")), searchPattern);
                predicates.add(cb.or(titleMatch, contentMatch));
            }

            if (StringUtils.hasText(mood)) {
                predicates.add(cb.equal(cb.lower(root.get("mood")), mood.trim().toLowerCase()));
            }

            if (Boolean.TRUE.equals(favoriteOnly)) {
                predicates.add(cb.isTrue(root.get("isFavorite")));
            }

            if (startDate != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("entryDate"), startDate));
            }

            if (endDate != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("entryDate"), endDate));
            }

            if (StringUtils.hasText(tag)) {
                Join<DiaryEntry, DiaryTag> tagJoin = root.join("tags", JoinType.INNER);
                predicates.add(cb.equal(cb.lower(tagJoin.get("name")), tag.trim().toLowerCase()));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Sort sort = Sort.by(Sort.Order.desc("entryDate"), Sort.Order.desc("createdAt"));
        List<DiaryEntry> entries = entryRepository.findAll(spec, sort);

        return entries.stream().map(this::toDto).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<EntryResponseDto> getOnThisDayMemories(Long userId, LocalDate targetDate) {
        LocalDate date = (targetDate != null) ? targetDate : LocalDate.now();
        List<DiaryEntry> memories = entryRepository.findOnThisDayMemories(
                userId,
                date.getMonthValue(),
                date.getDayOfMonth(),
                date.getYear()
        );
        return memories.stream().map(this::toDto).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<String> getDistinctMoods(Long userId) {
        return entryRepository.findDistinctMoodsByUserId(userId);
    }

    @Transactional(readOnly = true)
    public List<String> getDistinctTags(Long userId) {
        return tagRepository.findByUserIdOrderByNameAsc(userId)
                .stream()
                .map(DiaryTag::getName)
                .collect(Collectors.toList());
    }

    private List<DiaryTag> resolveTags(User user, List<String> tagNames) {
        List<DiaryTag> resolved = new ArrayList<>();
        Set<String> processed = new HashSet<>();

        for (String rawName : tagNames) {
            if (!StringUtils.hasText(rawName)) continue;
            String name = rawName.trim();
            if (processed.add(name.toLowerCase())) {
                DiaryTag tag = tagRepository.findByUserIdAndNameIgnoreCase(user.getId(), name)
                        .orElseGet(() -> tagRepository.save(new DiaryTag(user, name)));
                resolved.add(tag);
            }
        }
        return resolved;
    }

    public EntryResponseDto toDto(DiaryEntry entry) {
        EntryResponseDto dto = new EntryResponseDto();
        dto.setId(entry.getId());
        dto.setEntryDate(entry.getEntryDate());
        dto.setTitle(entry.getTitle());
        dto.setContent(entry.getContent());
        dto.setMood(entry.getMood());
        dto.setFavorite(entry.isFavorite());
        dto.setCreatedAt(entry.getCreatedAt());
        dto.setUpdatedAt(entry.getUpdatedAt());

        dto.setEncryptedData(entry.getEncryptedData());
        dto.setNonce(entry.getNonce());
        dto.setEncryptionVersion(entry.getEncryptionVersion());
        dto.setEncrypted(entry.isEncrypted());

        if (entry.getTags() != null) {
            dto.setTags(entry.getTags().stream().map(DiaryTag::getName).sorted().collect(Collectors.toList()));
        }

        if (entry.getPhotos() != null) {
            dto.setPhotos(entry.getPhotos().stream().map(this::toPhotoDto).collect(Collectors.toList()));
        }

        return dto;
    }

    public PhotoDto toPhotoDto(DiaryPhoto photo) {
        if (photo.isEncrypted()) {
            return new PhotoDto(
                    photo.getId(),
                    photo.getFileSize(),
                    photo.getNonce(),
                    photo.getEncryptedMetadata(),
                    photo.getEncryptionVersion(),
                    photo.getCreatedAt(),
                    "/api/photos/" + photo.getId(),
                    photo.getAttachmentType(),
                    photo.getDisplayOrder()
            );
        }
        return new PhotoDto(
                photo.getId(),
                photo.getOriginalFilename(),
                photo.getMimeType(),
                photo.getFileSize(),
                photo.getCaption(),
                photo.getCreatedAt(),
                "/api/photos/" + photo.getId(),
                photo.getAttachmentType(),
                photo.getDisplayOrder()
        );
    }
}
