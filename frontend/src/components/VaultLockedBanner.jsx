import React from 'react';
import { useVault } from '../contexts/VaultContext';

export function VaultLockedBanner({ onOpenUnlock, onOpenSetup }) {
  const { vaultStatus } = useVault();

  if (vaultStatus === 'uninitialized') {
    return (
      <div style={{
        backgroundColor: 'var(--bg-secondary)',
        border: '1px solid var(--accent-primary)',
        borderRadius: 'var(--radius-md)',
        padding: '1rem 1.25rem',
        marginBottom: '1.5rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <span style={{ fontSize: '1.5rem' }}>🛡️</span>
          <div>
            <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.95rem' }}>
              Protect Your Journal with End-to-End Encryption
            </div>
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
              Activate your Private Vault to encrypt all titles, memories, and photos with AES-256-GCM.
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenSetup}
          className="btn-primary"
          style={{ fontSize: '0.85rem', padding: '0.5rem 1rem' }}
        >
          Setup Private Vault
        </button>
      </div>
    );
  }

  if (vaultStatus === 'locked') {
    return (
      <div style={{
        backgroundColor: 'rgba(245, 158, 11, 0.08)',
        border: '1px solid rgba(245, 158, 11, 0.3)',
        borderRadius: 'var(--radius-md)',
        padding: '1rem 1.25rem',
        marginBottom: '1.5rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <span style={{ fontSize: '1.5rem' }}>🔒</span>
          <div>
            <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.95rem' }}>
              Your Private Vault is Locked
            </div>
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
              Diary entries and photographs remain safely encrypted on your device.
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenUnlock}
          className="btn-primary"
          style={{ fontSize: '0.85rem', padding: '0.5rem 1rem' }}
        >
          🔓 Unlock Vault
        </button>
      </div>
    );
  }

  return null;
}
