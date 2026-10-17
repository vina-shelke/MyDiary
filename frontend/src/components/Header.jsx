import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useVault } from '../contexts/VaultContext';
import { IconPlus, IconStar, IconSettings, IconLogOut, IconUser, IconPalette } from './Icons';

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
        height: '70px',
        gap: '1rem'
      }}>
        {/* Brand */}
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.65rem' }}>
          <h1
            onClick={() => onViewChange('timeline')}
            style={{
              fontSize: '1.75rem',
              fontWeight: 600,
              cursor: 'pointer',
              letterSpacing: '-0.02em',
              color: 'var(--text-primary)'
            }}
          >
            MyDiary
          </h1>
          <span className="hide-mobile show-sm" style={{
            fontSize: '0.8rem',
            fontFamily: 'var(--font-serif)',
            fontStyle: 'italic',
            color: 'var(--text-muted)'
          }}>
            private memories
          </span>
        </div>

        {/* Navigation Tabs */}
        {isAuthenticated && (
          <nav style={{ display: 'flex', gap: '0.35rem' }}>
            <button
              type="button"
              onClick={() => onViewChange('timeline')}
              style={{
                padding: '0.45rem 0.9rem',
                fontSize: '0.9rem',
                fontWeight: currentView === 'timeline' ? 600 : 400,
                color: currentView === 'timeline' ? 'var(--accent-primary)' : 'var(--text-secondary)',
                borderBottom: '2px solid',
                borderColor: currentView === 'timeline' ? 'var(--accent-primary)' : 'transparent',
                borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0'
              }}
            >
              Timeline
            </button>
            <button
              type="button"
              onClick={() => onViewChange('memorybox')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.45rem 0.9rem',
                fontSize: '0.9rem',
                fontWeight: currentView === 'memorybox' ? 600 : 400,
                color: currentView === 'memorybox' ? 'var(--accent-primary)' : 'var(--text-secondary)',
                borderBottom: '2px solid',
                borderColor: currentView === 'memorybox' ? 'var(--accent-primary)' : 'transparent',
                borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0'
              }}
            >
              <IconStar size={15} filled={currentView === 'memorybox'} />
              Memory Box
              {favoriteCount > 0 && (
                <span style={{
                  fontSize: '0.75rem',
                  padding: '0.1rem 0.4rem',
                  backgroundColor: 'var(--bg-secondary)',
                  borderRadius: '10px',
                  color: 'var(--text-muted)'
                }}>
                  {favoriteCount}
                </span>
              )}
            </button>
          </nav>
        )}

        {/* Right Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {isAuthenticated ? (
            <>
              <button
                type="button"
                onClick={onNewEntry}
                className="btn-primary"
              >
                <IconPlus size={16} /> Add New Entry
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
                    fontSize: '0.85rem',
                    padding: '0.35rem 0.65rem',
                    border: '1px dashed var(--accent-primary)',
                    borderRadius: 'var(--radius-sm)'
                  }}
                  title="Setup Private Vault (End-to-End Encryption)"
                >
                  <span>🛡️</span>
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
                    color: '#d97706',
                    backgroundColor: 'rgba(245, 158, 11, 0.1)',
                    fontSize: '0.85rem',
                    padding: '0.35rem 0.65rem',
                    borderRadius: 'var(--radius-sm)'
                  }}
                  title="Private Vault is locked. Click to enter recovery passphrase."
                >
                  <span>🔒</span>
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
                    color: '#16a34a',
                    backgroundColor: 'rgba(34, 197, 94, 0.1)',
                    fontSize: '0.85rem',
                    padding: '0.35rem 0.65rem',
                    borderRadius: 'var(--radius-sm)'
                  }}
                  title="Private Vault is active. Click to lock now."
                >
                  <span>🔓</span>
                  <span className="hide-mobile show-md">Vault Active</span>
                </button>
              )}

              <button
                type="button"
                onClick={onOpenThemeStudio}
                className="btn-ghost"
                title="Theme Studio (20 Themes)"
                aria-label="Theme Studio"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
              >
                <IconPalette size={19} />
                <span className="hide-mobile show-lg" style={{ fontSize: '0.85rem' }}>
                  Themes
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenSettings}
                className="btn-ghost"
                title="Settings & Personalization"
                aria-label="Settings"
              >
                <IconSettings size={19} />
              </button>

              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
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
                  <IconLogOut size={18} />
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="btn-primary"
            >
              <IconUser size={16} /> Sign In
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
