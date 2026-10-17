import React from 'react';
import { formatEntryDate, formatDayOfWeek } from '../utils/date';
import { useTheme } from '../contexts/ThemeContext';
import { AuthImage } from './AuthImage';
import { IconStar, IconPhoto } from './Icons';

export function EntryCard({ entry, onSelect, onToggleFavorite }) {
  const { effectiveThemeId, decorationsEnabled } = useTheme();

  const contentSnippet = entry.content?.length > 180
    ? entry.content.substring(0, 180).trim() + '...'
    : entry.content;

  const isScrapbook = effectiveThemeId === 'scrapbook-memories' && decorationsEnabled;

  return (
    <article
      onClick={() => onSelect(entry)}
      style={{
        backgroundColor: 'var(--bg-card)',
        border: '1px solid var(--border-light)',
        borderRadius: 'var(--radius-lg)',
        padding: '1.75rem',
        boxShadow: 'var(--shadow-card)',
        cursor: 'pointer',
        transition: 'all var(--transition-normal)',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between'
      }}
      onMouseEnter={e => {
        e.currentTarget.style.transform = 'translateY(-2px)';
        e.currentTarget.style.borderColor = 'var(--border-subtle)';
        e.currentTarget.style.boxShadow = 'var(--shadow-elevated)';
      }}
      onMouseLeave={e => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.borderColor = 'var(--border-light)';
        e.currentTarget.style.boxShadow = 'var(--shadow-card)';
      }}
    >
      {isScrapbook && <div className="washi-tape-strip" />}
      {/* Header: Date & Favorite */}
      <div>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          marginBottom: '0.75rem'
        }}>
          <div>
            <span style={{
              fontSize: '0.75rem',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: 'var(--text-muted)'
            }}>
              {formatDayOfWeek(entry.entryDate)}
            </span>
            <div style={{
              fontFamily: 'var(--font-serif)',
              fontSize: '1.15rem',
              fontWeight: 600,
              color: 'var(--text-primary)'
            }}>
              {formatEntryDate(entry.entryDate)}
            </div>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(entry.id);
            }}
            className="btn-ghost"
            title={entry.isFavorite ? "Remove from favorites" : "Add to favorites"}
            style={{
              padding: '0.35rem',
              color: entry.isFavorite ? 'var(--accent-primary)' : 'var(--text-faint)'
            }}
          >
            <IconStar size={18} filled={entry.isFavorite} />
          </button>
        </div>

        {/* Title */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.65rem' }}>
          {entry.isEncrypted && (
            <span
              title={entry.isDecrypted ? "End-to-End Encrypted (Decrypted)" : "End-to-End Encrypted (Locked)"}
              style={{ fontSize: '1rem', flexShrink: 0 }}
            >
              {entry.isDecrypted ? '🔓' : '🔒'}
            </span>
          )}
          {entry.title ? (
            <h3 style={{
              fontSize: '1.45rem',
              lineHeight: 1.3,
              margin: 0,
              color: 'var(--text-primary)'
            }}>
              {entry.title}
            </h3>
          ) : (
            <h3 style={{
              fontSize: '1.25rem',
              fontStyle: 'italic',
              margin: 0,
              color: 'var(--text-muted)'
            }}>
              Untitled Entry
            </h3>
          )}
        </div>

        {/* Excerpt */}
        <p style={{
          fontSize: '0.95rem',
          lineHeight: '1.65',
          color: 'var(--text-secondary)',
          marginBottom: '1rem',
          fontFamily: 'var(--font-serif)',
          whiteSpace: 'pre-line'
        }}>
          {contentSnippet}
        </p>

        {/* Photo thumbnails strip */}
        {entry.photos && entry.photos.length > 0 && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            marginBottom: '1rem',
            overflowX: 'auto',
            paddingBottom: '0.25rem'
          }}>
            {entry.photos.slice(0, 4).map(photo => (
              <div key={photo.id} className={isScrapbook ? 'polaroid-frame' : ''} style={{ flexShrink: 0 }}>
                <AuthImage
                  src={photo.url}
                  alt={photo.caption || "Thumbnail"}
                  isEncrypted={photo.isEncrypted}
                  nonce={photo.nonce}
                  mimeType={photo.mimeType}
                  style={{
                    width: '64px',
                    height: '64px',
                    objectFit: 'cover',
                    borderRadius: 'var(--radius-sm)',
                    border: isScrapbook ? 'none' : '1px solid var(--border-light)',
                    display: 'block'
                  }}
                />
              </div>
            ))}
            {entry.photos.length > 4 && (
              <span style={{
                fontSize: '0.75rem',
                color: 'var(--text-muted)',
                padding: '0.25rem 0.5rem',
                backgroundColor: 'var(--bg-secondary)',
                borderRadius: 'var(--radius-sm)'
              }}>
                +{entry.photos.length - 4} more
              </span>
            )}
          </div>
        )}
      </div>

      {/* Footer: Mood & Tags */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: '0.4rem',
        paddingTop: '0.75rem',
        borderTop: '1px solid var(--border-light)'
      }}>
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
        {entry.photos && entry.photos.length > 0 && (
          <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.25rem',
            fontSize: '0.75rem',
            color: 'var(--text-muted)',
            marginLeft: 'auto'
          }}>
            <IconPhoto size={14} /> {entry.photos.length}
          </span>
        )}
      </div>
    </article>
  );
}
