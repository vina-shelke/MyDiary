import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useAuth, AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { VaultProvider, useVault } from './contexts/VaultContext';
import { api } from './services/api';
import { Header } from './components/Header';
import { FilterBar } from './components/FilterBar';
import { EntryCard } from './components/EntryCard';
import { EntryDetailModal } from './components/EntryDetailModal';
import { EntryEditorModal } from './components/EntryEditorModal';
import { SettingsModal } from './components/SettingsModal';
import { ThemeStudioModal } from './components/ThemeStudioModal';
import { ThemePreviewBanner } from './components/ThemePreviewBanner';
import { WallpaperLayer } from './components/WallpaperLayer';
import { AuthModal } from './components/AuthModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { OnThisDayBanner } from './components/OnThisDayBanner';
import { MoodGarden } from './components/MoodGarden';
import { MoodHeatmap } from './components/MoodHeatmap';
import { EmptyState } from './components/EmptyState';
import { KeepsakeBookModal } from './components/KeepsakeBookModal';
import { IconUser, IconBook, IconPlus, IconStar, IconFlower } from './components/Icons';
import { formatMonthYear, calculateStreak } from './utils/date';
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
  const { isUnlocked, decryptEntryData, vaultStatus, migratePlaintextEntries } = useVault();

  // Visual Studio Preview Mode (auto-activated when loaded inside Visual Editor)
  const [studioPreviewMode, setStudioPreviewMode] = useState(() => {
    return typeof window !== 'undefined' && window.self !== window.top;
  });

  // Navigation: 'timeline' | 'memorybox' | 'garden'
  const [currentView, setCurrentView] = useState('timeline');

  // Custom Filter state
  const [filters, setFilters] = useState(() => ({ ...DEFAULT_FILTERS }));
  const [savedFilters, setSavedFilters] = useState(() => loadSavedFilters(null));
  const [activeSavedFilterId, setActiveSavedFilterId] = useState(null);

  // Entries data (all raw entries loaded and decrypted in memory)
  const [allEntries, setAllEntries] = useState([]);
  const [loadingEntries, setLoadingEntries] = useState(false);
  const [onThisDayMemory, setOnThisDayMemory] = useState(null);

  // Modals
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [editingEntry, setEditingEntry] = useState(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isThemeStudioOpen, setIsThemeStudioOpen] = useState(false);
  const [themeStudioTab, setThemeStudioTab] = useState('gallery');
  const [isKeepsakeBookOpen, setIsKeepsakeBookOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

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
      } else if (view === 'editor') {
        setEditingEntry(null);
        setIsEditorOpen(true);
      } else if (view === 'theme-studio') {
        openThemeStudio('gallery');
      } else if (view === 'wallpaper') {
        openThemeStudio('wallpaper');
      } else if (view === 'settings') {
        setIsSettingsOpen(true);
      } else if (view === 'keepsake-book') {
        setIsKeepsakeBookOpen(true);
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

      // Check on-this-day throwback from decrypted entries
      const todayStr = new Date().toISOString().split('T')[0];
      const todayMMDD = todayStr.slice(5);
      const throwback = decryptedList.find(e => {
        return e.entryDate && e.entryDate.slice(5) === todayMMDD && e.entryDate !== todayStr;
      });
      setOnThisDayMemory(throwback || null);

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
      setOnThisDayMemory(null);
    }
  }, [isAuthenticated, vaultStatus, isUnlocked, loadEntries]);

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
    setIsEditorOpen(true);
  };

  // Open editor for existing entry
  const handleEditEntry = (entry) => {
    setEditingEntry(entry);
    setIsEditorOpen(true);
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
        height: '100vh',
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
      <div style={{ position: 'relative', zIndex: 1, minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <div style={{ position: 'sticky', top: 0, zIndex: 100 }}>
          <ThemePreviewBanner
            onOpenStudio={() => openThemeStudio('gallery')}
            onOpenWallpaper={() => openThemeStudio('wallpaper')}
          />
          <Header
            currentView={currentView}
            onViewChange={(view) => { setCurrentView(view); handleClearFilters(); }}
            onNewEntry={handleNewEntry}
            onOpenSettings={() => setIsSettingsOpen(true)}
            onOpenThemeStudio={() => openThemeStudio('gallery')}
            onOpenWallpaper={() => openThemeStudio('wallpaper')}
            onOpenKeepsakeBook={() => setIsKeepsakeBookOpen(true)}
            onOpenAuth={() => setIsAuthOpen(true)}
            favoriteCount={favoriteCount}
            streak={streak}
            isPreviewAuth={studioPreviewMode}
          />
        </div>

      <main className="container" style={{ flex: 1, paddingTop: '2.5rem', paddingBottom: '2.5rem' }}>
        {!effectiveAuth ? (
          /* Unauthenticated Landing / Welcome view */
          <div style={{
            maxWidth: '540px',
            margin: '3rem auto',
            textAlign: 'center',
            backgroundColor: 'var(--bg-card)',
            padding: '3rem 2.25rem',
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
            {currentView === 'garden' ? (
              /* Mood Garden View (supports Custom Filters) */
              <div style={{ maxWidth: '880px', margin: '0 auto' }}>
                <FilterBar
                  filters={filters}
                  onChangeFilters={handleChangeFilters}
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
                {/* On This Day Throwback Banner */}
                {currentView === 'timeline' && !isAnyFilterActive(filters) && onThisDayMemory && (
                  <OnThisDayBanner
                    memory={onThisDayMemory}
                    onSelect={(m) => setSelectedEntry(m)}
                  />
                )}

                {/* View Heading & Filter bar */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  marginBottom: '1.25rem'
                }}>
                  <div>
                    <h2 style={{ fontSize: '1.65rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                      {currentView === 'timeline' ? 'Timeline' : 'Memory Box'}
                    </h2>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', margin: '0.2rem 0 0 0' }}>
                      {currentView === 'timeline'
                        ? 'All your thoughts and moments in chronological order'
                        : 'Your starred and favorite memories'}
                    </p>
                  </div>

                  {filteredEntries.length > 0 && (
                    <span className="badge-tag" style={{
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      padding: '0.25rem 0.75rem'
                    }}>
                      {filteredEntries.length} {filteredEntries.length === 1 ? 'entry' : 'entries'}
                    </span>
                  )}
                </div>

                {/* Filter & Custom Filters Toolbar */}
                <FilterBar
                  filters={filters}
                  onChangeFilters={handleChangeFilters}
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
        onClose={() => setIsEditorOpen(false)}
        onSaved={handleEntrySaved}
      />

      <EntryDetailModal
        isOpen={!!selectedEntry}
        entry={selectedEntry}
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
        onDataChanged={loadEntries}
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

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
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

      {/* Mobile Bottom Navigation Bar (< 640px) */}
      {effectiveAuth && (
        <nav className="mobile-bottom-nav" aria-label="Mobile Diary Navigation">
          <button
            type="button"
            onClick={() => { setCurrentView('timeline'); handleClearFilters(); }}
            className={`mobile-nav-item ${currentView === 'timeline' ? 'active' : ''}`}
          >
            <IconBook size={18} />
            <span>Timeline</span>
          </button>

          <button
            type="button"
            onClick={() => { setCurrentView('memorybox'); handleClearFilters(); }}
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
            <span>Memory Box</span>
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
            className={`mobile-nav-item ${currentView === 'garden' ? 'active' : ''}`}
          >
            <IconFlower size={18} />
            <span>Garden</span>
          </button>
        </nav>
      )}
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
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'var(--bg-primary, #FAF7F2)',
          color: 'var(--text-primary, #2D251E)',
          padding: '2rem'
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
