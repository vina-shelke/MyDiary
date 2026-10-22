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
  IconFlower
} from './Icons';

export function Header({
  currentView,
  onViewChange,
  onNewEntry,
  onOpenSettings,
  onOpenThemeStudio,
  onOpenAuth,
  onOpenSetupVault,
  onOpenUnlockVault,
  favoriteCount = 0,
  streak = 0
}) {
  const { currentUser, isAuthenticated, logout } = useAuth();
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
        {isAuthenticated && (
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
          </nav>
        )}

        {/* Right Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
          {isAuthenticated ? (
            <>
              {/* New Entry Button (Desktop & Tablet) */}
              <button
                type="button"
                onClick={onNewEntry}
                className="btn-primary hide-on-mobile"
                style={{ padding: '0.55rem 1.25rem', fontSize: '0.9rem' }}
              >
                <IconPlus size={15} /> New Entry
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
                  {currentUser.displayName}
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
