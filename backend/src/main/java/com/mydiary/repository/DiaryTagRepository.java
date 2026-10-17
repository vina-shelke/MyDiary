package com.mydiary.repository;

import com.mydiary.entity.DiaryTag;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DiaryTagRepository extends JpaRepository<DiaryTag, Long> {
    Optional<DiaryTag> findByUserIdAndNameIgnoreCase(Long userId, String name);
    List<DiaryTag> findByUserIdOrderByNameAsc(Long userId);
}
