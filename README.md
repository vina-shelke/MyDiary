# MyDiary — A Private Digital Journal

**MyDiary** is a responsive, private digital journal designed for people who want to preserve personal memories, express emotions, attach photographs, and personalize their journaling experience.

It feels like a thoughtfully bound personal notebook with an editorial aesthetic (warm ivory, soft cream, muted lavender, dusty mauve, and deep espresso typography) rather than a productivity dashboard.

---

## 1. Technology Stack

* **Frontend:** React 19, Vite 8, pure CSS variables with reusable components
* **Backend:** Java 21, Spring Boot 3.4.3, Spring Data JPA, Spring Security, Hibernate 6.6
* **Database:** MySQL with UTF-8 (`utf8mb4`) encoding
* **Authentication:** Stateless JWT (HMAC-SHA256) with BCrypt password hashing & rate limiting
* **Storage:** Private local photo storage with owner-verified streaming endpoints (`/api/photos/{id}`)
* **Build Tools:** Maven 3.10 (backend) and npm (frontend)

---

## 2. Key Features

1. **Editorial Journal Interface**:
   - Refined typography: Cormorant Garamond serif for titles and Plus Jakarta Sans for UI.
   - Warm color palette: Ivory/cream light mode, cozy dark espresso mode, with five elegant accents (Mauve, Lavender, Terracotta, Sage, Slate).
   - Paper styles: Clean Ivory, Ruled Notebook, Subtle Grain, and Delicate Grid.
   - No unnecessary emojis or generic dashboard widgets.

2. **Custom Date Logic (Critical Requirement)**:
   - Does **not** display empty calendar month grids.
   - Users manually select the date of memory (including past dates for older reflections).
   - Supports multiple distinct entries on the same date without overwriting or merging.
   - Entry list is sorted chronologically with newest memory date first.
   - Entry dates can be freely edited.

3. **Photo Memories**:
   - Attach multiple photographs (JPEG, PNG, WebP) with per-image captions.
   - Live client-side thumbnail previews before saving.
   - Stored in a private, protected directory on the server (`backend/uploads/photos/`).
   - Photos can only be accessed by their authenticated owner.

4. **Memory Box**:
   - Dedicated sanctuary for favorite entries with one-click starring and instant filter.

5. **Rediscover Memories ("On This Day")**:
   - Prominently surfaces throwbacks from the same day in previous years if they exist.

6. **Search, Mood & Tag Filtering**:
   - Full-text search across titles and diary content.
   - Optional moods: Happy, Calm, Grateful, Sad, Anxious, Hopeful.
   - Dynamic tag chips.

7. **Full Backup Export & Restore**:
   - User-controlled export generates a standard ZIP archive containing `manifest.json`, `entries.json`, `preferences.json`, and an `attachments/` folder with binary photos.
   - Transaction-safe restore validates archives and imports entries without data loss.

---

## 3. Database Schema

The database `mydiary_db` is normalized with foreign keys and cascade rules:

- **`users`**: `id`, `display_name`, `email` (unique), `password_hash`, `created_at`, `updated_at`
- **`diary_entries`**: `id`, `user_id` (FK), `entry_date` (DATE, indexed), `title`, `content` (LONGTEXT), `mood`, `is_favorite` (indexed), `created_at`, `updated_at`
- **`diary_photos`**: `id`, `entry_id` (FK cascade), `user_id` (FK cascade), `storage_key`, `original_filename`, `mime_type`, `file_size`, `caption`, `created_at`
- **`diary_tags`**: `id`, `user_id` (FK cascade), `name`
- **`entry_tags`**: `entry_id` (FK cascade), `tag_id` (FK cascade)
- **`user_preferences`**: `id`, `user_id` (FK cascade, unique), `theme`, `accent_color`, `font_size`, `page_style`, `updated_at`

---

## 4. Running the Application

### Prerequisites
* MySQL running on `127.0.0.1:3306`
* Java 21 & Maven 3
* Node.js 20+ & npm


### Database Initialization
```bash
mysql -u root -e "CREATE DATABASE IF NOT EXISTS mydiary_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

### Backend (Spring Boot)
```bash
cd backend
export JAVA_HOME="/opt/homebrew/opt/openjdk@21"
export PATH="$JAVA_HOME/bin:$PATH"
mvn spring-boot:run
```
The backend starts on `http://localhost:8080`.

### Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev -- --host 127.0.0.1 --port 5174
```
Access the application at `http://127.0.0.1:5174`. The frontend automatically proxies `/api` requests to the Spring Boot backend on port 8080.

---

## 5. Running Tests

### Backend Unit & Integration Tests
```bash
cd backend
mvn test
```
Runs 7 test scenarios covering registration, past dates, same-date multi-entries, keyword search, favorites, cross-user isolation, and backup export/restore.

### End-to-End Test Suite
```bash
python3 scratch/test_e2e.py
```
Validates all 14 scenarios through HTTP endpoints against the live application.
