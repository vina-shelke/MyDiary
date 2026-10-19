-- =====================================================================
-- MyDiary Database Schema (MySQL 8.0+)
-- Supports End-to-End Encryption (E2EE), Private Vault & Secure Recovery
-- =====================================================================

CREATE DATABASE IF NOT EXISTS mydiary_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE mydiary_db;

-- 1. Users
CREATE TABLE IF NOT EXISTS users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(191) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    display_name VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. User Preferences (Themes, accents, layout)
CREATE TABLE IF NOT EXISTS user_preferences (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE,
    theme_id VARCHAR(50) DEFAULT 'warm-paper',
    accent_color VARCHAR(30) DEFAULT 'rose-gold',
    font_family VARCHAR(50) DEFAULT 'serif',
    layout_mode VARCHAR(30) DEFAULT 'grid',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_user_preferences_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. User Vaults (E2EE Vault Encryption Key metadata & wrapped key)
CREATE TABLE IF NOT EXISTS user_vaults (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE,
    encrypted_vault_key TEXT NOT NULL,
    key_nonce VARCHAR(64) NOT NULL,
    kdf_salt VARCHAR(128) NOT NULL,
    kdf_algorithm VARCHAR(32) NOT NULL DEFAULT 'PBKDF2-HMAC-SHA256',
    kdf_iterations INT NOT NULL DEFAULT 600000,
    vault_version INT NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_user_vaults_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Diary Entries (Encrypted payload, nonces, and metadata)
CREATE TABLE IF NOT EXISTS diary_entries (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    entry_date DATE NOT NULL,
    title VARCHAR(255) NULL,
    content LONGTEXT NULL,
    mood VARCHAR(50) NULL,
    is_favorite BOOLEAN DEFAULT FALSE,
    encrypted_data LONGTEXT NULL,
    nonce VARCHAR(64) NULL,
    encryption_version INT DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_user_entry_date (user_id, entry_date),
    INDEX idx_user_favorite (user_id, is_favorite),
    CONSTRAINT fk_diary_entries_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Tags
CREATE TABLE IF NOT EXISTS diary_tags (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    name VARCHAR(50) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uk_user_tag (user_id, name),
    CONSTRAINT fk_diary_tags_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Entry Tags (Join table)
CREATE TABLE IF NOT EXISTS entry_tags (
    entry_id BIGINT NOT NULL,
    tag_id BIGINT NOT NULL,
    PRIMARY KEY (entry_id, tag_id),
    CONSTRAINT fk_entry_tags_entry FOREIGN KEY (entry_id) REFERENCES diary_entries(id) ON DELETE CASCADE,
    CONSTRAINT fk_entry_tags_tag FOREIGN KEY (tag_id) REFERENCES diary_tags(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Diary Photos (Encrypted photos & captions)
CREATE TABLE IF NOT EXISTS diary_photos (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    entry_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    storage_key VARCHAR(255) NOT NULL UNIQUE,
    original_filename VARCHAR(255) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    file_size BIGINT NOT NULL,
    caption TEXT NULL,
    attachment_type VARCHAR(50) DEFAULT 'photo',
    display_order INT DEFAULT 0,
    nonce VARCHAR(64) NULL,
    encrypted_metadata TEXT NULL,
    encryption_version INT DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_photo_entry (entry_id),
    CONSTRAINT fk_diary_photos_entry FOREIGN KEY (entry_id) REFERENCES diary_entries(id) ON DELETE CASCADE,
    CONSTRAINT fk_diary_photos_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
