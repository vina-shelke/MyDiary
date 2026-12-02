import React, { useState, useEffect } from 'react';
import { useVault } from '../contexts/VaultContext';
import { useAuth } from '../contexts/AuthContext';
import { IconX, IconLock, IconUnlock, IconEye, IconEyeOff, IconFingerprint, IconKey } from './Icons';

export function VaultUnlockModal({ isOpen, onClose, onUnlockSuccess }) {
  const {
    unlockVault,
    unlockWithPin,
    unlockWithBiometric,
    unlockWithRecoveryKey,
    hasPin,
    hasRegisteredBiometrics,
    hasRegisteredBiometricsAsync
  } = useVault();
  const { currentUser } = useAuth();

  // Mode: 'pin' | 'passphrase' | 'recovery'
  const [mode, setMode] = useState(hasPin ? 'pin' : 'passphrase');
  const [pin, setPin] = useState('');
  const [passphrase, setPassphrase] = useState('');
  const [recoveryKey, setRecoveryKey] = useState('');
  const [newPassphrase, setNewPassphrase] = useState('');
  const [showPassphrase, setShowPassphrase] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [hasBiometrics, setHasBiometrics] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setPin('');
      setPassphrase('');
      setRecoveryKey('');
      setNewPassphrase('');
      setError('');
      setMode(hasPin ? 'pin' : 'passphrase');

      if (currentUser?.id) {
        setHasBiometrics(hasRegisteredBiometrics(currentUser.id));
        if (typeof hasRegisteredBiometricsAsync === 'function') {
          hasRegisteredBiometricsAsync(currentUser.id)
            .then(active => setHasBiometrics(Boolean(active)))
            .catch(() => {});
        }
      } else {
        setHasBiometrics(false);
      }
    }
  }, [isOpen, currentUser?.id, hasPin, hasRegisteredBiometrics, hasRegisteredBiometricsAsync]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleBiometricUnlock = async () => {
    try {
      setLoading(true);
      setError('');
      await unlockWithBiometric(currentUser?.id);
      if (onUnlockSuccess) onUnlockSuccess();
      onClose();
    } catch (err) {
      setError(err.message || 'Biometric authentication was cancelled or failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleUnlock = async (e) => {
    e?.preventDefault();
    setError('');

    try {
      setLoading(true);
      if (mode === 'pin') {
        if (!pin.trim() || pin.trim().length < 4) {
          setError('Please enter your Quick PIN.');
          setLoading(false);
          return;
        }
        await unlockWithPin(pin.trim());
        setPin('');
      } else if (mode === 'recovery') {
        if (!recoveryKey.trim()) {
          setError('Please paste your 256-bit Base64 Recovery Key.');
          setLoading(false);
          return;
        }
        if (newPassphrase.trim() && newPassphrase.trim().length < 6) {
          setError('New passphrase must be at least 6 characters.');
          setLoading(false);
          return;
        }
        await unlockWithRecoveryKey(recoveryKey.trim(), newPassphrase.trim());
        setRecoveryKey('');
        setNewPassphrase('');
      } else {
        if (!passphrase.trim()) {
          setError('Please enter your passphrase.');
          setLoading(false);
          return;
        }
        await unlockVault(passphrase.trim());
        setPassphrase('');
      }

      if (onUnlockSuccess) onUnlockSuccess();
      onClose();
    } catch (err) {
      setError(err.message || 'Could not unlock private vault. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 1100 }}>
      <div
        className="modal-content"
        role="dialog"
        aria-modal="true"
        aria-label="Unlock Private Vault"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: '460px',
          width: '92%',
          maxHeight: '90dvh',
          overflowY: 'auto',
          backgroundColor: 'var(--bg-card)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--shadow-elevated)',
          padding: 'clamp(1.25rem, 3.5vw, 2rem)',
          position: 'relative'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.1rem' }}>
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

        <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: '1.15rem', lineHeight: 1.5 }}>
          <strong style={{ color: 'var(--text-primary)', display: 'block', marginBottom: '0.2rem' }}>
            Only you can read this. Stored encrypted on your device.
          </strong>
          Your diary entries, photos, and voice notes are protected by AES-256-GCM encryption.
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

        {hasBiometrics && mode !== 'recovery' && (
          <div style={{ marginBottom: '1.25rem' }}>
            <button
              type="button"
              onClick={handleBiometricUnlock}
              disabled={loading}
              className="btn-primary"
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.6rem',
                padding: '0.75rem 1rem',
                borderRadius: 'var(--radius-sm)',
                fontSize: '0.95rem',
                fontWeight: 600,
                boxShadow: 'var(--shadow-sm)'
              }}
            >
              <IconFingerprint size={20} />
              <span>{loading ? 'Authenticating...' : 'Unlock with Biometrics'}</span>
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '1.1rem' }}>
              <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-light)' }}></div>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                or unlock manually
              </span>
              <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-light)' }}></div>
            </div>
          </div>
        )}

        {/* Unlock Method Switcher */}
        <div className="segmented-control" style={{ width: '100%', marginBottom: '1.1rem', justifyContent: 'center' }}>
          {hasPin && (
            <button
              type="button"
              onClick={() => { setMode('pin'); setError(''); }}
              className={`segmented-item ${mode === 'pin' ? 'active' : ''}`}
              style={{ flex: 1, justifyContent: 'center', fontSize: '0.8rem' }}
            >
              Quick PIN
            </button>
          )}
          <button
            type="button"
            onClick={() => { setMode('passphrase'); setError(''); }}
            className={`segmented-item ${mode === 'passphrase' ? 'active' : ''}`}
            style={{ flex: 1, justifyContent: 'center', fontSize: '0.8rem' }}
          >
            Passphrase
          </button>
          <button
            type="button"
            onClick={() => { setMode('recovery'); setError(''); }}
            className={`segmented-item ${mode === 'recovery' ? 'active' : ''}`}
            style={{ flex: 1, justifyContent: 'center', fontSize: '0.8rem' }}
          >
            Recovery Key
          </button>
        </div>

        <form onSubmit={handleUnlock}>
          {mode === 'pin' && (
            <div style={{ marginBottom: '1.25rem' }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: '0.4rem', color: 'var(--text-primary)' }}>
                Enter Quick PIN
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={8}
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value.replace(/\D/g, '').slice(0, 8));
                  setError('');
                }}
                placeholder="••••"
                autoFocus
                disabled={loading}
                style={{
                  width: '100%',
                  textAlign: 'center',
                  letterSpacing: '0.45rem',
                  fontSize: '1.25rem',
                  padding: '0.75rem 1rem',
                  borderRadius: 'var(--radius-sm)'
                }}
              />
            </div>
          )}

          {mode === 'passphrase' && (
            <div style={{ marginBottom: '1.25rem' }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: '0.4rem', color: 'var(--text-primary)' }}>
                Master Passphrase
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
          )}

          {mode === 'recovery' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', marginBottom: '1.25rem' }}>
              <div style={{
                padding: '0.7rem 0.85rem',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--bg-secondary)',
                border: '1px solid var(--border-light)',
                fontSize: '0.78rem',
                color: 'var(--text-secondary)',
                lineHeight: 1.45
              }}>
                <IconKey size={13} style={{ verticalAlign: 'middle', marginRight: '0.35rem' }} />
                Zero-knowledge warning: If you lose both your passphrase/PIN and your 256-bit Recovery Key, encrypted entries cannot be recovered by anyone.
              </div>
              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 600, display: 'block', marginBottom: '0.35rem', color: 'var(--text-primary)' }}>
                  256-Bit Vault Recovery Key (Base64)
                </label>
                <input
                  type="text"
                  value={recoveryKey}
                  onChange={(e) => { setRecoveryKey(e.target.value); setError(''); }}
                  placeholder="Paste your Recovery Kit Base64 key..."
                  disabled={loading}
                  style={{ width: '100%', fontFamily: 'monospace', fontSize: '0.85rem' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 600, display: 'block', marginBottom: '0.35rem', color: 'var(--text-primary)' }}>
                  Set New Master Passphrase <span style={{ fontWeight: 400, color: 'var(--text-muted)' }}>(Optional)</span>
                </label>
                <input
                  type="password"
                  value={newPassphrase}
                  onChange={(e) => { setNewPassphrase(e.target.value); setError(''); }}
                  placeholder="Optional: reset passphrase (6+ chars)"
                  disabled={loading}
                  style={{ width: '100%' }}
                />
              </div>
            </div>
          )}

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
              disabled={loading || (mode === 'pin' ? pin.length < 4 : mode === 'recovery' ? !recoveryKey.trim() : !passphrase.trim())}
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
