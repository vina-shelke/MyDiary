import React from 'react';
import { formatEntryDate } from '../utils/date';
import { AuthImage } from './AuthImage';
import { IconCalendar } from './Icons';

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
        backgroundColor: 'var(--bg-secondary)',
        border: '1px solid var(--border-light)',
        borderRadius: 'var(--radius-md)',
        padding: '1.15rem 1.35rem',
        marginBottom: '1.75rem',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '1.25rem',
        boxShadow: 'var(--shadow-subtle)',
        transition: 'border-color var(--transition-fast), box-shadow var(--transition-fast)'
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
      <div>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          marginBottom: '0.4rem'
        }}>
          <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            fontSize: '0.78rem',
            fontWeight: 600,
            color: 'var(--accent-primary)',
            backgroundColor: 'var(--bg-card)',
            padding: '0.2rem 0.55rem',
            borderRadius: 'var(--radius-xs)',
            border: '1px solid var(--border-light)'
          }}>
            <IconCalendar size={12} />
            On this day · {yearsAgo > 0 ? `${yearsAgo} year${yearsAgo > 1 ? 's' : ''} ago` : 'past memory'}
          </span>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            {formatEntryDate(memory.entryDate)}
          </span>
        </div>

        <h4 style={{
          fontSize: '1.25rem',
          fontWeight: 700,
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
          textOverflow: 'ellipsis',
          margin: 0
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
            border: '1.5px solid var(--border-light)',
            flexShrink: 0,
            boxShadow: 'var(--shadow-subtle)'
          }}
        />
      )}
    </div>
  );
}
