import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useVault } from '../contexts/VaultContext';
import { IconClose } from './Icons';

export function AuthModal({ isOpen, onClose }) {
  const { login, register } = useAuth();
  const { autoInitializeVault, autoUnlockVault } = useVault();
  const [isSignUp, setIsSignUp] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (isSignUp) {
        if (!displayName.trim()) {
          setError('Please provide your name');
          setLoading(false);
          return;
        }
        await register(displayName, email, password);
        // Automatically initialize private vault encryption with AES-256-GCM
        try {
          await autoInitializeVault(password);
        } catch (vaultErr) {
          console.warn('Vault auto-initialization deferred:', vaultErr);
        }
      } else {
        await login(email, password);
        // Automatically unlock private vault encryption with account credentials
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
              {isSignUp ? 'Create Account' : 'Welcome Back'}
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: 0 }}>
              {isSignUp ? 'A quiet space for your memories and reflections' : 'Sign in to access your private diary'}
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
              Email Address
            </label>
            <input
              type="email"
              required
              placeholder="you@domain.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              style={{ width: '100%' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.825rem', color: 'var(--text-secondary)', marginBottom: '0.35rem', fontWeight: 600 }}>
              Password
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

          <button
            type="submit"
            disabled={loading}
            className="btn-primary"
            style={{ width: '100%', marginTop: '0.75rem', padding: '0.75rem' }}
          >
            {loading ? 'Please wait...' : (isSignUp ? 'Create Account' : 'Sign In')}
          </button>
        </form>

        <div style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
          {isSignUp ? (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => { setIsSignUp(false); setError(null); }}
                style={{ color: 'var(--accent-primary)', textDecoration: 'underline', fontWeight: 500 }}
              >
                Sign In
              </button>
            </>
          ) : (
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
          )}
        </div>
      </div>
    </div>
  );
}
