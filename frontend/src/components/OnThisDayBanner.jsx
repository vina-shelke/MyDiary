import React, { useState } from 'react';
import { formatEntryDate } from '../utils/date';
import { parseEntryMetadata } from '../utils/entryMetadata';
import { markdownToPlainPreview } from '../utils/markdown';
import { AuthImage } from './AuthImage';
import { IconCalendar, IconChevronLeft, IconChevronRight, IconShuffle } from './Icons';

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

export function OnThisDayBanner({ memory, memories = [], onSelect, onRandomMemory }) {
  const list = memories && memories.length > 0 ? memories : (memory ? [memory] : []);
  const [index, setIndex] = useState(0);

  if (list.length === 0) return null;

  const safeIndex = index >= list.length ? 0 : index;
  const active = list[safeIndex];
  const throwbackLabel = getThrowbackLabel(active.entryDate);
  const { cleanContent } = parseEntryMetadata(active);
  const preview = markdownToPlainPreview(cleanContent);

  return (
    <div
      onClick={() => onSelect(active)}
      className="notebook-page"
      style={{
        backgroundColor: 'var(--paper)',
        color: 'var(--ink)',
        border: '1px solid var(--border-light)',
        borderRadius: 'var(--radius-md)',
        padding: 'clamp(0.9rem, 2.5vw, 1.25rem) clamp(1rem, 3vw, 1.5rem)',
        marginBottom: '1.75rem',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '0.85rem 1.25rem',
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)'
      }}
    >
      <div style={{ flex: '1 1 220px', minWidth: 0 }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.6rem',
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
            On this day &middot; {throwbackLabel}
          </span>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            {formatEntryDate(active.entryDate)}
          </span>
          {list.length > 1 && (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }} onClick={e => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => setIndex((safeIndex - 1 + list.length) % list.length)}
                className="btn-ghost"
                style={{ padding: '0.15rem', borderRadius: 'var(--radius-xs)' }}
                aria-label="Previous throwback memory"
              >
                <IconChevronLeft size={14} />
              </button>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                {safeIndex + 1} / {list.length}
              </span>
              <button
                type="button"
                onClick={() => setIndex((safeIndex + 1) % list.length)}
                className="btn-ghost"
                style={{ padding: '0.15rem', borderRadius: 'var(--radius-xs)' }}
                aria-label="Next throwback memory"
              >
                <IconChevronRight size={14} />
              </button>
            </div>
          )}
          <span style={{ fontSize: '0.8rem', color: 'var(--accent-primary)', fontStyle: 'italic', fontFamily: 'var(--font-serif)' }}>
            &ldquo;How do you feel about this now?&rdquo;
          </span>
        </div>

        <h4 style={{
          fontFamily: 'var(--font-hand)',
          fontSize: 'clamp(1.25rem, 3.5vw, 1.45rem)',
          fontWeight: 600,
          color: 'var(--ink)',
          marginBottom: '0.2rem',
          lineHeight: 1.2
        }}>
          {active.title || 'A page without a name'}
        </h4>

        <p style={{
          fontSize: '0.925rem',
          color: 'var(--text-secondary)',
          fontFamily: 'var(--font-serif)',
          lineHeight: '1.5',
          maxWidth: '680px',
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          margin: 0
        }}>
          {preview}
        </p>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexShrink: 0 }}>
        {onRandomMemory && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRandomMemory();
            }}
            className="btn-secondary"
            style={{ fontSize: '0.78rem', padding: '0.38rem 0.7rem', gap: '0.35rem' }}
            title="Revisit a random memory from your journal"
          >
            <IconShuffle size={13} />
            <span className="hide-mobile show-sm">Random</span>
          </button>
        )}
        {active.photos && active.photos.length > 0 && (
          <div className="polaroid-frame" style={{ padding: '4px 4px 12px 4px', flexShrink: 0 }}>
            <AuthImage
              src={active.photos[0].url}
              isEncrypted={active.photos[0].isEncrypted}
              nonce={active.photos[0].nonce}
              mimeType={active.photos[0].mimeType}
              encryptedMetadata={active.photos[0].encryptedMetadata}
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
    </div>
  );
}
