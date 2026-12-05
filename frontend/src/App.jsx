import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';
import { useAuth, AuthProvider } from './contexts/AuthContext';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import { VaultProvider, useVault } from './contexts/VaultContext';
import { api } from './services/api';
import { Header } from './components/Header';
import { DesktopSidebar } from './components/DesktopSidebar';
import { FilterBar } from './components/FilterBar';
import { EntryCard } from './components/EntryCard';
import { EntryDetailModal } from './components/EntryDetailModal';
import { EntryEditorModal } from './components/EntryEditorModal';
import { SettingsModal } from './components/SettingsModal';
import { ThemeStudioModal } from './components/ThemeStudioModal';
import { ThemePreviewBanner } from './components/ThemePreviewBanner';
import { WallpaperLayer } from './components/WallpaperLayer';
import { AuthModal } from './components/AuthModal';
import { VaultLockedBanner } from './components/VaultLockedBanner';
import { VaultUnlockModal } from './components/VaultUnlockModal';
import { VaultSetupModal } from './components/VaultSetupModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { OnThisDayBanner } from './components/OnThisDayBanner';
import { MoodGarden } from './components/MoodGarden';
import { MoodHeatmap } from './components/MoodHeatmap';
import { EmptyState } from './components/EmptyState';
import { KeepsakeBookModal } from './components/KeepsakeBookModal';
import { CalendarSheetModal } from './components/CalendarSheetModal';
import { JournalInsightsModal } from './components/JournalInsightsModal';
import { MediaGalleryModal } from './components/MediaGalleryModal';
import { RecoveryKitModal } from './components/RecoveryKitModal';
import { IconUser, IconBook, IconPlus, IconStar, IconFlower, IconCalendar, IconEyeOff, IconLock } from './components/Icons';
import { formatMonthYear, calculateStreak } from './utils/date';
import { toggleChecklistAtLine } from './utils/markdown';
import { parseEntryMetadata, embedMetadataComments, loadCustomMoods } from './utils/entryMetadata';
import { listOfflineOutbox, flushOfflineOutbox } from './utils/offlineOutbox';
import { loadReminderSettings, showDiaryNotification, syncNativeReminderSchedule } from './utils/reminders';
import {
  DEFAULT_FILTERS,
  normalizeFilters,
  normalizeSavedFiltersList,
  applyCustomFilters,
  isAnyFilterActive,
  loadSavedFilters,
  persistSavedFilters,
  moveSavedFilterItem
} from './utils/filters';

// Realistic preview memories for instant visual design editing in Antigravity Studio
const SAMPLE_PREVIEW_ENTRIES = [
  {
    id: 'sample-1',
    title: 'Autumn Walk & Amber Leaves',
    content: 'The air was crisp and scented with pine and woodsmoke. Walking under the golden maple trees reminded me to slow down and cherish these quiet afternoon moments.',
    entryDate: new Date().toISOString().split('T')[0],
    mood: 'peaceful',
    isFavorite: true,
    isEncrypted: true,
    tags: [{ id: 101, name: 'solitude' }, { id: 102, name: 'nature' }],
    photos: []
  },
  {
    id: 'sample-2',
    title: 'Morning Espresso & Planning Ahead',
    content: 'Warm cup in hand, watching steam rise against the cool window pane. Setting intentions for the upcoming weeks and feeling grounded.',
    entryDate: new Date(Date.now() - 86400000).toISOString().split('T')[0],
    mood: 'happy',
    isFavorite: false,
    isEncrypted: true,
    tags: [{ id: 103, name: 'morning' }, { id: 104, name: 'coffee' }],
    photos: []
  },
  {
    id: 'sample-3',
    title: 'Night Sky & Quiet Thoughts',
    content: 'Under a canopy of stars. Looking back on this year, every quiet step has led toward greater clarity and peace.',
    entryDate: new Date(Date.now() - 172800000).toISOString().split('T')[0],
    mood: 'thoughtful',
    isFavorite: true,
    isEncrypted: true,
    tags: [{ id: 105, name: 'reflection' }, { id: 106, name: 'gratitude' }],
    photos: []
  }
];

function DiaryContent() {
  const { currentUser, isAuthenticated, loading: authLoading } = useAuth();
  const { currentThemeObj } = useTheme();
  const {
    isUnlocked,
    decryptEntryData,
    encryptEntryData,
    vaultStatus,
    migratePlaintextEntries,
    lockVault
  } = useVault();

  // Visual Studio Preview Mode (auto-activated when loaded inside Visual Editor)
  const [studioPreviewMode, setStudioPreviewMode] = useState(() => {
    return typeof window !== 'undefined' && window.self !== window.top;
  });

  // Navigation: 'timeline' | 'memorybox' | 'garden' | 'calendar'
  const [currentView, setCurrentView] = useState('timeline');

  // Custom Filter state
  const [filters, setFilters] = useState(() => ({ ...DEFAULT_FILTERS }));
  const [savedFilters, setSavedFilters] = useState(() => loadSavedFilters(null));
  const [activeSavedFilterId, setActiveSavedFilterId] = useState(null);

  // Entries data (all raw entries loaded and decrypted in memory)
  const [allEntries, setAllEntries] = useState([]);
  const [loadingEntries, setLoadingEntries] = useState(false);
  const [onThisDayMemories, setOnThisDayMemories] = useState([]);

  // Modals & Overlays
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [editingEntry, setEditingEntry] = useState(null);
  const [editorInitialDate, setEditorInitialDate] = useState('');
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isThemeStudioOpen, setIsThemeStudioOpen] = useState(false);
  const [themeStudioTab, setThemeStudioTab] = useState('gallery');
  const [isKeepsakeBookOpen, setIsKeepsakeBookOpen] = useState(false);
  const [isInsightsOpen, setIsInsightsOpen] = useState(false);
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [isRecoveryKitOpen, setIsRecoveryKitOpen] = useState(false);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isVaultUnlockOpen, setIsVaultUnlockOpen] = useState(false);
  const [isVaultSetupOpen, setIsVaultSetupOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [isPrivacyCurtainOpen, setIsPrivacyCurtainOpen] = useState(false);
  const [blurOnTabHide, setBlurOnTabHide] = useState(() => {
    try {
      return localStorage.getItem('mydiary_blur_on_hide') === 'true';
    } catch {
      return false;
    }
  });
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [outboxCount, setOutboxCount] = useState(0);
  const [inAppReminderToast, setInAppReminderToast] = useState(null);
  const lastReminderDayRef = useRef('');

  const openThemeStudio = (tab = 'gallery') => {
    setThemeStudioTab(tab);
    setIsThemeStudioOpen(true);
  };

  const pinnedAppliedRef = useRef(false);

  // Load saved custom filters per user (plus sync with backend preferences if present)
  useEffect(() => {
    const uid = currentUser?.id || null;
    const localList = loadSavedFilters(uid);
    setSavedFilters(localList);

    if (!pinnedAppliedRef.current) {
      const pinned = localList.find(sf => sf.pinned);
      if (pinned) {
        setFilters(normalizeFilters(pinned.filters));
        setActiveSavedFilterId(pinned.id);
      }
      pinnedAppliedRef.current = true;
    }

    if (currentUser) {
      api.getPreferences()
        .then(pref => {
          if (pref?.customFilters) {
            try {
              const parsed = JSON.parse(pref.customFilters);
              if (Array.isArray(parsed)) {
                const normalized = normalizeSavedFiltersList(parsed);
                setSavedFilters(normalized);
                persistSavedFilters(uid, normalized);
                const pinned = normalized.find(sf => sf.pinned);
                if (pinned && !isAnyFilterActive(filters)) {
                  setFilters(normalizeFilters(pinned.filters));
                  setActiveSavedFilterId(pinned.id);
                }
              }
            } catch {
              // Ignore malformed backend customFilters JSON
            }
          }
        })
        .catch(() => {});
    }
  }, [currentUser?.id, currentUser]);

  const effectiveAuth = isAuthenticated || studioPreviewMode;
  const effectiveEntries = (allEntries && allEntries.length > 0)
    ? allEntries
    : (studioPreviewMode ? SAMPLE_PREVIEW_ENTRIES : []);

  // Listen for direct screen & modal switching commands from Visual Studio
  useEffect(() => {
    const handleVisualNav = (e) => {
      const data = e.detail || e.data;
      if (!data) return;
      const view = data.view || (data.type === 'NAVIGATE_VIEW' ? data.view : null);
      if (!view) return;

      // Close all modals first
      setIsEditorOpen(false);
      setIsSettingsOpen(false);
      setIsThemeStudioOpen(false);
      setIsKeepsakeBookOpen(false);
      setIsInsightsOpen(false);
      setIsGalleryOpen(false);
      setIsRecoveryKitOpen(false);
      setIsAuthOpen(false);
      setSelectedEntry(null);

      if (view === 'welcome') {
        setStudioPreviewMode(false);
        return;
      }

      setStudioPreviewMode(true);

      if (view === 'timeline') {
        setCurrentView('timeline');
      } else if (view === 'memorybox') {
        setCurrentView('memorybox');
      } else if (view === 'garden') {
        setCurrentView('garden');
      } else if (view === 'calendar') {
        setCurrentView('calendar');
      } else if (view === 'editor') {
        setEditingEntry(null);
        setEditorInitialDate('');
        setIsEditorOpen(true);
      } else if (view === 'theme-studio') {
        openThemeStudio('gallery');
      } else if (view === 'wallpaper') {
        openThemeStudio('wallpaper');
      } else if (view === 'settings') {
        setIsSettingsOpen(true);
      } else if (view === 'keepsake-book') {
        setIsKeepsakeBookOpen(true);
      } else if (view === 'insights') {
        setIsInsightsOpen(true);
      } else if (view === 'gallery') {
        setIsGalleryOpen(true);
      } else if (view === 'auth') {
        setIsAuthOpen(true);
      } else if (view === 'detail') {
        setSelectedEntry(effectiveEntries[0] || SAMPLE_PREVIEW_ENTRIES[0]);
      }
    };

    window.addEventListener('antigravity:navigate', handleVisualNav);
    window.addEventListener('message', handleVisualNav);
    return () => {
      window.removeEventListener('antigravity:navigate', handleVisualNav);
      window.removeEventListener('message', handleVisualNav);
    };
  }, [effectiveEntries]);

  // Load entries from backend & decrypt them
  const loadEntries = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoadingEntries(true);

    try {
      // Backend does not filter by search/mood/tag because encrypted content cannot be queried server-side
      const data = await api.listEntries({});
      const rawList = data || [];

      // Decrypt all entries client-side
      const decryptedList = await Promise.all(
        rawList.map(entry => decryptEntryData(entry))
      );

      setAllEntries(decryptedList);

      // Safe background migration: if vault is unlocked and legacy plaintext entries exist, upgrade them
      if (isUnlocked && migratePlaintextEntries) {
        const legacyPlaintext = rawList.filter(e => !e.isEncrypted);
        if (legacyPlaintext.length > 0) {
          migratePlaintextEntries(legacyPlaintext).then(migrated => {
            if (migrated > 0) {
              console.log(`[MyDiary E2EE] Transparently migrated ${migrated} plaintext entries to AES-256-GCM ciphertext.`);
            }
          });
        }
      }

      // Check on-this-day throwbacks (multi-year) from decrypted entries
      const todayStr = new Date().toISOString().split('T')[0];
      const todayMMDD = todayStr.slice(5);
      const throwbacks = decryptedList.filter(e => {
        return e.entryDate && e.entryDate.slice(5) === todayMMDD && e.entryDate !== todayStr;
      });
      setOnThisDayMemories(throwbacks);

    } catch (err) {
      console.error('Failed to load/decrypt entries:', err.message);
    } finally {
      setLoadingEntries(false);
    }
  }, [isAuthenticated, decryptEntryData, isUnlocked, migratePlaintextEntries]);

  // Refresh data on mount or auth/vault changes
  useEffect(() => {
    if (isAuthenticated) {
      loadEntries();
    } else {
      setAllEntries([]);
      setOnThisDayMemories([]);
    }
  }, [isAuthenticated, vaultStatus, isUnlocked, loadEntries]);

  // Automatically present VaultUnlockModal when local vault exists and is locked
  useEffect(() => {
    if (isAuthenticated && !studioPreviewMode && vaultStatus === 'locked' && !isAuthOpen) {
      setIsVaultUnlockOpen(true);
    } else if (vaultStatus === 'unlocked') {
      setIsVaultUnlockOpen(false);
      setIsVaultSetupOpen(false);
    }
  }, [isAuthenticated, studioPreviewMode, vaultStatus, isAuthOpen]);

  // One-time legacy browser data migration & native reminder sync
  useEffect(() => {
    if (isAuthenticated && isUnlocked && currentUser?.id) {
      api.migrateLegacyBrowserData(currentUser.id).catch(() => {});
    }
    syncNativeReminderSchedule(loadReminderSettings()).catch(() => {});
  }, [isAuthenticated, isUnlocked, currentUser?.id]);

  // Native Android SplashScreen, StatusBar, and Hardware Back Button handling
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    if (!authLoading) {
      SplashScreen.hide().catch(() => {});
    }
  }, [authLoading]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const isDark = Boolean(currentThemeObj?.isDark);
    StatusBar.setOverlaysWebView({ overlay: false }).catch(() => {});
    StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light }).catch(() => {});
    StatusBar.setBackgroundColor({ color: isDark ? '#1A1513' : '#FAF7F2' }).catch(() => {});
  }, [currentThemeObj]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let backHandle = null;
    CapApp.addListener('backButton', () => {
      if (isPrivacyCurtainOpen) {
        setIsPrivacyCurtainOpen(false);
        return;
      }
      if (confirmDeleteId) {
        setConfirmDeleteId(null);
        return;
      }
      if (isVaultUnlockOpen) {
        setIsVaultUnlockOpen(false);
        return;
      }
      if (isVaultSetupOpen) {
        setIsVaultSetupOpen(false);
        return;
      }
      if (isAuthOpen) {
        setIsAuthOpen(false);
        return;
      }
      if (isRecoveryKitOpen) {
        setIsRecoveryKitOpen(false);
        return;
      }
      if (isCalendarOpen) {
        setIsCalendarOpen(false);
        return;
      }
      if (isGalleryOpen) {
        setIsGalleryOpen(false);
        return;
      }
      if (isInsightsOpen) {
        setIsInsightsOpen(false);
        return;
      }
      if (isKeepsakeBookOpen) {
        setIsKeepsakeBookOpen(false);
        return;
      }
      if (isThemeStudioOpen) {
        setIsThemeStudioOpen(false);
        return;
      }
      if (isSettingsOpen) {
        setIsSettingsOpen(false);
        return;
      }
      if (isEditorOpen) {
        setIsEditorOpen(false);
        return;
      }
      if (selectedEntry) {
        setSelectedEntry(null);
        return;
      }
      if (currentView !== 'timeline') {
        setCurrentView('timeline');
        return;
      }
      CapApp.exitApp();
    }).then(handle => {
      backHandle = handle;
    }).catch(() => {});

    return () => {
      if (backHandle) backHandle.remove().catch(() => {});
    };
  }, [
    isPrivacyCurtainOpen,
    confirmDeleteId,
    isVaultUnlockOpen,
    isVaultSetupOpen,
    isAuthOpen,
    isRecoveryKitOpen,
    isCalendarOpen,
    isGalleryOpen,
    isInsightsOpen,
    isKeepsakeBookOpen,
    isThemeStudioOpen,
    isSettingsOpen,
    isEditorOpen,
    selectedEntry,
    currentView
  ]);

  // Refresh offline outbox count
  const refreshOutboxCount = useCallback(() => {
    const items = listOfflineOutbox(currentUser?.id || null);
    setOutboxCount(items.length);
  }, [currentUser?.id]);

  const handleSyncOutbox = useCallback(async () => {
    if (!currentUser?.id) return;
    try {
      const result = await flushOfflineOutbox(currentUser.id, api);
      refreshOutboxCount();
      if (result.synced > 0) {
        await loadEntries();
      }
    } catch {
      // Remain queued on failure
    }
  }, [currentUser?.id, refreshOutboxCount, loadEntries]);

  useEffect(() => {
    refreshOutboxCount();
  }, [refreshOutboxCount]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      handleSyncOutbox();
    };
    const handleOffline = () => {
      setIsOnline(false);
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [handleSyncOutbox]);

  // Privacy Curtain hotkey (Cmd/Ctrl+Shift+H) & optional auto-hide on tab switch
  useEffect(() => {
    if (!effectiveAuth) return;
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'h') {
        e.preventDefault();
        setIsPrivacyCurtainOpen(prev => !prev);
      }
    };
    const handleVisibility = () => {
      if (blurOnTabHide && document.hidden) {
        setIsPrivacyCurtainOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [effectiveAuth, blurOnTabHide]);

  const handleToggleBlurOnTabHide = () => {
    setBlurOnTabHide(prev => {
      const next = !prev;
      try {
        localStorage.setItem('mydiary_blur_on_hide', String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Daily reflection reminder check while app tab is open
  useEffect(() => {
    if (!effectiveAuth) return;
    const checkReminder = () => {
      const settings = loadReminderSettings();
      if (!settings?.enabled || !settings?.time) return;
      const now = new Date();
      const todayKey = now.toISOString().split('T')[0];
      if (lastReminderDayRef.current === todayKey) return;
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      if (`${hh}:${mm}` === settings.time) {
        lastReminderDayRef.current = todayKey;
        const body = settings.message || 'Take a quiet moment to capture today’s memory.';
        showDiaryNotification('MyDiary Reflection', body);
        setInAppReminderToast({ title: 'Evening Reflection', body });
      }
    };
    const id = window.setInterval(checkReminder, 30000);
    return () => window.clearInterval(id);
  }, [effectiveAuth]);

  // Client-side filtering, sorting & custom filters on decrypted entries
  const filteredEntries = useMemo(() => {
    return applyCustomFilters(effectiveEntries, filters, currentView);
  }, [effectiveEntries, filters, currentView]);

  // Available tags dynamically derived from decrypted entries
  const availableTags = useMemo(() => {
    const tagSet = new Set();
    for (const e of effectiveEntries) {
      if (Array.isArray(e.tags)) {
        for (const t of e.tags) {
          const name = typeof t === 'string' ? t : t.name;
          if (name && name.trim()) tagSet.add(name.trim());
        }
      }
    }
    return Array.from(tagSet).sort();
  }, [effectiveEntries]);

  // Favorite count
  const favoriteCount = useMemo(() => {
    return effectiveEntries.filter(e => e.isFavorite).length;
  }, [effectiveEntries]);

  // Gentle consecutive writing streak
  const streak = useMemo(() => {
    return calculateStreak(effectiveEntries);
  }, [effectiveEntries]);

  // Group entries chronologically by month (or single sorted section for non-chronological sorts)
  const groupedEntries = useMemo(() => {
    const nonDateSortTitles = {
      longest: 'Longest Memories First',
      title: 'Sorted Alphabetically (A–Z)',
      attachments: 'Most Media Attachments First'
    };
    if (nonDateSortTitles[filters.sortBy]) {
      return filteredEntries.length > 0
        ? [{ monthKey: nonDateSortTitles[filters.sortBy], entries: filteredEntries }]
        : [];
    }
    const groups = [];
    let currentGroup = null;
    for (const entry of filteredEntries) {
      const monthKey = formatMonthYear(entry.entryDate) || 'Undated';
      if (!currentGroup || currentGroup.monthKey !== monthKey) {
        currentGroup = { monthKey, entries: [] };
        groups.push(currentGroup);
      }
      currentGroup.entries.push(entry);
    }
    return groups;
  }, [filteredEntries, filters.sortBy]);

  // Dynamic Mood Atmosphere: softly tints upper canvas based on latest mood
  useEffect(() => {
    if (allEntries && allEntries.length > 0) {
      const latestWithMood = allEntries.find(e => e.mood);
      if (latestWithMood?.mood) {
        document.documentElement.style.setProperty(
          '--mood-atmosphere',
          `radial-gradient(circle at 50% -10%, color-mix(in srgb, var(--mood-${latestWithMood.mood}) 20%, transparent) 0%, transparent 45%)`
        );
        return;
      }
    }
    document.documentElement.style.setProperty('--mood-atmosphere', 'none');
  }, [allEntries]);

  // Toggle favorite
  const handleToggleFavorite = async (entryId) => {
    // Optimistic UI update
    setAllEntries(prev => prev.map(e => e.id === entryId ? { ...e, isFavorite: !e.isFavorite } : e));
    if (selectedEntry?.id === entryId) {
      setSelectedEntry(prev => ({ ...prev, isFavorite: !prev.isFavorite }));
    }

    try {
      const updated = await api.toggleFavorite(entryId);
      const decryptedUpdated = await decryptEntryData(updated);
      setAllEntries(prev => prev.map(e => e.id === entryId ? decryptedUpdated : e));
      if (selectedEntry?.id === entryId) setSelectedEntry(decryptedUpdated);
    } catch (err) {
      console.error('Failed to toggle favorite:', err.message);
      loadEntries();
    }
  };

  // Delete entry
  const handleDeleteConfirm = async () => {
    if (!confirmDeleteId) return;
    try {
      await api.deleteEntry(confirmDeleteId);
      setConfirmDeleteId(null);
      if (selectedEntry?.id === confirmDeleteId) setSelectedEntry(null);
      loadEntries();
    } catch (err) {
      alert('Failed to delete entry: ' + err.message);
    }
  };

  // Open editor for new entry
  const handleNewEntry = () => {
    setEditingEntry(null);
    setEditorInitialDate('');
    setIsEditorOpen(true);
  };

  // Open editor prefilled for a specific calendar date
  const handleNewEntryForDate = (dateStr) => {
    setEditingEntry(null);
    setEditorInitialDate(dateStr || '');
    setIsEditorOpen(true);
  };

  // Open editor for existing entry
  const handleEditEntry = (entry) => {
    setEditingEntry(entry);
    setEditorInitialDate('');
    setIsEditorOpen(true);
  };

  // Open a random non-hidden memory (Serendipity button)
  const handleRandomMemory = () => {
    const visible = effectiveEntries.filter(e => !parseEntryMetadata(e).isHidden);
    const pool = visible.length > 0 ? visible : effectiveEntries;
    if (pool.length === 0) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) setSelectedEntry(pick);
  };

  // Toggle interactive checklist item from EntryDetailModal and persist
  const handleToggleChecklistLine = async (targetEntry, lineIndex) => {
    if (!targetEntry?.id || String(targetEntry.id).startsWith('sample-')) return;
    const meta = parseEntryMetadata(targetEntry);
    const updatedClean = toggleChecklistAtLine(meta.cleanContent || '', lineIndex);
    const tagNames = Array.isArray(targetEntry.tags)
      ? targetEntry.tags.map(t => (typeof t === 'string' ? t : t.name)).filter(Boolean)
      : [];

    const optimistic = {
      ...targetEntry,
      content: updatedClean,
      waxSeal: meta.waxSeal,
      sealedUntil: meta.sealedUntil,
      subMoods: meta.subMoods,
      stickers: meta.stickers,
      linkedEntryIds: meta.linkedEntryIds,
      isHidden: meta.isHidden
    };
    setAllEntries(prev => prev.map(e => (e.id === targetEntry.id ? optimistic : e)));
    if (selectedEntry?.id === targetEntry.id) setSelectedEntry(optimistic);

    try {
      let preparedPayload;
      if (isUnlocked) {
        const enc = await encryptEntryData({
          entryDate: targetEntry.entryDate,
          title: targetEntry.title || '',
          content: updatedClean,
          mood: targetEntry.mood || null,
          tags: tagNames,
          isFavorite: !!targetEntry.isFavorite,
          sealedUntil: meta.sealedUntil || null,
          waxSeal: meta.waxSeal || null,
          subMoods: meta.subMoods || [],
          stickers: meta.stickers || [],
          linkedEntryIds: meta.linkedEntryIds || [],
          isHidden: !!meta.isHidden
        });
        preparedPayload = {
          entryDate: targetEntry.entryDate,
          isFavorite: !!targetEntry.isFavorite,
          encryptedData: enc.encryptedData,
          nonce: enc.nonce,
          encryptionVersion: enc.encryptionVersion,
          title: '',
          content: '',
          mood: null,
          tags: []
        };
      } else {
        const saveContent = embedMetadataComments(updatedClean, {
          waxSeal: meta.waxSeal,
          sealedUntil: meta.sealedUntil,
          subMoods: meta.subMoods,
          stickers: meta.stickers,
          linkedEntryIds: meta.linkedEntryIds,
          isHidden: meta.isHidden
        });
        preparedPayload = {
          entryDate: targetEntry.entryDate,
          title: targetEntry.title || '',
          content: saveContent,
          mood: targetEntry.mood || null,
          isFavorite: !!targetEntry.isFavorite,
          tags: tagNames
        };
      }
      const updated = await api.updateEntry(targetEntry.id, preparedPayload);
      const decrypted = await decryptEntryData(updated);
      setAllEntries(prev => prev.map(e => (e.id === targetEntry.id ? decrypted : e)));
      if (selectedEntry?.id === targetEntry.id) setSelectedEntry(decrypted);
    } catch (err) {
      console.error('Failed to update checklist:', err.message);
      loadEntries();
    }
  };

  // On entry saved
  const handleEntrySaved = () => {
    setIsEditorOpen(false);
    loadEntries();
  };

  const handleClearFilters = () => {
    setFilters({ ...DEFAULT_FILTERS });
    setActiveSavedFilterId(null);
  };

  const handleChangeFilters = (nextFilters) => {
    setFilters(normalizeFilters(nextFilters));
    setActiveSavedFilterId(null);
  };

  const syncSavedFilters = (nextSavedList) => {
    setSavedFilters(nextSavedList);
    persistSavedFilters(currentUser?.id || null, nextSavedList);
    if (currentUser) {
      api.updatePreferences({ customFilters: JSON.stringify(nextSavedList) }).catch(() => {});
    }
  };

  const handleSaveCustomFilter = ({ id, name, icon, filters: filterConfig }) => {
    const normalizedConfig = normalizeFilters(filterConfig);
    if (id) {
      const updated = savedFilters.map(sf =>
        sf.id === id ? { ...sf, name, icon: icon || '✨', filters: normalizedConfig } : sf
      );
      syncSavedFilters(updated);
      setActiveSavedFilterId(id);
      setFilters(normalizedConfig);
    } else {
      const newId = `cf_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const newItem = {
        id: newId,
        name,
        icon: icon || '✨',
        filters: normalizedConfig
      };
      syncSavedFilters([...savedFilters, newItem]);
      setActiveSavedFilterId(newId);
      setFilters(normalizedConfig);
    }
  };

  const handleApplySavedFilter = (savedFilter, options = {}) => {
    if (!savedFilter) return;
    if (!options.forceApply && activeSavedFilterId === savedFilter.id) {
      handleClearFilters();
      return;
    }
    setFilters(normalizeFilters(savedFilter.filters));
    setActiveSavedFilterId(savedFilter.id);
  };

  const handleDeleteSavedFilter = (id) => {
    const updated = savedFilters.filter(sf => sf.id !== id);
    syncSavedFilters(updated);
    if (activeSavedFilterId === id) {
      handleClearFilters();
    }
  };

  const handleReorderSavedFilter = (id, direction) => {
    const reordered = moveSavedFilterItem(savedFilters, id, direction);
    syncSavedFilters(reordered);
  };

  const handleTogglePinSavedFilter = (id) => {
    const updated = savedFilters.map(sf =>
      sf.id === id ? { ...sf, pinned: !sf.pinned } : { ...sf, pinned: false }
    );
    syncSavedFilters(updated);
  };

  if (authLoading) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100dvh',
        backgroundColor: 'var(--bg-primary)',
        color: 'var(--text-muted)',
        fontFamily: 'var(--font-serif)',
        fontSize: '1.25rem'
      }}>
        Loading your journal...
      </div>
    );
  }

  return (
    <>
      <WallpaperLayer />
      <div className="app-shell-layout">
        <DesktopSidebar
          currentView={currentView}
          onViewChange={(view) => { setCurrentView(view); handleClearFilters(); }}
          onNewEntry={handleNewEntry}
          onOpenCalendar={() => setIsCalendarOpen(true)}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onOpenThemeStudio={() => openThemeStudio('gallery')}
          onOpenWallpaper={() => openThemeStudio('wallpaper')}
          onOpenKeepsakeBook={() => setIsKeepsakeBookOpen(true)}
          onOpenInsights={() => setIsInsightsOpen(true)}
          onOpenGallery={() => setIsGalleryOpen(true)}
          onActivatePrivacyCurtain={() => setIsPrivacyCurtainOpen(true)}
          onOpenAuth={() => setIsAuthOpen(true)}
          favoriteCount={favoriteCount}
          isCalendarOpen={isCalendarOpen}
          isPreviewAuth={studioPreviewMode}
          isOnline={isOnline}
          outboxCount={outboxCount}
          onSyncOutbox={handleSyncOutbox}
        />

        <div className="desktop-main-shell">
          <div style={{ position: 'sticky', top: 0, zIndex: 100 }}>
            <ThemePreviewBanner
              onOpenStudio={() => openThemeStudio('gallery')}
              onOpenWallpaper={() => openThemeStudio('wallpaper')}
            />
            <Header
              currentView={currentView}
              onViewChange={(view) => { setCurrentView(view); handleClearFilters(); }}
              onOpenCalendar={() => setIsCalendarOpen(true)}
              onNewEntry={handleNewEntry}
              onOpenSettings={() => setIsSettingsOpen(true)}
              onOpenThemeStudio={() => openThemeStudio('gallery')}
              onOpenWallpaper={() => openThemeStudio('wallpaper')}
              onOpenKeepsakeBook={() => setIsKeepsakeBookOpen(true)}
              onOpenInsights={() => setIsInsightsOpen(true)}
              onOpenGallery={() => setIsGalleryOpen(true)}
              onActivatePrivacyCurtain={() => setIsPrivacyCurtainOpen(true)}
              onOpenAuth={() => setIsAuthOpen(true)}
              onOpenSetupVault={() => setIsVaultSetupOpen(true)}
              onOpenUnlockVault={() => setIsVaultUnlockOpen(true)}
              favoriteCount={favoriteCount}
              streak={streak}
              isPreviewAuth={studioPreviewMode}
              isOnline={isOnline}
              outboxCount={outboxCount}
              onSyncOutbox={handleSyncOutbox}
            />
          </div>

      <main className="container" style={{ flex: 1, paddingTop: 'clamp(1.15rem, 3vw, 2.5rem)', paddingBottom: 'clamp(1.5rem, 3.5vw, 2.5rem)' }}>
        {!effectiveAuth ? (
          /* Unauthenticated Landing / Welcome view */
          <div style={{
            maxWidth: '540px',
            width: '100%',
            margin: 'clamp(1.25rem, 4vw, 3rem) auto',
            textAlign: 'center',
            backgroundColor: 'var(--bg-card)',
            padding: 'clamp(1.75rem, 5vw, 3rem) clamp(1.25rem, 4vw, 2.25rem)',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-light)',
            boxShadow: 'var(--shadow-subtle)'
          }}>
            <div style={{
              width: '52px',
              height: '52px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--bg-secondary)',
              border: '1px solid var(--border-light)',
              color: 'var(--text-muted)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1.25rem'
            }}>
              <IconBook size={24} />
            </div>
            <h2 style={{
              fontSize: '1.75rem',
              fontWeight: 600,
              letterSpacing: '-0.02em',
              marginBottom: '0.65rem',
              color: 'var(--text-primary)'
            }}>
              A quiet sanctuary for your memories
            </h2>
            <p style={{
              fontSize: '0.95rem',
              lineHeight: '1.65',
              color: 'var(--text-muted)',
              marginBottom: '1.75rem'
            }}>
              MyDiary is your private digital journal with zero-knowledge end-to-end encryption.
              Write thoughts, attach photos, record voice notes, and sketch moments in complete privacy.
            </p>
            <button
              type="button"
              onClick={() => setIsAuthOpen(true)}
              className="btn-primary"
              style={{ padding: '0.6rem 1.4rem', fontSize: '0.9rem' }}
            >
              <IconUser size={16} /> Open Your Diary
            </button>
          </div>
        ) : (
          /* Authenticated Diary View */
          <>
            {isAuthenticated && !studioPreviewMode && (vaultStatus === 'locked' || vaultStatus === 'uninitialized') && (
              <VaultLockedBanner
                onOpenUnlock={() => setIsVaultUnlockOpen(true)}
                onOpenSetup={() => setIsVaultSetupOpen(true)}
              />
            )}
            {currentView === 'garden' ? (
              /* Mood Garden View (supports Custom Filters) */
              <div style={{ maxWidth: '880px', margin: '0 auto' }}>
                <FilterBar
                  filters={filters}
                  onChangeFilters={handleChangeFilters}
                  onOpenCalendar={() => setIsCalendarOpen(true)}
                  customMoods={loadCustomMoods(currentUser?.id || null)}
                  availableTags={availableTags}
                  savedFilters={savedFilters}
                  activeSavedFilterId={activeSavedFilterId}
                  onApplySavedFilter={handleApplySavedFilter}
                  onSaveCustomFilter={handleSaveCustomFilter}
                  onDeleteSavedFilter={handleDeleteSavedFilter}
                  onReorderSavedFilter={handleReorderSavedFilter}
                  onTogglePinSavedFilter={handleTogglePinSavedFilter}
                  onClear={handleClearFilters}
                  filteredCount={filteredEntries.length}
                  totalCount={effectiveEntries.length}
                />
                <MoodGarden
                  entries={filteredEntries}
                  onSelectEntry={(entry) => setSelectedEntry(entry)}
                />
                <MoodHeatmap
                  entries={filteredEntries}
                  onSelectDate={(d) => {
                    setFilters({ ...DEFAULT_FILTERS, dateFrom: d, dateTo: d });
                    setActiveSavedFilterId(null);
                    setCurrentView('timeline');
                  }}
                />
              </div>
            ) : (
              /* Timeline or Memory Box View */
              <>
                {/* On This Day Multi-Year Throwback Banner */}
                {currentView === 'timeline' && !isAnyFilterActive(filters) && onThisDayMemories.length > 0 && (
                  <OnThisDayBanner
                    memories={onThisDayMemories}
                    onSelect={(m) => setSelectedEntry(m)}
                    onRandomMemory={handleRandomMemory}
                  />
                )}

                {/* Minimal View Heading */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.6rem',
                  marginBottom: '0.85rem'
                }}>
                  <h2 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                    {currentView === 'timeline' ? 'Timeline' : 'Memory Box'}
                  </h2>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    {effectiveEntries.length > 1 && currentView === 'timeline' && (
                      <button
                        type="button"
                        onClick={handleRandomMemory}
                        className="btn-secondary"
                        style={{
                          fontSize: '0.76rem',
                          padding: '0.26rem 0.65rem',
                          borderRadius: 'var(--radius-pill)',
                          gap: '0.3rem'
                        }}
                        title="Open a random past memory"
                      >
                        <span>🎲</span> Random
                      </button>
                    )}

                    {filteredEntries.length > 0 && (
                      <span className="badge-tag" style={{
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        padding: '0.22rem 0.65rem'
                      }}>
                        {filteredEntries.length} {filteredEntries.length === 1 ? 'entry' : 'entries'}
                      </span>
                    )}
                  </div>
                </div>

                {/* Compact Search, Calendar Popup Trigger & Custom Filters Bar */}
                <FilterBar
                  filters={filters}
                  onChangeFilters={handleChangeFilters}
                  onOpenCalendar={() => setIsCalendarOpen(true)}
                  customMoods={loadCustomMoods(currentUser?.id || null)}
                  availableTags={availableTags}
                  savedFilters={savedFilters}
                  activeSavedFilterId={activeSavedFilterId}
                  onApplySavedFilter={handleApplySavedFilter}
                  onSaveCustomFilter={handleSaveCustomFilter}
                  onDeleteSavedFilter={handleDeleteSavedFilter}
                  onReorderSavedFilter={handleReorderSavedFilter}
                  onTogglePinSavedFilter={handleTogglePinSavedFilter}
                  onClear={handleClearFilters}
                  filteredCount={filteredEntries.length}
                  totalCount={currentView === 'memorybox' ? favoriteCount : effectiveEntries.length}
                />

                {/* Entries Timeline List with Month Grouping & Vertical Track */}
                {loadingEntries ? (
                  <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)', fontFamily: 'var(--font-serif)' }}>
                    Opening your journal pages...
                  </div>
                ) : filteredEntries.length > 0 ? (
                  <div style={{ maxWidth: '820px', margin: '0 auto' }}>
                    {groupedEntries.map(group => (
                      <div key={group.monthKey} style={{ marginBottom: '2.5rem' }}>
                        <div className="timeline-month-header">
                          <h3 style={{
                            fontFamily: 'var(--font-serif)',
                            fontSize: '1.25rem',
                            fontWeight: 600,
                            color: 'var(--text-primary)',
                            margin: 0
                          }}>
                            {group.monthKey}
                          </h3>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                            {group.entries.length} {group.entries.length === 1 ? 'memory' : 'memories'}
                          </span>
                        </div>

                        <div className="timeline-track">
                          {group.entries.map(entry => (
                            <EntryCard
                              key={entry.id}
                              entry={entry}
                              onSelect={(e) => setSelectedEntry(e)}
                              onToggleFavorite={handleToggleFavorite}
                            />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    type={
                      isAnyFilterActive(filters) ? 'search' :
                      (currentView === 'memorybox') ? 'memorybox' : 'timeline'
                    }
                    onAction={handleNewEntry}
                    onClearFilters={isAnyFilterActive(filters) ? handleClearFilters : undefined}
                  />
                )}
              </>
            )}
          </>
        )}
      </main>

      {/* Floating Action Button (Mobile) */}
      {effectiveAuth && (
        <button
          type="button"
          onClick={handleNewEntry}
          className="fab-new-entry hide-desktop"
          title="Write new memory"
          aria-label="New Entry"
        >
          <IconPlus size={24} />
        </button>
      )}

      {/* Modals */}
      <EntryEditorModal
        isOpen={isEditorOpen}
        entry={editingEntry}
        initialDate={editorInitialDate}
        allEntries={effectiveEntries}
        onClose={() => setIsEditorOpen(false)}
        onSaved={handleEntrySaved}
        onOfflineQueued={refreshOutboxCount}
      />

      <EntryDetailModal
        isOpen={!!selectedEntry}
        entry={selectedEntry}
        allEntries={effectiveEntries}
        onSelectEntry={(e) => setSelectedEntry(e)}
        onToggleChecklistLine={handleToggleChecklistLine}
        onClose={() => setSelectedEntry(null)}
        onEdit={handleEditEntry}
        onDelete={(id) => setConfirmDeleteId(id)}
        onToggleFavorite={handleToggleFavorite}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onOpenThemeStudio={() => openThemeStudio('gallery')}
        onOpenWallpaper={() => openThemeStudio('wallpaper')}
        onOpenRecoveryKit={() => setIsRecoveryKitOpen(true)}
        onActivatePrivacyCurtain={() => setIsPrivacyCurtainOpen(true)}
        blurOnTabHide={blurOnTabHide}
        onToggleBlurOnTabHide={handleToggleBlurOnTabHide}
        hiddenVisibility={filters.hiddenVisibility || 'hide'}
        onChangeHiddenVisibility={(vis) => handleChangeFilters({ ...filters, hiddenVisibility: vis })}
        onOpenSealedEntries={() => {
          handleChangeFilters({ ...filters, capsuleStatus: 'sealed' });
          setCurrentView('timeline');
        }}
        onDataChanged={loadEntries}
      />

      <CalendarSheetModal
        isOpen={isCalendarOpen}
        onClose={() => setIsCalendarOpen(false)}
        entries={effectiveEntries}
        activeDate={filters.dateFrom && filters.dateFrom === filters.dateTo ? filters.dateFrom : ''}
        onSelectEntry={(entry) => setSelectedEntry(entry)}
        onNewEntryForDate={handleNewEntryForDate}
        onFilterByDate={(d) => {
          handleChangeFilters({ ...DEFAULT_FILTERS, dateFrom: d, dateTo: d });
          setCurrentView('timeline');
        }}
        onClearDateFilter={() => handleChangeFilters({ ...filters, dateFrom: '', dateTo: '' })}
      />

      <ThemeStudioModal
        isOpen={isThemeStudioOpen}
        initialTab={themeStudioTab}
        onClose={() => setIsThemeStudioOpen(false)}
      />

      <KeepsakeBookModal
        isOpen={isKeepsakeBookOpen}
        onClose={() => setIsKeepsakeBookOpen(false)}
        entries={effectiveEntries}
        filteredEntries={filteredEntries}
        isFiltered={isAnyFilterActive(filters)}
        savedFilters={savedFilters}
      />

      <JournalInsightsModal
        isOpen={isInsightsOpen}
        onClose={() => setIsInsightsOpen(false)}
        entries={effectiveEntries}
        onSelectEntry={(e) => setSelectedEntry(e)}
      />

      <MediaGalleryModal
        isOpen={isGalleryOpen}
        onClose={() => setIsGalleryOpen(false)}
        entries={effectiveEntries}
        onSelectEntry={(e) => setSelectedEntry(e)}
      />

      <RecoveryKitModal
        isOpen={isRecoveryKitOpen}
        onClose={() => setIsRecoveryKitOpen(false)}
      />

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
      />

      <VaultUnlockModal
        isOpen={isVaultUnlockOpen}
        onClose={() => setIsVaultUnlockOpen(false)}
        onUnlockSuccess={loadEntries}
      />

      <VaultSetupModal
        isOpen={isVaultSetupOpen}
        onClose={() => setIsVaultSetupOpen(false)}
        onSetupComplete={loadEntries}
      />

      <ConfirmDialog
        isOpen={!!confirmDeleteId}
        title="Delete Diary Entry"
        message="Are you sure you wish to delete this entry? All written thoughts and attached photos for this memory will be permanently removed."
        confirmText="Delete Entry"
        confirmVariant="danger"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setConfirmDeleteId(null)}
      />

      {/* Quick Privacy Curtain Overlay */}
      {isPrivacyCurtainOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 2500,
            backgroundColor: 'rgba(18, 16, 14, 0.78)',
            backdropFilter: 'blur(24px)',
            WebkitBackdropFilter: 'blur(24px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.5rem'
          }}
        >
          <div style={{
            maxWidth: '420px',
            width: '100%',
            textAlign: 'center',
            backgroundColor: 'var(--bg-card)',
            color: 'var(--text-primary)',
            padding: '2.25rem 1.75rem',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-light)',
            boxShadow: '0 24px 64px rgba(0, 0, 0, 0.35)'
          }}>
            <div style={{
              width: '52px',
              height: '52px',
              margin: '0 auto 1rem',
              borderRadius: '50%',
              backgroundColor: 'var(--accent-tint)',
              color: 'var(--accent-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <IconEyeOff size={24} />
            </div>
            <h3 style={{ margin: '0 0 0.45rem', fontFamily: 'var(--font-serif)', fontSize: '1.35rem' }}>
              Privacy Screen Veil
            </h3>
            <p style={{ margin: '0 0 1.4rem', fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
              Your diary pages are hidden from shoulder-surfing. Press <code>Cmd/Ctrl+Shift+H</code> or tap below to resume.
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setIsPrivacyCurtainOpen(false)}
                className="btn-primary"
                style={{ padding: '0.55rem 1.25rem', fontSize: '0.88rem' }}
              >
                Resume Journal
              </button>
              {isUnlocked && lockVault && (
                <button
                  type="button"
                  onClick={() => {
                    lockVault();
                    setIsPrivacyCurtainOpen(false);
                  }}
                  className="btn-secondary"
                  style={{ padding: '0.55rem 1rem', fontSize: '0.88rem', gap: '0.35rem' }}
                >
                  <IconLock size={14} /> Lock App Now
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* In-App Evening Reflection Reminder Toast */}
      {inAppReminderToast && (
        <div
          className="reminder-toast"
          style={{
            backgroundColor: 'var(--bg-card)',
            color: 'var(--text-primary)',
            border: '1px solid var(--accent-primary)',
            borderRadius: 'var(--radius-md)',
            padding: '0.95rem 1.1rem',
            boxShadow: '0 12px 32px rgba(0, 0, 0, 0.16)'
          }}
        >
          <div style={{ fontSize: '0.86rem', fontWeight: 700, marginBottom: '0.25rem', color: 'var(--accent-primary)' }}>
            {inAppReminderToast.title}
          </div>
          <p style={{ margin: '0 0 0.7rem', fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
            {inAppReminderToast.body}
          </p>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              onClick={() => {
                setInAppReminderToast(null);
                handleNewEntry();
              }}
              className="btn-primary"
              style={{ fontSize: '0.78rem', padding: '0.32rem 0.75rem' }}
            >
              Write Now
            </button>
            <button
              type="button"
              onClick={() => setInAppReminderToast(null)}
              className="btn-ghost"
              style={{ fontSize: '0.78rem', padding: '0.32rem 0.65rem' }}
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar (< 640px) */}
      {effectiveAuth && !(isEditorOpen || !!selectedEntry || isSettingsOpen || isThemeStudioOpen || isKeepsakeBookOpen || isInsightsOpen || isGalleryOpen || isRecoveryKitOpen || isCalendarOpen || isAuthOpen || isVaultUnlockOpen || isVaultSetupOpen || isPrivacyCurtainOpen || !!confirmDeleteId) && (
        <nav className="mobile-bottom-nav" aria-label="Mobile Diary Navigation">
          <button
            type="button"
            onClick={() => { setCurrentView('timeline'); handleClearFilters(); }}
            aria-current={currentView === 'timeline' ? 'page' : undefined}
            className={`mobile-nav-item ${currentView === 'timeline' ? 'active' : ''}`}
          >
            <IconBook size={18} />
            <span>Timeline</span>
          </button>

          <button
            type="button"
            onClick={() => { setCurrentView('memorybox'); handleClearFilters(); }}
            aria-current={currentView === 'memorybox' ? 'page' : undefined}
            className={`mobile-nav-item ${currentView === 'memorybox' ? 'active' : ''}`}
          >
            <div style={{ position: 'relative', display: 'inline-flex' }}>
              <IconStar size={18} filled={currentView === 'memorybox'} />
              {favoriteCount > 0 && (
                <span style={{
                  position: 'absolute',
                  top: '-5px',
                  right: '-10px',
                  fontSize: '0.62rem',
                  fontWeight: 700,
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--accent-text)',
                  borderRadius: '10px',
                  padding: '1px 4px',
                  lineHeight: 1
                }}>
                  {favoriteCount}
                </span>
              )}
            </div>
            <span>Favorites</span>
          </button>

          {/* Central Highlighted New Entry Button */}
          <button
            type="button"
            onClick={handleNewEntry}
            className="mobile-nav-item"
            title="Create new diary entry"
            aria-label="New Entry"
          >
            <div className="mobile-nav-primary-circle">
              <IconPlus size={20} />
            </div>
            <span style={{ marginTop: '2px', fontWeight: 600, color: 'var(--accent-primary)' }}>New</span>
          </button>

          <button
            type="button"
            onClick={() => { setCurrentView('garden'); handleClearFilters(); }}
            aria-current={currentView === 'garden' ? 'page' : undefined}
            className={`mobile-nav-item ${currentView === 'garden' ? 'active' : ''}`}
          >
            <IconFlower size={18} />
            <span>Garden</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCalendarOpen(true)}
            className={`mobile-nav-item ${isCalendarOpen ? 'active' : ''}`}
          >
            <IconCalendar size={18} />
            <span>Calendar</span>
          </button>
        </nav>
      )}
        </div>
      </div>
    </>
  );
}

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: '100dvh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'var(--bg-primary, #FAF7F2)',
          color: 'var(--text-primary, #2D251E)',
          padding: 'clamp(1rem, 4vw, 2rem)'
        }}>
          <div style={{
            maxWidth: '480px',
            textAlign: 'center',
            backgroundColor: 'var(--bg-card, #FFFFFF)',
            padding: '2.5rem',
            borderRadius: 'var(--radius-md, 12px)',
            border: '1px solid var(--border-light, rgba(0,0,0,0.08))',
            boxShadow: 'var(--shadow-subtle, 0 4px 16px rgba(0,0,0,0.06))'
          }}>
            <h3 style={{ fontSize: '1.4rem', marginBottom: '0.75rem', fontFamily: 'var(--font-serif)' }}>
              A quiet moment was interrupted
            </h3>
            <p style={{ color: 'var(--text-muted, #7C7267)', fontSize: '0.9rem', lineHeight: '1.6', marginBottom: '1rem' }}>
              We encountered an unexpected error while rendering your journal.
            </p>
            {this.state.error && (
              <div style={{
                textAlign: 'left',
                backgroundColor: 'rgba(239, 68, 68, 0.08)',
                border: '1px solid rgba(239, 68, 68, 0.25)',
                borderRadius: 'var(--radius-sm, 6px)',
                padding: '0.75rem',
                marginBottom: '1.25rem',
                fontSize: '0.8rem',
                color: '#b91c1c',
                overflowX: 'auto'
              }}>
                <strong>{this.state.error.name || 'Error'}: </strong>
                <span>{this.state.error.message || String(this.state.error)}</span>
              </div>
            )}
            <button
              type="button"
              onClick={() => { this.setState({ hasError: false }); window.location.reload(); }}
              className="btn-primary"
              style={{ padding: '0.5rem 1.25rem', fontSize: '0.875rem' }}
            >
              Refresh Diary
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <AuthProvider>
      <VaultProvider>
        <ThemeProvider>
          <ErrorBoundary>
            <DiaryContent />
          </ErrorBoundary>
        </ThemeProvider>
      </VaultProvider>
    </AuthProvider>
  );
}
