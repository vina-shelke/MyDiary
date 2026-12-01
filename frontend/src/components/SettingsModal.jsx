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
    isBiometricsAvailable,
    hasRegisteredBiometrics,
    enableBiometricUnlock,
    disableBiometricUnlock
  } = useVault();

  const [exporting, setExporting] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [restoreMessage, setRestoreMessage] = useState(null);
  const [deleteConfirmPassword, setDeleteConfirmPassword] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [bioSupported, setBioSupported] = useState(false);
  const [bioActive, setBioActive] = useState(false);
  const [bioStatusMsg, setBioStatusMsg] = useState('');
  const [reminderSettings, setReminderSettings] = useState(() => loadReminderSettings() || DEFAULT_REMINDER);
  const [notifPermission, setNotifPermission] = useState(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );
  const [reminderMsg, setReminderMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      if (typeof isBiometricsAvailable === 'function') {
        isBiometricsAvailable().then(avail => {
          setBioSupported(!!avail);
        });
      }
      if (currentUser?.id && typeof hasRegisteredBiometrics === 'function') {
        setBioActive(hasRegisteredBiometrics(currentUser.id));
      }
      setBioStatusMsg('');
    }
  }, [isOpen, currentUser?.id, isBiometricsAvailable, hasRegisteredBiometrics]);

  const handleToggleBiometrics = async () => {
    if (!currentUser?.id) return;
    setBioStatusMsg('');
    try {
      if (bioActive) {
        disableBiometricUnlock(currentUser.id);
        setBioActive(false);
        setBioStatusMsg('Touch ID / Face ID quick unlock disabled.');
      } else {
        if (!isUnlocked) {
          setBioStatusMsg('Please unlock your journal first before registering Touch ID / Face ID.');
          return;
        }
        await enableBiometricUnlock(currentUser.id);
        setBioActive(true);
        setBioStatusMsg('Touch ID / Face ID successfully enabled for this device!');
      }
    } catch (err) {
      setBioStatusMsg(`Biometrics setup notice: ${err.message}`);
    }
  };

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

        {/* Section 2: Biometric Quick-Unlock */}
        <section style={{ borderTop: '1px solid var(--border-light)', paddingTop: '1.5rem', marginBottom: '2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
            <div>
              <h4 style={{ fontSize: '1.15rem', marginBottom: '0.35rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <IconFingerprint size={18} /> Biometric Quick-Unlock
              </h4>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0, maxWidth: '380px', lineHeight: 1.5 }}>
                {bioSupported
                  ? 'Unlock your encrypted journal instantly with Touch ID, Face ID, or Windows Hello on this device.'
                  : 'WebAuthn platform biometrics is not detected on this browser/hardware.'}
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
                {bioActive ? 'Disable Biometrics' : 'Enable Touch ID / Face ID'}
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

        {/* Section 2b: Vault Security, Auto-Lock & Privacy Curtain */}
        <section style={{ borderTop: '1px solid var(--border-light)', paddingTop: '1.5rem', marginBottom: '2rem' }}>
          <h4 style={{ fontSize: '1.15rem', marginBottom: '0.4rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <IconShield size={18} /> Vault Security &amp; Privacy Curtain
          </h4>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem', lineHeight: '1.5' }}>
            Configure automatic vault locking, tab-switch privacy curtain, and printable Zero-Knowledge recovery backup.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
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
                <option value="5">5 minutes</option>
                <option value="15">15 minutes</option>
                <option value="30">30 minutes</option>
                <option value="60">60 minutes</option>
              </select>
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
                    AES-256-GCM · PBKDF2-SHA256 ({vaultMetadata?.iterations || 250000} rounds) · {isUnlocked ? 'Unlocked' : 'Locked'}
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
            Set a quiet evening nudge in this browser or download a recurring <code>.ics</code> calendar ritual.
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
                    setReminderMsg(next.enabled ? 'Daily reminder scheduled while app tab is open.' : 'Browser reminder paused.');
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
                    setReminderMsg('Notifications enabled!');
                  } else {
                    setReminderMsg(`Notification permission is "${res}". In-app toast nudges still work.`);
                  }
                }}
                className="btn-secondary"
                style={{ fontSize: '0.8rem', padding: '0.38rem 0.8rem' }}
              >
                {notifPermission === 'granted' ? 'Notifications Allowed ✓' : 'Allow Browser Notifications'}
              </button>

              <button
                type="button"
                onClick={() => {
                  const shown = showDiaryNotification('MyDiary Reflection', reminderSettings.message || 'Take a quiet moment to record today.');
                  setReminderMsg(shown ? 'Test notification sent!' : 'Browser blocked notifications; in-app reminder will still appear.');
                }}
                className="btn-ghost"
                style={{ fontSize: '0.8rem', padding: '0.38rem 0.75rem' }}
              >
                Send Test Nudge
              </button>

              <button
                type="button"
                onClick={() => {
                  const ics = generateRitualIcs({
                    time: reminderSettings.time || '20:30',
                    title: 'MyDiary Evening Reflection'
                  });
                  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'mydiary-reflection-ritual.ics';
                  a.click();
                  URL.revokeObjectURL(url);
                  setReminderMsg('Downloaded mydiary-reflection-ritual.ics');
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
