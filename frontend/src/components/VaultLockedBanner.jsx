import React from 'react';
import { useVault } from '../contexts/VaultContext';
import { IconShield, IconLock, IconUnlock } from './Icons';

export function VaultLockedBanner({ onOpenUnlock, onOpenSetup }) {
  const { vaultStatus } = useVault();

  if (vaultStatus === 'uninitialized') {
    return (
      <div style={{
        backgroundColor: 'var(--bg-card)',
        border: '1px solid var(--border-light)',
        borderRadius: 'var(--radius-lg)',
        padding: '1.25rem 1.5rem',
        marginBottom: '1.75rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1rem',
        boxShadow: 'var(--shadow-subtle)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{
            width: '42px',
            height: '42px',
            borderRadius: 'var(--radius-pill)',
            backgroundColor: 'var(--accent-subtle)',
            color: 'var(--accent-color)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <IconShield size={20} />
          </div>
          <div>
            <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.95rem', marginBottom: '0.15rem' }}>
              Protect your memories with Private Vault
            </div>
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
              Enable client-side AES-256-GCM encryption so only you hold the keys to your journal.
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenSetup}
          className="btn-primary"
          style={{ fontSize: '0.85rem', padding: '0.55rem 1.25rem', gap: '0.4rem' }}
        >
          <IconShield size={15} />
          <span>Setup Vault</span>
        </button>
      </div>
    );
  }

  if (vaultStatus === 'locked') {
    return (
      <div style={{
        backgroundColor: 'var(--bg-card)',
        border: '1px solid var(--border-light)',
        borderRadius: 'var(--radius-lg)',
        padding: '1.25rem 1.5rem',
        marginBottom: '1.75rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1rem',
        boxShadow: 'var(--shadow-subtle)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{
            width: '42px',
            height: '42px',
            borderRadius: 'var(--radius-pill)',
            backgroundColor: 'var(--accent-subtle)',
            color: 'var(--accent-color)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <IconLock size={20} />
          </div>
          <div>
            <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.95rem', marginBottom: '0.15rem' }}>
              Your Private Vault is locked
            </div>
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
              Your memories, voice notes, and drawings are safely encrypted and waiting for you.
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenUnlock}
          className="btn-primary"
          style={{ fontSize: '0.85rem', padding: '0.55rem 1.25rem', gap: '0.4rem' }}
        >
          <IconUnlock size={15} />
          <span>Unlock Vault</span>
        </button>
      </div>
    );
  }

  return null;
}

