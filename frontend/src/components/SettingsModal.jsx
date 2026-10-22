import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';
import {
  IconClose,
  IconDownload,
  IconUpload,
  IconTrash
} from './Icons';

export function SettingsModal({ isOpen, onClose, onDataChanged }) {
  const { currentUser, deleteAccount } = useAuth();

  const [exporting, setExporting] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [restoreMessage, setRestoreMessage] = useState(null);
  const [deleteConfirmPassword, setDeleteConfirmPassword] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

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

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        style={{ maxWidth: '540px', width: '95vw', maxHeight: '90vh', overflowY: 'auto', padding: 'clamp(1.25rem, 3vw, 2rem)' }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1.5rem',
          borderBottom: '1px solid var(--border-light)',
          paddingBottom: '0.85rem'
        }}>
          <div>
            <h2 style={{ fontSize: 'clamp(1.25rem, 3.5vw, 1.5rem)', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
              Settings & Data Management
            </h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: '0.25rem 0 0 0' }}>
              Manage backups, restore memories, and account access
            </p>
          </div>
          <button onClick={onClose} className="btn-ghost" aria-label="Close settings" style={{ padding: '0.35rem' }}>
            <IconClose size={20} />
          </button>
        </div>

        {/* Section 1: Backup & Restore */}
        <section style={{ marginBottom: '2rem' }}>
          <h4 style={{ fontSize: '1.15rem', marginBottom: '0.4rem', color: 'var(--text-primary)' }}>
            Backup & Restoration
          </h4>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.15rem', lineHeight: '1.6' }}>
            Export your entire diary as an offline ZIP archive containing all memories, timestamps, tags, and attached photographs.
          </p>

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={handleExport}
              disabled={exporting}
              className="btn-secondary"
              style={{ gap: '0.5rem', padding: '0.5rem 1rem', fontSize: '0.85rem' }}
            >
              <IconDownload size={16} /> {exporting ? 'Preparing export...' : 'Export Diary (ZIP)'}
            </button>

            <label className="btn-secondary" style={{ cursor: 'pointer', gap: '0.5rem', padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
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
              marginTop: '0.85rem',
              fontSize: '0.85rem',
              color: restoreMessage.startsWith('Restore failed') ? '#B23B3B' : 'var(--accent-primary)',
              fontWeight: 500
            }}>
              {restoreMessage}
            </p>
          )}
        </section>

        {/* Section 2: Account & Privacy */}
        {currentUser && (
          <section style={{ borderTop: '1px solid var(--border-light)', paddingTop: '1.5rem' }}>
            <h4 style={{ fontSize: '1.15rem', marginBottom: '0.4rem', color: 'var(--text-primary)' }}>
              Account & Privacy
            </h4>
            <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '1.15rem' }}>
              <div>Logged in as: <strong>{currentUser.displayName}</strong> ({currentUser.email})</div>
            </div>

            {!showDeleteConfirm ? (
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="btn-ghost"
                style={{ color: '#B23B3B', fontSize: '0.85rem', padding: '0.4rem 0' }}
              >
                <IconTrash size={16} /> Delete Account & Clear Memories
              </button>
            ) : (
              <form onSubmit={handleDeleteAccount} style={{
                backgroundColor: 'rgba(178, 59, 59, 0.08)',
                border: '1px solid rgba(178, 59, 59, 0.25)',
                borderRadius: 'var(--radius-md)',
                padding: '1.15rem'
              }}>
                <p style={{ fontSize: '0.85rem', color: '#B23B3B', marginBottom: '0.85rem', lineHeight: '1.5' }}>
                  This will permanently delete your account, encrypted diary entries, and all attached photos. Enter your password to confirm:
                </p>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <input
                    type="password"
                    placeholder="Current password"
                    required
                    value={deleteConfirmPassword}
                    onChange={e => setDeleteConfirmPassword(e.target.value)}
                    style={{ flex: 1, minWidth: '180px', fontSize: '0.85rem', padding: '0.45rem 0.75rem' }}
                  />
                  <button
                    type="submit"
                    disabled={isDeleting}
                    className="btn-danger"
                    style={{ padding: '0.45rem 0.95rem', fontSize: '0.85rem' }}
                  >
                    {isDeleting ? 'Deleting...' : 'Permanently Delete'}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setShowDeleteConfirm(false); setDeleteConfirmPassword(''); }}
                    className="btn-secondary"
                    style={{ padding: '0.45rem 0.85rem', fontSize: '0.85rem' }}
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
