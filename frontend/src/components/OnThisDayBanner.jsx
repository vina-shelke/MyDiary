import React from 'react';
import { formatEntryDate } from '../utils/date';
import { AuthImage } from './AuthImage';

function getYearsAgo(entryDate) {
  if (!entryDate) return 0;
  const year = parseInt(entryDate.split('-')[0], 10);
  return new Date().getFullYear() - year;
}

export function OnThisDayBanner({ memory, onSelect }) {
  if (!memory) return null;

  const yearsAgo = getYearsAgo(memory.entryDate);

  return (
    <div
      onClick={() => onSelect(memory)}
      style={{
        backgroundColor: 'var(--accent-tint)',
        border: '1px solid var(--accent-primary)',
        borderRadius: 'var(--radius-lg)',
        padding: '1.25rem 1.75rem',
        marginBottom: '2rem',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '1.5rem',
        transition: 'transform var(--transition-fast)'
      }}
      onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-1px)'}
      onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
    >
      <div>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          marginBottom: '0.35rem'
        }}>
          <span style={{
            fontSize: '0.75rem',
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            fontWeight: 700,
            color: 'var(--accent-primary)'
          }}>
            Rediscover • {yearsAgo > 0 ? `${yearsAgo} year${yearsAgo > 1 ? 's' : ''} ago today` : 'On this day'}
          </span>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            ({formatEntryDate(memory.entryDate)})
          </span>
        </div>

        <h4 style={{
          fontSize: '1.3rem',
          color: 'var(--text-primary)',
          marginBottom: '0.25rem'
        }}>
          {memory.title || "Untitled Memory"}
        </h4>

        <p style={{
          fontSize: '0.9rem',
          color: 'var(--text-secondary)',
          fontFamily: 'var(--font-serif)',
          lineHeight: '1.5',
          maxWidth: '650px',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis'
        }}>
          {memory.content}
        </p>
      </div>

      {memory.photos && memory.photos.length > 0 && (
        <AuthImage
          src={memory.photos[0].url}
          alt="Memory thumbnail"
          style={{
            width: '72px',
            height: '72px',
            borderRadius: 'var(--radius-md)',
            objectFit: 'cover',
            border: '1px solid var(--border-subtle)',
            flexShrink: 0
          }}
        />
      )}
    </div>
  );
}
