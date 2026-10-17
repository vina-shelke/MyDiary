import React, { useState } from 'react';
import { formatEntryDate, formatDayOfWeek } from '../utils/date';
import { useTheme } from '../contexts/ThemeContext';
import { AuthImage } from './AuthImage';
import { PhotoViewerModal } from './PhotoViewerModal';
import { IconClose, IconEdit, IconTrash, IconStar } from './Icons';

export function EntryDetailModal({ isOpen, entry, onClose, onEdit, onDelete, onToggleFavorite }) {
  const { pageStyle } = useTheme();
  const [selectedPhoto, setSelectedPhoto] = useState(null);

  if (!isOpen || !entry) return null;

  return (
    <>
      <div className="modal-overlay" onClick={onClose}>
        <div
          className={`modal-content paper-${pageStyle}`}
          style={{
            maxWidth: '780px',
            width: '95vw',
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            padding: '2.5rem',
            position: 'relative'
          }}
          onClick={e => e.stopPropagation()}
        >
          {/* Top Actions */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1.75rem',
            borderBottom: '1px solid var(--border-light)',
            paddingBottom: '1rem'
          }}>
            <div>
              <span style={{
                fontFamily: 'var(--font-sans)',
                fontSize: '0.85rem',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                color: 'var(--text-muted)',
                fontWeight: 600
              }}>
                {formatDayOfWeek(entry.entryDate)}
              </span>
              <div style={{
                fontFamily: 'var(--font-serif)',
                fontSize: '1.4rem',
                fontWeight: 600,
                color: 'var(--text-primary)'
              }}>
                {formatEntryDate(entry.entryDate)}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <button
                type="button"
                onClick={() => onToggleFavorite(entry.id)}
                className="btn-ghost"
                title={entry.isFavorite ? "Remove from Memory Box" : "Save to Memory Box"}
                style={{ color: entry.isFavorite ? 'var(--accent-primary)' : 'var(--text-muted)' }}
              >
                <IconStar size={20} filled={entry.isFavorite} />
              </button>
              <button
                type="button"
                onClick={() => { onClose(); onEdit(entry); }}
                className="btn-ghost"
                title="Edit entry"
              >
                <IconEdit size={18} />
              </button>
              <button
                type="button"
                onClick={() => onDelete(entry.id)}
                className="btn-ghost"
                title="Delete entry"
                style={{ color: '#B23B3B' }}
              >
                <IconTrash size={18} />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="btn-ghost"
                aria-label="Close reader"
                style={{ marginLeft: '0.5rem' }}
              >
                <IconClose size={20} />
              </button>
            </div>
          </div>

          {/* Reading Area */}
          <div style={{ overflowY: 'auto', flex: 1, paddingRight: '0.5rem' }}>
            {entry.isEncrypted && (
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontSize: '0.75rem',
                fontWeight: 600,
                color: entry.isDecrypted ? '#16a34a' : '#d97706',
                backgroundColor: entry.isDecrypted ? 'rgba(34, 197, 94, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                padding: '0.2rem 0.5rem',
                borderRadius: '10px',
                marginBottom: '0.75rem'
              }}>
                {entry.isDecrypted ? '🔓 End-to-End Encrypted (Decrypted)' : '🔒 End-to-End Encrypted (Locked)'}
              </div>
            )}
            {entry.title && (
              <h1 style={{
                fontSize: '2.2rem',
                marginBottom: '1.25rem',
                lineHeight: 1.25,
                color: 'var(--text-primary)'
              }}>
                {entry.title}
              </h1>
            )}

            {/* Mood & Tags */}
            {(entry.mood || (entry.tags && entry.tags.length > 0)) && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1.5rem', alignItems: 'center' }}>
                {entry.mood && (
                  <span className="badge-mood">
                    {entry.mood}
                  </span>
                )}
                {entry.tags && entry.tags.map(tag => (
                  <span key={tag} className="badge-tag">
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            {/* Photos Strip / Gallery */}
            {entry.photos && entry.photos.length > 0 && (
              <div style={{
                display: 'grid',
                gridTemplateColumns: entry.photos.length === 1 ? '1fr' : 'repeat(auto-fill, minmax(220px, 1fr))',
                gap: '1rem',
                marginBottom: '2rem'
              }}>
                {entry.photos.map(photo => (
                  <div
                    key={photo.id}
                    onClick={() => setSelectedPhoto(photo)}
                    style={{
                      cursor: 'pointer',
                      borderRadius: 'var(--radius-md)',
                      overflow: 'hidden',
                      border: '1px solid var(--border-light)',
                      backgroundColor: 'var(--bg-secondary)'
                    }}
                  >
                    <AuthImage
                      src={photo.url}
                      alt={photo.caption || photo.originalFilename}
                      isEncrypted={photo.isEncrypted}
                      nonce={photo.nonce}
                      mimeType={photo.mimeType}
                      style={{
                        width: '100%',
                        height: entry.photos.length === 1 ? '320px' : '180px',
                        objectFit: 'cover',
                        display: 'block'
                      }}
                    />
                    {photo.caption && (
                      <p style={{
                        padding: '0.5rem 0.75rem',
                        fontSize: '0.825rem',
                        color: 'var(--text-muted)',
                        fontStyle: 'italic',
                        fontFamily: 'var(--font-serif)',
                        lineHeight: 1.3
                      }}>
                        {photo.caption}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Content text */}
            <div style={{
              fontSize: '1.15rem',
              lineHeight: '1.85',
              color: 'var(--text-primary)',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              fontFamily: 'var(--font-serif)'
            }}>
              {entry.content}
            </div>
          </div>
        </div>
      </div>

      <PhotoViewerModal
        isOpen={!!selectedPhoto}
        photo={selectedPhoto}
        onClose={() => setSelectedPhoto(null)}
      />
    </>
  );
}
