import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useVault } from '../contexts/VaultContext';
import { useTheme } from '../contexts/ThemeContext';
import { getWallpaperDisplayName } from '../utils/wallpapers';
import {
  DEFAULT_REMINDER,
  loadReminderSettings,
  saveReminderSettings,
  requestNotificationPermission,
  showDiaryNotification,
  generateRitualIcs
} from '../utils/reminders';
import { exportOrShareFile, isNativeApp } from '../utils/nativeShare';
import { api } from '../services/api';
import {
  IconClose,
  IconDownload,
  IconUpload,
  IconTrash,
  IconFingerprint,
  IconWallpaper,
  IconPalette,
  IconLock,
  IconShield,
  IconClock,
  IconEyeOff,
  IconKey
} from './Icons';

export function SettingsModal({
  isOpen,
  onClose,
  onDataChanged,
  onOpenThemeStudio,
  onOpenWallpaper,
  onOpenRecoveryKit,
  blurOnTabHide = false,
  onToggleBlurOnTabHide
}) {
  const { currentUser, deleteAccount } = useAuth();
  const { effectiveWallpaper } = useTheme();
  const {
    isUnlocked,
    vaultMetadata,
    autoLockMinutes,
    setAutoLockMinutes,
    lockOnBackground,
    setLockOnBackground,
    hasPin,
    setupPin,
    removePin,
    isBiometricsAvailable,
    hasRegisteredBiometrics,
    hasRegisteredBiometricsAsync,
    enableBiometricUnlock,
    disableBiometricUnlock
  } = useVault();

  const [exporting, setExporting] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [restoreMessage, setRestoreMessage] = useState(null);
  const [pendingRestore, setPendingRestore] = useState(null); // { file, inspection }

  const [pinInput, setPinInput] = useState('');
  const [pinStatusMsg, setPinStatusMsg] = useState('');

  const [deleteConfirmPassword, setDeleteConfirmPassword] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [bioSupported, setBioSupported] = useState(false);
  const [bioActive, setBioActive] = useState(false);
  const [bioStatusMsg, setBioStatusMsg] = useState('');
  const [reminderSettings, setReminderSettings] = useState(() => loadReminderSettings() || DEFAULT_REMINDER);
  const [notifPermission, setNotifPermission] = useState(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'default'
  );
  const [reminderMsg, setReminderMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      if (typeof isBiometricsAvailable === 'function') {
        isBiometricsAvailable().then(avail => {
          setBioSupported(!!avail);
        });
      }
      if (currentUser?.id) {
        if (typeof hasRegisteredBiometricsAsync === 'function') {
          hasRegisteredBiometricsAsync(currentUser.id).then(active => setBioActive(Boolean(active)));
        } else if (typeof hasRegisteredBiometrics === 'function') {
          setBioActive(hasRegisteredBiometrics(currentUser.id));
        }
      }
      setBioStatusMsg('');
      setPinStatusMsg('');
      setPinInput('');
      setPendingRestore(null);
    }
  }, [isOpen, currentUser?.id, isBiometricsAvailable, hasRegisteredBiometrics, hasRegisteredBiometricsAsync]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const handleToggleBiometrics = async () => {
    if (!currentUser?.id) return;
    setBioStatusMsg('');
    try {
      if (bioActive) {
        disableBiometricUnlock(currentUser.id);
        setBioActive(false);
        setBioStatusMsg('Biometric quick unlock disabled.');
      } else {
        if (!isUnlocked) {
          setBioStatusMsg('Please unlock your journal first before registering biometrics.');
          return;
        }
        await enableBiometricUnlock(currentUser.id);
        setBioActive(true);
        setBioStatusMsg(
          isNativeApp()
            ? 'Fingerprint / Biometric unlock sealed with Android Keystore!'
            : 'Biometric quick unlock enabled for this device!'
        );
      }
    } catch (err) {
      setBioStatusMsg(`Biometrics setup notice: ${err.message}`);
    }
  };

  if (!isOpen) return null;

  const handleExport = async () => {
    setExporting(true);
    setRestoreMessage(null);
    try {
      const { blob, filename, backupRelPath } = await api.exportBackupDetailed();
      await exportOrShareFile({
        filename,
        blob,
        mimeType: 'application/zip',
        title: 'MyDiary Encrypted Backup'
      });
      setRestoreMessage(`Backup created (${filename}) and saved locally in ${backupRelPath}.`);
    } catch (err) {
      alert('Failed to export backup: ' + err.message);
    } finally {
      setExporting(false);
    }
  };

  const executeRestore = async (file, conflictStrategy) => {
    setRestoring(true);
    setRestoreMessage(null);
    try {
      const result = await api.restoreBackup(file, { conflictStrategy });
      const parts = [`Restored ${result.restoredEntries} entries and ${result.restoredPhotos} attachments`];
      if (result.skippedDuplicates > 0) {
        parts.push(`(${result.skippedDuplicates} duplicates skipped)`);
      }
      setRestoreMessage(`${parts.join(' ')}.`);
      setPendingRestore(null);
      if (onDataChanged) onDataChanged();
    } catch (err) {
      setRestoreMessage(`Restore failed: ${err.message}`);
    } finally {
      setRestoring(false);
    }
  };

  const handleRestore = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.zip')) {
      alert('Please choose a valid MyDiary ZIP archive.');
      e.target.value = '';
      return;
    }

    setRestoring(true);
    setRestoreMessage(null);
    setPendingRestore(null);

    try {
      const inspection = await api.inspectBackup(file);
      if (inspection.duplicateCount > 0) {
        setPendingRestore({ file, inspection });
        setRestoring(false);
      } else {
        await executeRestore(file, 'skip');
      }
    } catch (err) {
      setRestoreMessage(`Restore failed: ${err.message}`);
      setRestoring(false);
    } finally {
      e.target.value = '';
    }
  };

  const handleSavePin = async (e) => {
    e.preventDefault();
    setPinStatusMsg('');
    try {
      await setupPin(pinInput);
      setPinInput('');
      setPinStatusMsg('Quick PIN saved and wrapped with PBKDF2-HMAC-SHA256!');
    } catch (err) {
      setPinStatusMsg(err.message || 'Could not save Quick PIN.');
    }
  };

  const handleRemovePin = async () => {
    setPinStatusMsg('');
    try {
      await removePin();
      setPinStatusMsg('Quick PIN removed.');
    } catch (err) {
      setPinStatusMsg(err.message || 'Could not remove Quick PIN.');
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
      alert('Account deletion failed: ' + err.message);
      setIsDeleting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        role="dialog"
        aria-modal="true"
        aria-label="Settings and Data Management"
        style={{ maxWidth: '540px', width: '95vw', maxHeight: '90dvh', overflowY: 'auto', padding: 'clamp(1.25rem, 3vw, 2rem)' }}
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
              Manage local backups, restore memories, and device security
            </p>
          </div>
          <button onClick={onClose} className="btn-ghost" aria-label="Close settings" style={{ padding: '0.35rem' }}>
            <IconClose size={20} />
          </button>
        </div>

        {/* Section 0: Diary Wallpaper & Theme */}
        <section style={{ marginBottom: '2rem', paddingBottom: '1.5rem', borderBottom: '1px solid var(--border-light)' }}>
          <h4 style={{ fontSize: '1.15rem', marginBottom: '0.4rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <IconWallpaper size={18} /> Wallpaper &amp; Appearance
          </h4>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem', lineHeight: '1.6' }}>
            {(effectiveWallpaper?.type !== 'none' || effectiveWallpaper?.autoDayNight)
              ? `Current wallpaper: ${getWallpaperDisplayName(effectiveWallpaper)} (${effectiveWallpaper.opacity}% opacity)`
              : 'Personalize your journal background with scenic presets, day/night adaptive scenes, or upload your own photo.'}
          </p>

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            {onOpenWallpaper && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenWallpaper();
                }}
                className="btn-secondary"
                style={{ gap: '0.5rem', padding: '0.5rem 1rem', fontSize: '0.85rem' }}
              >
                <IconWallpaper size={16} /> Choose Wallpaper
              </button>
            )}
            {onOpenThemeStudio && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenThemeStudio();
                }}
                className="btn-secondary"
                style={{ gap: '0.5rem', padding: '0.5rem 1rem', fontSize: '0.85rem' }}
              >
                <IconPalette size={16} /> Open Theme Studio
              </button>
            )}
          </div>
        </section>

        {/* Section 1: Backup & Restore */}
        <section style={{ marginBottom: '2rem' }}>
          <h4 style={{ fontSize: '1.15rem', marginBottom: '0.4rem', color: 'var(--text-primary)' }}>
            Backup & Restoration
          </h4>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.15rem', lineHeight: '1.6' }}>
            Export your entire encrypted diary as an offline ZIP archive containing all memories, timestamps, tags, photos, and voice notes.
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
                accept=".zip,application/zip"
                onChange={handleRestore}
                disabled={restoring}
                style={{ display: 'none' }}
              />
            </label>
          </div>

          {pendingRestore && (
            <div style={{
              marginTop: '1rem',
              padding: '0.95rem 1rem',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--bg-secondary)',
              border: '1px solid var(--accent-primary)'
            }}>
              <div style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.35rem' }}>
                Duplicate Entries Detected ({pendingRestore.inspection.duplicateCount} of {pendingRestore.inspection.totalEntries})
              </div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.75rem', lineHeight: 1.45 }}>
                Choose how to handle entries that already exist in your diary. Existing entries are never overwritten unless you confirm.
              </p>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => executeRestore(pendingRestore.file, 'skip')}
                  className="btn-primary"
                  style={{ fontSize: '0.78rem', padding: '0.38rem 0.8rem' }}
                >
                  Skip Duplicates
                </button>
                <button
                  type="button"
                  onClick={() => executeRestore(pendingRestore.file, 'duplicate')}
                  className="btn-secondary"
                  style={{ fontSize: '0.78rem', padding: '0.38rem 0.8rem' }}
                >
                  Keep Both Copies
                </button>
                <button
                  type="button"
                  onClick={() => executeRestore(pendingRestore.file, 'overwrite')}
                  className="btn-danger"
                  style={{ fontSize: '0.78rem', padding: '0.38rem 0.8rem' }}
                >
                  Overwrite Existing
                </button>
                <button
                  type="button"
                  onClick={() => setPendingRestore(null)}
                  className="btn-ghost"
                  style={{ fontSize: '0.78rem', padding: '0.38rem 0.7rem' }}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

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

        {/* Section 2: Biometric Quick-Unlock */}
        <section style={{ borderTop: '1px solid var(--border-light)', paddingTop: '1.5rem', marginBottom: '2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
            <div>
              <h4 style={{ fontSize: '1.15rem', marginBottom: '0.35rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <IconFingerprint size={18} /> Biometric Quick-Unlock
              </h4>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0, maxWidth: '380px', lineHeight: 1.5 }}>
                {bioSupported
                  ? (isNativeApp()
                      ? 'Seal your vault key inside hardware-backed Android Keystore and unlock with your fingerprint or face.'
                      : 'Unlock your encrypted journal instantly with Touch ID, Face ID, or Windows Hello on this device.')
                  : 'Biometric authentication is not enrolled or unavailable on this device.'}
              </p>
            </div>
            {bioSupported && (
              <button
                type="button"
                onClick={handleToggleBiometrics}
                className={bioActive ? 'btn-ghost' : 'btn-primary'}
                style={{
                  fontSize: '0.85rem',
                  padding: '0.5rem 1rem',
                  borderRadius: 'var(--radius-sm)',
                  border: bioActive ? '1px solid var(--border-light)' : 'none'
                }}
              >
                {bioActive ? 'Disable Biometrics' : 'Enable Biometric Unlock'}
              </button>
            )}
          </div>
          {bioStatusMsg && (
            <p style={{
              marginTop: '0.75rem',
              fontSize: '0.825rem',
              color: bioStatusMsg.includes('notice') ? '#B23B3B' : 'var(--accent-primary)',
              fontWeight: 500
            }}>
              {bioStatusMsg}
            </p>
          )}
        </section>

        {/* Section 2b: Vault Security, Quick PIN, Auto-Lock & Privacy Curtain */}
        <section style={{ borderTop: '1px solid var(--border-light)', paddingTop: '1.5rem', marginBottom: '2rem' }}>
          <h4 style={{ fontSize: '1.15rem', marginBottom: '0.4rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <IconShield size={18} /> Vault Security &amp; Privacy Curtain
          </h4>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem', lineHeight: '1.5' }}>
            Configure Quick PIN unlock, automatic vault locking, privacy curtain, and your Zero-Knowledge recovery backup.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            {/* Quick PIN setup */}
            <div style={{
              padding: '0.85rem 1rem',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--bg-secondary)',
              border: '1px solid var(--border-light)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '0.6rem' }}>
                <div>
                  <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                    Quick Unlock PIN {hasPin ? '· Active' : '· Not Set'}
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                    4–8 digit PIN wrapped with PBKDF2-HMAC-SHA256 (600,000 rounds).
                  </div>
                </div>
                {hasPin && (
                  <button type="button" onClick={handleRemovePin} className="btn-ghost" style={{ fontSize: '0.78rem', color: '#B23B3B' }}>
                    Remove PIN
                  </button>
                )}
              </div>
              <form onSubmit={handleSavePin} style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={8}
                  value={pinInput}
                  onChange={e => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 8))}
                  placeholder={hasPin ? 'New 4–8 digit PIN' : 'Set 4–8 digit PIN'}
                  disabled={!isUnlocked}
                  style={{ flex: 1, minWidth: '140px', padding: '0.4rem 0.7rem', fontSize: '0.84rem' }}
                />
                <button
                  type="submit"
                  disabled={!isUnlocked || pinInput.length < 4}
                  className="btn-secondary"
                  style={{ fontSize: '0.8rem', padding: '0.4rem 0.85rem' }}
                >
                  {hasPin ? 'Update PIN' : 'Set PIN'}
                </button>
              </form>
              {pinStatusMsg && (
                <p style={{ margin: '0.45rem 0 0', fontSize: '0.78rem', color: 'var(--accent-primary)', fontWeight: 500 }}>
                  {pinStatusMsg}
                </p>
              )}
            </div>

            {/* Auto-lock selector */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem',
              flexWrap: 'wrap',
              padding: '0.85rem 1rem',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--bg-secondary)',
              border: '1px solid var(--border-light)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                <IconClock size={16} />
                <div>
                  <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                    Inactivity Auto-Lock Timeout
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                    Automatically lock your encryption key after idle minutes.
                  </div>
                </div>
              </div>
              <select
                value={String(autoLockMinutes ?? 15)}
                onChange={e => setAutoLockMinutes && setAutoLockMinutes(Number(e.target.value))}
                style={{
                  padding: '0.38rem 0.65rem',
                  fontSize: '0.825rem',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--bg-card)',
                  color: 'var(--text-primary)'
                }}
              >
                <option value="0">Never (Manual Lock)</option>
                <option value="1">1 minute</option>
                <option value="5">5 minutes</option>
                <option value="15">15 minutes</option>
                <option value="30">30 minutes</option>
                <option value="60">60 minutes</option>
              </select>
            </div>

            {/* Lock on app background */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem',
              flexWrap: 'wrap',
              padding: '0.85rem 1rem',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--bg-secondary)',
              border: '1px solid var(--border-light)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                <IconLock size={16} />
                <div>
                  <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                    Lock Vault on App Switch
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                    Require PIN, biometrics, or passphrase when returning from background.
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLockOnBackground(!lockOnBackground)}
                className={lockOnBackground ? 'btn-primary' : 'btn-secondary'}
                style={{ fontSize: '0.8rem', padding: '0.35rem 0.8rem' }}
              >
                {lockOnBackground ? 'Enabled' : 'Disabled'}
              </button>
            </div>

            {/* Auto-blur on tab switch */}
            {onToggleBlurOnTabHide && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem',
                flexWrap: 'wrap',
                padding: '0.85rem 1rem',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-secondary)',
                border: '1px solid var(--border-light)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                  <IconEyeOff size={16} />
                  <div>
                    <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                      Auto Privacy Curtain on Tab Hide
                    </div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                      Cover screen when switching tabs/apps. Shortcut: <code>Cmd/Ctrl+Shift+H</code>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onToggleBlurOnTabHide}
                  className={blurOnTabHide ? 'btn-primary' : 'btn-secondary'}
                  style={{ fontSize: '0.8rem', padding: '0.35rem 0.8rem' }}
                >
                  {blurOnTabHide ? 'Enabled' : 'Disabled'}
                </button>
              </div>
            )}

            {/* Vault Cipher Info & Recovery Kit */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem',
              flexWrap: 'wrap',
              padding: '0.85rem 1rem',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--bg-secondary)',
              border: '1px solid var(--border-light)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                <IconKey size={16} />
                <div>
                  <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                    Zero-Knowledge Vault &amp; Recovery Kit
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                    AES-256-GCM · PBKDF2-SHA256 ({vaultMetadata?.kdfIterations || 600000} rounds) · {isUnlocked ? 'Unlocked' : 'Locked'}
                  </div>
                </div>
              </div>
              {onOpenRecoveryKit && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenRecoveryKit();
                  }}
                  className="btn-secondary"
                  style={{ fontSize: '0.8rem', padding: '0.38rem 0.85rem', gap: '0.35rem' }}
                >
                  <IconLock size={14} /> Open Recovery Kit
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Section 2c: Daily Reflection Reminders & Calendar Ritual */}
        <section style={{ borderTop: '1px solid var(--border-light)', paddingTop: '1.5rem', marginBottom: '2rem' }}>
          <h4 style={{ fontSize: '1.15rem', marginBottom: '0.4rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <IconClock size={18} /> Daily Reflection Reminders
          </h4>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem', lineHeight: '1.5' }}>
            Schedule a quiet offline daily notification on your device or export a recurring <code>.ics</code> calendar ritual.
          </p>

          <div style={{
            padding: '0.95rem 1.05rem',
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--bg-secondary)',
            border: '1px solid var(--border-light)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.85rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={!!reminderSettings.enabled}
                  onChange={e => {
                    const next = { ...reminderSettings, enabled: e.target.checked };
                    setReminderSettings(next);
                    saveReminderSettings(next);
                    setReminderMsg(next.enabled ? 'Daily offline reminder scheduled.' : 'Daily reminder paused.');
                  }}
                />
                <span>Enable daily reminder</span>
              </label>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Time:</span>
                <input
                  type="time"
                  value={reminderSettings.time || '20:30'}
                  onChange={e => {
                    const next = { ...reminderSettings, time: e.target.value };
                    setReminderSettings(next);
                    saveReminderSettings(next);
                  }}
                  style={{ padding: '0.3rem 0.5rem', fontSize: '0.825rem', borderRadius: 'var(--radius-sm)' }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={async () => {
                  const res = await requestNotificationPermission();
                  setNotifPermission(res);
                  if (res === 'granted') {
                    const next = { ...reminderSettings, enabled: true };
                    setReminderSettings(next);
                    saveReminderSettings(next);
                    setReminderMsg('Notifications enabled & scheduled!');
                  } else {
                    setReminderMsg(`Notification permission is "${res}". In-app toast nudges still work.`);
                  }
                }}
                className="btn-secondary"
                style={{ fontSize: '0.8rem', padding: '0.38rem 0.8rem' }}
              >
                {notifPermission === 'granted' ? 'Notifications Allowed ✓' : 'Allow Notifications'}
              </button>

              <button
                type="button"
                onClick={() => {
                  const shown = showDiaryNotification('MyDiary Reflection', reminderSettings.message || 'Take a quiet moment to record today.');
                  setReminderMsg(shown ? 'Test notification sent!' : 'Notifications blocked; in-app reminder still works.');
                }}
                className="btn-ghost"
                style={{ fontSize: '0.8rem', padding: '0.38rem 0.75rem' }}
              >
                Send Test Nudge
              </button>

              <button
                type="button"
                onClick={async () => {
                  const ics = generateRitualIcs({
                    time: reminderSettings.time || '20:30',
                    title: 'MyDiary Evening Reflection'
                  });
                  await exportOrShareFile({
                    filename: 'mydiary-reflection-ritual.ics',
                    text: ics,
                    mimeType: 'text/calendar',
                    title: 'MyDiary Daily Ritual (.ics)'
                  });
                  setReminderMsg('Exported mydiary-reflection-ritual.ics');
                }}
                className="btn-secondary"
                style={{ fontSize: '0.8rem', padding: '0.38rem 0.8rem', gap: '0.35rem' }}
              >
                <IconDownload size={14} /> Export .ics Calendar Ritual
              </button>
            </div>

            {reminderMsg && (
              <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--accent-primary)', fontWeight: 500 }}>
                {reminderMsg}
              </p>
            )}
          </div>
        </section>

        {/* Section 3: Account & Privacy */}
        {currentUser && (
          <section style={{ borderTop: '1px solid var(--border-light)', paddingTop: '1.5rem' }}>
            <h4 style={{ fontSize: '1.15rem', marginBottom: '0.4rem', color: 'var(--text-primary)' }}>
              Local Profile & Privacy
            </h4>
            <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '1.15rem' }}>
              <div>Local keeper: <strong>{currentUser.displayName}</strong> ({currentUser.email})</div>
            </div>

            {!showDeleteConfirm ? (
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="btn-ghost"
                style={{ color: '#B23B3B', fontSize: '0.85rem', padding: '0.4rem 0' }}
              >
                <IconTrash size={16} /> Delete Local Diary & Clear Memories
              </button>
            ) : (
              <form onSubmit={handleDeleteAccount} style={{
                backgroundColor: 'rgba(178, 59, 59, 0.08)',
                border: '1px solid rgba(178, 59, 59, 0.25)',
                borderRadius: 'var(--radius-md)',
                padding: '1.15rem'
              }}>
                <p style={{ fontSize: '0.85rem', color: '#B23B3B', marginBottom: '0.85rem', lineHeight: '1.5' }}>
                  This will permanently delete your encrypted diary files, attached photos, and voice notes from this device. Enter your master passphrase to confirm:
                </p>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <input
                    type="password"
                    placeholder="Master passphrase"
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
