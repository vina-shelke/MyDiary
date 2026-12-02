import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useVault } from '../contexts/VaultContext';
import { exportOrShareFile } from '../utils/nativeShare';
import { IconClose, IconKey, IconPrinter, IconShield, IconDownload } from './Icons';

export function RecoveryKitModal({ isOpen, onClose }) {
  const { currentUser } = useAuth();
  const { isUnlocked, vaultMetadata, exportActiveVaultKeyForRecovery } = useVault();
  const [recoveryKeyB64, setRecoveryKeyB64] = useState('');
  const [error, setError] = useState('');
  const [generatedDate] = useState(() => new Date().toLocaleDateString());

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleRevealKey = async () => {
    setError('');
    try {
      const b64 = await exportActiveVaultKeyForRecovery();
      setRecoveryKeyB64(b64);
    } catch (err) {
      setError(err.message || 'Unable to export vault key.');
    }
  };

  const handleDownloadKit = async () => {
    if (!recoveryKeyB64) return;
    const text = [
      '=====================================================',
      'MYDIARY ZERO-KNOWLEDGE RECOVERY KIT',
      '=====================================================',
      `Account: ${currentUser?.email || 'Local Device Diary'}`,
      `Generated On: ${generatedDate}`,
      `Cipher & KDF: AES-256-GCM / ${vaultMetadata?.kdfAlgorithm || 'PBKDF2-HMAC-SHA256'} (${vaultMetadata?.kdfIterations || 600000} rounds)`,
      '',
      '256-BIT VAULT ENCRYPTION KEY (BASE64):',
      recoveryKeyB64,
      '',
      'CONSEQUENCES OF LOSING YOUR ENCRYPTION KEY:',
      'All diary entries, photos, and voice notes are encrypted locally with AES-256-GCM.',
      'MyDiary does not store plaintext passphrases or raw keys anywhere.',
      'If you lose both your passphrase/PIN AND this Recovery Key, your encrypted entries are permanently unrecoverable.',
      '====================================================='
    ].join('\n');

    await exportOrShareFile({
      filename: `mydiary-recovery-kit-${new Date().toISOString().split('T')[0]}.txt`,
      text,
      mimeType: 'text/plain',
      title: 'MyDiary Emergency Recovery Kit'
    });
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 1200 }}>
      <div
        className="modal-content"
        role="dialog"
        aria-modal="true"
        aria-label="Zero-Knowledge Vault Recovery Kit"
        onClick={e => e.stopPropagation()}
        style={{
          maxWidth: '640px',
          width: '95vw',
          maxHeight: '90dvh',
          overflowY: 'auto',
          padding: 'clamp(1.15rem, 3vw, 2rem)'
        }}
      >
        <div className="no-print" style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.75rem',
          marginBottom: '1.25rem',
          borderBottom: '1px solid var(--border-light)',
          paddingBottom: '0.85rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', minWidth: 0 }}>
            <IconKey size={18} style={{ color: 'var(--accent-primary)', flexShrink: 0 }} />
            <h2 style={{ fontSize: 'clamp(1.05rem, 3vw, 1.3rem)', fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>
              Zero-Knowledge Vault Recovery Kit
            </h2>
          </div>
          <button type="button" onClick={onClose} className="btn-ghost" aria-label="Close" style={{ padding: '0.35rem', flexShrink: 0 }}>
            <IconClose size={20} />
          </button>
        </div>

        <div style={{
          border: '1.5px solid var(--border-subtle)',
          borderRadius: 'var(--radius-md)',
          padding: 'clamp(1rem, 3vw, 1.4rem)',
          backgroundColor: 'var(--paper)',
          color: 'var(--ink)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
            <IconShield size={18} style={{ color: 'var(--accent-primary)' }} />
            <strong style={{ fontSize: '1.05rem' }}>MyDiary Emergency Recovery Sheet</strong>
          </div>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', lineHeight: 1.55, marginBottom: '1rem' }}>
            Store this sheet offline in a safe place. MyDiary encrypts all entries locally and never stores your plaintext passphrase or raw vault encryption key. If you lose both your passphrase/PIN and this recovery key, your encrypted entries cannot be decrypted by anyone.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))', gap: '0.75rem', fontSize: '0.82rem', marginBottom: '1.1rem' }}>
            <div>
              <div style={{ color: 'var(--text-muted)' }}>Account</div>
              <strong>{currentUser?.email || 'Local Device Diary'}</strong>
            </div>
            <div>
              <div style={{ color: 'var(--text-muted)' }}>Generated On</div>
              <strong>{generatedDate}</strong>
            </div>
            <div>
              <div style={{ color: 'var(--text-muted)' }}>Cipher &amp; KDF</div>
              <strong>AES-256-GCM / {vaultMetadata?.kdfAlgorithm || 'PBKDF2-HMAC-SHA256'}</strong>
            </div>
            <div>
              <div style={{ color: 'var(--text-muted)' }}>KDF Iterations</div>
              <strong>{vaultMetadata?.kdfIterations || 600000}</strong>
            </div>
          </div>

          {!recoveryKeyB64 ? (
            <div className="no-print" style={{
              padding: '0.9rem',
              backgroundColor: 'var(--bg-secondary)',
              borderRadius: 'var(--radius-sm)',
              border: '1px dashed var(--border-subtle)',
              textAlign: 'center'
            }}>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '0.65rem' }}>
                {isUnlocked
                  ? 'Reveal your raw 256-bit Vault Encryption Key to save, share offline, or print.'
                  : 'Unlock your Vault first to reveal your recovery key.'}
              </p>
              <button
                type="button"
                onClick={handleRevealKey}
                disabled={!isUnlocked}
                className="btn-primary"
                style={{ fontSize: '0.82rem', padding: '0.45rem 1rem' }}
              >
                <IconKey size={14} /> Reveal Recovery Key
              </button>
              {error && <p style={{ fontSize: '0.8rem', color: '#B23B3B', marginTop: '0.5rem', marginBottom: 0 }}>{error}</p>}
            </div>
          ) : (
            <div style={{
              padding: '0.9rem',
              backgroundColor: 'var(--bg-secondary)',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-subtle)'
            }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
                256-Bit Vault Encryption Key (Base64)
              </div>
              <code style={{
                display: 'block',
                wordBreak: 'break-all',
                fontFamily: 'monospace',
                fontSize: '0.85rem',
                padding: '0.55rem',
                backgroundColor: 'var(--bg-card)',
                borderRadius: 'var(--radius-xs)',
                border: '1px solid var(--border-light)'
              }}>
                {recoveryKeyB64}
              </code>
            </div>
          )}
        </div>

        <div className="no-print" style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '1.25rem', flexWrap: 'wrap' }}>
          {recoveryKeyB64 && (
            <button type="button" onClick={handleDownloadKit} className="btn-secondary" style={{ fontSize: '0.84rem', gap: '0.35rem' }}>
              <IconDownload size={15} /> Save / Share Key (.txt)
            </button>
          )}
          <button type="button" onClick={() => window.print()} className="btn-secondary" style={{ fontSize: '0.84rem' }}>
            <IconPrinter size={15} /> Print / Save PDF
          </button>
          <button type="button" onClick={onClose} className="btn-primary" style={{ fontSize: '0.84rem' }}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
