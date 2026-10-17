package com.mydiary.repository;

import com.mydiary.entity.DiaryEntry;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DiaryEntryRepository extends JpaRepository<DiaryEntry, Long>, JpaSpecificationExecutor<DiaryEntry> {

    Optional<DiaryEntry> findByIdAndUserId(Long id, Long userId);

    List<DiaryEntry> findByUserIdOrderByEntryDateDescCreatedAtDesc(Long userId);

    List<DiaryEntry> findByUserIdAndIsFavoriteTrueOrderByEntryDateDescCreatedAtDesc(Long userId);

    @Query("SELECT e FROM DiaryEntry e WHERE e.user.id = :userId " +
           "AND MONTH(e.entryDate) = :month " +
           "AND DAY(e.entryDate) = :day " +
           "AND YEAR(e.entryDate) < :year " +
           "ORDER BY e.entryDate DESC")
    List<DiaryEntry> findOnThisDayMemories(
            @Param("userId") Long userId,
            @Param("month") int month,
            @Param("day") int day,
            @Param("year") int year
    );

    @Query("SELECT DISTINCT e.mood FROM DiaryEntry e WHERE e.user.id = :userId AND e.mood IS NOT NULL AND e.mood != ''")
    List<String> findDistinctMoodsByUserId(@Param("userId") Long userId);
}
