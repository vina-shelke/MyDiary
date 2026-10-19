import React, { useState } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { useVault } from '../contexts/VaultContext';
import { api } from '../services/api';
import {
  IconClose,
  IconSun,
  IconMoon,
  IconDownload,
  IconUpload,
  IconTrash,
  IconPalette,
  IconShield,
  IconLock,
  IconUnlock,
  IconKey
} from './Icons';

const ACCENTS = [
  { id: 'mauve', label: 'Dusty Mauve', color: '#946F7A' },
  { id: 'lavender', label: 'Muted Lavender', color: '#756687' },
  { id: 'terracotta', label: 'Terracotta', color: '#A3624E' },
  { id: 'sage', label: 'Vintage Sage', color: '#637765' },
  { id: 'slate', label: 'Soft Slate', color: '#596778' }
];

const FONT_SIZES = [
  { id: 'small', label: 'Compact' },
  { id: 'normal', label: 'Default' },
  { id: 'large', label: 'Generous' }
];

const PAGE_STYLES = [
  { id: 'clean', label: 'Clean Ivory' },
  { id: 'lined', label: 'Ruled Notebook' },
  { id: 'textured', label: 'Subtle Grain' },
  { id: 'grid', label: 'Delicate Grid' }
];

export function SettingsModal({ isOpen, onClose, onDataChanged, onOpenThemeStudio, onOpenSetupVault, onOpenUnlockVault }) {
  const { theme, accentColor, fontSize, pageStyle, setTheme, setAccentColor, setFontSize, setPageStyle } = useTheme();
  const { currentUser, deleteAccount } = useAuth();
  const { vaultStatus, isUnlocked, lockVault, rewrapVault } = useVault();

  const [exporting, setExporting] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [restoreMessage, setRestoreMessage] = useState(null);
  const [deleteConfirmPassword, setDeleteConfirmPassword] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Rewrap / Change Passphrase state
  const [showChangePassphrase, setShowChangePassphrase] = useState(false);
  const [currentPassphrase, setCurrentPassphrase] = useState('');
  const [newPassphrase, setNewPassphrase] = useState('');
  const [confirmNewPassphrase, setConfirmNewPassphrase] = useState('');
  const [isRewrapping, setIsRewrapping] = useState(false);
  const [rewrapMessage, setRewrapMessage] = useState(null);

  if (!isOpen) return null;

  const handleExport = async () => {
    setExporting(true);
    try {
      const blob = await api.exportBackup();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mydiary-backup-${new Date().toISOString().split('T')[0]}.zip`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();
    } catch (err) {
      alert("Failed to export backup: " + err.message);
    } finally {
      setExporting(false);
    }
  };

  const handleRestore = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.zip')) {
      alert("Please choose a valid MyDiary ZIP archive.");
      return;
    }

    setRestoring(true);
    setRestoreMessage(null);

    try {
      const result = await api.restoreBackup(file);
      setRestoreMessage(`Restored ${result.restoredEntries} entries and ${result.restoredPhotos} photos successfully!`);
      if (onDataChanged) onDataChanged();
    } catch (err) {
      setRestoreMessage(`Restore failed: ${err.message}`);
    } finally {
      setRestoring(false);
      e.target.value = '';
    }
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    if (!deleteConfirmPassword) return;

    setIsDeleting(true);
    try {
      await deleteAccount(deleteConfirmPassword);
      onClose();
    } catch (err) {
      alert("Account deletion failed: " + err.message);
      setIsDeleting(false);
    }
  };

  const handleRewrapPassphrase = async (e) => {
    e.preventDefault();
    if (newPassphrase.length < 8) {
      setRewrapMessage({ type: 'error', text: 'New passphrase must be at least 8 characters long.' });
      return;
    }
    if (newPassphrase !== confirmNewPassphrase) {
      setRewrapMessage({ type: 'error', text: 'New passphrases do not match.' });
      return;
    }

    setIsRewrapping(true);
    setRewrapMessage(null);
    try {
      await rewrapVault(currentPassphrase, newPassphrase);
      setRewrapMessage({ type: 'success', text: 'Recovery passphrase changed successfully!' });
      setCurrentPassphrase('');
      setNewPassphrase('');
      setConfirmNewPassphrase('');
      setShowChangePassphrase(false);
    } catch (err) {
      setRewrapMessage({ type: 'error', text: err.message || 'Failed to update passphrase.' });
    } finally {
      setIsRewrapping(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        style={{ maxWidth: '580px', maxHeight: '88vh', overflowY: 'auto', padding: '2rem' }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.75rem', borderBottom: '1px solid var(--border-light)', paddingBottom: '1rem' }}>
          <div>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 500 }}>Personalization & Settings</h2>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Customize your diary's look and feel</p>
          </div>
          <button onClick={onClose} className="btn-ghost" aria-label="Close settings">
            <IconClose size={20} />
          </button>
        </div>

        {/* Section 1: Appearance */}
        <section style={{ marginBottom: '2rem' }}>
          <h4 style={{ fontSize: '1.15rem', marginBottom: '0.85rem' }}>Appearance</h4>

          {onOpenThemeStudio && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0.85rem 1rem',
              backgroundColor: 'var(--accent-tint)',
              border: '1px solid var(--accent-primary)',
              borderRadius: 'var(--radius-md)',
              marginBottom: '1.25rem'
            }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)' }}>
                  Theme Studio (20 Themes)
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  Explore Pastel, Celestial, Minimal, Nature & Artistic themes
                </div>
              </div>
              <button
                type="button"
                onClick={() => { onClose(); onOpenThemeStudio(); }}
                className="btn-primary"
                style={{ padding: '0.4rem 0.85rem', fontSize: '0.825rem' }}
              >
                <IconPalette size={16} /> Open Studio
              </button>
            </div>
          )}

          {/* Theme Mode */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
            <span style={{ fontSize: '0.95rem', color: 'var(--text-secondary)' }}>Theme Mode</span>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={theme === 'light' ? 'btn-primary' : 'btn-secondary'}
                style={{ padding: '0.4rem 0.85rem', fontSize: '0.85rem' }}
              >
                <IconSun size={15} /> Light
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={theme === 'dark' ? 'btn-primary' : 'btn-secondary'}
                style={{ padding: '0.4rem 0.85rem', fontSize: '0.85rem' }}
              >
                <IconMoon size={15} /> Dark
              </button>
            </div>
          </div>

          {/* Accent Colors */}
          <div style={{ marginBottom: '1.25rem' }}>
            <label style={{ display: 'block', fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
              Accent Color
            </label>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              {ACCENTS.map(acc => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => setAccentColor(acc.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    padding: '0.35rem 0.75rem',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid',
                    borderColor: accentColor === acc.id ? acc.color : 'var(--border-subtle)',
                    backgroundColor: accentColor === acc.id ? 'var(--bg-secondary)' : 'transparent',
                    fontSize: '0.85rem',
                    color: 'var(--text-secondary)'
                  }}
                >
                  <span style={{
                    width: '12px',
                    height: '12px',
                    borderRadius: '50%',
                    backgroundColor: acc.color,
                    display: 'inline-block'
                  }} />
                  {acc.label}
                </button>
              ))}
            </div>
          </div>

          {/* Font Sizes */}
          <div style={{ marginBottom: '1.25rem' }}>
            <label style={{ display: 'block', fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
              Reading Font Size
            </label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              {FONT_SIZES.map(fs => (
                <button
                  key={fs.id}
                  type="button"
                  onClick={() => setFontSize(fs.id)}
                  style={{
                    padding: '0.35rem 0.85rem',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid',
                    borderColor: fontSize === fs.id ? 'var(--accent-primary)' : 'var(--border-subtle)',
                    backgroundColor: fontSize === fs.id ? 'var(--accent-tint)' : 'transparent',
                    color: fontSize === fs.id ? 'var(--accent-primary)' : 'var(--text-secondary)',
                    fontWeight: fontSize === fs.id ? 600 : 400,
                    fontSize: '0.85rem'
                  }}
                >
                  {fs.label}
                </button>
              ))}
            </div>
          </div>

          {/* Paper Style */}
          <div>
            <label style={{ display: 'block', fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
              Diary Page Paper Style
            </label>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {PAGE_STYLES.map(ps => (
                <button
                  key={ps.id}
                  type="button"
                  onClick={() => setPageStyle(ps.id)}
                  style={{
                    padding: '0.35rem 0.85rem',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid',
                    borderColor: pageStyle === ps.id ? 'var(--accent-primary)' : 'var(--border-subtle)',
                    backgroundColor: pageStyle === ps.id ? 'var(--accent-tint)' : 'transparent',
                    color: pageStyle === ps.id ? 'var(--accent-primary)' : 'var(--text-secondary)',
                    fontWeight: pageStyle === ps.id ? 600 : 400,
                    fontSize: '0.85rem'
                  }}
                >
                  {ps.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Section: Security & Private Vault (E2EE) */}
        <section style={{ marginBottom: '2rem', borderTop: '1px solid var(--border-light)', paddingTop: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
            <h4 style={{ fontSize: '1.1rem', margin: 0, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <IconShield size={18} />
              <span>Security & Private Vault</span>
            </h4>
            <span style={{
              fontSize: '0.75rem',
              fontWeight: 600,
              padding: '0.2rem 0.55rem',
              borderRadius: '10px',
              backgroundColor: vaultStatus === 'unlocked' ? 'rgba(34, 197, 94, 0.15)' : vaultStatus === 'locked' ? 'rgba(245, 158, 11, 0.15)' : 'var(--bg-secondary)',
              color: vaultStatus === 'unlocked' ? '#16a34a' : vaultStatus === 'locked' ? '#d97706' : 'var(--text-muted)'
            }}>
              {vaultStatus === 'unlocked' ? '● Unlocked (Decrypted)' : vaultStatus === 'locked' ? '● Locked' : '○ Not Initialized'}
            </span>
          </div>

          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
            Zero-knowledge End-to-End Encryption protects your journal entries and photos with AES-256-GCM.
          </p>

          <div style={{
            backgroundColor: 'var(--bg-secondary)',
            borderRadius: 'var(--radius-md)',
            padding: '1rem',
            marginBottom: '1rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div>
                <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {vaultStatus === 'uninitialized' ? 'Vault Not Configured' : vaultStatus === 'locked' ? 'Vault is Locked' : 'Private Vault Active'}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  {vaultStatus === 'uninitialized'
                    ? 'Entries are stored in plain database fields. Enable E2EE for total privacy.'
                    : vaultStatus === 'locked'
                    ? 'Enter your recovery passphrase to view decrypted memories and photos.'
                    : 'VEK held strictly in browser memory. Auto-locks after 15 min or on exit.'}
                </div>
              </div>

              {vaultStatus === 'uninitialized' && onOpenSetupVault && (
                <button
                  type="button"
                  onClick={() => { onClose(); onOpenSetupVault(); }}
                  className="btn-primary"
                  style={{ fontSize: '0.825rem', padding: '0.4rem 0.85rem' }}
                >
                  Setup Private Vault
                </button>
              )}

              {vaultStatus === 'locked' && onOpenUnlockVault && (
                <button
                  type="button"
                  onClick={() => { onClose(); onOpenUnlockVault(); }}
                  className="btn-primary"
                  style={{ fontSize: '0.825rem', padding: '0.4rem 0.85rem', gap: '0.35rem' }}
                >
                  <IconUnlock size={14} />
                  <span>Unlock Vault</span>
                </button>
              )}

              {vaultStatus === 'unlocked' && (
                <button
                  type="button"
                  onClick={lockVault}
                  className="btn-secondary"
                  style={{ fontSize: '0.825rem', padding: '0.4rem 0.85rem', gap: '0.35rem' }}
                >
                  <IconLock size={14} />
                  <span>Lock Vault</span>
                </button>
              )}
            </div>

            {/* Change Passphrase Form */}
            {isUnlocked && (
              <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '0.75rem' }}>
                {!showChangePassphrase ? (
                  <button
                    type="button"
                    onClick={() => setShowChangePassphrase(true)}
                    className="btn-ghost"
                    style={{ fontSize: '0.825rem', padding: '0.25rem 0', color: 'var(--accent-primary)', gap: '0.35rem' }}
                  >
                    <IconKey size={14} />
                    <span>Change Recovery Passphrase</span>
                  </button>
                ) : (
                  <form onSubmit={handleRewrapPassphrase} style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginTop: '0.5rem' }}>
                    <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>Change Recovery Passphrase</div>
                    <input
                      type="password"
                      placeholder="Current recovery passphrase"
                      required
                      value={currentPassphrase}
                      onChange={(e) => setCurrentPassphrase(e.target.value)}
                      style={{ padding: '0.45rem 0.75rem', fontSize: '0.85rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}
                    />
                    <input
                      type="password"
                      placeholder="New recovery passphrase (min 8 chars)"
                      required
                      value={newPassphrase}
                      onChange={(e) => setNewPassphrase(e.target.value)}
                      style={{ padding: '0.45rem 0.75rem', fontSize: '0.85rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}
                    />
                    <input
                      type="password"
                      placeholder="Confirm new recovery passphrase"
                      required
                      value={confirmNewPassphrase}
                      onChange={(e) => setConfirmNewPassphrase(e.target.value)}
                      style={{ padding: '0.45rem 0.75rem', fontSize: '0.85rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}
                    />

                    <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '0.25rem' }}>
                      <button
                        type="button"
                        onClick={() => { setShowChangePassphrase(false); setRewrapMessage(null); }}
                        className="btn-ghost"
                        style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isRewrapping || !newPassphrase}
                        className="btn-primary"
                        style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}
                      >
                        {isRewrapping ? 'Re-wrapping Key...' : 'Update Passphrase'}
                      </button>
                    </div>
                  </form>
                )}

                {rewrapMessage && (
                  <div style={{
                    marginTop: '0.5rem',
                    fontSize: '0.8rem',
                    color: rewrapMessage.type === 'error' ? 'var(--color-danger, #ef4444)' : '#16a34a'
                  }}>
                    {rewrapMessage.text}
                  </div>
                )}
              </div>
            )}
          </div>

          <details style={{ fontSize: '0.8rem', color: 'var(--text-muted)', cursor: 'pointer' }}>
            <summary style={{ outline: 'none' }}>Technical Cryptographic Specification</summary>
            <div style={{ marginTop: '0.5rem', paddingLeft: '0.5rem', lineHeight: 1.6, borderLeft: '2px solid var(--border-light)' }}>
              <div>• <strong>Cipher:</strong> AES-256-GCM (Authenticated Encryption with 128-bit MAC tag)</div>
              <div>• <strong>Key Derivation:</strong> PBKDF2-HMAC-SHA256 (600,000 iterations, 32-byte CSPRNG salt)</div>
              <div>• <strong>Initialization Vectors:</strong> Unique 96-bit (12-byte) nonces per entry and photo</div>
              <div>• <strong>Zero-Knowledge:</strong> Keys never leave client memory; server cannot decrypt data</div>
            </div>
          </details>
        </section>

        {/* Section 2: Backup & Restore */}
        <section style={{ marginBottom: '2rem', borderTop: '1px solid var(--border-light)', paddingTop: '1.5rem' }}>
          <h4 style={{ fontSize: '1.15rem', marginBottom: '0.4rem' }}>Backup & Restoration</h4>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
            Export your full diary as a ZIP archive containing all memories, timestamps, tags, and photographs.
          </p>

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={handleExport}
              disabled={exporting}
              className="btn-secondary"
            >
              <IconDownload size={16} /> {exporting ? 'Preparing export...' : 'Export Diary (ZIP)'}
            </button>

            <label className="btn-secondary" style={{ cursor: 'pointer' }}>
              <IconUpload size={16} /> {restoring ? 'Restoring...' : 'Restore from Backup'}
              <input
                type="file"
                accept=".zip"
                onChange={handleRestore}
                disabled={restoring}
                style={{ display: 'none' }}
              />
            </label>
          </div>

          {restoreMessage && (
            <p style={{
              marginTop: '0.75rem',
              fontSize: '0.85rem',
              color: restoreMessage.startsWith('Restore failed') ? '#B23B3B' : 'var(--accent-primary)',
              fontWeight: 500
            }}>
              {restoreMessage}
            </p>
          )}
        </section>

        {/* Section 3: Account & Privacy */}
        {currentUser && (
          <section style={{ borderTop: '1px solid var(--border-light)', paddingTop: '1.5rem' }}>
            <h4 style={{ fontSize: '1.15rem', marginBottom: '0.4rem' }}>Account & Privacy</h4>
            <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
              <div>Logged in as: <strong>{currentUser.displayName}</strong> ({currentUser.email})</div>
            </div>

            {!showDeleteConfirm ? (
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="btn-ghost"
                style={{ color: '#B23B3B', fontSize: '0.85rem' }}
              >
                <IconTrash size={16} /> Delete Account & Clear Memories
              </button>
            ) : (
              <form onSubmit={handleDeleteAccount} style={{
                backgroundColor: 'rgba(178, 59, 59, 0.08)',
                border: '1px solid rgba(178, 59, 59, 0.25)',
                borderRadius: 'var(--radius-md)',
                padding: '1rem'
              }}>
                <p style={{ fontSize: '0.85rem', color: '#B23B3B', marginBottom: '0.75rem' }}>
                  This will permanently delete your account, entries, and all attached photos. Enter your password to confirm:
                </p>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <input
                    type="password"
                    placeholder="Current password"
                    required
                    value={deleteConfirmPassword}
                    onChange={e => setDeleteConfirmPassword(e.target.value)}
                    style={{ flex: 1, minWidth: '180px', fontSize: '0.85rem', padding: '0.4rem 0.65rem' }}
                  />
                  <button
                    type="submit"
                    disabled={isDeleting}
                    className="btn-danger"
                    style={{ padding: '0.4rem 0.85rem', fontSize: '0.85rem' }}
                  >
                    {isDeleting ? 'Deleting...' : 'Permanently Delete'}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setShowDeleteConfirm(false); setDeleteConfirmPassword(''); }}
                    className="btn-secondary"
                    style={{ padding: '0.4rem 0.75rem', fontSize: '0.85rem' }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
