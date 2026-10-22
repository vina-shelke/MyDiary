import React, { useState } from 'react';
import { useVault } from '../contexts/VaultContext';
import { IconX, IconLock, IconUnlock, IconEye, IconEyeOff } from './Icons';

export function VaultUnlockModal({ isOpen, onClose, onUnlockSuccess }) {
  const { unlockVault } = useVault();
  const [passphrase, setPassphrase] = useState('');
  const [showPassphrase, setShowPassphrase] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  React.useEffect(() => {
    if (isOpen) {
      setPassphrase('');
      setError('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleUnlock = async (e) => {
    e?.preventDefault();
    if (!passphrase.trim()) {
      setError('Please enter your recovery passphrase.');
      return;
    }

    try {
      setLoading(true);
      setError('');
      await unlockVault(passphrase.trim());
      setPassphrase('');
      if (onUnlockSuccess) onUnlockSuccess();
      onClose();
    } catch (err) {
      setError(err.message || 'Incorrect recovery passphrase. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 1100 }}>
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: '460px',
          width: '90%',
          maxHeight: '90vh',
          overflowY: 'auto',
          backgroundColor: 'var(--bg-card)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--shadow-elevated)',
          padding: '2rem',
          position: 'relative'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <IconLock size={20} />
            <h2 style={{ fontSize: '1.25rem', fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>
              Unlock Private Vault
            </h2>
          </div>
          <button
            type="button"
            className="btn-ghost"
            onClick={onClose}
            aria-label="Close"
            style={{ padding: '0.4rem' }}
          >
            <IconX size={20} />
          </button>
        </div>

        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.25rem', lineHeight: 1.5 }}>
          <strong style={{ color: 'var(--text-primary)', display: 'block', marginBottom: '0.25rem' }}>
            Only you can read this. Not even we can.
          </strong>
          Your diary entries and photographs are protected by 600,000 PBKDF2 iterations and AES-256-GCM encryption. Enter your recovery passphrase to open your journal.
        </p>

        {error && (
          <div style={{
            padding: '0.75rem 1rem',
            marginBottom: '1rem',
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: 'var(--radius-sm)',
            color: 'var(--color-danger, #ef4444)',
            fontSize: '0.85rem'
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleUnlock}>
          <div style={{ marginBottom: '1.25rem' }}>
            <label style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: '0.4rem', color: 'var(--text-primary)' }}>
              Recovery Passphrase
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPassphrase ? 'text' : 'password'}
                value={passphrase}
                onChange={(e) => {
                  setPassphrase(e.target.value);
                  setError('');
                }}
                placeholder="Enter passphrase..."
                autoFocus
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '0.75rem 2.5rem 0.75rem 0.85rem',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-color)',
                  backgroundColor: 'var(--bg-input, var(--bg-card))',
                  color: 'var(--text-primary)',
                  fontSize: '0.95rem',
                  fontFamily: showPassphrase ? 'monospace' : 'inherit'
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassphrase(!showPassphrase)}
                style={{
                  position: 'absolute',
                  right: '10px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--text-muted)'
                }}
                title={showPassphrase ? 'Hide' : 'Show'}
              >
                {showPassphrase ? <IconEyeOff size={16} /> : <IconEye size={16} />}
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <button
              type="button"
              className="btn-ghost"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={loading || !passphrase.trim()}
              style={{ gap: '0.35rem' }}
            >
              <IconUnlock size={14} />
              <span>{loading ? 'Unwrapping Key...' : 'Unlock Vault'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
