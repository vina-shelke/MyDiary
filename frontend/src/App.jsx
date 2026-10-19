import React, { useState, useEffect, useCallback, useMemo } from 'react';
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
import { AuthModal } from './components/AuthModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { OnThisDayBanner } from './components/OnThisDayBanner';
import { EmptyState } from './components/EmptyState';
import { VaultSetupModal } from './components/VaultSetupModal';
import { VaultUnlockModal } from './components/VaultUnlockModal';
import { VaultLockedBanner } from './components/VaultLockedBanner';
import { IconUser, IconBook } from './components/Icons';

function DiaryContent() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const { isUnlocked, decryptEntryData, vaultStatus } = useVault();

  // Navigation: 'timeline' | 'memorybox'
  const [currentView, setCurrentView] = useState('timeline');

  // Filter state
  const [search, setSearch] = useState('');
  const [mood, setMood] = useState('');
  const [tag, setTag] = useState('');
  const [date, setDate] = useState('');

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
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isVaultSetupOpen, setIsVaultSetupOpen] = useState(false);
  const [isVaultUnlockOpen, setIsVaultUnlockOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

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
  }, [isAuthenticated, decryptEntryData]);

  // Refresh data on mount or auth/vault changes
  useEffect(() => {
    if (isAuthenticated) {
      loadEntries();
    } else {
      setAllEntries([]);
      setOnThisDayMemory(null);
    }
  }, [isAuthenticated, vaultStatus, isUnlocked, loadEntries]);

  // Client-side filtering & search on decrypted entries
  const filteredEntries = useMemo(() => {
    return allEntries.filter(entry => {
      // Memory Box filter
      if (currentView === 'memorybox' && !entry.isFavorite) {
        return false;
      }

      // Date filter
      if (date && entry.entryDate !== date) {
        return false;
      }

      // Mood filter
      if (mood && entry.mood !== mood) {
        return false;
      }

      // Tag filter
      if (tag) {
        const hasTag = (entry.tags || []).some(t => {
          const name = typeof t === 'string' ? t : t.name;
          return name && name.toLowerCase() === tag.toLowerCase();
        });
        if (!hasTag) return false;
      }

      // Client-side Text search across decrypted title and content
      if (search.trim()) {
        const query = search.trim().toLowerCase();
        const titleMatch = entry.title && entry.title.toLowerCase().includes(query);
        const contentMatch = entry.content && entry.content.toLowerCase().includes(query);
        if (!titleMatch && !contentMatch) return false;
      }

      return true;
    });
  }, [allEntries, currentView, date, mood, tag, search]);

  // Available tags dynamically derived from decrypted entries
  const availableTags = useMemo(() => {
    const tagSet = new Set();
    for (const e of allEntries) {
      if (Array.isArray(e.tags)) {
        for (const t of e.tags) {
          const name = typeof t === 'string' ? t : t.name;
          if (name && name.trim()) tagSet.add(name.trim());
        }
      }
    }
    return Array.from(tagSet).sort();
  }, [allEntries]);

  // Favorite count
  const favoriteCount = useMemo(() => {
    return allEntries.filter(e => e.isFavorite).length;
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
    setSearch('');
    setMood('');
    setTag('');
    setDate('');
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
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <div style={{ position: 'sticky', top: 0, zIndex: 100 }}>
        <ThemePreviewBanner onOpenStudio={() => setIsThemeStudioOpen(true)} />
        <Header
          currentView={currentView}
          onViewChange={(view) => { setCurrentView(view); handleClearFilters(); }}
          onNewEntry={handleNewEntry}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onOpenThemeStudio={() => setIsThemeStudioOpen(true)}
          onOpenAuth={() => setIsAuthOpen(true)}
          onOpenSetupVault={() => setIsVaultSetupOpen(true)}
          onOpenUnlockVault={() => setIsVaultUnlockOpen(true)}
          favoriteCount={favoriteCount}
        />
      </div>

      <main className="container" style={{ flex: 1, padding: '2.5rem 1.5rem' }}>
        {!isAuthenticated ? (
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
            {/* Vault Locked Banner / Setup Encouragement */}
            <VaultLockedBanner
              onOpenUnlock={() => setIsVaultUnlockOpen(true)}
              onOpenSetup={() => setIsVaultSetupOpen(true)}
            />

            {/* On This Day Throwback Banner */}
            {currentView === 'timeline' && !search && !mood && !tag && !date && onThisDayMemory && (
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

            {/* Filter & Search Toolbar */}
            <FilterBar
              search={search}
              setSearch={setSearch}
              mood={mood}
              setMood={setMood}
              tag={tag}
              setTag={setTag}
              date={date}
              setDate={setDate}
              availableTags={availableTags}
              onClear={handleClearFilters}
            />

            {/* Entries Grid / List */}
            {loadingEntries ? (
              <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                Loading memories...
              </div>
            ) : filteredEntries.length > 0 ? (
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
                gap: '1.5rem',
                alignItems: 'stretch'
              }}>
                {filteredEntries.map(entry => (
                  <EntryCard
                    key={entry.id}
                    entry={entry}
                    onSelect={(e) => setSelectedEntry(e)}
                    onToggleFavorite={handleToggleFavorite}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                type={
                  (search || mood || tag || date) ? 'search' :
                  (currentView === 'memorybox') ? 'memorybox' : 'timeline'
                }
                onAction={handleNewEntry}
              />
            )}
          </>
        )}
      </main>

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
        onOpenThemeStudio={() => setIsThemeStudioOpen(true)}
        onOpenSetupVault={() => setIsVaultSetupOpen(true)}
        onOpenUnlockVault={() => setIsVaultUnlockOpen(true)}
        onDataChanged={loadEntries}
      />

      <ThemeStudioModal
        isOpen={isThemeStudioOpen}
        onClose={() => setIsThemeStudioOpen(false)}
      />

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
      />

      <VaultSetupModal
        isOpen={isVaultSetupOpen}
        onClose={() => setIsVaultSetupOpen(false)}
        onSetupComplete={loadEntries}
      />

      <VaultUnlockModal
        isOpen={isVaultUnlockOpen}
        onClose={() => setIsVaultUnlockOpen(false)}
        onUnlockSuccess={loadEntries}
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
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <VaultProvider>
        <ThemeProvider>
          <DiaryContent />
        </ThemeProvider>
      </VaultProvider>
    </AuthProvider>
  );
}
