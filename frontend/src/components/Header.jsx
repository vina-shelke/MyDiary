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
  IconShield,
  IconLock,
  IconUnlock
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
  favoriteCount = 0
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
        height: '64px',
        gap: '1rem'
      }}>
        {/* Brand */}
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.65rem' }}>
          <h1
            onClick={() => onViewChange('timeline')}
            style={{
              fontSize: '1.45rem',
              fontWeight: 600,
              letterSpacing: '-0.02em',
              color: 'var(--text-primary)',
              cursor: 'pointer',
              margin: 0
            }}
          >
            MyDiary
          </h1>
          <span className="hide-mobile show-sm" style={{
            fontSize: '0.8rem',
            color: 'var(--text-muted)',
            fontWeight: 400
          }}>
            private journal
          </span>
        </div>

        {/* Sober Segmented Navigation Tabs */}
        {isAuthenticated && (
          <nav className="segmented-control" aria-label="Diary navigation">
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
          </nav>
        )}

        {/* Right Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          {isAuthenticated ? (
            <>
              <button
                type="button"
                onClick={onNewEntry}
                className="btn-primary"
                style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }}
              >
                <IconPlus size={15} /> New Entry
              </button>

              {/* Private Vault Status */}
              {vaultStatus === 'uninitialized' && onOpenSetupVault && (
                <button
                  type="button"
                  onClick={onOpenSetupVault}
                  className="btn-ghost"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    color: 'var(--accent-primary)',
                    fontSize: '0.8rem',
                    padding: '0.35rem 0.65rem',
                    border: '1px dashed var(--accent-primary)',
                    borderRadius: 'var(--radius-sm)'
                  }}
                  title="Setup Private Vault (End-to-End Encryption)"
                >
                  <IconShield size={14} />
                  <span className="hide-mobile show-md">Setup Vault</span>
                </button>
              )}

              {vaultStatus === 'locked' && onOpenUnlockVault && (
                <button
                  type="button"
                  onClick={onOpenUnlockVault}
                  className="btn-ghost"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    color: '#b45309',
                    backgroundColor: 'rgba(217, 119, 6, 0.08)',
                    border: '1px solid rgba(217, 119, 6, 0.25)',
                    fontSize: '0.8rem',
                    padding: '0.35rem 0.65rem',
                    borderRadius: 'var(--radius-sm)',
                    fontWeight: 500
                  }}
                  title="Private Vault is locked. Click to enter recovery passphrase."
                >
                  <IconLock size={14} />
                  <span className="hide-mobile show-md">Unlock Vault</span>
                </button>
              )}

              {vaultStatus === 'unlocked' && (
                <button
                  type="button"
                  onClick={lockVault}
                  className="btn-ghost"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    color: '#15803d',
                    backgroundColor: 'rgba(22, 163, 74, 0.08)',
                    border: '1px solid rgba(22, 163, 74, 0.25)',
                    fontSize: '0.8rem',
                    padding: '0.35rem 0.65rem',
                    borderRadius: 'var(--radius-sm)',
                    fontWeight: 500
                  }}
                  title="Private Vault is active. Click to lock now."
                >
                  <IconUnlock size={14} />
                  <span className="hide-mobile show-md">Vault Active</span>
                </button>
              )}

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
                  fontSize: '0.825rem',
                  padding: '0.4rem 0.65rem',
                  borderRadius: 'var(--radius-sm)'
                }}
              >
                <IconPalette size={16} />
                <span className="hide-mobile show-lg">Themes</span>
              </button>

              <button
                type="button"
                onClick={onOpenSettings}
                className="btn-ghost"
                title="Settings & Personalization"
                aria-label="Settings"
                style={{
                  padding: '0.4rem',
                  borderRadius: 'var(--radius-sm)'
                }}
              >
                <IconSettings size={17} />
              </button>

              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                paddingLeft: '0.5rem',
                borderLeft: '1px solid var(--border-light)'
              }}>
                <span className="hide-mobile show-md" style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  {currentUser.displayName}
                </span>
                <button
                  type="button"
                  onClick={logout}
                  className="btn-ghost"
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <IconLogOut size={17} />
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="btn-primary"
            >
              <IconUser size={15} /> Sign In
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
