import React, { useState, useEffect, useCallback } from 'react';
import { useVault } from '../contexts/VaultContext';
import { useAuth } from '../contexts/AuthContext';
import { PatternLockPad } from './PatternLockPad';
import { IconX, IconLock, IconUnlock, IconEye, IconEyeOff, IconFingerprint, IconKey } from './Icons';

export function VaultUnlockModal({ isOpen, onClose, onUnlockSuccess }) {
  const {
    unlockVault,
    unlockWithPin,
    unlockWithPattern,
    unlockWithBiometric,
    unlockWithRecoveryKey,
    hasPin,
    hasPattern,
    hasRegisteredBiometrics,
    hasRegisteredBiometricsAsync
  } = useVault();
  const { currentUser } = useAuth();

  // Mode: 'pin' | 'password' | 'pattern' | 'recovery'
  const getInitialMethod = useCallback(() => {
    if (hasPin) return 'pin';
    if (hasPattern) return 'pattern';
    return 'password';
  }, [hasPin, hasPattern]);

  const [mode, setMode] = useState(getInitialMethod);
  const [pin, setPin] = useState('');
  const [password, setPassword] = useState('');
  const [recoveryKey, setRecoveryKey] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [hasBiometrics, setHasBiometrics] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setPin('');
      setPassword('');
      setRecoveryKey('');
      setNewPassword('');
      setError('');
      setMode(getInitialMethod());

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
  }, [isOpen, currentUser?.id, getInitialMethod, hasRegisteredBiometrics, hasRegisteredBiometricsAsync]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const completeUnlock = () => {
    if (onUnlockSuccess) onUnlockSuccess();
    onClose();
  };

  const handleBiometricUnlock = async () => {
    try {
      setLoading(true);
      setError('');
      await unlockWithBiometric(currentUser?.id);
      completeUnlock();
    } catch (err) {
      setError(err.message || 'Biometric unlock was cancelled or failed.');
    } finally {
      setLoading(false);
    }
  };

  const handlePatternComplete = async (patternSeq, resetPad) => {
    if (!hasPattern) {
      setError('Pattern lock is not set yet. Unlock first, then enable Pattern in Privacy & Security.');
      resetPad?.();
      return;
    }
    try {
      setLoading(true);
      setError('');
      await unlockWithPattern(patternSeq);
      resetPad?.();
      completeUnlock();
    } catch (err) {
      setError(err.message || 'Incorrect pattern. Please try again.');
      resetPad?.();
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
        if (!hasPin) {
          setError('PIN lock is not set yet. Unlock with Password first, then set a PIN in Privacy & Security.');
          return;
        }
        if (!pin.trim() || pin.trim().length < 4) {
          setError('Enter your 4–8 digit PIN.');
          return;
        }
        await unlockWithPin(pin.trim());
        setPin('');
      } else if (mode === 'recovery') {
        if (!recoveryKey.trim()) {
          setError('Enter your 256-bit Base64 Recovery Key.');
          return;
        }
        if (newPassword.trim() && newPassword.trim().length < 6) {
          setError('New password must be at least 6 characters.');
          return;
        }
        await unlockWithRecoveryKey(recoveryKey.trim(), newPassword.trim());
        setRecoveryKey('');
        setNewPassword('');
      } else {
        if (!password.trim()) {
          setError('Enter your text password.');
          return;
        }
        await unlockVault(password.trim());
        setPassword('');
      }

      completeUnlock();
    } catch (err) {
      setError(err.message || 'Could not unlock your vault. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const primaryMethods = [
    { id: 'pin', label: 'PIN', configured: hasPin },
    { id: 'password', label: 'Password', configured: true },
    { id: 'pattern', label: 'Pattern', configured: hasPattern }
  ];

  return (
    <div className="modal-overlay bottom-sheet-overlay" onClick={onClose} style={{ zIndex: 1100 }}>
      <div
        className="modal-content bottom-sheet-card"
        role="dialog"
        aria-modal="true"
        aria-label="Private Vault"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: '420px',
          width: '100%',
          backgroundColor: 'var(--bg-card)',
          padding: 'clamp(1.25rem, 4vw, 1.85rem)',
          position: 'relative'
        }}
      >
        <div className="bottom-sheet-handle" aria-hidden="true" />

        {/* Minimal Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <div style={{
              width: '34px',
              height: '34px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--accent-tint)',
              color: 'var(--accent-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <IconLock size={17} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>
                Private Vault
              </h2>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0 }}>
                Encrypted locally on this device
              </p>
            </div>
          </div>
          <button
            type="button"
            className="btn-ghost"
            onClick={onClose}
            aria-label="Close"
            style={{ minWidth: '40px', minHeight: '40px', padding: '0.4rem' }}
          >
            <IconX size={19} />
          </button>
        </div>

        {/* Biometric Quick Button */}
        {hasBiometrics && mode !== 'recovery' && (
          <button
            type="button"
            onClick={handleBiometricUnlock}
            disabled={loading}
            className="btn-primary"
            style={{
              width: '100%',
              minHeight: '46px',
              marginBottom: '0.9rem',
              gap: '0.55rem',
              fontSize: '0.92rem'
            }}
          >
            <IconFingerprint size={19} />
            <span>{loading ? 'Verifying...' : 'Unlock with Fingerprint'}</span>
          </button>
        )}

        {/* Primary Unlock Method Selector: PIN | Password | Pattern */}
        {mode !== 'recovery' && (
          <div
            className="segmented-control"
            role="tablist"
            aria-label="Unlock method"
            style={{ width: '100%', marginBottom: '1.1rem' }}
          >
            {primaryMethods.map((m) => (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={mode === m.id}
                onClick={() => { setMode(m.id); setError(''); }}
                className={`segmented-item ${mode === m.id ? 'active' : ''}`}
                style={{
                  flex: 1,
                  minHeight: '38px',
                  justifyContent: 'center',
                  fontSize: '0.84rem'
                }}
              >
                {m.label}
              </button>
            ))}
          </div>
        )}

        {error && (
          <div style={{
            padding: '0.65rem 0.85rem',
            marginBottom: '0.9rem',
            backgroundColor: 'rgba(239, 68, 68, 0.09)',
            border: '1px solid rgba(239, 68, 68, 0.28)',
            borderRadius: 'var(--radius-sm)',
            color: 'var(--color-danger, #dc2626)',
            fontSize: '0.82rem',
            lineHeight: 1.4
          }}>
            {error}
          </div>
        )}

        {/* Selected Unlock Interface */}
        {mode === 'pattern' ? (
          <div style={{ marginBottom: '0.95rem' }}>
            {hasPattern ? (
              <PatternLockPad
                onComplete={handlePatternComplete}
                disabled={loading}
                error={Boolean(error)}
                helperText="Draw your unlock pattern"
              />
            ) : (
              <div style={{
                padding: '1rem',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-secondary)',
                border: '1px solid var(--border-light)',
                textAlign: 'center'
              }}>
                <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: '0 0 0.7rem', lineHeight: 1.45 }}>
                  Pattern lock has not been set up yet. Unlock with your Password first, then set a Pattern in <strong>Privacy &amp; Security</strong>.
                </p>
                <button
                  type="button"
                  onClick={() => { setMode('password'); setError(''); }}
                  className="btn-secondary"
                  style={{ fontSize: '0.82rem', padding: '0.45rem 0.9rem' }}
                >
                  Use Password Instead
                </button>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleUnlock}>
            {mode === 'pin' && (
              <div style={{ marginBottom: '1rem' }}>
                {hasPin ? (
                  <>
                    <label
                      htmlFor="vault-pin-input"
                      style={{ fontSize: '0.82rem', fontWeight: 600, display: 'block', marginBottom: '0.4rem', color: 'var(--text-secondary)' }}
                    >
                      Enter PIN
                    </label>
                    <input
                      id="vault-pin-input"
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
                        minHeight: '48px',
                        textAlign: 'center',
                        letterSpacing: '0.5rem',
                        fontSize: '1.25rem',
                        borderRadius: 'var(--radius-sm)'
                      }}
                    />
                  </>
                ) : (
                  <div style={{
                    padding: '1rem',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--bg-secondary)',
                    border: '1px solid var(--border-light)',
                    textAlign: 'center'
                  }}>
                    <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: '0 0 0.7rem', lineHeight: 1.45 }}>
                      Quick PIN is not set yet. Unlock with Password, then enable PIN in <strong>Privacy &amp; Security</strong>.
                    </p>
                    <button
                      type="button"
                      onClick={() => { setMode('password'); setError(''); }}
                      className="btn-secondary"
                      style={{ fontSize: '0.82rem', padding: '0.45rem 0.9rem' }}
                    >
                      Use Password Instead
                    </button>
                  </div>
                )}
              </div>
            )}

            {mode === 'password' && (
              <div style={{ marginBottom: '1rem' }}>
                <label
                  htmlFor="vault-password-input"
                  style={{ fontSize: '0.82rem', fontWeight: 600, display: 'block', marginBottom: '0.4rem', color: 'var(--text-secondary)' }}
                >
                  Text Password
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="vault-password-input"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError('');
                    }}
                    placeholder="Enter password"
                    autoFocus
                    disabled={loading}
                    style={{
                      width: '100%',
                      minHeight: '46px',
                      padding: '0.65rem 2.75rem 0.65rem 0.85rem',
                      borderRadius: 'var(--radius-sm)'
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    style={{
                      position: 'absolute',
                      right: '6px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      minWidth: '36px',
                      minHeight: '36px',
                      color: 'var(--text-muted)'
                    }}
                  >
                    {showPassword ? <IconEyeOff size={16} /> : <IconEye size={16} />}
                  </button>
                </div>
              </div>
            )}

            {mode === 'recovery' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '0.3rem', color: 'var(--text-secondary)' }}>
                    256-Bit Recovery Key (Base64)
                  </label>
                  <input
                    type="text"
                    value={recoveryKey}
                    onChange={(e) => { setRecoveryKey(e.target.value); setError(''); }}
                    placeholder="Paste Recovery Key..."
                    disabled={loading}
                    style={{ width: '100%', fontFamily: 'monospace', fontSize: '0.84rem' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '0.3rem', color: 'var(--text-secondary)' }}>
                    New Password <span style={{ fontWeight: 400, color: 'var(--text-muted)' }}>(Optional)</span>
                  </label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => { setNewPassword(e.target.value); setError(''); }}
                    placeholder="Optional new password (6+ chars)"
                    disabled={loading}
                    style={{ width: '100%' }}
                  />
                </div>
              </div>
            )}

            {((mode === 'pin' && hasPin) || mode === 'password' || mode === 'recovery') && (
              <button
                type="submit"
                className="btn-primary"
                disabled={loading || (mode === 'pin' ? pin.length < 4 : mode === 'recovery' ? !recoveryKey.trim() : !password.trim())}
                style={{ width: '100%', minHeight: '46px', gap: '0.4rem', fontSize: '0.94rem' }}
              >
                <IconUnlock size={16} />
                <span>{loading ? 'Unlocking...' : 'Unlock'}</span>
              </button>
            )}
          </form>
        )}

        {/* Discreet Recovery Toggle */}
        <div style={{ marginTop: '0.85rem', textAlign: 'center' }}>
          {mode === 'recovery' ? (
            <button
              type="button"
              onClick={() => { setMode(getInitialMethod()); setError(''); }}
              className="btn-ghost"
              style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}
            >
              &larr; Back to PIN / Password / Pattern
            </button>
          ) : (
            <button
              type="button"
              onClick={() => { setMode('recovery'); setError(''); }}
              className="btn-ghost"
              style={{ fontSize: '0.78rem', color: 'var(--text-muted)', gap: '0.35rem' }}
            >
              <IconKey size={13} />
              <span>Forgot unlock method? Use Recovery Key</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
