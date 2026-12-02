import React, { useMemo, useState } from 'react';
import { formatEntryDate, calculateStreak, getTodayString } from '../utils/date';
import { IconSprout } from './Icons';

const BUILTIN_MOODS = new Set(['happy', 'calm', 'grateful', 'sad', 'anxious', 'hopeful']);

export function MoodHeatmap({ entries = [], onSelectDate }) {
  const [hoveredDay, setHoveredDay] = useState(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

  const streak = useMemo(() => calculateStreak(entries), [entries]);

  // Map dates to entries
  const dateMap = useMemo(() => {
    const map = new Map();
    for (const e of entries) {
      if (!e.entryDate) continue;
      if (!map.has(e.entryDate)) {
        map.set(e.entryDate, []);
      }
      map.get(e.entryDate).push(e);
    }
    return map;
  }, [entries]);

  // Generate grid for the past 20 weeks (~140 days)
  const days = useMemo(() => {
    const list = [];
    const today = new Date(getTodayString());
    // Start 19 weeks ago from previous Sunday
    const start = new Date(today);
    start.setDate(today.getDate() - (19 * 7 + today.getDay()));

    const current = new Date(start);
    while (current <= today) {
      const year = current.getFullYear();
      const month = String(current.getMonth() + 1).padStart(2, '0');
      const day = String(current.getDate()).padStart(2, '0');
      const dateStr = `${year}-${month}-${day}`;

      const dayEntries = dateMap.get(dateStr) || [];
      const latestMood = dayEntries.find(e => e.mood)?.mood || null;

      list.push({
        date: dateStr,
        dayOfWeek: current.getDay(),
        entries: dayEntries,
        count: dayEntries.length,
        mood: latestMood
      });

      current.setDate(current.getDate() + 1);
    }
    return list;
  }, [dateMap]);

  // Group days into columns of 7 (Sunday to Saturday)
  const weeks = useMemo(() => {
    const cols = [];
    for (let i = 0; i < days.length; i += 7) {
      cols.push(days.slice(i, i + 7));
    }
    return cols;
  }, [days]);

  const handleDayMouseEnter = (e, day) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setTooltipPos({
      x: rect.left + rect.width / 2,
      y: rect.top - 8
    });
    setHoveredDay(day);
  };

  const handleDayMouseLeave = () => {
    setHoveredDay(null);
  };

  return (
    <div className="notebook-page" style={{
      backgroundColor: 'var(--paper)',
      color: 'var(--ink)',
      border: '1px solid var(--border-light)',
      borderRadius: 'var(--radius-md)',
      padding: 'clamp(1rem, 2.5vw, 1.5rem)',
      marginBottom: '2rem'
    }}>
      {/* Top Banner: Gentle Streak & Title */}
      <div style={{
        display: 'flex',
        alignItems: 'baseline',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '0.75rem',
        marginBottom: '1.25rem'
      }}>
        <div>
          <h3 style={{
            fontSize: '1.1rem',
            fontWeight: 600,
            margin: '0 0 0.2rem 0',
            color: 'var(--text-primary)',
            fontFamily: 'var(--font-sans)'
          }}>
            Journaling Rhythm
          </h3>
          <p style={{
            fontSize: '0.825rem',
            color: 'var(--text-muted)',
            margin: 0,
            fontFamily: 'var(--font-serif)'
          }}>
            {streak > 0
              ? `${streak} consecutive day${streak > 1 ? 's' : ''} captured. Consistency is a form of self-kindness.`
              : 'Your journal is always here for you whenever a moment wants to be remembered.'}
          </p>
        </div>

        {streak > 0 && (
          <div className="streak-badge" style={{ backgroundColor: 'var(--accent-tint)', color: 'var(--accent-primary)', borderColor: 'var(--accent-primary)' }}>
            <IconSprout size={14} />
            <span>{streak} day streak</span>
          </div>
        )}
      </div>

      {/* Grid Container (Touch scrollable) */}
      <div className="touch-scroll-x" style={{ overflowX: 'auto', paddingBottom: '0.25rem' }}>
        <div style={{ display: 'inline-flex', gap: '3px', alignItems: 'center' }}>
          {weeks.map((week, wIdx) => (
            <div key={wIdx} style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
              {week.map(day => {
                let cellBg = 'var(--bg-secondary)';
                if (day.count > 0) {
                  cellBg = day.mood && BUILTIN_MOODS.has(day.mood)
                    ? `var(--mood-${day.mood})`
                    : 'var(--accent-primary)';
                }

                const tooltipLabel = `${formatEntryDate(day.date)} · ${day.count > 0 ? `${day.count} ${day.count === 1 ? 'memory' : 'memories'}` : 'No memories'}`;

                return (
                  <div
                    key={day.date}
                    title={tooltipLabel}
                    onClick={() => onSelectDate && onSelectDate(day.date)}
                    style={{
                      width: '12px',
                      height: '12px',
                      borderRadius: '2px',
                      backgroundColor: cellBg,
                      opacity: day.count > 0 ? 0.85 : 0.45,
                      cursor: day.count > 0 ? 'pointer' : 'default',
                      transition: 'transform 100ms ease, opacity 100ms ease'
                    }}
                    onMouseEnter={e => {
                      handleDayMouseEnter(e, day);
                      if (day.count > 0) {
                        e.currentTarget.style.transform = 'scale(1.35)';
                        e.currentTarget.style.opacity = '1';
                        e.currentTarget.style.zIndex = '5';
                      }
                    }}
                    onMouseLeave={e => {
                      handleDayMouseLeave();
                      e.currentTarget.style.transform = 'scale(1)';
                      e.currentTarget.style.opacity = day.count > 0 ? 0.85 : 0.45;
                      e.currentTarget.style.zIndex = '1';
                    }}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Hover Tooltip */}
      {hoveredDay && (
        <div style={{
          position: 'fixed',
          left: `${tooltipPos.x}px`,
          top: `${tooltipPos.y}px`,
          transform: 'translate(-50%, -100%)',
          backgroundColor: 'var(--bg-card)',
          color: 'var(--text-primary)',
          padding: '0.4rem 0.65rem',
          borderRadius: 'var(--radius-xs)',
          border: '1px solid var(--border-light)',
          boxShadow: 'var(--shadow-card)',
          fontSize: '0.75rem',
          zIndex: 1000,
          pointerEvents: 'none',
          whiteSpace: 'nowrap'
        }}>
          <div style={{ fontWeight: 600 }}>{formatEntryDate(hoveredDay.date)}</div>
          <div style={{ color: 'var(--text-muted)' }}>
            {hoveredDay.count === 0
              ? 'No memories recorded'
              : `${hoveredDay.count} memory${hoveredDay.count > 1 ? 's' : ''}${hoveredDay.mood ? ` · ${hoveredDay.mood}` : ''}`}
          </div>
        </div>
      )}
    </div>
  );
}
