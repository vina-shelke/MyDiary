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
      borderRadius: 'var(--radius-lg)',
      padding: '1rem 1.25rem',
      marginBottom: '2rem',
      display: 'flex',
      flexDirection: 'column',
      gap: '0.85rem',
      boxShadow: 'var(--shadow-subtle)'
    }}>
      {/* Top Search & Date input row */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '0.75rem',
        alignItems: 'center'
      }}>
        {/* Search Input */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          flex: '1 1 240px',
          backgroundColor: 'var(--bg-secondary)',
          borderRadius: 'var(--radius-md)',
          padding: '0.45rem 0.75rem',
          border: '1px solid var(--border-light)'
        }}>
          <IconSearch size={16} className="text-muted" />
          <input
            type="text"
            placeholder="Search entries by title or text..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{
              border: 'none',
              outline: 'none',
              padding: 0,
              fontSize: '0.875rem',
              width: '100%',
              backgroundColor: 'transparent'
            }}
          />
          {search && (
            <button type="button" onClick={() => setSearch('')} className="btn-ghost" style={{ padding: '0.1rem' }}>
              <IconClose size={14} />
            </button>
          )}
        </div>

        {/* Date Filter */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.4rem',
          backgroundColor: 'var(--bg-secondary)',
          borderRadius: 'var(--radius-md)',
          padding: '0.4rem 0.75rem',
          border: '1px solid var(--border-light)'
        }}>
          <IconCalendar size={15} className="text-muted" />
          <input
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            title="Filter by memory date"
            style={{
              border: 'none',
              outline: 'none',
              padding: 0,
              fontSize: '0.85rem',
              backgroundColor: 'transparent'
            }}
          />
          {date && (
            <button type="button" onClick={() => setDate('')} className="btn-ghost" style={{ padding: '0.1rem' }}>
              <IconClose size={14} />
            </button>
          )}
        </div>

        {/* Clear Filters Button */}
        {isFiltered && (
          <button
            type="button"
            onClick={onClear}
            className="btn-ghost"
            style={{ fontSize: '0.825rem', color: 'var(--accent-primary)', textDecoration: 'underline' }}
          >
            Clear all filters
          </button>
        )}
      </div>

      {/* Mood & Tag chip filter row */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: '0.5rem',
        paddingTop: '0.5rem',
        borderTop: '1px solid var(--border-light)',
        fontSize: '0.825rem'
      }}>
        <span style={{ color: 'var(--text-muted)', marginRight: '0.25rem' }}>Mood:</span>
        <button
          type="button"
          onClick={() => setMood('')}
          style={{
            padding: '0.2rem 0.6rem',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid',
            borderColor: !mood ? 'var(--accent-primary)' : 'var(--border-subtle)',
            backgroundColor: !mood ? 'var(--accent-tint)' : 'transparent',
            color: !mood ? 'var(--accent-primary)' : 'var(--text-secondary)',
            fontWeight: !mood ? 600 : 400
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
              padding: '0.2rem 0.6rem',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid',
              borderColor: mood === m ? 'var(--accent-primary)' : 'var(--border-subtle)',
              backgroundColor: mood === m ? 'var(--accent-tint)' : 'transparent',
              color: mood === m ? 'var(--accent-primary)' : 'var(--text-secondary)',
              fontWeight: mood === m ? 600 : 400,
              textTransform: 'capitalize'
            }}
          >
            {m}
          </button>
        ))}

        {availableTags.length > 0 && (
          <>
            <span style={{ color: 'var(--text-muted)', marginLeft: '0.5rem', marginRight: '0.25rem' }}>Tag:</span>
            {availableTags.slice(0, 8).map(t => (
              <button
                key={t}
                type="button"
                onClick={() => setTag(tag === t ? '' : t)}
                style={{
                  padding: '0.2rem 0.55rem',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid',
                  borderColor: tag === t ? 'var(--accent-primary)' : 'var(--border-subtle)',
                  backgroundColor: tag === t ? 'var(--accent-tint)' : 'transparent',
                  color: tag === t ? 'var(--accent-primary)' : 'var(--text-muted)',
                  fontWeight: tag === t ? 600 : 400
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
