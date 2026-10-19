import React, { useState } from 'react';
import { AuthImage } from './AuthImage';
import { useVault } from '../contexts/VaultContext';
import { IconClose, IconDownload } from './Icons';

export function PhotoViewerModal({ isOpen, photo, onClose }) {
  const { isUnlocked, decryptAttachment } = useVault();
  const [downloading, setDownloading] = useState(false);

  if (!isOpen || !photo) return null;

  const handleDownload = async () => {
    try {
      setDownloading(true);
      const token = localStorage.getItem('mydiary_token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await fetch(photo.url, { headers });
      if (!res.ok) throw new Error('Download request failed');

      let blob;
      if (photo.isEncrypted && isUnlocked) {
        const buffer = await res.arrayBuffer();
        blob = await decryptAttachment(buffer, photo.nonce, photo.mimeType || 'image/jpeg');
      } else {
        blob = await res.blob();
      }

      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objectUrl;
      const extension = photo.mimeType === 'image/png' ? '.png' : photo.mimeType === 'image/webp' ? '.webp' : '.jpg';
      a.download = (photo.caption ? photo.caption.slice(0, 30).replace(/[^a-zA-Z0-9_-]/g, '_') : 'mydiary_photo') + extension;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(objectUrl);
    } catch (err) {
      alert('Could not download image: ' + err.message);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 1100 }}>
      <div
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
            title="Download decrypted file"
          >
            <IconDownload size={16} /> {downloading ? 'Decrypting...' : 'Download'}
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
