import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useVault } from '../contexts/VaultContext';
import { isNativeApp } from '../utils/nativeShare';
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
  IconRefresh,
  IconMenu,
  IconClose
} from './Icons';

export function Header({
  currentView,
  onViewChange,
  onOpenCalendar,
  onNewEntry,
  onOpenSettings,
  onOpenThemeStudio,
  onOpenWallpaper,
  onOpenKeepsakeBook,
  onOpenInsights,
  onOpenGallery,
  onActivatePrivacyCurtain,
  onOpenAuth,
  favoriteCount = 0,
  isPreviewAuth = false,
  outboxCount = 0,
  onSyncOutbox
}) {
  const { currentUser, isAuthenticated, logout } = useAuth();
  const isAuthed = isAuthenticated || isPreviewAuth;
  useVault();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [menuOpen]);

  const handleMenuAction = (fn) => {
    setMenuOpen(false);
    if (fn) fn();
  };

  return (
    <header
      className={isAuthed ? 'mobile-tablet-header' : undefined}
      style={{
        borderBottom: '1px solid var(--border-light)',
        backgroundColor: 'var(--bg-card)',
        position: 'relative',
        zIndex: 100,
        paddingTop: 'env(safe-area-inset-top, 0px)',
        boxShadow: 'var(--shadow-subtle)'
      }}
    >
      <div className="header-container" style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        height: 'clamp(62px, 8vh, 80px)',
        gap: '0.5rem'
      }}>
        {/* Brand */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
          <h1
            onClick={() => onViewChange('timeline')}
            style={{
              fontFamily: 'var(--font-hand)',
              fontSize: 'clamp(1.65rem, 4vw, 2.25rem)',
              fontWeight: 600,
              letterSpacing: '-0.01em',
              color: 'var(--text-primary)',
              cursor: 'pointer',
              margin: 0,
              lineHeight: 1,
              whiteSpace: 'nowrap'
            }}
          >
            MyDiary
          </h1>
        </div>

        {/* Sober Segmented Navigation Tabs (Desktop & Tablet) */}
        {isAuthed && (
          <nav className="segmented-control hide-on-mobile header-nav-tabs" aria-label="Diary navigation" style={{ flexShrink: 0 }}>
            <button
              type="button"
              onClick={() => onViewChange('timeline')}
              aria-current={currentView === 'timeline' ? 'page' : undefined}
              className={`segmented-item ${currentView === 'timeline' ? 'active' : ''}`}
            >
              Timeline
            </button>
            <button
              type="button"
              onClick={() => onViewChange('memorybox')}
              aria-current={currentView === 'memorybox' ? 'page' : undefined}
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
                  marginLeft: '0.15rem'
                }}>
                  {favoriteCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onViewChange('garden')}
              aria-current={currentView === 'garden' ? 'page' : undefined}
              className={`segmented-item ${currentView === 'garden' ? 'active' : ''}`}
            >
              <IconFlower size={13} />
              <span>Garden</span>
            </button>
            <button
              type="button"
              onClick={() => (onOpenCalendar ? onOpenCalendar() : onViewChange('calendar'))}
              className="segmented-item"
              title="Open calendar"
            >
              <IconCalendar size={13} />
              <span>Calendar</span>
            </button>
          </nav>
        )}

        {/* Right Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexShrink: 0 }}>
          {isAuthed ? (
            <>
              {outboxCount > 0 && (
                <button
                  type="button"
                  onClick={() => onSyncOutbox && onSyncOutbox()}
                  className="btn-ghost"
                  title={`Sync ${outboxCount} queued legacy entries`}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                    fontSize: '0.78rem',
                    padding: '0.38rem 0.6rem',
                    borderRadius: 'var(--radius-pill)',
                    backgroundColor: 'var(--accent-tint)',
                    color: 'var(--accent-primary)',
                    fontWeight: 600
                  }}
                >
                  <IconRefresh size={14} />
                  <span>{`Sync (${outboxCount})`}</span>
                </button>
              )}

              {/* New Entry Button (Desktop & Tablet) */}
              <button
                type="button"
                onClick={onNewEntry}
                className="btn-primary hide-on-mobile"
                style={{ padding: '0.5rem 1.05rem', fontSize: '0.875rem', whiteSpace: 'nowrap' }}
              >
                <IconPlus size={15} />
                <span>New Entry</span>
              </button>

              {onOpenInsights && (
                <button
                  type="button"
                  onClick={onOpenInsights}
                  className="btn-ghost header-full-only"
                  title="Journal Insights & Keepsake Wrapped"
                  aria-label="Journal Insights"
                  style={{
                    alignItems: 'center',
                    gap: '0.35rem',
                    fontSize: '0.85rem',
                    padding: '0.5rem 0.6rem',
                    borderRadius: 'var(--radius-sm)'
                  }}
                >
                  <IconBarChart size={18} />
                </button>
              )}

              {onOpenGallery && (
                <button
                  type="button"
                  onClick={onOpenGallery}
                  className="btn-ghost header-full-only"
                  title="Polaroid & Sketch Gallery"
                  aria-label="Media Gallery"
                  style={{
                    alignItems: 'center',
                    gap: '0.35rem',
                    fontSize: '0.85rem',
                    padding: '0.5rem 0.6rem',
                    borderRadius: 'var(--radius-sm)'
                  }}
                >
                  <IconGrid size={18} />
                </button>
              )}

              {onActivatePrivacyCurtain && (
                <button
                  type="button"
                  onClick={onActivatePrivacyCurtain}
                  className="btn-ghost"
                  title="Privacy Screen Veil (Cmd/Ctrl+Shift+H)"
                  aria-label="Privacy Screen Veil"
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
                className="btn-ghost header-full-only"
                title="The Keepsake Press (Bound Book & PDF Export)"
                aria-label="Keepsake Book Export"
                style={{
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontSize: '0.85rem',
                  padding: '0.5rem 0.65rem',
                  borderRadius: 'var(--radius-sm)'
                }}
              >
                <IconBook size={18} />
              </button>

              <button
                type="button"
                onClick={onOpenThemeStudio}
                className="btn-ghost header-laptop-plus"
                title="Theme Studio (20 Themes)"
                aria-label="Theme Studio"
                style={{
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontSize: '0.85rem',
                  padding: '0.5rem 0.65rem',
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
                  className="btn-ghost header-laptop-plus"
                  title="Diary Wallpapers & Custom Backgrounds"
                  aria-label="Wallpaper"
                  style={{
                    alignItems: 'center',
                    gap: '0.35rem',
                    fontSize: '0.85rem',
                    padding: '0.5rem 0.65rem',
                    borderRadius: 'var(--radius-sm)'
                  }}
                >
                  <IconWallpaper size={18} />
                  <span className="hide-mobile show-lg">Wallpaper</span>
                </button>
              )}

              {import.meta.env.DEV && !isNativeApp() && (
                <a
                  href="http://127.0.0.1:5188"
                  target="_blank"
                  rel="noreferrer"
                  className="btn-ghost header-full-only"
                  title="Open Antigravity Universal Visual Studio (Figma/Webflow Mode)"
                  aria-label="Visual Studio"
                  style={{
                    alignItems: 'center',
                    gap: '0.3rem',
                    fontSize: '0.85rem',
                    padding: '0.45rem 0.6rem',
                    borderRadius: 'var(--radius-sm)',
                    color: '#8b5cf6',
                    fontWeight: 600,
                    textDecoration: 'none'
                  }}
                >
                  <span style={{ fontSize: '1rem', lineHeight: 1 }}>⇲</span>
                </a>
              )}

              <button
                type="button"
                onClick={onOpenSettings}
                className="btn-ghost header-full-only"
                title="Settings & Personalization"
                aria-label="Settings"
                style={{
                  padding: '0.5rem',
                  borderRadius: 'var(--radius-sm)'
                }}
              >
                <IconSettings size={18} />
              </button>

              <div
                className="header-full-only"
                style={{
                  alignItems: 'center',
                  gap: '0.4rem',
                  paddingLeft: '0.45rem',
                  borderLeft: '1px solid var(--border-light)'
                }}
              >
                <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', maxWidth: '110px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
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

              {/* Overflow Menu Trigger for Mobile, Tablet & Compact Laptops */}
              <div ref={menuRef} className="header-overflow-trigger" style={{ position: 'relative' }}>
                <button
                  type="button"
                  onClick={() => setMenuOpen(prev => !prev)}
                  className="btn-ghost"
                  aria-label="More options"
                  aria-expanded={menuOpen}
                  title="More tools & account"
                  style={{
                    padding: '0.48rem',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid',
                    borderColor: menuOpen ? 'var(--accent-primary)' : 'var(--border-light)',
                    backgroundColor: menuOpen ? 'var(--accent-tint)' : 'transparent',
                    color: menuOpen ? 'var(--accent-primary)' : 'var(--text-primary)'
                  }}
                >
                  {menuOpen ? <IconClose size={19} /> : <IconMenu size={19} />}
                </button>

                {menuOpen && (
                  <div className="header-overflow-menu" role="menu">
                    <div style={{
                      padding: '0.45rem 0.75rem 0.55rem',
                      borderBottom: '1px solid var(--border-light)',
                      marginBottom: '0.2rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                        <IconUser size={15} className="text-muted" />
                        <span style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {currentUser?.displayName || 'Journaler'}
                        </span>
                      </div>
                    </div>

                    <button type="button" className="header-overflow-item" onClick={() => handleMenuAction(onOpenThemeStudio)}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.6rem' }}>
                        <IconPalette size={16} /> Theme Studio (20)
                      </span>
                    </button>

                    {onOpenWallpaper && (
                      <button type="button" className="header-overflow-item" onClick={() => handleMenuAction(onOpenWallpaper)}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.6rem' }}>
                          <IconWallpaper size={16} /> Wallpapers &amp; Canvas
                        </span>
                      </button>
                    )}

                    {onOpenInsights && (
                      <button type="button" className="header-overflow-item" onClick={() => handleMenuAction(onOpenInsights)}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.6rem' }}>
                          <IconBarChart size={16} /> Journal Insights
                        </span>
                      </button>
                    )}

                    {onOpenGallery && (
                      <button type="button" className="header-overflow-item" onClick={() => handleMenuAction(onOpenGallery)}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.6rem' }}>
                          <IconGrid size={16} /> Photo &amp; Sketch Gallery
                        </span>
                      </button>
                    )}

                    <button type="button" className="header-overflow-item" onClick={() => handleMenuAction(onOpenKeepsakeBook)}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.6rem' }}>
                        <IconBook size={16} /> Keepsake Bound Book
                      </span>
                    </button>

                    <button type="button" className="header-overflow-item" onClick={() => handleMenuAction(onOpenSettings)}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.6rem' }}>
                        <IconSettings size={16} /> Settings &amp; Security
                      </span>
                    </button>

                    {import.meta.env.DEV && !isNativeApp() && (
                      <a
                        href="http://127.0.0.1:5188"
                        target="_blank"
                        rel="noreferrer"
                        className="header-overflow-item"
                        style={{ color: '#8b5cf6', textDecoration: 'none' }}
                        onClick={() => setMenuOpen(false)}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.6rem' }}>
                          <span>⇲</span> Visual Studio
                        </span>
                      </a>
                    )}

                    <div style={{ borderTop: '1px solid var(--border-light)', marginTop: '0.2rem', paddingTop: '0.2rem' }}>
                      <button type="button" className="header-overflow-item" style={{ color: '#DC2626' }} onClick={() => handleMenuAction(logout)}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.6rem' }}>
                          <IconLogOut size={16} /> Sign Out
                        </span>
                      </button>
                    </div>
                  </div>
                )}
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
