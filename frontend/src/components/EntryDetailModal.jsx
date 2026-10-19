import React, { useState } from 'react';
import { formatEntryDate, formatDayOfWeek } from '../utils/date';
import { useTheme } from '../contexts/ThemeContext';
import { AuthImage } from './AuthImage';
import { AudioPlayer } from './AudioPlayer';
import { PhotoViewerModal } from './PhotoViewerModal';
import {
  IconClose,
  IconEdit,
  IconTrash,
  IconHeart,
  IconMicrophone,
  IconPhoto,
  IconPencil,
  IconDiagram,
  IconLock,
  IconUnlock
} from './Icons';

const MOOD_COLORS = {
  happy: '#F59E0B',
  calm: '#06B6D4',
  grateful: '#EC4899',
  sad: '#6366F1',
  anxious: '#8B5CF6',
  hopeful: '#10B981'
};

export function EntryDetailModal({ isOpen, entry, onClose, onEdit, onDelete, onToggleFavorite }) {
  const { pageStyle } = useTheme();
  const [selectedPhoto, setSelectedPhoto] = useState(null);

  if (!isOpen || !entry) return null;

  const allAttachments = entry.photos || [];
  const audioAttachments = allAttachments.filter(a => a.attachmentType === 'audio');
  const photoAttachments = allAttachments.filter(a => !a.attachmentType || a.attachmentType === 'photo');
  const drawingAttachments = allAttachments.filter(a => a.attachmentType === 'drawing');
  const diagramAttachments = allAttachments.filter(a => a.attachmentType === 'diagram');

  return (
    <>
      <div className="modal-overlay" onClick={onClose}>
        <div
          className={`modal-content paper-${pageStyle}`}
          style={{
            maxWidth: '820px',
            width: '95vw',
            maxHeight: '92vh',
            display: 'flex',
            flexDirection: 'column',
            padding: '2.5rem',
            position: 'relative'
          }}
          onClick={e => e.stopPropagation()}
        >
          {/* Top Actions Bar */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1.5rem',
            borderBottom: '1px solid var(--border-light)',
            paddingBottom: '1rem'
          }}>
            <div>
              <span style={{
                fontSize: '1.25rem',
                color: 'var(--accent-color)',
                fontWeight: 600,
                letterSpacing: '-0.01em',
                lineHeight: 1.2
              }}>
                {formatDayOfWeek(entry.entryDate)}, {formatEntryDate(entry.entryDate)}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <button
                type="button"
                onClick={() => onToggleFavorite(entry.id)}
                className="btn-ghost"
                title={entry.isFavorite ? "Remove from Memory Box" : "Save to Memory Box"}
                style={{
                  padding: '0.4rem 0.6rem',
                  borderRadius: 'var(--radius-pill)',
                  lineHeight: 1,
                  color: entry.isFavorite ? '#E11D48' : 'var(--text-muted)'
                }}
              >
                <IconHeart size={18} filled={entry.isFavorite} />
              </button>
              <button
                type="button"
                onClick={() => { onClose(); onEdit(entry); }}
                className="btn-ghost"
                title="Edit entry"
                style={{ borderRadius: 'var(--radius-pill)', padding: '0.4rem 0.75rem', gap: '0.35rem' }}
              >
                <IconEdit size={16} />
                <span className="hide-mobile show-sm" style={{ fontSize: '0.85rem' }}>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => onDelete(entry.id)}
                className="btn-ghost"
                title="Delete entry"
                style={{ color: '#E05252', borderRadius: 'var(--radius-pill)', padding: '0.4rem 0.75rem' }}
              >
                <IconTrash size={16} />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="btn-ghost"
                aria-label="Close reader"
                style={{ marginLeft: '0.4rem', borderRadius: 'var(--radius-pill)', padding: '0.35rem' }}
              >
                <IconClose size={20} />
              </button>
            </div>
          </div>

          {/* Reading Scrollable Body */}
          <div style={{ overflowY: 'auto', flex: 1, paddingRight: '0.5rem' }}>
            {entry.isEncrypted && (
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontSize: '0.75rem',
                fontWeight: 600,
                color: entry.isDecrypted ? 'var(--accent-color)' : 'var(--text-muted)',
                backgroundColor: 'var(--accent-subtle)',
                padding: '0.25rem 0.6rem',
                borderRadius: 'var(--radius-pill)',
                marginBottom: '1rem'
              }}>
                {entry.isDecrypted ? <IconUnlock size={13} /> : <IconLock size={13} />}
                <span>{entry.isDecrypted ? 'End-to-End Encrypted' : 'Locked'}</span>
              </div>
            )}

            {entry.title && (
              <h1 style={{
                fontSize: '2rem',
                marginBottom: '1rem',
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
                  <span className="badge-mood" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                    <span style={{
                      width: '7px',
                      height: '7px',
                      borderRadius: '50%',
                      backgroundColor: MOOD_COLORS[entry.mood] || 'var(--accent-color)',
                      display: 'inline-block'
                    }} />
                    <span style={{ textTransform: 'capitalize' }}>{entry.mood}</span>
                  </span>
                )}
                {entry.tags && entry.tags.map(tag => (
                  <span key={tag} className="badge-tag">
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            {/* Voice Audio Memories Section */}
            {audioAttachments.length > 0 && (
              <div style={{ marginBottom: '1.75rem' }}>
                <h3 style={{
                  fontSize: '0.95rem',
                  color: 'var(--text-secondary)',
                  marginBottom: '0.65rem',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem'
                }}>
                  <IconMicrophone size={15} />
                  <span>Voice Notes ({audioAttachments.length})</span>
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {audioAttachments.map(att => (
                    <AudioPlayer
                      key={att.id}
                      attachment={att}
                      caption={att.caption}
                      title={att.originalFilename && att.originalFilename !== 'encrypted.bin' ? att.originalFilename : 'Voice Memory'}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Written Thoughts Body */}
            {entry.content && (
              <div style={{
                fontSize: '1.05rem',
                lineHeight: '1.8',
                color: 'var(--text-primary)',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                fontFamily: 'var(--font-serif)',
                marginBottom: '2rem'
              }}>
                {entry.content}
              </div>
            )}

            {/* Photographs Section */}
            {photoAttachments.length > 0 && (
              <div style={{ marginBottom: '2rem' }}>
                <h3 style={{
                  fontSize: '0.95rem',
                  color: 'var(--text-secondary)',
                  marginBottom: '0.65rem',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem'
                }}>
                  <IconPhoto size={15} />
                  <span>Photographs ({photoAttachments.length})</span>
                </h3>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: photoAttachments.length === 1 ? '1fr' : 'repeat(auto-fill, minmax(220px, 1fr))',
                  gap: '1rem'
                }}>
                  {photoAttachments.map(photo => (
                    <div
                      key={photo.id}
                      onClick={() => setSelectedPhoto(photo)}
                      style={{
                        cursor: 'pointer',
                        borderRadius: 'var(--radius-md)',
                        overflow: 'hidden',
                        border: '1.5px solid var(--border-light)',
                        backgroundColor: 'var(--bg-secondary)',
                        transition: 'transform 0.15s ease',
                        boxShadow: 'var(--shadow-subtle)'
                      }}
                      title="Click to view and export"
                    >
                      <AuthImage
                        src={photo.url}
                        alt={photo.caption || photo.originalFilename}
                        isEncrypted={photo.isEncrypted}
                        nonce={photo.nonce}
                        mimeType={photo.mimeType}
                        style={{
                          width: '100%',
                          height: photoAttachments.length === 1 ? '320px' : '180px',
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
              </div>
            )}

            {/* Drawings & Sketches Section */}
            {drawingAttachments.length > 0 && (
              <div style={{ marginBottom: '2rem' }}>
                <h3 style={{
                  fontSize: '0.95rem',
                  color: 'var(--text-secondary)',
                  marginBottom: '0.65rem',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem'
                }}>
                  <IconPencil size={15} />
                  <span>Drawings & Sketches ({drawingAttachments.length})</span>
                </h3>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: drawingAttachments.length === 1 ? '1fr' : 'repeat(auto-fill, minmax(240px, 1fr))',
                  gap: '1rem'
                }}>
                  {drawingAttachments.map(draw => (
                    <div
                      key={draw.id}
                      onClick={() => setSelectedPhoto(draw)}
                      style={{
                        cursor: 'pointer',
                        borderRadius: 'var(--radius-md)',
                        overflow: 'hidden',
                        border: '1.5px solid var(--border-light)',
                        backgroundColor: '#FCFBF8',
                        boxShadow: 'var(--shadow-subtle)'
                      }}
                      title="Click to view artwork"
                    >
                      <AuthImage
                        src={draw.url}
                        alt={draw.caption || 'Drawing'}
                        isEncrypted={draw.isEncrypted}
                        nonce={draw.nonce}
                        mimeType={draw.mimeType || 'image/png'}
                        style={{
                          width: '100%',
                          height: drawingAttachments.length === 1 ? '300px' : '190px',
                          objectFit: 'contain',
                          display: 'block',
                          backgroundColor: '#FCFBF8'
                        }}
                      />
                      {draw.caption && (
                        <p style={{
                          padding: '0.5rem 0.75rem',
                          fontSize: '0.825rem',
                          color: 'var(--text-muted)',
                          fontStyle: 'italic',
                          fontFamily: 'var(--font-serif)'
                        }}>
                          {draw.caption}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Diagrams & Mind Maps Section */}
            {diagramAttachments.length > 0 && (
              <div style={{ marginBottom: '2rem' }}>
                <h3 style={{
                  fontSize: '0.95rem',
                  color: 'var(--text-secondary)',
                  marginBottom: '0.65rem',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem'
                }}>
                  <IconDiagram size={15} />
                  <span>Visual Diagrams ({diagramAttachments.length})</span>
                </h3>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: diagramAttachments.length === 1 ? '1fr' : 'repeat(auto-fill, minmax(240px, 1fr))',
                  gap: '1rem'
                }}>
                  {diagramAttachments.map(diag => (
                    <div
                      key={diag.id}
                      onClick={() => setSelectedPhoto(diag)}
                      style={{
                        cursor: 'pointer',
                        borderRadius: 'var(--radius-md)',
                        overflow: 'hidden',
                        border: '1px solid var(--border-light)',
                        backgroundColor: '#FCFBF8'
                      }}
                      title="Click to view diagram"
                    >
                      <AuthImage
                        src={diag.url}
                        alt={diag.caption || 'Diagram'}
                        isEncrypted={diag.isEncrypted}
                        nonce={diag.nonce}
                        mimeType={diag.mimeType || 'image/png'}
                        style={{
                          width: '100%',
                          height: diagramAttachments.length === 1 ? '300px' : '190px',
                          objectFit: 'contain',
                          display: 'block',
                          backgroundColor: '#FCFBF8'
                        }}
                      />
                      {diag.caption && (
                        <p style={{
                          padding: '0.5rem 0.75rem',
                          fontSize: '0.825rem',
                          color: 'var(--text-muted)',
                          fontStyle: 'italic',
                          fontFamily: 'var(--font-serif)'
                        }}>
                          {diag.caption}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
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
