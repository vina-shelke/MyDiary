import React from 'react';
import { formatEntryDate, formatDayOfWeek } from '../utils/date';
import { useTheme } from '../contexts/ThemeContext';
import { AuthImage } from './AuthImage';
import {
  IconStar,
  IconLock,
  IconUnlock,
  IconMicrophone,
  IconPencil,
  IconDiagram,
  IconPhoto
} from './Icons';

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
        borderRadius: 'var(--radius-md)',
        padding: '1.25rem 1.25rem 1.15rem 1.25rem',
        boxShadow: 'var(--shadow-subtle)',
        cursor: 'pointer',
        transition: 'border-color var(--transition-fast), box-shadow var(--transition-fast)',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        overflow: 'hidden'
      }}
      onMouseEnter={e => {
        e.currentTarget.style.borderColor = 'var(--border-subtle)';
        e.currentTarget.style.boxShadow = 'var(--shadow-card)';
      }}
      onMouseLeave={e => {
        e.currentTarget.style.borderColor = 'var(--border-light)';
        e.currentTarget.style.boxShadow = 'var(--shadow-subtle)';
      }}
    >
      {isScrapbook && <div className="washi-tape-strip" />}
      {/* Header: Date & Favorite Star */}
      <div>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '0.65rem'
        }}>
          <div>
            <span style={{
              fontSize: '0.8rem',
              fontWeight: 500,
              color: 'var(--text-muted)'
            }}>
              {formatDayOfWeek(entry.entryDate)} · {formatEntryDate(entry.entryDate)}
            </span>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(entry.id);
            }}
            className="btn-ghost"
            title={entry.isFavorite ? "Remove from Memory Box" : "Save to Memory Box"}
            style={{
              padding: '0.2rem',
              borderRadius: 'var(--radius-xs)',
              color: entry.isFavorite ? 'var(--accent-primary)' : 'var(--text-faint)'
            }}
          >
            <IconStar size={16} filled={entry.isFavorite} />
          </button>
        </div>

        {/* Title */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.55rem' }}>
          {entry.isEncrypted && (
            <span
              title={entry.isDecrypted ? "End-to-End Encrypted (Decrypted)" : "End-to-End Encrypted (Locked)"}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                color: entry.isDecrypted ? '#16a34a' : '#d97706',
                flexShrink: 0
              }}
            >
              {entry.isDecrypted ? <IconUnlock size={14} /> : <IconLock size={14} />}
            </span>
          )}
          {entry.title ? (
            <h3 style={{
              fontSize: '1.2rem',
              fontWeight: 600,
              lineHeight: 1.35,
              margin: 0,
              color: 'var(--text-primary)'
            }}>
              {entry.title}
            </h3>
          ) : (
            <h3 style={{
              fontSize: '1.15rem',
              fontWeight: 500,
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
          fontSize: '0.925rem',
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
                    width: '60px',
                    height: '60px',
                    objectFit: 'cover',
                    borderRadius: 'var(--radius-sm)',
                    border: isScrapbook ? 'none' : '1px solid var(--border-light)',
                    display: 'block',
                    boxShadow: 'var(--shadow-subtle)'
                  }}
                />
              </div>
            ))}
            {entry.photos.length > 4 && (
              <span style={{
                fontSize: '0.75rem',
                color: 'var(--text-muted)',
                padding: '0.25rem 0.55rem',
                backgroundColor: 'var(--bg-secondary)',
                borderRadius: 'var(--radius-pill)',
                fontWeight: 500
              }}>
                +{entry.photos.length - 4} more
              </span>
            )}
          </div>
        )}
      </div>

      {/* Footer: Mood, Tags & Attachment Counts */}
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
    </article>
  );
}
