import React, { useState } from 'react';
import { useVault } from '../contexts/VaultContext';
import { useAuth } from '../contexts/AuthContext';
import { IconX, IconShield, IconEye, IconEyeOff, IconCheck, IconDownload, IconLock } from './Icons';

// Word list for high-entropy secure passphrase generation
const WORDS = [
  'autumn', 'beacon', 'breeze', 'canvas', 'cascade', 'cedar', 'cider', 'compass',
  'crystal', 'dawn', 'ember', 'feather', 'forest', 'galaxy', 'harbor', 'haven',
  'horizon', 'island', 'journey', 'lantern', 'meadow', 'monarch', 'nebula', 'oasis',
  'orchard', 'passage', 'pebble', 'radiant', 'ripple', 'sanctuary', 'shadow', 'solace',
  'starling', 'stream', 'summit', 'timber', 'twilight', 'valley', 'velvet', 'whisper'
];

function generateMemorablePassphrase() {
  const selected = [];
  const array = new Uint32Array(5);
  window.crypto.getRandomValues(array);
  for (let i = 0; i < 5; i++) {
    selected.push(WORDS[array[i] % WORDS.length]);
  }
  // Add a random 2-digit number at the end
  const num = (array[0] % 90) + 10;
  return `${selected.join('-')}-${num}`;
}

export function VaultSetupModal({ isOpen, onClose, onSetupComplete }) {
  const { setupVault } = useVault();
  const { currentUser } = useAuth();

  const [step, setStep] = useState(1); // 1: Explain, 2: Create, 3: Save Card, 4: Verify
  const [passphrase, setPassphrase] = useState('');
  const [confirmPassphrase, setConfirmPassphrase] = useState('');
  const [showPassphrase, setShowPassphrase] = useState(false);
  const [savedAcknowledged, setSavedAcknowledged] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  React.useEffect(() => {
    if (isOpen) {
      setStep(1);
      setError('');
      setPassphrase('');
      setConfirmPassphrase('');
      setSavedAcknowledged(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleGenerate = () => {
    const generated = generateMemorablePassphrase();
    setPassphrase(generated);
    setConfirmPassphrase('');
    setError('');
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(passphrase);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleDownloadCard = () => {
    const content = `=====================================================
MYDIARY PRIVATE VAULT - EMERGENCY RECOVERY CARD
=====================================================

Account: ${currentUser?.email || 'N/A'}
User: ${currentUser?.displayName || 'N/A'}
Date Created: ${new Date().toISOString()}

RECOVERY PASSPHRASE:
${passphrase}

SECURITY DETAILS:
- Encryption: AES-256-GCM
- Key Derivation: PBKDF2-HMAC-SHA256 (600,000 rounds)
- Zero-Knowledge Architecture

IMPORTANT WARNING:
Keep this document safe and offline. MyDiary administrators cannot
recover your diary entries or reset your vault if you lose this passphrase.
=====================================================`;

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mydiary-recovery-card-${new Date().toISOString().split('T')[0]}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleActivate = async () => {
    if (passphrase !== confirmPassphrase) {
      setError('Confirmation passphrase does not match.');
      return;
    }
    if (!savedAcknowledged) {
      setError('Please acknowledge that you have safely stored your recovery passphrase.');
      return;
    }

    try {
      setLoading(true);
      setError('');
      await setupVault(passphrase);
      if (onSetupComplete) onSetupComplete();
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to initialize private vault.');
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
          maxWidth: '560px',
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
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <div>
            <h2 style={{ fontSize: '1.3rem', fontWeight: 600, margin: 0, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <IconShield size={18} />
              <span>Setup Private Vault (E2EE)</span>
            </h2>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Step {step} of 3
            </span>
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

        {/* STEP 1: Overview */}
        {step === 1 && (
          <div>
            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, fontSize: '0.92rem' }}>
              Enable <strong>zero-knowledge End-to-End Encryption</strong> for your personal journal.
            </p>
            <div style={{
              backgroundColor: 'var(--bg-secondary)',
              borderRadius: 'var(--radius-md)',
              padding: '1.25rem',
              margin: '1.25rem 0',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem',
              fontSize: '0.88rem',
              color: 'var(--text-secondary)'
            }}>
              <div><strong>Client-Side AES-256-GCM:</strong> Your memories are encrypted directly on your device before being sent to the server.</div>
              <div><strong>Zero Knowledge:</strong> Server and database administrators cannot read your titles, notes, moods, tags, or photos.</div>
              <div><strong>Independent Recovery Passphrase:</strong> Protected by PBKDF2 (600,000 rounds). Only you possess the key.</div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
              <button
                type="button"
                className="btn-primary"
                onClick={() => setStep(2)}
              >
                Continue to Create Key →
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Choose / Generate Passphrase */}
        {step === 2 && (
          <div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1rem' }}>
              Create a strong recovery passphrase or generate a high-entropy memorable passphrase.
            </p>

            <div style={{ marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  Recovery Passphrase (Min 8 chars)
                </label>
                <button
                  type="button"
                  onClick={handleGenerate}
                  className="btn-ghost"
                  style={{ fontSize: '0.8rem', padding: '0.2rem 0.5rem', color: 'var(--accent-primary)' }}
                >
                  Generate Secure Passphrase
                </button>
              </div>

              <div style={{ position: 'relative' }}>
                <input
                  type={showPassphrase ? 'text' : 'password'}
                  value={passphrase}
                  onChange={(e) => {
                    setPassphrase(e.target.value);
                    setError('');
                  }}
                  placeholder="Enter or generate passphrase..."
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

            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1.5rem' }}>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setStep(1)}
              >
                ← Back
              </button>
              <button
                type="button"
                className="btn-primary"
                disabled={passphrase.trim().length < 8}
                onClick={() => {
                  if (passphrase.trim().length >= 8) {
                    setStep(3);
                  }
                }}
              >
                Save Recovery Card →
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Recovery Card & Confirmation */}
        {step === 3 && (
          <div>
            <div style={{
              backgroundColor: 'var(--accent-subtle)',
              border: '1px solid var(--border-light)',
              borderRadius: 'var(--radius-md)',
              padding: '1rem',
              marginBottom: '1.25rem',
              color: 'var(--text-primary)',
              fontSize: '0.85rem'
            }}>
              <strong>Important:</strong> Save this passphrase now. If you lose it, your encrypted diary entries <strong>cannot be recovered by anyone</strong>.
            </div>

            {/* Recovery Card Box */}
            <div style={{
              border: '1px dashed var(--border-color)',
              borderRadius: 'var(--radius-md)',
              padding: '1rem',
              backgroundColor: 'var(--bg-secondary)',
              marginBottom: '1rem'
            }}>
              <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.05em', marginBottom: '0.35rem' }}>
                Your Emergency Recovery Passphrase
              </div>
              <div style={{
                fontFamily: 'monospace',
                fontSize: '1rem',
                fontWeight: 600,
                wordBreak: 'break-all',
                backgroundColor: 'var(--bg-card)',
                padding: '0.75rem',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-light)',
                color: 'var(--accent-color)',
                marginBottom: '0.75rem'
              }}>
                {passphrase}
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={handleCopy}
                  style={{ fontSize: '0.8rem', padding: '0.3rem 0.6rem', border: '1px solid var(--border-light)' }}
                >
                  {copied ? 'Copied' : 'Copy'}
                </button>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={handleDownloadCard}
                  style={{ fontSize: '0.8rem', padding: '0.3rem 0.6rem', border: '1px solid var(--border-light)' }}
                >
                  Download Recovery Card (.txt)
                </button>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={handlePrint}
                  style={{ fontSize: '0.8rem', padding: '0.3rem 0.6rem', border: '1px solid var(--border-light)' }}
                >
                  Print
                </button>
              </div>
            </div>

            {/* Confirmation input */}
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: '0.35rem', color: 'var(--text-primary)' }}>
                Re-type Passphrase to Confirm:
              </label>
              <input
                type="text"
                value={confirmPassphrase}
                onChange={(e) => setConfirmPassphrase(e.target.value)}
                placeholder="Paste or re-type passphrase here..."
                style={{
                  width: '100%',
                  padding: '0.65rem 0.85rem',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-color)',
                  backgroundColor: 'var(--bg-input, var(--bg-card))',
                  color: 'var(--text-primary)',
                  fontSize: '0.9rem',
                  fontFamily: 'monospace'
                }}
              />
            </div>

            {/* Checkbox */}
            <label style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.5rem',
              fontSize: '0.85rem',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              marginBottom: '1.25rem'
            }}>
              <input
                type="checkbox"
                checked={savedAcknowledged}
                onChange={(e) => setSavedAcknowledged(e.target.checked)}
                style={{ marginTop: '0.2rem' }}
              />
              <span>I have safely saved my recovery passphrase in a password manager or physical vault.</span>
            </label>

            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setStep(2)}
                disabled={loading}
              >
                ← Back
              </button>
              <button
                type="button"
                className="btn-primary"
                disabled={loading || !savedAcknowledged || confirmPassphrase.trim() !== passphrase.trim()}
                onClick={handleActivate}
                style={{ gap: '0.35rem' }}
              >
                <IconLock size={14} />
                <span>{loading ? 'Deriving Keys (600,000 rounds)...' : 'Activate Private Vault'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
