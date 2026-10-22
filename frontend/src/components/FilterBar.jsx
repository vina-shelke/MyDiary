import React from 'react';
import { IconSearch, IconClose, IconCalendar } from './Icons';

const MOODS = ['happy', 'calm', 'grateful', 'sad', 'anxious', 'hopeful'];

export function FilterBar({
  search,
  setSearch,
  mood,
  setMood,
  tag,
  setTag,
  date,
  setDate,
  availableTags = [],
  onClear
}) {
  const isFiltered = !!(search || mood || tag || date);

  return (
    <div style={{
      backgroundColor: 'var(--bg-card)',
      border: '1px solid var(--border-light)',
      borderRadius: 'var(--radius-md)',
      padding: 'clamp(0.75rem, 2vw, 1.15rem)',
      marginBottom: '1.5rem',
      display: 'flex',
      flexDirection: 'column',
      gap: '0.65rem',
      boxShadow: 'var(--shadow-subtle)'
    }}>
      {/* Top Search & Date input row */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '0.5rem',
        alignItems: 'center'
      }}>
        {/* Sober Search Box */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          flex: '1 1 220px',
          minWidth: 0,
          backgroundColor: 'var(--bg-secondary)',
          borderRadius: 'var(--radius-sm)',
          padding: '0.45rem 0.85rem',
          border: '1px solid var(--border-light)',
          transition: 'border-color var(--transition-fast)'
        }}>
          <IconSearch size={15} className="text-muted" />
          <input
            type="text"
            placeholder="Search memories by title or keyword..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{
              border: 'none',
              outline: 'none',
              padding: 0,
              fontSize: '0.85rem',
              width: '100%',
              backgroundColor: 'transparent',
              boxShadow: 'none'
            }}
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="btn-ghost"
              style={{ padding: '0.15rem', borderRadius: 'var(--radius-xs)' }}
              aria-label="Clear search"
            >
              <IconClose size={13} />
            </button>
          )}
        </div>

        {/* Sober Date Box */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.45rem',
          backgroundColor: 'var(--bg-secondary)',
          borderRadius: 'var(--radius-sm)',
          padding: '0.45rem 0.75rem',
          border: '1px solid var(--border-light)',
          flexShrink: 0
        }}>
          <IconCalendar size={14} className="text-muted" />
          <input
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            title="Filter by memory date"
            style={{
              border: 'none',
              outline: 'none',
              padding: 0,
              fontSize: '0.825rem',
              backgroundColor: 'transparent',
              color: 'var(--text-secondary)',
              boxShadow: 'none'
            }}
          />
          {date && (
            <button
              type="button"
              onClick={() => setDate('')}
              className="btn-ghost"
              style={{ padding: '0.15rem', borderRadius: 'var(--radius-xs)' }}
              aria-label="Clear date filter"
            >
              <IconClose size={13} />
            </button>
          )}
        </div>

        {/* Clear Filters Button */}
        {isFiltered && (
          <button
            type="button"
            onClick={onClear}
            className="btn-ghost"
            style={{
              fontSize: '0.8rem',
              color: 'var(--accent-primary)',
              borderRadius: 'var(--radius-sm)',
              padding: '0.35rem 0.65rem',
              backgroundColor: 'var(--accent-tint)',
              flexShrink: 0
            }}
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Mood & Tag chip filter row (horizontal touch scrollable) */}
      <div
        className="touch-scroll-x"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.35rem',
          paddingTop: '0.5rem',
          paddingBottom: '0.2rem',
          borderTop: '1px solid var(--border-light)',
          fontSize: '0.8rem'
        }}
      >
        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 500, marginRight: '0.2rem', flexShrink: 0 }}>
          Mood:
        </span>
        <button
          type="button"
          onClick={() => setMood('')}
          style={{
            padding: '0.25rem 0.65rem',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid',
            borderColor: !mood ? 'var(--accent-primary)' : 'var(--border-light)',
            backgroundColor: !mood ? 'var(--accent-tint)' : 'var(--bg-secondary)',
            color: !mood ? 'var(--accent-primary)' : 'var(--text-secondary)',
            fontWeight: !mood ? 600 : 400,
            fontSize: '0.78rem',
            flexShrink: 0,
            transition: 'all var(--transition-fast)'
          }}
        >
          All
        </button>
        {MOODS.map(m => (
          <button
            key={m}
            type="button"
            onClick={() => setMood(mood === m ? '' : m)}
            style={{
              padding: '0.25rem 0.65rem',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid',
              borderColor: mood === m ? 'var(--accent-primary)' : 'var(--border-light)',
              backgroundColor: mood === m ? 'var(--accent-tint)' : 'var(--bg-secondary)',
              color: mood === m ? 'var(--accent-primary)' : 'var(--text-secondary)',
              fontWeight: mood === m ? 600 : 400,
              fontSize: '0.78rem',
              textTransform: 'capitalize',
              flexShrink: 0,
              transition: 'all var(--transition-fast)'
            }}
          >
            {m}
          </button>
        ))}

        {availableTags.length > 0 && (
          <>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 500, marginLeft: '0.4rem', marginRight: '0.2rem', flexShrink: 0 }}>
              Tag:
            </span>
            {availableTags.slice(0, 8).map(t => (
              <button
                key={t}
                type="button"
                onClick={() => setTag(tag === t ? '' : t)}
                style={{
                  padding: '0.25rem 0.55rem',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid',
                  borderColor: tag === t ? 'var(--accent-primary)' : 'var(--border-light)',
                  backgroundColor: tag === t ? 'var(--accent-tint)' : 'var(--bg-secondary)',
                  color: tag === t ? 'var(--accent-primary)' : 'var(--text-muted)',
                  fontWeight: tag === t ? 600 : 400,
                  fontSize: '0.78rem',
                  flexShrink: 0,
                  transition: 'all var(--transition-fast)'
                }}
              >
                #{t}
              </button>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
