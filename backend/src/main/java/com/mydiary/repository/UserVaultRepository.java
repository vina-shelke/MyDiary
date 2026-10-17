package com.mydiary.repository;

import com.mydiary.entity.UserVault;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserVaultRepository extends JpaRepository<UserVault, Long> {
    Optional<UserVault> findByUserId(Long userId);
    boolean existsByUserId(Long userId);
}
