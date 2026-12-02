# MyDiary — Offline-First Encrypted Personal Journal & Android App

**MyDiary** is a private, editorial-grade personal journal built with **React + Vite** and packaged as a standalone **Android application via Capacitor**. Every diary entry, photo, voice recording, drawing, diagram, mood record, and preference is stored **100% locally on your device** in app-private storage using **AES-256-GCM encrypted JSON and binary files** — with no external database, no SQLite, no IndexedDB dependency, and no internet requirement.

---

## 1. Main Features

- **Offline-First Encrypted File Storage**: Stores entries (`MyDiary/diary/entries/entry_<id>.enc`), attachments (`MyDiary/media/{photos,voice-notes,attachments}/`), metadata (`profile.enc`, `index.enc`, `settings.enc`, `mood-history.enc`), and backups (`MyDiary/backups/`) in Android app-private storage (or Web OPFS in browser preview).
- **Zero-Knowledge Security & Unlock Options**:
  - Client-side **AES-256-GCM** encryption with unique CSPRNG 12-byte nonces and **PBKDF2-HMAC-SHA256** (600,000 iterations) key derivation.
  - Android Keystore hardware-backed key protection (`SecureVault` native plugin), **Quick PIN** unlock with 5-attempt lockout cooldown, and optional **Biometric** unlock.
  - Emergency **Recovery Kit** export/import and **Privacy Curtain** (instant veil + inactivity auto-lock + blur on app/tab switch).
- **Rich Editorial Writing Studio**:
  - Markdown toolbar with interactive checklists, live formatting preview, custom templates, writing prompts, Focus Mode, countdown timer, and dual-channel ambient soundscape mixer.
  - Multi-modal memories: **Photos** (with captions & viewer), **Voice Notes** (built-in audio recorder/player), **Hand-Drawn Sketches & Diagrams** (`DrawingStudioModal`), Wax Seals, Margin Stickers, Linked Memories, and Time-Capsule Sealing (`sealedUntil`).
  - Automatic draft preservation across interruptions.
- **Discovery, Reflection & Keepsakes**:
  - **Timeline** grouped cleanly with full-text search, Mood & Tag pills, Memory Box Favorites, and **Custom Filter Builder** (save/edit custom filter presets and sort orders).
  - **On This Day** multi-year memory throwbacks.
  - **Mood Garden & Journaling Rhythm Heatmap** visualizing emotional blossoms and writing streaks.
  - **Calendar View**, **Journal Insights**, **Media Gallery**, **Share Card Studio**, and **Keepsake Bound Book** (Markdown export + Print/PDF view).
- **Theme & Wallpaper Studio**: Light/dark themes, curated editorial palettes, locally bundled fonts (`@fontsource/*`), paper styles, reading font scaling, and custom wallpapers.
- **Encrypted ZIP Backup & Restore**: Create offline encrypted `.zip` backups (`fflate`), inspect duplicates safely before restoring (`skip`, `duplicate`, or `overwrite`), and share via native Android share sheet (`@capacitor/share`).
- **Daily Reflection Reminders**: Local device notifications (`@capacitor/local-notifications`) and in-app reflection nudges.

---

## 2. Screenshots

> Replace the placeholders below with screenshots captured from your emulator/device or browser build before publishing.

| Timeline & Editorial Themes | Writing Studio & Sketches | Mood Garden & Insights |
|---|---|---|
| `![Timeline Screenshot](docs/screenshots/timeline-placeholder.png)` | `![Editor Screenshot](docs/screenshots/editor-placeholder.png)` | `![Garden Screenshot](docs/screenshots/garden-placeholder.png)` |

---

## 3. Technology Stack

- **Frontend**: React 19, Vite 8, CSS Custom Properties, `@fontsource/*` (offline bundled typography), `fflate`
- **Mobile / Android**: Capacitor 7 (`@capacitor/app`, `@capacitor/filesystem`, `@capacitor/keyboard`, `@capacitor/local-notifications`, `@capacitor/share`, `@capacitor/splash-screen`, `@capacitor/status-bar`), custom Android Keystore `SecureVaultPlugin`, Gradle, Java 21
- **Security**: Web Crypto API (`AES-GCM`, `PBKDF2`, `SHA-256`) + Android Keystore (`AES/GCM/NoPadding` + BiometricPrompt)
- **Tooling & Testing**: `oxlint`, Node.js crypto/storage/offline E2EE test suites
- **Optional Legacy Sync Backend (`backend/`)**: Java 21, Spring Boot 3.4.3, Spring Security, HMAC-SHA256 JWT (`jjwt`), MySQL (not required for offline/Android operation)

---

## 4. Project Folder Structure

```text
MyDiary/
├── .env.example                      # Safe template for optional backend env vars
├── .gitignore                        # Excludes secrets, uploads, builds, backups, keystores
├── package.json                      # Root convenience scripts (dev, build, visual-editor)
├── README.md
├── frontend/
│   ├── capacitor.config.json         # Capacitor app config (com.mydiary.app)
│   ├── package.json                  # Frontend dependencies & scripts
│   ├── vite.config.js                # Vite configuration (base: './' for Capacitor)
│   ├── public/                       # Manifest, service worker, favicon
│   ├── src/
│   │   ├── components/               # UI views & modals (Editor, Garden, Calendar, Book, Settings...)
│   │   ├── contexts/                 # AuthContext, ThemeContext, VaultContext
│   │   ├── crypto/                   # AES-256-GCM & PBKDF2 Web Crypto utilities
│   │   ├── services/                 # Offline-first API abstraction
│   │   ├── storage/                  # Encrypted file engine, localFileStore (OPFS/Capacitor), SecureVault
│   │   ├── styles/                   # Editorial CSS themes & responsive layout rules
│   │   └── utils/                    # Markdown, filters, drafts, insights, reminders, share, wallpapers
│   └── android/                      # Capacitor Android Studio project & native SecureVaultPlugin
├── backend/                          # Optional Spring Boot backend (legacy/server mode)
└── tools/visual-editor/              # Local design preview helper
```

---

## 5. Prerequisites

- **Frontend / Web**: Node.js 20+ and npm
- **Android Build**:
  - Java 21 (JDK 21)
  - Android SDK (`ANDROID_HOME` configured with SDK Platform 35, Build Tools 35.0.0 / 34.0.0, and `platform-tools` / `adb`)
- **Optional Backend**: Java 21, Maven 3.9+, MySQL 8+

---

## 6. Installation & Environment Setup

### 1. Clone and install frontend dependencies
```bash
cd frontend
npm install
```

### 2. Environment variables (optional backend only)
The standalone offline/Android frontend requires **no `.env` file** and embeds **zero secret keys**.

If you run the optional Spring Boot backend (`backend/`), copy `.env.example` to `.env` (never commit `.env`):
```bash
cp .env.example .env
```

| Variable | Required | Used In | Description |
|---|---|---|---|
| `JWT_SECRET` | **Yes** (backend startup fails if missing or `< 32` bytes) | `backend/src/main/resources/application.yml`, `JwtTokenProvider.java` | HMAC-SHA256 signing secret (generate via `openssl rand -base64 48`) |
| `SPRING_DATASOURCE_URL` | Optional (defaults to `127.0.0.1:3306/mydiary_db`) | `backend/src/main/resources/application.yml` | MySQL JDBC connection URL |
| `SPRING_DATASOURCE_USERNAME` | Optional (defaults to `root`) | `backend/src/main/resources/application.yml` | MySQL database username |
| `SPRING_DATASOURCE_PASSWORD` | Optional (defaults to empty) | `backend/src/main/resources/application.yml` | MySQL database password |
| `STORAGE_UPLOAD_DIR` | Optional (defaults to `./uploads/photos`) | `backend/src/main/resources/application.yml`, `PhotoStorageService.java` | Backend upload directory |

> **Vite Security Note**: Never add sensitive secrets with a `VITE_` prefix — all `VITE_*` variables are bundled into public client JavaScript.

---

## 7. Running Locally

### Web / Browser Preview
```bash
cd frontend
npm run dev -- --host 127.0.0.1 --port 5174
```
Open `http://127.0.0.1:5174`. In a browser, encrypted files persist locally using **Origin Private File System (OPFS)** (with local fallback only if OPFS is unavailable).

### Optional Legacy Backend (only if testing server mode)
```bash
export JWT_SECRET="$(openssl rand -base64 48)"
cd backend
mvn spring-boot:run
```

---

## 8. Building for Production & Android

### Production Web Bundle & Lint Check
```bash
cd frontend
npm run lint
npm run build
```

### Sync & Build Android Debug APK
Ensure `ANDROID_HOME` points to your Android SDK (e.g. `~/Library/Android/sdk` on macOS) and `frontend/android/local.properties` sets `sdk.dir=...` (automatically excluded from Git):

```bash
cd frontend
npm run build
npx cap sync android
cd android
./gradlew assembleDebug --no-daemon
```

The generated debug APK will be written to:
`frontend/android/app/build/outputs/apk/debug/app-debug.apk`

Install onto a USB-connected Android device (with USB Debugging enabled):
```bash
adb install -r frontend/android/app/build/outputs/apk/debug/app-debug.apk
```

---

## 9. Storage, Security & Privacy Notes

- **App-Private Filesystem Only**: On Android, diary entries, media, metadata, and local backups live under `@capacitor/filesystem` `Directory.Data` inside `MyDiary/` (sandboxed to the app UID; no broad shared-storage permission is requested).
- **Encrypted at Rest**: Diary entries, attachment metadata, media binaries, search index, mood history, settings, and user profile metadata are encrypted with **AES-256-GCM** using fresh 96-bit CSPRNG nonces and verified via SHA-256 checksums on read.
- **Zero-Knowledge Keys**: Plaintext passphrases and PINs are never persisted. Quick PIN unlock derives a key-wrapping key via 600,000 PBKDF2-SHA256 iterations and enforces a 5-attempt lockout cooldown; native Android unlock can seal the Vault Encryption Key via Android Keystore (`SecureVaultPlugin`).
- **Atomic Writes & Self-Healing**: Writes use temporary staging files before commit and can rebuild a corrupted `index.enc` from individual `.enc` entry files without losing readable entries.
- **Repository Hygiene**: Personal diary folders (`MyDiary/`, `backups/`, `backend/uploads/`), `.env`, keystores (`*.jks`, `*.keystore`, `*.p12`, `*.pem`, `*.key`), built `.apk`/`.aab` files, and local scratch artifacts are excluded by `.gitignore`.

---

## 10. Known Limitations

- **Single-Device Local-First Model**: When running offline/on Android without manual backup transfer, entries live solely on that device; export an encrypted `.zip` backup (and keep your Recovery Kit) before uninstalling or switching phones.
- **Browser Voice Dictation / Audio Capture**: Microphone recording (`MediaRecorder`) and Web Speech dictation depend on browser/Android WebView microphone permissions and HTTPS/localhost secure contexts.
- **Full Spring Boot Integration Suite**: Running `backend/src/test/java/com/mydiary/MyDiaryApplicationTests.java` requires a live MySQL instance, whereas `JwtTokenProviderTest` runs standalone.
- **Biometrics in Browser Preview**: Hardware Android Keystore biometric prompt is available on Capacitor Android devices; desktop browsers display a non-blocking informational notice and continue supporting Passphrase, Quick PIN, and Recovery Key unlock.
