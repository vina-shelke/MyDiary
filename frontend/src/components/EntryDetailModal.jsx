import React, { useState, useEffect } from 'react';
import {
  formatEntryDate,
  formatDayOfWeek,
  isEntrySealed,
  formatRelativeCountdown
} from '../utils/date';
import { useTheme } from '../contexts/ThemeContext';
import { parseEntryMetadata, getStickerById } from '../utils/entryMetadata';
import { AuthImage } from './AuthImage';
import { AudioPlayer } from './AudioPlayer';
import { PhotoViewerModal } from './PhotoViewerModal';
import { RichDiaryContent } from './RichDiaryContent';
import { ShareCardModal } from './ShareCardModal';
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
  IconUnlock,
  IconWaxSeal,
  IconShare,
  IconLink
} from './Icons';

const MOOD_COLORS = {
  happy: '#F59E0B',
  calm: '#06B6D4',
  grateful: '#EC4899',
  sad: '#6366F1',
  anxious: '#8B5CF6',
  hopeful: '#10B981'
};

export function EntryDetailModal({
  isOpen,
  entry,
  allEntries = [],
  onSelectEntry,
  onToggleChecklistLine,
  onClose,
  onEdit,
  onDelete,
  onToggleFavorite
}) {
  const { pageStyle } = useTheme();
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [isShareCardOpen, setIsShareCardOpen] = useState(false);

  useEffect(() => {
    if (!isOpen || !entry) return;
    const onKey = (e) => {
      if (e.key === 'Escape' && !selectedPhoto && !isShareCardOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, entry, selectedPhoto, isShareCardOpen, onClose]);

  if (!isOpen || !entry) return null;

  const allAttachments = entry.photos || [];
  const audioAttachments = allAttachments.filter(a => a.attachmentType === 'audio');
  const photoAttachments = allAttachments.filter(a => !a.attachmentType || a.attachmentType === 'photo');
  const drawingAttachments = allAttachments.filter(a => a.attachmentType === 'drawing');
  const diagramAttachments = allAttachments.filter(a => a.attachmentType === 'diagram');
  const sealed = isEntrySealed(entry);

  const {
    waxSeal: effectiveWaxSeal,
    subMoods,
    stickers,
    linkedEntryIds,
    isHidden,
    cleanContent
  } = parseEntryMetadata(entry);

  const connectedEntries = linkedEntryIds
    .map(id => allEntries.find(e => String(e.id) === String(id)))
    .filter(Boolean);

  return (
    <>
      <div className="modal-overlay modal-overlay-top" onClick={onClose}>
        <div
          className={`modal-content notebook-page paper-${pageStyle}`}
          role="dialog"
          aria-modal="true"
          aria-label={entry.title || 'Diary entry details'}
          style={{
            maxWidth: '820px',
            width: '96vw',
            maxHeight: '92dvh',
            display: 'flex',
            flexDirection: 'column',
            padding: 'clamp(1rem, 3vw, 2.25rem)',
            position: 'relative',
            backgroundColor: 'var(--paper)',
            color: 'var(--ink)'
          }}
          onClick={e => e.stopPropagation()}
        >
          {/* Top Actions Bar */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.65rem',
            marginBottom: '1.25rem',
            borderBottom: '1px solid var(--border-light)',
            paddingBottom: '0.85rem'
          }}>
            <div>
              <span style={{
                fontSize: 'clamp(1.05rem, 3.5vw, 1.25rem)',
                color: 'var(--accent-color)',
                fontWeight: 600,
                letterSpacing: '-0.01em',
                lineHeight: 1.2
              }}>
                {formatDayOfWeek(entry.entryDate)}, {formatEntryDate(entry.entryDate)}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              {effectiveWaxSeal && (
                <div
                  className={`wax-seal wax-seal-${effectiveWaxSeal} wax-seal-sm`}
                  title={`Artisanal Wax Seal (${effectiveWaxSeal})`}
                  style={{ marginRight: '0.25rem', transform: 'rotate(-4deg)' }}
                >
                  <IconWaxSeal size={15} />
                </div>
              )}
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
              {!sealed && (
                <button
                  type="button"
                  onClick={() => setIsShareCardOpen(true)}
                  className="btn-ghost"
                  title="Create Aesthetic Share Card (PNG)"
                  style={{ borderRadius: 'var(--radius-pill)', padding: '0.4rem 0.7rem', gap: '0.35rem' }}
                >
                  <IconShare size={15} />
                  <span className="hide-mobile show-sm" style={{ fontSize: '0.84rem' }}>Card</span>
                </button>
              )}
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
            {sealed ? (
              <div style={{
                margin: '2rem 0',
                padding: '3rem 2rem',
                textAlign: 'center',
                backgroundColor: 'var(--bg-secondary)',
                borderRadius: 'var(--radius-lg)',
                border: '1.5px dashed var(--border-subtle)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <div className="wax-seal" style={{ width: '72px', height: '72px', marginBottom: '1.5rem' }}>
                  <IconWaxSeal size={36} />
                </div>
                <span style={{
                  fontSize: '0.825rem',
                  fontWeight: 700,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  color: '#991B1B',
                  marginBottom: '0.5rem'
                }}>
                  Digital Time Capsule
                </span>
                <h2 style={{
                  fontFamily: 'var(--font-hand)',
                  fontSize: '2.25rem',
                  fontWeight: 600,
                  color: 'var(--ink)',
                  margin: '0 0 0.5rem 0'
                }}>
                  {entry.title || 'Sealed Memory'}
                </h2>
                <p style={{
                  fontSize: '1.1rem',
                  fontWeight: 600,
                  color: '#991B1B',
                  marginBottom: '1rem',
                  fontFamily: 'var(--font-serif)'
                }}>
                  {formatRelativeCountdown(entry.sealedUntil)}
                </p>
                <p style={{
                  maxWidth: '460px',
                  fontSize: '0.925rem',
                  color: 'var(--text-muted)',
                  lineHeight: 1.6,
                  marginBottom: '1rem',
                  fontStyle: 'italic'
                }}>
                  This memory was lovingly sealed into a digital time capsule until {formatEntryDate(entry.sealedUntil)}. It will quietly reveal its stories and thoughts when that day arrives.
                </p>
              </div>
            ) : (
              <>
                {effectiveWaxSeal && (
                  <div className="unsealed-letter-banner">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                      <div className={`wax-seal-realistic wax-seal-${effectiveWaxSeal}`} style={{ width: '38px', height: '38px', flexShrink: 0 }}>
                        <IconWaxSeal size={17} />
                      </div>
                      <div>
                        <div style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-serif)' }}>
                          Unsealed Letter
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                          Stamped with {effectiveWaxSeal} wax · {formatEntryDate(entry.entryDate)}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {entry.isEncrypted && (
                  <div style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    color: entry.isDecrypted ? 'var(--accent-primary)' : 'var(--text-muted)',
                    backgroundColor: 'var(--accent-tint)',
                    padding: '0.25rem 0.6rem',
                    borderRadius: 'var(--radius-pill)',
                    marginBottom: '1rem'
                  }}>
                    {entry.isDecrypted ? <IconUnlock size={13} /> : <IconLock size={13} />}
                    <span>{entry.isDecrypted ? 'End-to-End Encrypted' : 'Locked'}</span>
                  </div>
                )}

                <h1 style={{
                  fontFamily: 'var(--font-hand)',
                  fontSize: 'clamp(1.65rem, 5vw, 2.35rem)',
                  fontWeight: 600,
                  marginBottom: '1rem',
                  lineHeight: 1.25,
                  color: 'var(--ink)'
                }}>
                  {entry.title || 'A page without a name'}
                </h1>

            {/* Mood, Sub-Feelings, Stickers & Tags */}
            {(entry.mood || subMoods.length > 0 || stickers.length > 0 || isHidden || (entry.tags && entry.tags.length > 0)) && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1.5rem', alignItems: 'center' }}>
                {entry.mood && (
                  <span className="badge-mood" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                    <span style={{
                      width: '7px',
                      height: '7px',
                      borderRadius: '50%',
                      backgroundColor: MOOD_COLORS[entry.mood] || 'var(--accent-primary)',
                      display: 'inline-block'
                    }} />
                    <span style={{ textTransform: 'capitalize' }}>{entry.mood}</span>
                  </span>
                )}
                {subMoods.map(sm => (
                  <span key={sm} className="badge-mood" style={{ opacity: 0.9 }}>
                    {sm}
                  </span>
                ))}
                {stickers.map(id => {
                  const st = getStickerById(id);
                  return st ? (
                    <span key={id} className="badge-tag" title={st.label} style={{ fontSize: '0.84rem' }}>
                      {st.emoji} {st.label}
                    </span>
                  ) : null;
                })}
                {effectiveWaxSeal && (
                  <span className="badge-tag" style={{ borderColor: 'color-mix(in srgb, var(--accent-primary) 45%, transparent)', color: 'var(--accent-primary)' }}>
                    Wax-Sealed Letter
                  </span>
                )}
                {isHidden && (
                  <span className="badge-tag" style={{ borderColor: 'var(--accent-primary)', color: 'var(--accent-primary)' }}>
                    Hidden from Timeline
                  </span>
                )}
                {entry.tags && entry.tags.map(tag => (
                  <span key={typeof tag === 'string' ? tag : tag.name} className="badge-tag">
                    #{typeof tag === 'string' ? tag : tag.name}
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

            {/* Written Thoughts Body (Rich Markdown & Interactive Checklists) */}
            {cleanContent && (
              <div style={{ marginBottom: '2rem' }}>
                <RichDiaryContent
                  content={cleanContent}
                  onToggleChecklistLine={
                    onToggleChecklistLine
                      ? (lineIdx) => onToggleChecklistLine(entry, lineIdx)
                      : undefined
                  }
                />
              </div>
            )}

            {/* Connected / Linked Memories */}
            {connectedEntries.length > 0 && (
              <div style={{
                marginBottom: '1.75rem',
                padding: '0.9rem 1.1rem',
                backgroundColor: 'var(--bg-secondary)',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-light)'
              }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.55rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <IconLink size={14} />
                  <span>Connected Memories ({connectedEntries.length})</span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  {connectedEntries.map(ce => (
                    <button
                      key={ce.id}
                      type="button"
                      onClick={() => onSelectEntry && onSelectEntry(ce)}
                      className="btn-secondary"
                      style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}
                    >
                      <span>{formatEntryDate(ce.entryDate)}</span>
                      <span>&middot;</span>
                      <strong>{ce.title || 'Untitled'}</strong>
                    </button>
                  ))}
                </div>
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
                  gridTemplateColumns: photoAttachments.length === 1 ? '1fr' : 'repeat(auto-fill, minmax(130px, 1fr))',
                  gap: 'clamp(0.75rem, 2vw, 1rem)'
                }}>
                  {photoAttachments.map(photo => (
                    <div
                      key={photo.id}
                      className="polaroid-frame"
                      onClick={() => setSelectedPhoto(photo)}
                      style={{
                        cursor: 'pointer',
                        maxWidth: photoAttachments.length === 1 ? '360px' : '100%',
                        margin: photoAttachments.length === 1 ? '0 auto' : '0'
                      }}
                      title="Click to view full photo"
                    >
                      <AuthImage
                        src={photo.url}
                        alt={photo.caption || photo.originalFilename}
                        isEncrypted={photo.isEncrypted}
                        nonce={photo.nonce}
                        mimeType={photo.mimeType}
                        encryptedMetadata={photo.encryptedMetadata}
                        style={{
                          width: '100%',
                          height: photoAttachments.length === 1 ? '300px' : '180px',
                          objectFit: 'cover',
                          display: 'block',
                          borderRadius: '2px'
                        }}
                      />
                      <p style={{
                        marginTop: '10px',
                        fontSize: '0.875rem',
                        color: '#2A2523',
                        fontStyle: 'italic',
                        fontFamily: 'var(--font-hand)',
                        textAlign: 'center',
                        lineHeight: 1.3
                      }}>
                        {photo.caption || formatEntryDate(entry.entryDate)}
                      </p>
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
                  gridTemplateColumns: drawingAttachments.length === 1 ? '1fr' : 'repeat(auto-fill, minmax(min(100%, 240px), 1fr))',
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
                        encryptedMetadata={draw.encryptedMetadata}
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
                  gridTemplateColumns: diagramAttachments.length === 1 ? '1fr' : 'repeat(auto-fill, minmax(min(100%, 240px), 1fr))',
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
                        encryptedMetadata={diag.encryptedMetadata}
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
              </>
            )}
          </div>
        </div>
      </div>

      <PhotoViewerModal
        isOpen={!!selectedPhoto}
        photo={selectedPhoto}
        onClose={() => setSelectedPhoto(null)}
      />

      <ShareCardModal
        isOpen={isShareCardOpen}
        entry={entry}
        onClose={() => setIsShareCardOpen(false)}
      />
    </>
  );
}
