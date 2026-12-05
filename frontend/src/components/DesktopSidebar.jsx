import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useVault } from '../contexts/VaultContext';
import {
  IconPlus,
  IconStar,
  IconFlower,
  IconCalendar,
  IconPalette,
  IconWallpaper,
  IconBook,
  IconBarChart,
  IconGrid,
  IconEyeOff,
  IconLock,
  IconSettings,
  IconUser,
  IconLogOut,
  IconRefresh
} from './Icons';

export function DesktopSidebar({
  currentView,
  onViewChange,
  onNewEntry,
  onOpenCalendar,
  onOpenSettings,
  onOpenThemeStudio,
  onOpenWallpaper,
  onOpenKeepsakeBook,
  onOpenInsights,
  onOpenGallery,
  onActivatePrivacyCurtain,
  onOpenAuth,
  favoriteCount = 0,
  isCalendarOpen = false,
  isPreviewAuth = false,
  isOnline = true,
  outboxCount = 0,
  onSyncOutbox
}) {
  const { currentUser, isAuthenticated, logout } = useAuth();
  const { isUnlocked, lockVault } = useVault();
  const isAuthed = isAuthenticated || isPreviewAuth;

  if (!isAuthed) {
    return null;
  }

  return (
    <aside className="desktop-sidebar no-print" aria-label="Diary sidebar navigation">
      {/* Brand Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.15rem 0.5rem 0.9rem' }}>
        <h1
          onClick={() => onViewChange('timeline')}
          style={{
            fontFamily: 'var(--font-hand)',
            fontSize: '2.1rem',
            fontWeight: 600,
            letterSpacing: '-0.01em',
            color: 'var(--text-primary)',
            cursor: 'pointer',
            margin: 0,
            lineHeight: 1
          }}
        >
          MyDiary
        </h1>

        {(!isOnline || outboxCount > 0) && (
          <button
            type="button"
            onClick={onSyncOutbox}
            className="btn-ghost"
            title={!isOnline ? 'Offline mode: saved locally on device' : `Sync ${outboxCount} pending changes`}
            style={{
              padding: '0.24rem 0.55rem',
              borderRadius: 'var(--radius-pill)',
              fontSize: '0.72rem',
              fontWeight: 600,
              gap: '0.3rem',
              border: '1px solid',
              borderColor: !isOnline ? '#F59E0B' : 'var(--accent-primary)',
              backgroundColor: !isOnline ? 'rgba(245, 158, 11, 0.12)' : 'var(--accent-tint)',
              color: !isOnline ? '#B45309' : 'var(--accent-primary)'
            }}
          >
            <IconRefresh size={11} />
            {!isOnline ? 'Offline' : `Sync ${outboxCount}`}
          </button>
        )}
      </div>

      {/* Primary Write CTA */}
      <button
        type="button"
        onClick={onNewEntry}
        className="btn-primary"
        style={{
          width: '100%',
          justifyContent: 'center',
          padding: '0.68rem 1rem',
          fontSize: '0.9rem',
          fontWeight: 600,
          marginBottom: '0.85rem',
          boxShadow: 'var(--shadow-subtle)'
        }}
      >
        <IconPlus size={17} />
        <span>New Memory</span>
      </button>

      {/* Main Views */}
      <nav aria-label="Primary diary views" style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
        <button
          type="button"
          onClick={() => onViewChange('timeline')}
          aria-current={currentView === 'timeline' ? 'page' : undefined}
          className={`sidebar-nav-item ${currentView === 'timeline' ? 'active' : ''}`}
        >
          <span className="sidebar-nav-item-left">
            <IconBook size={16} />
            <span>Timeline</span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => onViewChange('memorybox')}
          aria-current={currentView === 'memorybox' ? 'page' : undefined}
          className={`sidebar-nav-item ${currentView === 'memorybox' ? 'active' : ''}`}
        >
          <span className="sidebar-nav-item-left">
            <IconStar size={16} filled={currentView === 'memorybox'} />
            <span>Memory Box</span>
          </span>
          {favoriteCount > 0 && <span className="sidebar-count-pill">{favoriteCount}</span>}
        </button>

        <button
          type="button"
          onClick={() => onViewChange('garden')}
          aria-current={currentView === 'garden' ? 'page' : undefined}
          className={`sidebar-nav-item ${currentView === 'garden' ? 'active' : ''}`}
        >
          <span className="sidebar-nav-item-left">
            <IconFlower size={16} />
            <span>Garden</span>
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenCalendar}
          className={`sidebar-nav-item ${isCalendarOpen ? 'active' : ''}`}
        >
          <span className="sidebar-nav-item-left">
            <IconCalendar size={16} />
            <span>Calendar</span>
          </span>
        </button>
      </nav>

      {/* Studio & Archive */}
      <div className="sidebar-section-label">Studio &amp; Archive</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.18rem' }}>
        <button type="button" onClick={onOpenThemeStudio} className="sidebar-nav-item">
          <span className="sidebar-nav-item-left">
            <IconPalette size={16} />
            <span>Theme Studio</span>
          </span>
          <span className="sidebar-count-pill">20</span>
        </button>

        {onOpenWallpaper && (
          <button type="button" onClick={onOpenWallpaper} className="sidebar-nav-item">
            <span className="sidebar-nav-item-left">
              <IconWallpaper size={16} />
              <span>Wallpapers</span>
            </span>
          </button>
        )}

        <button type="button" onClick={onOpenKeepsakeBook} className="sidebar-nav-item">
          <span className="sidebar-nav-item-left">
            <IconBook size={16} />
            <span>Keepsake Book</span>
          </span>
        </button>

        {onOpenInsights && (
          <button type="button" onClick={onOpenInsights} className="sidebar-nav-item">
            <span className="sidebar-nav-item-left">
              <IconBarChart size={16} />
              <span>Insights</span>
            </span>
          </button>
        )}

        {onOpenGallery && (
          <button type="button" onClick={onOpenGallery} className="sidebar-nav-item">
            <span className="sidebar-nav-item-left">
              <IconGrid size={16} />
              <span>Gallery</span>
            </span>
          </button>
        )}
      </div>

      {/* Unified Privacy & Security */}
      <div className="sidebar-section-label">Privacy &amp; Security</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.18rem' }}>
        {onActivatePrivacyCurtain && (
          <button
            type="button"
            onClick={onActivatePrivacyCurtain}
            className="sidebar-nav-item"
            title="Hide screen contents (Cmd/Ctrl+Shift+H)"
          >
            <span className="sidebar-nav-item-left">
              <IconEyeOff size={16} />
              <span>Screen Veil</span>
            </span>
          </button>
        )}

        {isUnlocked && lockVault && (
          <button type="button" onClick={lockVault} className="sidebar-nav-item">
            <span className="sidebar-nav-item-left">
              <IconLock size={16} />
              <span>Lock App Now</span>
            </span>
          </button>
        )}

        <button type="button" onClick={onOpenSettings} className="sidebar-nav-item">
          <span className="sidebar-nav-item-left">
            <IconSettings size={16} />
            <span>Settings &amp; Lock</span>
          </span>
        </button>
      </div>

      {/* Account Footer */}
      <div style={{
        marginTop: 'auto',
        paddingTop: '0.85rem',
        borderTop: '1px solid var(--border-light)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '0.5rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
          <div style={{
            width: '30px',
            height: '30px',
            borderRadius: '50%',
            backgroundColor: 'var(--bg-secondary)',
            color: 'var(--text-secondary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <IconUser size={15} />
          </div>
          <span style={{
            fontSize: '0.84rem',
            fontWeight: 600,
            color: 'var(--text-primary)',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap'
          }}>
            {currentUser?.displayName || 'Journaler'}
          </span>
        </div>

        {isAuthenticated ? (
          <button
            type="button"
            onClick={logout}
            className="btn-ghost"
            title="Sign out"
            aria-label="Sign out"
            style={{ padding: '0.4rem', borderRadius: 'var(--radius-sm)', color: 'var(--text-muted)' }}
          >
            <IconLogOut size={16} />
          </button>
        ) : (
          onOpenAuth && (
            <button
              type="button"
              onClick={onOpenAuth}
              className="btn-ghost"
              style={{ fontSize: '0.78rem', padding: '0.3rem 0.55rem' }}
            >
              Sign In
            </button>
          )
        )}
      </div>
    </aside>
  );
}
