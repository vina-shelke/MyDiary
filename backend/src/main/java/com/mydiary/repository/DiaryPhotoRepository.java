package com.mydiary.repository;

import com.mydiary.entity.DiaryPhoto;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DiaryPhotoRepository extends JpaRepository<DiaryPhoto, Long> {
    Optional<DiaryPhoto> findByIdAndUserId(Long id, Long userId);
    List<DiaryPhoto> findByEntryId(Long entryId);
    List<DiaryPhoto> findByEntryIdOrderByDisplayOrderAscCreatedAtAsc(Long entryId);
}
