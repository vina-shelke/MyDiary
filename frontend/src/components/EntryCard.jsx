import React from 'react';
import {
  formatEntryDate,
  formatDayOfWeek,
  formatDayNumber,
  formatMonthShort,
  isEntrySealed,
  formatRelativeCountdown
} from '../utils/date';
import { useTheme } from '../contexts/ThemeContext';
import { parseEntryMetadata, getStickerById } from '../utils/entryMetadata';
import { markdownToPlainPreview } from '../utils/markdown';
import { AuthImage } from './AuthImage';
import {
  IconStar,
  IconLock,
  IconUnlock,
  IconMicrophone,
  IconPencil,
  IconDiagram,
  IconPhoto,
  IconWaxSeal
} from './Icons';

const MOOD_EMOJIS = {
  happy: '☀️',
  calm: '🌊',
  grateful: '🌸',
  sad: '🌧️',
  anxious: '🍃',
  hopeful: '✨'
};

const BUILTIN_MOODS = new Set(Object.keys(MOOD_EMOJIS));

export function EntryCard({ entry, onSelect, onToggleFavorite }) {
  const { effectiveThemeId, decorationsEnabled } = useTheme();

  const isScrapbook = effectiveThemeId === 'scrapbook-memories' && decorationsEnabled;
  const sealed = isEntrySealed(entry);
  const moodColor = entry.mood && BUILTIN_MOODS.has(entry.mood) ? `var(--mood-${entry.mood})` : 'var(--accent-primary)';
  const moodEmoji = entry.mood ? (MOOD_EMOJIS[entry.mood] || '•') : null;

  const {
    waxSeal: effectiveWaxSeal,
    subMoods,
    stickers,
    isHidden,
    cleanContent
  } = parseEntryMetadata(entry);
  const isEnvelope = Boolean(effectiveWaxSeal || sealed);
  const previewText = markdownToPlainPreview(cleanContent);

  return (
    <div style={{
      position: 'relative',
      display: 'flex',
      alignItems: 'stretch',
      gap: 'clamp(0.5rem, 2vw, 1.25rem)',
      marginBottom: '1.25rem'
    }}>
      {/* Vertical Timeline Dot (Hidden on small mobile to maximize journal reading space) */}
      <div
        className="hide-on-mobile"
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          width: '28px',
          flexShrink: 0,
          zIndex: 1
        }}
      >
        <div
          title={entry.mood ? `Mood: ${entry.mood}` : 'Diary entry'}
          style={{
            width: '14px',
            height: '14px',
            borderRadius: '50%',
            backgroundColor: moodColor,
            border: '3px solid var(--paper)',
            boxShadow: `0 0 0 2px ${moodColor}`,
            marginTop: '1.4rem',
            transition: 'transform var(--transition-fast)'
          }}
        />
      </div>

      {/* Keepsake Notebook Page Card or Realistic Wax-Sealed Vintage Envelope */}
      <article
        onClick={() => onSelect(entry)}
        className={`notebook-page${isEnvelope ? ' wax-sealed-envelope' : ''}`}
        style={{
          flex: 1,
          padding: isEnvelope ? 0 : 'clamp(0.95rem, 2.5vw, 1.35rem)',
          cursor: 'pointer',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          overflow: 'hidden'
        }}
        onMouseEnter={isEnvelope ? undefined : (e => {
          e.currentTarget.style.transform = 'translateY(-2px)';
          e.currentTarget.style.boxShadow = '0 8px 24px rgba(0, 0, 0, 0.08), 0 2px 6px rgba(0, 0, 0, 0.04)';
          e.currentTarget.style.borderColor = 'var(--border-subtle)';
        })}
        onMouseLeave={isEnvelope ? undefined : (e => {
          e.currentTarget.style.transform = 'translateY(0)';
          e.currentTarget.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.04), 0 4px 16px rgba(0, 0, 0, 0.05)';
          e.currentTarget.style.borderColor = 'var(--border-light)';
        })}
      >
        {isEnvelope ? (
          <>
            {/* Classic Folded Stationery Envelope Geometry (Side, Bottom & Deep Top Flap) */}
            <svg
              className="envelope-geometry-svg"
              viewBox="0 0 600 260"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {/* Left & Right Side Flaps */}
              <polygon
                points="0,0 286,126 0,260"
                style={{
                  fill: 'color-mix(in srgb, var(--paper) 90%, #CEBA9B 10%)',
                  stroke: 'rgba(134, 96, 62, 0.22)',
                  strokeWidth: 1
                }}
              />
              <polygon
                points="600,0 314,126 600,260"
                style={{
                  fill: 'color-mix(in srgb, var(--paper) 88%, #C6B190 12%)',
                  stroke: 'rgba(134, 96, 62, 0.22)',
                  strokeWidth: 1
                }}
              />

              {/* Bottom Upward Trapezoid Flap */}
              <path
                d="M 0,260 L 278,124 Q 300,116 322,124 L 600,260 Z"
                style={{
                  fill: 'color-mix(in srgb, var(--paper) 95%, #DFCFAF 5%)',
                  stroke: 'rgba(134, 96, 62, 0.24)',
                  strokeWidth: 1.1
                }}
              />

              {/* Deep Overlapping Top Triangular Flap */}
              <g className="envelope-top-flap-group">
                <path
                  d="M 0,0 L 600,0 L 315,134 Q 300,143 285,134 Z"
                  style={{
                    fill: 'color-mix(in srgb, var(--paper) 97%, #EAE0CA 3%)',
                    stroke: 'rgba(134, 96, 62, 0.3)',
                    strokeWidth: 1.15
                  }}
                />
                <path
                  className="envelope-flap-sheen"
                  d="M 4,1.5 L 287,132 Q 300,140 313,132 L 596,1.5"
                  fill="none"
                  strokeWidth="1"
                />
              </g>
            </svg>

            {/* Discreet Corner Status & Memory Box Star */}
            <div className="envelope-corner-controls">
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', pointerEvents: 'auto' }}>
                {isHidden && (
                  <span style={{
                    fontSize: '0.62rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    padding: '0.1rem 0.38rem',
                    borderRadius: 'var(--radius-xs)',
                    backgroundColor: 'color-mix(in srgb, var(--bg-secondary) 85%, transparent)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-muted)'
                  }}>
                    Hidden
                  </span>
                )}
                {entry.isEncrypted && (
                  <span
                    title={entry.isDecrypted ? 'End-to-End Encrypted (Decrypted)' : 'End-to-End Encrypted (Locked)'}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      color: entry.isDecrypted ? '#16a34a' : '#d97706'
                    }}
                  >
                    {entry.isDecrypted ? <IconUnlock size={13} /> : <IconLock size={13} />}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleFavorite(entry.id);
                }}
                className="btn-ghost"
                title={entry.isFavorite ? 'Remove from Memory Box' : 'Save to Memory Box'}
                style={{
                  pointerEvents: 'auto',
                  padding: '0.28rem',
                  borderRadius: 'var(--radius-pill)',
                  color: entry.isFavorite ? 'var(--accent-primary)' : 'var(--text-faint)',
                  transition: 'transform var(--transition-fast)'
                }}
              >
                <IconStar size={16} filled={entry.isFavorite} />
              </button>
            </div>

            {/* Center Sculpted Molten Wax Seal on Flap Tip */}
            <div className="envelope-center-wax" aria-hidden="true">
              <div
                className={`wax-seal-realistic wax-seal-${effectiveWaxSeal || 'ruby'}`}
                title={sealed ? 'Time Capsule Wax Seal' : `Wax Seal (${effectiveWaxSeal})`}
              >
                <IconWaxSeal size={24} />
              </div>
            </div>

            {/* Short, Clean Envelope Caption */}
            <div className="envelope-lower-caption">
              <h3
                className="envelope-ruled-title"
                style={{
                  color: entry.title ? 'var(--text-primary)' : 'var(--text-muted)',
                  fontStyle: entry.title ? 'normal' : 'italic'
                }}
              >
                {entry.title || 'A sealed letter'}
              </h3>

              <div className="envelope-short-meta">
                {sealed ? (
                  <span style={{ color: '#B91C1C', fontWeight: 600 }}>
                    Opens {formatEntryDate(entry.sealedUntil)} · {formatRelativeCountdown(entry.sealedUntil)}
                  </span>
                ) : (
                  <span>
                    {formatDayNumber(entry.entryDate)} {formatMonthShort(entry.entryDate)} · Tap to open
                  </span>
                )}
              </div>
            </div>

            {/* Quiet Bottom Pills (Mood, Stickers, Tags & Media Counts) */}
            {(entry.mood || subMoods.length > 0 || stickers.length > 0 || (entry.tags && entry.tags.length > 0) || (entry.photos && entry.photos.length > 0)) && (
              <div className="envelope-footer-bar">
                {entry.mood && (
                  <span
                    className="badge-mood"
                    style={{
                      backgroundColor: 'color-mix(in srgb, var(--bg-secondary) 75%, transparent)',
                      borderColor: 'rgba(134, 96, 62, 0.24)',
                      color: moodColor,
                      fontWeight: 600
                    }}
                  >
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: moodColor }} />
                    {entry.mood}
                  </span>
                )}
                {subMoods.slice(0, 2).map(sm => (
                  <span key={sm} className="badge-mood" style={{ fontSize: '0.72rem', opacity: 0.85 }}>
                    {sm}
                  </span>
                ))}
                {stickers.length > 0 && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.15rem', fontSize: '0.85rem' }}>
                    {stickers.slice(0, 3).map(id => {
                      const st = getStickerById(id);
                      return st ? <span key={id} title={st.label}>{st.emoji}</span> : null;
                    })}
                  </span>
                )}
                {entry.tags && entry.tags.map(tag => (
                  <span key={typeof tag === 'string' ? tag : tag.name} className="badge-tag">
                    #{typeof tag === 'string' ? tag : tag.name}
                  </span>
                ))}
                {entry.photos && entry.photos.length > 0 && (
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    {entry.photos.some(p => p.attachmentType === 'audio') && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', padding: '0.1rem 0.36rem', borderRadius: 'var(--radius-xs)', backgroundColor: 'color-mix(in srgb, var(--bg-secondary) 75%, transparent)', border: '1px solid rgba(134, 96, 62, 0.2)' }} title="Audio recordings">
                        <IconMicrophone size={11} />
                        {entry.photos.filter(p => p.attachmentType === 'audio').length}
                      </span>
                    )}
                    {entry.photos.some(p => p.attachmentType === 'drawing') && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', padding: '0.1rem 0.36rem', borderRadius: 'var(--radius-xs)', backgroundColor: 'color-mix(in srgb, var(--bg-secondary) 75%, transparent)', border: '1px solid rgba(134, 96, 62, 0.2)' }} title="Drawings">
                        <IconPencil size={11} />
                        {entry.photos.filter(p => p.attachmentType === 'drawing').length}
                      </span>
                    )}
                    {entry.photos.some(p => p.attachmentType === 'diagram') && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', padding: '0.1rem 0.36rem', borderRadius: 'var(--radius-xs)', backgroundColor: 'color-mix(in srgb, var(--bg-secondary) 75%, transparent)', border: '1px solid rgba(134, 96, 62, 0.2)' }} title="Diagrams">
                        <IconDiagram size={11} />
                        {entry.photos.filter(p => p.attachmentType === 'diagram').length}
                      </span>
                    )}
                    {entry.photos.some(p => !p.attachmentType || p.attachmentType === 'photo') && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', padding: '0.1rem 0.36rem', borderRadius: 'var(--radius-xs)', backgroundColor: 'color-mix(in srgb, var(--bg-secondary) 75%, transparent)', border: '1px solid rgba(134, 96, 62, 0.2)' }} title="Photos">
                        <IconPhoto size={11} />
                        {entry.photos.filter(p => !p.attachmentType || p.attachmentType === 'photo').length}
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          <>
            {isScrapbook && <div className="washi-tape-strip" />}

            {/* Card Body: Left Date Badge + Right Entry Content */}
            <div style={{ display: 'flex', gap: 'clamp(0.75rem, 2vw, 1.15rem)', alignItems: 'flex-start' }}>
          {/* Large Date Badge */}
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            minWidth: 'clamp(46px, 12vw, 54px)',
            padding: '0.45rem 0.3rem',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--bg-secondary)',
            border: '1px solid var(--border-light)',
            flexShrink: 0,
            textAlign: 'center'
          }}>
            <span style={{
              fontSize: 'clamp(1.4rem, 4vw, 1.75rem)',
              fontWeight: 700,
              lineHeight: 1,
              color: 'var(--text-primary)',
              fontFamily: 'var(--font-sans)'
            }}>
              {formatDayNumber(entry.entryDate) || '—'}
            </span>
            <span style={{
              fontSize: '0.7rem',
              fontWeight: 700,
              letterSpacing: '0.08em',
              color: 'var(--text-muted)',
              marginTop: '0.2rem',
              textTransform: 'uppercase'
            }}>
              {formatMonthShort(entry.entryDate)}
            </span>
          </div>

          {/* Main Content Area */}
          <div style={{ flex: 1, minWidth: 0 }}>
            {/* Top Row: Mood Badge, Day of Week, Lock & Star */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '0.35rem'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                <span
                  className="show-on-mobile"
                  style={{
                    display: 'none',
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    backgroundColor: moodColor,
                    flexShrink: 0
                  }}
                  title={`Mood: ${entry.mood || 'normal'}`}
                />
                <span style={{
                  fontSize: '0.8rem',
                  fontWeight: 500,
                  color: 'var(--text-muted)'
                }}>
                  {formatDayOfWeek(entry.entryDate)}
                </span>

                {moodEmoji && (
                  <span style={{ fontSize: '0.9rem', lineHeight: 1 }} title={`Mood: ${entry.mood}`}>
                    {moodEmoji}
                  </span>
                )}

                {stickers.length > 0 && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.15rem', fontSize: '0.88rem' }} title="Margin stamps">
                    {stickers.slice(0, 3).map(id => {
                      const st = getStickerById(id);
                      return st ? <span key={id} title={st.label}>{st.emoji}</span> : null;
                    })}
                  </span>
                )}

                {isHidden && (
                  <span style={{
                    fontSize: '0.66rem',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                    padding: '0.08rem 0.38rem',
                    borderRadius: 'var(--radius-xs)',
                    backgroundColor: 'var(--bg-secondary)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-muted)'
                  }}>
                    Hidden
                  </span>
                )}

                {entry.isEncrypted && (
                  <span
                    title={entry.isDecrypted ? "End-to-End Encrypted (Decrypted)" : "End-to-End Encrypted (Locked)"}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      color: entry.isDecrypted ? '#16a34a' : '#d97706',
                      marginLeft: '0.2rem'
                    }}
                  >
                    {entry.isDecrypted ? <IconUnlock size={13} /> : <IconLock size={13} />}
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                {effectiveWaxSeal && !isEnvelope && (
                  <div
                    className={`wax-seal wax-seal-${effectiveWaxSeal} wax-seal-sm`}
                    title={`Artisanal Wax Seal (${effectiveWaxSeal})`}
                    style={{ transform: 'rotate(-5deg)', boxShadow: '0 2px 8px rgba(0,0,0,0.2)' }}
                  >
                    <IconWaxSeal size={15} />
                  </div>
                )}
                {isEnvelope && (
                  <span className="envelope-postmark">
                    {sealed ? 'Time Capsule' : 'Sealed Letter'}
                  </span>
                )}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleFavorite(entry.id);
                  }}
                  className="btn-ghost"
                  title={entry.isFavorite ? "Remove from Memory Box" : "Save to Memory Box"}
                  style={{
                    padding: '0.25rem',
                    borderRadius: 'var(--radius-pill)',
                    color: entry.isFavorite ? 'var(--accent-primary)' : 'var(--text-faint)',
                    transition: 'transform var(--transition-fast)'
                  }}
                >
                  <IconStar size={17} filled={entry.isFavorite} />
                </button>
              </div>
            </div>

            {/* Entry Title: Handwritten font with gentle prompt fallback */}
            <div style={{ marginBottom: '0.35rem' }}>
              <h3
                className="handwritten-title"
                style={{
                  fontSize: 'clamp(1.2rem, 3.5vw, 1.45rem)',
                  lineHeight: 1.25,
                  margin: 0,
                  color: entry.title ? 'var(--text-primary)' : 'var(--text-muted)',
                  fontStyle: entry.title ? 'normal' : 'italic'
                }}
              >
                {entry.title || "A page without a name"}
              </h3>
            </div>

            {/* Content Preview or Folded Wax-Sealed Envelope */}
            {sealed ? (
              <div className="envelope-letter-note" style={{ borderColor: 'rgba(220, 38, 38, 0.3)', backgroundColor: 'rgba(220, 38, 38, 0.05)' }}>
                <div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                    Time Capsule · {formatRelativeCountdown(entry.sealedUntil)}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                    Sealed until {formatEntryDate(entry.sealedUntil)}. Content is kept secret.
                  </div>
                </div>
              </div>
            ) : isEnvelope ? (
              <div className="envelope-letter-note">
                <div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-serif)' }}>
                    Folded in a wax-sealed envelope
                  </div>
                  <div style={{ fontSize: '0.77rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                    Tap envelope to open and read this memory
                  </div>
                </div>
                <span style={{
                  fontSize: '0.74rem',
                  fontWeight: 600,
                  color: 'var(--accent-primary)',
                  padding: '0.22rem 0.6rem',
                  borderRadius: 'var(--radius-pill)',
                  backgroundColor: 'var(--accent-tint)'
                }}>
                  Open Letter
                </span>
              </div>
            ) : (
              <p style={{
                fontSize: '0.94rem',
                lineHeight: 1.6,
                color: 'var(--text-secondary)',
                marginBottom: '0.65rem',
                fontFamily: 'var(--font-serif)',
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}>
                {previewText || 'A quiet, unwritten reflection...'}
              </p>
            )}

            {/* Polaroid Photo Thumbnails (only shown on unsealed open cards, tucked inside closed envelopes) */}
            {!isEnvelope && !sealed && entry.photos && entry.photos.length > 0 && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.65rem',
                margin: '0.5rem 0 0.75rem 0',
                overflowX: 'auto',
                padding: '4px 2px'
              }}>
                {entry.photos.slice(0, 3).map((photo, pIdx) => (
                  <div
                    key={photo.id}
                    className="polaroid-frame"
                    style={{
                      padding: '5px 5px 14px 5px',
                      transform: pIdx % 2 === 0 ? 'rotate(-1.2deg)' : 'rotate(1.5deg)'
                    }}
                  >
                    <AuthImage
                      src={photo.url}
                      alt={photo.caption || "Keepsake photo"}
                      isEncrypted={photo.isEncrypted}
                      nonce={photo.nonce}
                      mimeType={photo.mimeType}
                      encryptedMetadata={photo.encryptedMetadata}
                      style={{
                        width: '56px',
                        height: '56px',
                        objectFit: 'cover',
                        display: 'block',
                        borderRadius: '1px'
                      }}
                    />
                  </div>
                ))}
                {entry.photos.length > 3 && (
                  <span style={{
                    fontSize: '0.75rem',
                    color: 'var(--text-muted)',
                    fontFamily: 'var(--font-hand)',
                    fontWeight: 600
                  }}>
                    +{entry.photos.length - 3} more
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer: Mood Tag, Tags & Attachment Counts */}
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '0.4rem',
          paddingTop: '0.65rem',
          borderTop: '1px solid var(--border-light)',
          marginTop: '0.4rem'
        }}>
          {entry.mood && (
            <span
              className="badge-mood"
              style={{
                backgroundColor: 'var(--bg-secondary)',
                borderColor: 'var(--border-light)',
                color: moodColor,
                fontWeight: 600
              }}
            >
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: moodColor }} />
              {entry.mood}
            </span>
          )}

          {subMoods.slice(0, 2).map(sm => (
            <span key={sm} className="badge-mood" style={{ fontSize: '0.72rem', opacity: 0.85 }}>
              {sm}
            </span>
          ))}

          {entry.tags && entry.tags.map(tag => (
            <span key={typeof tag === 'string' ? tag : tag.name} className="badge-tag">
              #{typeof tag === 'string' ? tag : tag.name}
            </span>
          ))}

          {/* Media Counts */}
          {entry.photos && entry.photos.length > 0 && (
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              fontSize: '0.72rem',
              color: 'var(--text-muted)',
              marginLeft: 'auto'
            }}>
              {entry.photos.some(p => p.attachmentType === 'audio') && (
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.2rem',
                  padding: '0.12rem 0.4rem',
                  borderRadius: 'var(--radius-xs)',
                  backgroundColor: 'var(--bg-secondary)',
                  border: '1px solid var(--border-light)'
                }} title="Audio recordings">
                  <IconMicrophone size={11} />
                  {entry.photos.filter(p => p.attachmentType === 'audio').length}
                </span>
              )}
              {entry.photos.some(p => p.attachmentType === 'drawing') && (
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.2rem',
                  padding: '0.12rem 0.4rem',
                  borderRadius: 'var(--radius-xs)',
                  backgroundColor: 'var(--bg-secondary)',
                  border: '1px solid var(--border-light)'
                }} title="Drawings">
                  <IconPencil size={11} />
                  {entry.photos.filter(p => p.attachmentType === 'drawing').length}
                </span>
              )}
              {entry.photos.some(p => p.attachmentType === 'diagram') && (
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.2rem',
                  padding: '0.12rem 0.4rem',
                  borderRadius: 'var(--radius-xs)',
                  backgroundColor: 'var(--bg-secondary)',
                  border: '1px solid var(--border-light)'
                }} title="Diagrams">
                  <IconDiagram size={11} />
                  {entry.photos.filter(p => p.attachmentType === 'diagram').length}
                </span>
              )}
              {entry.photos.some(p => !p.attachmentType || p.attachmentType === 'photo') && (
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.2rem',
                  padding: '0.12rem 0.4rem',
                  borderRadius: 'var(--radius-xs)',
                  backgroundColor: 'var(--bg-secondary)',
                  border: '1px solid var(--border-light)'
                }} title="Photos">
                  <IconPhoto size={11} />
                  {entry.photos.filter(p => !p.attachmentType || p.attachmentType === 'photo').length}
                </span>
              )}
            </div>
          )}
        </div>
          </>
        )}
      </article>
    </div>
  );
}
