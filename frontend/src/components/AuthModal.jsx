import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useVault } from '../contexts/VaultContext';
import { IconClose } from './Icons';

export function AuthModal({ isOpen, onClose }) {
  const { login, register, hasExistingProfile } = useAuth();
  const { autoInitializeVault, autoUnlockVault } = useVault();
  const [isSignUp, setIsSignUp] = useState(!hasExistingProfile);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [quickPin, setQuickPin] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setIsSignUp(!hasExistingProfile);
      setError(null);
      setPassword('');
      setQuickPin('');
    }
  }, [isOpen, hasExistingProfile]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (isSignUp && quickPin.trim() && !/^\d{4,8}$/.test(quickPin.trim())) {
      setError('Quick PIN must be 4 to 8 digits (or leave blank to set later).');
      return;
    }

    setLoading(true);

    try {
      if (isSignUp) {
        if (!displayName.trim()) {
          setError('Please provide your name');
          setLoading(false);
          return;
        }
        await register(displayName, email, password, quickPin.trim());
        try {
          await autoInitializeVault(password);
        } catch (vaultErr) {
          console.warn('Vault auto-initialization deferred:', vaultErr);
        }
      } else {
        await login(email, password);
        try {
          await autoUnlockVault(password);
        } catch (vaultErr) {
          console.warn('Vault auto-unlock deferred:', vaultErr);
        }
      }
      onClose();
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        style={{ maxWidth: '420px', width: '92vw', padding: 'clamp(1.25rem, 3.5vw, 2rem)' }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
          <div>
            <h2 style={{ fontSize: '1.45rem', fontWeight: 700, marginBottom: '0.25rem', color: 'var(--text-primary)' }}>
              {isSignUp ? 'Create Local Sanctuary' : 'Welcome Back'}
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: 0 }}>
              {isSignUp
                ? 'Stored privately on this device with AES-256-GCM encryption'
                : 'Unlock your private offline diary on this device'}
            </p>
          </div>
          <button onClick={onClose} className="btn-ghost" aria-label="Close modal" style={{ borderRadius: 'var(--radius-pill)', padding: '0.35rem' }}>
            <IconClose size={18} />
          </button>
        </div>

        {error && (
          <div style={{
            padding: '0.75rem 1rem',
            backgroundColor: 'rgba(224, 82, 82, 0.1)',
            border: '1.5px solid rgba(224, 82, 82, 0.3)',
            borderRadius: 'var(--radius-md)',
            color: '#E05252',
            fontSize: '0.875rem',
            marginBottom: '1.25rem',
            fontWeight: 500
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {isSignUp && (
            <div>
              <label style={{ display: 'block', fontSize: '0.825rem', color: 'var(--text-secondary)', marginBottom: '0.35rem', fontWeight: 600 }}>
                Your Name
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Elena, Alex..."
                value={displayName}
                onChange={e => setDisplayName(e.target.value)}
                style={{ width: '100%' }}
              />
            </div>
          )}

          <div>
            <label style={{ display: 'block', fontSize: '0.825rem', color: 'var(--text-secondary)', marginBottom: '0.35rem', fontWeight: 600 }}>
              Email or Journal Label
            </label>
            <input
              type="text"
              required={!hasExistingProfile}
              placeholder="you@domain.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              style={{ width: '100%' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.825rem', color: 'var(--text-secondary)', marginBottom: '0.35rem', fontWeight: 600 }}>
              Master Passphrase
            </label>
            <input
              type="password"
              required
              minLength={6}
              placeholder="••••••••"
              value={password}
              onChange={e => setPassword(e.target.value)}
              style={{ width: '100%' }}
            />
          </div>

          {isSignUp && (
            <div>
              <label style={{ display: 'block', fontSize: '0.825rem', color: 'var(--text-secondary)', marginBottom: '0.35rem', fontWeight: 600 }}>
                Quick Unlock PIN <span style={{ fontWeight: 400, color: 'var(--text-muted)' }}>(Optional, 4–8 digits)</span>
              </label>
              <input
                type="password"
                inputMode="numeric"
                pattern="\d{4,8}"
                maxLength={8}
                placeholder="e.g. 2580"
                value={quickPin}
                onChange={e => setQuickPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
                style={{ width: '100%' }}
              />
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.45rem', lineHeight: 1.45 }}>
                Your entries are encrypted locally. Keep a Recovery Kit from Settings — losing your passphrase without a backup key makes data permanently unrecoverable.
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-primary"
            style={{ width: '100%', marginTop: '0.75rem', padding: '0.75rem' }}
          >
            {loading ? 'Deriving encryption key...' : (isSignUp ? 'Create Private Diary' : 'Unlock & Sign In')}
          </button>
        </form>

        <div style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
          {isSignUp ? (
            hasExistingProfile ? (
              <>
                Already have a local diary?{' '}
                <button
                  type="button"
                  onClick={() => { setIsSignUp(false); setError(null); }}
                  style={{ color: 'var(--accent-primary)', textDecoration: 'underline', fontWeight: 500 }}
                >
                  Sign In
                </button>
              </>
            ) : (
              <span>100% offline-first · Stored only on this device</span>
            )
          ) : (
            !hasExistingProfile && (
              <>
                New to MyDiary?{' '}
                <button
                  type="button"
                  onClick={() => { setIsSignUp(true); setError(null); }}
                  style={{ color: 'var(--accent-primary)', textDecoration: 'underline', fontWeight: 500 }}
                >
                  Create Account
                </button>
              </>
            )
          )}
        </div>
      </div>
    </div>
  );
}
