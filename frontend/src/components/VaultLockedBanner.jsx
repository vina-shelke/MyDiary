import React from 'react';
import { useVault } from '../contexts/VaultContext';
import { IconShield, IconLock, IconUnlock } from './Icons';

export function VaultLockedBanner({ onOpenUnlock, onOpenSetup }) {
  const { vaultStatus } = useVault();

  // 1. Vault not yet set up: show soft, minimal prompt to protect journal
  if (vaultStatus === 'uninitialized') {
    return (
      <div
        className="notebook-page"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1rem',
          padding: '0.9rem 1.25rem',
          marginBottom: '1.75rem',
          backgroundColor: 'var(--paper)',
          color: 'var(--ink)',
          border: '1px solid var(--border-light)',
          borderRadius: 'var(--radius-md)',
          boxShadow: '0 1px 4px rgba(0, 0, 0, 0.03)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flex: '1 1 min(100%, 240px)', minWidth: 0 }}>
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--accent-tint)',
            color: 'var(--accent-primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <IconShield size={18} />
          </div>

          <div>
            <div style={{
              fontSize: '0.925rem',
              fontWeight: 600,
              color: 'var(--text-primary)',
              lineHeight: 1.3,
              marginBottom: '0.15rem'
            }}>
              Protect your memories with Private Vault
            </div>
            <div style={{
              fontSize: '0.815rem',
              color: 'var(--text-muted)',
              fontFamily: 'var(--font-serif)',
              lineHeight: 1.4
            }}>
              Only you can read this. Not even we can. Zero-knowledge AES-256-GCM encryption.
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenSetup}
          className="btn-primary"
          style={{
            fontSize: '0.825rem',
            padding: '0.45rem 1rem',
            borderRadius: 'var(--radius-sm)',
            gap: '0.4rem',
            flexShrink: 0
          }}
        >
          <IconShield size={14} />
          <span>Setup Vault</span>
        </button>
      </div>
    );
  }

  // 2. Vault is locked: soft, calm notification strip
  if (vaultStatus === 'locked') {
    return (
      <div
        className="notebook-page"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1rem',
          padding: '0.9rem 1.25rem',
          marginBottom: '1.75rem',
          backgroundColor: 'var(--paper)',
          color: 'var(--ink)',
          border: '1px solid rgba(217, 119, 6, 0.25)',
          borderRadius: 'var(--radius-md)',
          boxShadow: '0 1px 4px rgba(0, 0, 0, 0.03)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flex: '1 1 min(100%, 240px)', minWidth: 0 }}>
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'rgba(217, 119, 6, 0.1)',
            color: '#b45309',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <IconLock size={18} />
          </div>

          <div>
            <div style={{
              fontSize: '0.925rem',
              fontWeight: 600,
              color: 'var(--text-primary)',
              lineHeight: 1.3,
              marginBottom: '0.15rem'
            }}>
              Your Private Vault is locked
            </div>
            <div style={{
              fontSize: '0.815rem',
              color: 'var(--text-muted)',
              fontFamily: 'var(--font-serif)',
              lineHeight: 1.4
            }}>
              Your memories and attachments are safely encrypted and waiting for you.
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenUnlock}
          className="btn-primary"
          style={{
            fontSize: '0.825rem',
            padding: '0.45rem 1rem',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: '#b45309',
            borderColor: '#92400e',
            color: '#ffffff',
            gap: '0.4rem',
            flexShrink: 0
          }}
        >
          <IconUnlock size={14} />
          <span>Unlock Vault</span>
        </button>
      </div>
    );
  }

  return null;
}
