import React, { useState, useEffect } from 'react';
import { api, getAuthToken } from '../services/api';
import { useVault } from '../contexts/VaultContext';
import { IconLock } from './Icons';

const blobCache = new Map();

export function clearAuthImageCache() {
  for (const url of blobCache.values()) {
    try {
      URL.revokeObjectURL(url);
    } catch {
      // Ignore
    }
  }
  blobCache.clear();
}

if (typeof window !== 'undefined') {
  window.addEventListener('mydiary:locked', () => {
    clearAuthImageCache();
  });
}

export function AuthImage({
  photo = null,
  src: propSrc,
  alt = "",
  className = "",
  style = {},
  onClick,
  isEncrypted: propIsEncrypted = false,
  nonce: propNonce = null,
  mimeType: propMimeType = 'image/jpeg',
  encryptedMetadata: propEncryptedMetadata = null
}) {
  const src = propSrc || photo?.blobUrl || photo?.url || '';
  const isEncrypted = propIsEncrypted || Boolean(photo?.isEncrypted);
  const nonce = propNonce || photo?.nonce || null;
  const mimeType = propMimeType || photo?.mimeType || 'image/jpeg';
  const encryptedMetadata = propEncryptedMetadata || photo?.encryptedMetadata || null;

  const { isUnlocked, decryptPhoto } = useVault();
  const cacheKey = `${src}_${isEncrypted ? nonce : 'plain'}`;
  const [blobUrl, setBlobUrl] = useState(() => blobCache.get(cacheKey) || null);
  const [loading, setLoading] = useState(!blobCache.has(cacheKey));
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!src) return;

    if (blobCache.has(cacheKey)) {
      setBlobUrl(blobCache.get(cacheKey));
      setLoading(false);
      return;
    }

    // If it's already a blob: or data: URL (e.g. preview)
    if (src.startsWith('blob:') || src.startsWith('data:')) {
      setBlobUrl(src);
      setLoading(false);
      return;
    }

    // If encrypted but vault is locked, wait for unlock
    if (isEncrypted && !isUnlocked) {
      setBlobUrl(null);
      setLoading(false);
      return;
    }

    let isMounted = true;
    setLoading(true);
    setError(false);

    async function load() {
      let resolvedMime = mimeType || 'image/jpeg';
      if (encryptedMetadata) {
        try {
          const meta = await api.resolveAttachmentMetadata({ encryptedMetadata });
          if (meta?.mimeType) resolvedMime = meta.mimeType;
        } catch {
          // fallback to provided mimeType
        }
      }

      if (src.startsWith('local://') || src.startsWith('/api/photos/')) {
        const buffer = await api.loadAttachmentBytes(src);
        if (isEncrypted && nonce) {
          return await decryptPhoto(buffer, nonce, resolvedMime);
        }
        return new Blob([buffer], { type: resolvedMime });
      }

      const token = getAuthToken();
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await fetch(src, { headers });
      if (!res.ok) throw new Error('Image load failed');

      if (isEncrypted && nonce) {
        const buffer = await res.arrayBuffer();
        return await decryptPhoto(buffer, nonce, resolvedMime);
      }
      return await res.blob();
    }

    load()
      .then(blob => {
        if (isMounted) {
          const url = URL.createObjectURL(blob);
          blobCache.set(cacheKey, url);
          setBlobUrl(url);
          setLoading(false);
        }
      })
      .catch((err) => {
        console.error('Failed to load/decrypt photo:', err);
        if (isMounted) {
          setError(true);
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [src, cacheKey, isEncrypted, nonce, mimeType, encryptedMetadata, isUnlocked, decryptPhoto]);

  // If encrypted and vault is locked
  if (isEncrypted && !isUnlocked) {
    return (
      <div
        className={className}
        style={{
          backgroundColor: 'var(--bg-secondary)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '80px',
          borderRadius: 'var(--radius-sm)',
          border: '1px dashed var(--border-color)',
          color: 'var(--text-muted)',
          fontSize: '0.8rem',
          padding: '0.5rem',
          textAlign: 'center',
          ...style
        }}
      >
        <IconLock size={18} style={{ marginBottom: '0.35rem' }} />
        <span>Encrypted photo</span>
      </div>
    );
  }

  if (loading) {
    return (
      <div
        className={className}
        style={{
          backgroundColor: 'var(--bg-secondary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '60px',
          borderRadius: 'var(--radius-sm)',
          ...style
        }}
      >
        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Loading...</span>
      </div>
    );
  }

  if (error || !blobUrl) {
    return (
      <div
        className={className}
        style={{
          backgroundColor: 'var(--bg-secondary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '60px',
          borderRadius: 'var(--radius-sm)',
          color: 'var(--text-muted)',
          fontSize: '0.75rem',
          ...style
        }}
      >
        Image unavailable
      </div>
    );
  }

  return (
    <img
      src={blobUrl}
      alt={alt}
      className={className}
      style={style}
      onClick={onClick}
    />
  );
}
