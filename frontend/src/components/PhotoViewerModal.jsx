import React from 'react';
import { AuthImage } from './AuthImage';
import { IconClose } from './Icons';

export function PhotoViewerModal({ isOpen, photo, onClose }) {
  if (!isOpen || !photo) return null;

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
        <button
          onClick={onClose}
          className="btn-ghost"
          style={{
            position: 'absolute',
            top: '-2.5rem',
            right: '0',
            color: '#FFFFFF',
            background: 'rgba(0,0,0,0.5)',
            borderRadius: '50%',
            padding: '0.4rem'
          }}
          aria-label="Close photo view"
        >
          <IconClose size={20} />
        </button>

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
