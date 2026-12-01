import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useVault } from '../contexts/VaultContext';
import {
  IconPlus,
  IconStar,
  IconSettings,
  IconLogOut,
  IconUser,
  IconPalette,
  IconWallpaper,
  IconFlower,
  IconBook,
  IconCalendar,
  IconBarChart,
  IconGrid,
  IconEyeOff,
  IconRefresh
} from './Icons';

export function Header({
  currentView,
  onViewChange,
  onNewEntry,
  onOpenSettings,
  onOpenThemeStudio,
  onOpenWallpaper,
  onOpenKeepsakeBook,
  onOpenInsights,
  onOpenGallery,
  onActivatePrivacyCurtain,
  onOpenAuth,
  onOpenSetupVault,
  onOpenUnlockVault,
  favoriteCount = 0,
  streak = 0,
  isPreviewAuth = false,
  isOnline = true,
  outboxCount = 0,
  onSyncOutbox
}) {
  const { currentUser, isAuthenticated, logout } = useAuth();
  const isAuthed = isAuthenticated || isPreviewAuth;
  const { vaultStatus, lockVault } = useVault();

  return (
    <header style={{
      borderBottom: '1px solid var(--border-light)',
      backgroundColor: 'var(--bg-card)',
      position: 'relative',
      zIndex: 100,
      boxShadow: 'var(--shadow-subtle)'
    }}>
      <div className="container" style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        height: 'clamp(68px, 8.5vh, 86px)',
        gap: '0.75rem'
      }}>
        {/* Brand */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <h1
            onClick={() => onViewChange('timeline')}
            style={{
              fontFamily: 'var(--font-hand)',
              fontSize: 'clamp(1.8rem, 4.2vw, 2.35rem)',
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
        </div>

        {/* Sober Segmented Navigation Tabs (Desktop & Tablet) */}
        {isAuthed && (
          <nav className="segmented-control hide-on-mobile" aria-label="Diary navigation">
            <button
              type="button"
              onClick={() => onViewChange('timeline')}
              className={`segmented-item ${currentView === 'timeline' ? 'active' : ''}`}
            >
              Timeline
            </button>
            <button
              type="button"
              onClick={() => onViewChange('memorybox')}
              className={`segmented-item ${currentView === 'memorybox' ? 'active' : ''}`}
            >
              <IconStar size={13} filled={currentView === 'memorybox'} />
              <span>Memory Box</span>
              {favoriteCount > 0 && (
                <span style={{
                  fontSize: '0.72rem',
                  padding: '0.05rem 0.4rem',
                  backgroundColor: currentView === 'memorybox' ? 'var(--accent-tint)' : 'var(--bg-secondary)',
                  borderRadius: 'var(--radius-pill)',
                  color: currentView === 'memorybox' ? 'var(--accent-primary)' : 'var(--text-muted)',
                  fontWeight: 600,
                  marginLeft: '0.2rem'
                }}>
                  {favoriteCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onViewChange('garden')}
              className={`segmented-item ${currentView === 'garden' ? 'active' : ''}`}
            >
              <IconFlower size={13} />
              <span>Garden</span>
            </button>
            <button
              type="button"
              onClick={() => onViewChange('calendar')}
              className={`segmented-item ${currentView === 'calendar' ? 'active' : ''}`}
            >
              <IconCalendar size={13} />
              <span>Calendar</span>
            </button>
          </nav>
        )}

        {/* Right Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
          {isAuthed ? (
            <>
              {(!isOnline || outboxCount > 0) && (
                <button
                  type="button"
                  onClick={() => onSyncOutbox && onSyncOutbox()}
                  className="btn-ghost"
                  title={isOnline ? `Sync ${outboxCount} queued offline entries` : `Offline mode (${outboxCount} queued)`}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                    fontSize: '0.78rem',
                    padding: '0.38rem 0.6rem',
                    borderRadius: 'var(--radius-pill)',
                    backgroundColor: !isOnline ? 'rgba(245, 158, 11, 0.14)' : 'var(--accent-tint)',
                    color: !isOnline ? '#B45309' : 'var(--accent-primary)',
                    fontWeight: 600
                  }}
                >
                  <IconRefresh size={14} />
                  <span>{!isOnline ? `Offline${outboxCount ? ` (${outboxCount})` : ''}` : `Sync (${outboxCount})`}</span>
                </button>
              )}

              {/* New Entry Button (Desktop & Tablet) */}
              <button
                type="button"
                onClick={onNewEntry}
                className="btn-primary hide-on-mobile"
                style={{ padding: '0.55rem 1.25rem', fontSize: '0.9rem' }}
              >
                <IconPlus size={15} /> New Entry
              </button>

              {onOpenInsights && (
                <button
                  type="button"
                  onClick={onOpenInsights}
                  className="btn-ghost"
                  title="Journal Insights & Keepsake Wrapped"
                  aria-label="Journal Insights"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    fontSize: '0.85rem',
                    padding: '0.5rem 0.65rem',
                    borderRadius: 'var(--radius-sm)'
                  }}
                >
                  <IconBarChart size={18} />
                  <span className="hide-mobile show-lg">Insights</span>
                </button>
              )}

              {onOpenGallery && (
                <button
                  type="button"
                  onClick={onOpenGallery}
                  className="btn-ghost"
                  title="Polaroid & Sketch Gallery"
                  aria-label="Media Gallery"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    fontSize: '0.85rem',
                    padding: '0.5rem 0.65rem',
                    borderRadius: 'var(--radius-sm)'
                  }}
                >
                  <IconGrid size={18} />
                  <span className="hide-mobile show-lg">Gallery</span>
                </button>
              )}

              {onActivatePrivacyCurtain && (
                <button
                  type="button"
                  onClick={onActivatePrivacyCurtain}
                  className="btn-ghost"
                  title="Privacy Curtain (Cmd/Ctrl+Shift+H)"
                  aria-label="Privacy Curtain"
                  style={{
                    padding: '0.5rem',
                    borderRadius: 'var(--radius-sm)'
                  }}
                >
                  <IconEyeOff size={18} />
                </button>
              )}

              {/* Keepsake Book Export */}
              <button
                type="button"
                onClick={onOpenKeepsakeBook}
                className="btn-ghost"
                title="The Keepsake Press (Bound Book & PDF Export)"
                aria-label="Keepsake Book Export"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontSize: '0.85rem',
                  padding: '0.5rem 0.75rem',
                  borderRadius: 'var(--radius-sm)'
                }}
              >
                <IconBook size={18} />
                <span className="hide-mobile show-lg">Book</span>
              </button>

              <button
                type="button"
                onClick={onOpenThemeStudio}
                className="btn-ghost"
                title="Theme Studio (20 Themes)"
                aria-label="Theme Studio"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontSize: '0.85rem',
                  padding: '0.5rem 0.75rem',
                  borderRadius: 'var(--radius-sm)'
                }}
              >
                <IconPalette size={18} />
                <span className="hide-mobile show-lg">Themes</span>
              </button>

              {onOpenWallpaper && (
                <button
                  type="button"
                  onClick={onOpenWallpaper}
                  className="btn-ghost"
                  title="Diary Wallpapers & Custom Backgrounds"
                  aria-label="Wallpaper"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    fontSize: '0.85rem',
                    padding: '0.5rem 0.75rem',
                    borderRadius: 'var(--radius-sm)'
                  }}
                >
                  <IconWallpaper size={18} />
                  <span className="hide-mobile show-lg">Wallpaper</span>
                </button>
              )}

              {import.meta.env.DEV && (
                <a
                  href="http://127.0.0.1:5188"
                  target="_blank"
                  rel="noreferrer"
                  className="btn-ghost"
                  title="Open Antigravity Universal Visual Studio (Figma/Webflow Mode)"
                  aria-label="Visual Studio"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    fontSize: '0.85rem',
                    padding: '0.5rem 0.75rem',
                    borderRadius: 'var(--radius-sm)',
                    color: '#8b5cf6',
                    fontWeight: 600,
                    textDecoration: 'none'
                  }}
                >
                  <span style={{ fontSize: '1rem', lineHeight: 1 }}>⇲</span>
                  <span className="hide-mobile show-lg">Visual Studio</span>
                </a>
              )}

              <button
                type="button"
                onClick={onOpenSettings}
                className="btn-ghost"
                title="Settings & Personalization"
                aria-label="Settings"
                style={{
                  padding: '0.5rem',
                  borderRadius: 'var(--radius-sm)'
                }}
              >
                <IconSettings size={18} />
              </button>

              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                paddingLeft: '0.45rem',
                borderLeft: '1px solid var(--border-light)'
              }}>
                <span className="hide-mobile show-md" style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                  {currentUser?.displayName || 'Elena'}
                </span>
                <button
                  type="button"
                  onClick={logout}
                  className="btn-ghost"
                  title="Sign out"
                  aria-label="Sign out"
                  style={{ padding: '0.5rem' }}
                >
                  <IconLogOut size={18} />
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="btn-primary"
              style={{ padding: '0.45rem 1rem', fontSize: '0.875rem' }}
            >
              <IconUser size={15} /> Sign In
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
