import React, { useState, useMemo } from 'react';
import { getTodayString, formatEntryDate } from '../utils/date';
import { IconChevronLeft, IconChevronRight, IconPlus, IconStar, IconSearch } from './Icons';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const BUILTIN_MOODS = new Set(['happy', 'calm', 'grateful', 'sad', 'anxious', 'hopeful']);

export function CalendarView({
  entries = [],
  initialDate = '',
  onSelectEntry,
  onNewEntryForDate,
  onFilterByDate
}) {
  const todayStr = getTodayString();
  const seedDate = initialDate || todayStr;
  const [seedY, seedM] = seedDate.split('-').map(Number);

  const [viewYear, setViewYear] = useState(seedY || Number(todayStr.slice(0, 4)));
  const [viewMonth, setViewMonth] = useState((seedM ? seedM - 1 : Number(todayStr.slice(5, 7)) - 1));
  const [selectedDate, setSelectedDate] = useState(seedDate);

  // Map YYYY-MM-DD -> entries
  const entriesByDate = useMemo(() => {
    const map = new Map();
    for (const e of entries) {
      if (!e?.entryDate) continue;
      if (!map.has(e.entryDate)) map.set(e.entryDate, []);
      map.get(e.entryDate).push(e);
    }
    return map;
  }, [entries]);

  const monthLabel = useMemo(() => {
    return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' })
      .format(new Date(viewYear, viewMonth, 1));
  }, [viewYear, viewMonth]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const startWeekday = firstDay.getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const cells = [];
    for (let i = 0; i < startWeekday; i++) {
      cells.push({ empty: true, key: `pad-start-${i}` });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayEntries = entriesByDate.get(dateStr) || [];
      cells.push({
        empty: false,
        key: dateStr,
        day: d,
        dateStr,
        entries: dayEntries
      });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ empty: true, key: `pad-end-${cells.length}` });
    }
    return cells;
  }, [viewYear, viewMonth, entriesByDate]);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear(y => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth(m => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear(y => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth(m => m + 1);
    }
  };

  const [todayY, todayM] = todayStr.split('-').map(Number);

  const goToday = () => {
    setViewYear(todayY);
    setViewMonth(todayM - 1);
    setSelectedDate(todayStr);
  };

  const selectedEntries = entriesByDate.get(selectedDate) || [];

  return (
    <div style={{ maxWidth: '920px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div
        className="notebook-page"
        style={{
          padding: 'clamp(1rem, 3vw, 1.75rem)',
          backgroundColor: 'var(--paper)'
        }}
      >
        {/* Header Bar */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.75rem',
          marginBottom: '1.25rem'
        }}>
          <div>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.5rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
              {monthLabel}
            </h2>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', margin: '0.15rem 0 0 0' }}>
              Browse your memories by date or select a day to write
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <button type="button" onClick={prevMonth} className="btn-secondary" style={{ padding: '0.4rem 0.6rem' }} aria-label="Previous month">
              <IconChevronLeft size={16} />
            </button>
            <button type="button" onClick={goToday} className="btn-secondary" style={{ padding: '0.4rem 0.85rem', fontSize: '0.82rem' }}>
              Today
            </button>
            <button type="button" onClick={nextMonth} className="btn-secondary" style={{ padding: '0.4rem 0.6rem' }} aria-label="Next month">
              <IconChevronRight size={16} />
            </button>
          </div>
        </div>

        {/* Weekday Headers */}
        <div className="calendar-grid" style={{ marginBottom: '0.4rem' }}>
          {WEEKDAYS.map(wd => (
            <div
              key={wd}
              style={{
                textAlign: 'center',
                fontSize: 'clamp(0.66rem, 2vw, 0.75rem)',
                fontWeight: 600,
                color: 'var(--text-muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                padding: '0.25rem 0'
              }}
            >
              {wd}
            </div>
          ))}
        </div>

        {/* Calendar Grid */}
        <div className="calendar-grid">
          {calendarCells.map(cell => {
            if (cell.empty) {
              return <div key={cell.key} className="calendar-cell-empty" />;
            }

            const isToday = cell.dateStr === todayStr;
            const isSelected = cell.dateStr === selectedDate;
            const hasEntries = cell.entries.length > 0;
            const hasFavorite = cell.entries.some(e => e.isFavorite);

            return (
              <button
                key={cell.key}
                type="button"
                className="calendar-cell"
                onClick={() => setSelectedDate(cell.dateStr)}
                style={{
                  borderRadius: 'var(--radius-sm)',
                  border: '1.5px solid',
                  borderColor: isSelected
                    ? 'var(--accent-primary)'
                    : isToday
                      ? 'var(--border-focus)'
                      : 'var(--border-light)',
                  backgroundColor: isSelected
                    ? 'var(--accent-tint)'
                    : hasEntries
                      ? 'var(--bg-secondary)'
                      : 'var(--bg-card)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  textAlign: 'left',
                  cursor: 'pointer',
                  transition: 'all var(--transition-fast)'
                }}
              >
                <div style={{ display: 'flex', width: '100%', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{
                    fontSize: '0.82rem',
                    fontWeight: isToday || isSelected ? 700 : 500,
                    color: isSelected ? 'var(--accent-primary)' : 'var(--text-primary)'
                  }}>
                    {cell.day}
                  </span>
                  {hasFavorite && <IconStar size={11} filled style={{ color: 'var(--accent-primary)' }} />}
                </div>

                {hasEntries && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', width: '100%' }}>
                    <div style={{ display: 'flex', gap: '3px', flexWrap: 'wrap', alignItems: 'center' }}>
                      {cell.entries.slice(0, 4).map(e => (
                        <span
                          key={e.id}
                          style={{
                            width: '7px',
                            height: '7px',
                            borderRadius: '50%',
                            backgroundColor: e.mood && BUILTIN_MOODS.has(e.mood)
                              ? `var(--mood-${e.mood})`
                              : 'var(--accent-primary)'
                          }}
                        />
                      ))}
                      {cell.entries.length > 4 && (
                        <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
                          +{cell.entries.length - 4}
                        </span>
                      )}
                    </div>
                    <span
                      className="hide-on-mobile"
                      style={{
                        fontSize: '0.68rem',
                        color: 'var(--text-secondary)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        width: '100%'
                      }}
                    >
                      {cell.entries[0].title || 'Untitled'}
                    </span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Day Panel */}
      <div
        className="notebook-page"
        style={{
          padding: 'clamp(1rem, 3vw, 1.5rem)',
          backgroundColor: 'var(--paper)'
        }}
      >
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.75rem',
          marginBottom: selectedEntries.length > 0 ? '1rem' : 0
        }}>
          <div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>
              {formatEntryDate(selectedDate)}
            </h3>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              {selectedEntries.length === 0
                ? 'No memories recorded on this day yet.'
                : `${selectedEntries.length} ${selectedEntries.length === 1 ? 'memory' : 'memories'}`}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
            {onFilterByDate && (
              <button
                type="button"
                onClick={() => onFilterByDate(selectedDate)}
                className="btn-secondary"
                style={{ padding: '0.42rem 0.8rem', fontSize: '0.8rem', gap: '0.3rem' }}
              >
                <IconSearch size={13} /> Filter Day
              </button>
            )}
            {onNewEntryForDate && (
              <button
                type="button"
                onClick={() => onNewEntryForDate(selectedDate)}
                className="btn-primary"
                style={{ padding: '0.42rem 0.85rem', fontSize: '0.8rem' }}
              >
                <IconPlus size={14} /> Write
              </button>
            )}
          </div>
        </div>

        {selectedEntries.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {selectedEntries.map(e => (
              <button
                key={e.id}
                type="button"
                onClick={() => onSelectEntry(e)}
                style={{
                  textAlign: 'left',
                  padding: '0.85rem 1rem',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-light)',
                  backgroundColor: 'var(--bg-secondary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.75rem',
                  cursor: 'pointer'
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontFamily: 'var(--font-hand)', fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                    {e.title || 'A page without a name'}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'capitalize' }}>
                    {e.mood ? `Mood: ${e.mood}` : 'No mood tagged'}
                    {e.tags?.length ? ` · ${e.tags.map(t => `#${typeof t === 'string' ? t : t.name}`).join(' ')}` : ''}
                  </div>
                </div>
                {e.isFavorite && <IconStar size={16} filled style={{ color: 'var(--accent-primary)', flexShrink: 0 }} />}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
