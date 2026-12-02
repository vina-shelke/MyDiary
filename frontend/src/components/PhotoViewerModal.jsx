import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { AuthImage } from './AuthImage';
import { useVault } from '../contexts/VaultContext';
import { exportOrShareFile } from '../utils/nativeShare';
import { IconClose, IconDownload } from './Icons';

export function PhotoViewerModal({ isOpen, photo, onClose }) {
  const { isUnlocked, decryptAttachment } = useVault();
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!isOpen || !photo) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, photo, onClose]);

  if (!isOpen || !photo) return null;

  const handleDownload = async () => {
    try {
      setDownloading(true);
      const meta = await api.resolveAttachmentMetadata(photo);
      const mimeType = meta?.mimeType || photo.mimeType || 'image/jpeg';

      let buffer;
      if (photo.url?.startsWith('local://') || photo.url?.startsWith('/api/photos/') || photo.storageKey) {
        buffer = await api.loadAttachmentBytes(photo);
      } else {
        const token = localStorage.getItem('mydiary_token');
        const headers = token ? { Authorization: `Bearer ${token}` } : {};
        const res = await fetch(photo.url, { headers });
        if (!res.ok) throw new Error('Download request failed');
        buffer = await res.arrayBuffer();
      }

      const blob = (photo.isEncrypted && isUnlocked)
        ? await decryptAttachment(buffer, photo.nonce, mimeType)
        : new Blob([buffer], { type: mimeType });

      const extension = mimeType === 'image/png' ? '.png' : mimeType === 'image/webp' ? '.webp' : '.jpg';
      const baseName = (meta?.caption || photo.caption || 'mydiary_photo').slice(0, 30).replace(/[^a-zA-Z0-9_-]/g, '_');
      await exportOrShareFile({
        filename: `${baseName}${extension}`,
        blob,
        mimeType,
        title: 'MyDiary Photo'
      });
    } catch (err) {
      alert('Could not export image: ' + err.message);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 1100 }}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={photo.caption || 'Photo Viewer'}
        style={{
          maxWidth: '90vw',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          position: 'relative'
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Top Control Bar */}
        <div style={{
          position: 'absolute',
          top: '-2.75rem',
          right: '0',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem'
        }}>
          <button
            onClick={handleDownload}
            disabled={downloading}
            className="btn-ghost"
            style={{
              color: '#FFFFFF',
              background: 'rgba(0,0,0,0.5)',
              borderRadius: '20px',
              padding: '0.4rem 0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
              fontSize: '0.8rem'
            }}
            title="Download or share decrypted file"
          >
            <IconDownload size={16} /> {downloading ? 'Decrypting...' : 'Save / Share'}
          </button>

          <button
            onClick={onClose}
            className="btn-ghost"
            style={{
              color: '#FFFFFF',
              background: 'rgba(0,0,0,0.5)',
              borderRadius: '50%',
              padding: '0.4rem'
            }}
            aria-label="Close photo view"
          >
            <IconClose size={20} />
          </button>
        </div>

        <AuthImage
          src={photo.blobUrl || photo.url}
          alt={photo.caption || photo.originalFilename}
          isEncrypted={photo.isEncrypted}
          nonce={photo.nonce}
          mimeType={photo.mimeType}
          encryptedMetadata={photo.encryptedMetadata}
          style={{
            maxWidth: '100%',
            maxHeight: '80vh',
            objectFit: 'contain',
            borderRadius: 'var(--radius-md)',
            boxShadow: 'var(--shadow-elevated)'
          }}
        />

        {photo.caption && (
          <p style={{
            marginTop: '0.75rem',
            color: '#F0EDE6',
            fontSize: '0.95rem',
            textAlign: 'center',
            maxWidth: '600px',
            fontFamily: 'var(--font-serif)',
            fontStyle: 'italic',
            letterSpacing: '0.01em'
          }}>
            {photo.caption}
          </p>
        )}
      </div>
    </div>
  );
}
