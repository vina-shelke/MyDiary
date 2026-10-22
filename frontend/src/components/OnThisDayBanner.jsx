import React from 'react';
import { formatEntryDate } from '../utils/date';
import { AuthImage } from './AuthImage';
import { IconCalendar } from './Icons';

function getThrowbackLabel(entryDate) {
  if (!entryDate) return 'past memory';
  const now = new Date();
  const [y, m] = entryDate.split('-').map(Number);
  const yearsDiff = now.getFullYear() - y;
  if (yearsDiff >= 1) return `${yearsDiff} year${yearsDiff > 1 ? 's' : ''} ago`;
  const monthsDiff = (now.getFullYear() - y) * 12 + (now.getMonth() + 1 - m);
  if (monthsDiff >= 1) return `${monthsDiff} month${monthsDiff > 1 ? 's' : ''} ago`;
  return 'past memory';
}

export function OnThisDayBanner({ memory, onSelect }) {
  if (!memory) return null;

  const throwbackLabel = getThrowbackLabel(memory.entryDate);

  return (
    <div
      onClick={() => onSelect(memory)}
      className="notebook-page"
      style={{
        backgroundColor: 'var(--paper)',
        color: 'var(--ink)',
        border: '1px solid var(--border-light)',
        borderRadius: 'var(--radius-md)',
        padding: '1.25rem 1.5rem',
        marginBottom: '2rem',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '1.25rem',
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)'
      }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.65rem',
          marginBottom: '0.35rem',
          flexWrap: 'wrap'
        }}>
          <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            fontSize: '0.78rem',
            fontWeight: 600,
            color: 'var(--accent-primary)',
            backgroundColor: 'var(--accent-tint)',
            padding: '0.2rem 0.55rem',
            borderRadius: 'var(--radius-xs)'
          }}>
            <IconCalendar size={12} />
            On this day · {throwbackLabel}
          </span>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            {formatEntryDate(memory.entryDate)}
          </span>
          <span style={{ fontSize: '0.8rem', color: 'var(--accent-primary)', fontStyle: 'italic', fontFamily: 'var(--font-serif)' }}>
            "How do you feel about this now?"
          </span>
        </div>

        <h4 style={{
          fontFamily: 'var(--font-hand)',
          fontSize: '1.45rem',
          fontWeight: 600,
          color: 'var(--ink)',
          marginBottom: '0.2rem',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap'
        }}>
          {memory.title || "A page without a name"}
        </h4>

        <p style={{
          fontSize: '0.925rem',
          color: 'var(--text-secondary)',
          fontFamily: 'var(--font-serif)',
          lineHeight: '1.5',
          maxWidth: '680px',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          margin: 0
        }}>
          {memory.content}
        </p>
      </div>

      {memory.photos && memory.photos.length > 0 && (
        <div className="polaroid-frame" style={{ padding: '4px 4px 12px 4px', flexShrink: 0 }}>
          <AuthImage
            src={memory.photos[0].url}
            alt="Memory throwback"
            style={{
              width: '64px',
              height: '64px',
              objectFit: 'cover',
              borderRadius: '2px',
              display: 'block'
            }}
          />
        </div>
      )}
    </div>
  );
}
