import React, { useState, useMemo } from 'react';
import { formatEntryDate } from '../utils/date';
import { IconFlower } from './Icons';

const BUILTIN_MOODS = new Set(['happy', 'calm', 'grateful', 'sad', 'anxious', 'hopeful']);

const MOODS = [
  { id: 'all', label: 'All Blossoms' },
  { id: 'happy', label: 'Joyful', color: 'var(--mood-happy)' },
  { id: 'calm', label: 'Calm', color: 'var(--mood-calm)' },
  { id: 'grateful', label: 'Grateful', color: 'var(--mood-grateful)' },
  { id: 'sad', label: 'Reflective', color: 'var(--mood-sad)' },
  { id: 'anxious', label: 'Restless', color: 'var(--mood-anxious)' },
  { id: 'hopeful', label: 'Hopeful', color: 'var(--mood-hopeful)' }
];

function hashEntrySeed(idVal, fallbackIndex) {
  if (typeof idVal === 'number' && Number.isFinite(idVal)) {
    return Math.abs(idVal);
  }
  const str = String(idVal ?? fallbackIndex);
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

export function MoodGarden({ entries = [], onSelectEntry }) {
  const [selectedMoodFilter, setSelectedMoodFilter] = useState('all');
  const [hoveredEntry, setHoveredEntry] = useState(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

  // Filter entries
  const gardenEntries = useMemo(() => {
    return entries.filter(e => {
      if (selectedMoodFilter === 'all') return true;
      return e.mood === selectedMoodFilter;
    });
  }, [entries, selectedMoodFilter]);

  // Generate deterministic layout coordinates for each flower blossom
  const flowers = useMemo(() => {
    return gardenEntries.map((entry, index) => {
      // Deterministic pseudo-random jitter based on string or numeric entry.id
      const seed = (hashEntrySeed(entry.id, index) * 9301 + 49297) % 233280;
      const rnd = seed / 233280;
      const stemHeight = 45 + Math.floor(rnd * 40); // 45px to 85px
      const petalCount = 5 + (index % 3); // 5 to 7 petals
      const flowerSize = 18 + (index % 4) * 3; // 18 to 27px diameter
      const stemCurve = ((index % 2 === 0 ? 1 : -1) * (10 + Math.floor(rnd * 16)));

      const moodColor = entry.mood && BUILTIN_MOODS.has(entry.mood)
        ? `var(--mood-${entry.mood})`
        : 'var(--accent-primary)';

      return {
        entry,
        index,
        stemHeight,
        petalCount,
        flowerSize,
        stemCurve,
        moodColor
      };
    });
  }, [gardenEntries]);

  const handleFlowerMouseEnter = (e, entry) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setTooltipPos({
      x: rect.left + rect.width / 2,
      y: rect.top - 12
    });
    setHoveredEntry(entry);
  };

  const handleFlowerMouseLeave = () => {
    setHoveredEntry(null);
  };

  return (
    <div className="notebook-page" style={{
      backgroundColor: 'var(--paper)',
      color: 'var(--ink)',
      border: '1px solid var(--border-light)',
      borderRadius: 'var(--radius-lg)',
      padding: 'clamp(1rem, 3vw, 2rem)',
      marginBottom: '2rem',
      position: 'relative'
    }}>
      {/* Header & Filter Controls */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        flexWrap: 'wrap',
        gap: '1rem',
        marginBottom: '1.5rem',
        borderBottom: '1px solid var(--border-subtle)',
        paddingBottom: '1.25rem'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
            <IconFlower size={20} style={{ color: 'var(--accent-primary)' }} />
            <h2 style={{
              fontFamily: 'var(--font-hand)',
              fontSize: 'clamp(1.6rem, 4vw, 2rem)',
              fontWeight: 600,
              color: 'var(--ink)',
              margin: 0
            }}>
              The Mood Garden
            </h2>
          </div>
          <p style={{
            fontSize: '0.875rem',
            color: 'var(--text-muted)',
            fontFamily: 'var(--font-serif)',
            margin: 0
          }}>
            Every entry you write blossoms into a unique flower colored by the feelings you recorded.
            {entries.length > 0 && ` Your garden has grown ${entries.length} bloom${entries.length > 1 ? 's' : ''}.`}
          </p>
        </div>

        {/* Mood filter pill tabs */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
          {MOODS.map(m => {
            const isActive = selectedMoodFilter === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedMoodFilter(m.id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.25rem 0.65rem',
                  fontSize: '0.78rem',
                  borderRadius: 'var(--radius-pill)',
                  border: '1px solid',
                  borderColor: isActive ? 'var(--accent-primary)' : 'var(--border-light)',
                  backgroundColor: isActive ? 'var(--accent-tint)' : 'var(--bg-secondary)',
                  color: isActive ? 'var(--accent-primary)' : 'var(--text-secondary)',
                  fontWeight: isActive ? 600 : 400,
                  cursor: 'pointer',
                  transition: 'all var(--transition-fast)'
                }}
              >
                {m.color && (
                  <span style={{
                    width: '7px',
                    height: '7px',
                    borderRadius: '50%',
                    backgroundColor: m.color,
                    display: 'inline-block'
                  }} />
                )}
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Botanical Meadow Canvas */}
      {flowers.length === 0 ? (
        <div style={{
          textAlign: 'center',
          padding: '4rem 1rem',
          color: 'var(--text-muted)',
          fontStyle: 'italic',
          fontFamily: 'var(--font-serif)'
        }}>
          No blossoms found for this feeling. Write a memory to plant your first bloom here.
        </div>
      ) : (
        <div style={{
          position: 'relative',
          minHeight: '260px',
          padding: '2rem 1rem 1rem 1rem',
          overflowX: 'auto',
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: flowers.length < 8 ? 'center' : 'flex-start',
          gap: '1.75rem',
          borderBottom: '2px solid var(--border-subtle)'
        }}>
          {flowers.map(({ entry, index, stemHeight, petalCount, flowerSize, stemCurve, moodColor }) => {
            const svgWidth = 60;
            const svgHeight = stemHeight + flowerSize + 20;
            const flowerCenterX = svgWidth / 2 + stemCurve / 2;
            const flowerCenterY = flowerSize + 6;

            return (
              <div
                key={entry.id || index}
                onClick={() => onSelectEntry(entry)}
                onMouseEnter={(e) => handleFlowerMouseEnter(e, entry)}
                onMouseLeave={handleFlowerMouseLeave}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  cursor: 'pointer',
                  transition: 'transform var(--transition-fast)',
                  userSelect: 'none'
                }}
                className="garden-flower"
              >
                <svg
                  width={svgWidth}
                  height={svgHeight}
                  viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                  style={{ overflow: 'visible' }}
                >
                  {/* Stem */}
                  <path
                    d={`M ${svgWidth / 2} ${svgHeight} Q ${svgWidth / 2 + stemCurve} ${svgHeight - stemHeight / 2} ${flowerCenterX} ${flowerCenterY}`}
                    fill="none"
                    stroke="#52796F"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />

                  {/* Gentle Leaf */}
                  <path
                    d={`M ${svgWidth / 2 + stemCurve / 3} ${svgHeight - stemHeight * 0.4} Q ${svgWidth / 2 + stemCurve / 3 + 12} ${svgHeight - stemHeight * 0.45} ${svgWidth / 2 + stemCurve / 3 + 8} ${svgHeight - stemHeight * 0.35} Z`}
                    fill="#84A98C"
                    opacity="0.85"
                  />

                  {/* Petals */}
                  {Array.from({ length: petalCount }).map((_, pIdx) => {
                    const angle = (pIdx / petalCount) * 2 * Math.PI;
                    const petalRadius = flowerSize * 0.45;
                    const px = flowerCenterX + Math.cos(angle) * petalRadius;
                    const py = flowerCenterY + Math.sin(angle) * petalRadius;
                    return (
                      <circle
                        key={pIdx}
                        cx={px}
                        cy={py}
                        r={flowerSize * 0.28}
                        fill={moodColor}
                        opacity="0.82"
                        stroke="rgba(255, 255, 255, 0.4)"
                        strokeWidth="1"
                      />
                    );
                  })}

                  {/* Flower Center Core */}
                  <circle
                    cx={flowerCenterX}
                    cy={flowerCenterY}
                    r={flowerSize * 0.22}
                    fill="#FEF3C7"
                    stroke="#D97706"
                    strokeWidth="1"
                  />
                </svg>

                <span style={{
                  fontSize: '0.72rem',
                  color: 'var(--text-muted)',
                  marginTop: '0.35rem',
                  fontFamily: 'var(--font-sans)',
                  whiteSpace: 'nowrap'
                }}>
                  {entry.entryDate ? entry.entryDate.slice(5) : ''}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Floating Hover Tooltip */}
      {hoveredEntry && (
        <div style={{
          position: 'fixed',
          left: `${tooltipPos.x}px`,
          top: `${tooltipPos.y}px`,
          transform: 'translate(-50%, -100%)',
          backgroundColor: 'var(--bg-card)',
          color: 'var(--text-primary)',
          padding: '0.65rem 0.95rem',
          borderRadius: 'var(--radius-sm)',
          border: '1px solid var(--border-light)',
          boxShadow: 'var(--shadow-modal)',
          zIndex: 1000,
          pointerEvents: 'none',
          maxWidth: '260px',
          whiteSpace: 'normal',
          animation: 'fadeIn 120ms ease-out'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.2rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--accent-primary)' }}>
              {formatEntryDate(hoveredEntry.entryDate)}
            </span>
            {hoveredEntry.mood && (
              <span style={{
                fontSize: '0.7rem',
                textTransform: 'capitalize',
                color: `var(--mood-${hoveredEntry.mood})`,
                fontWeight: 600
              }}>
                {hoveredEntry.mood}
              </span>
            )}
          </div>
          <div style={{
            fontFamily: 'var(--font-hand)',
            fontSize: '1.15rem',
            fontWeight: 600,
            color: 'var(--ink)',
            marginBottom: '0.2rem',
            lineHeight: 1.2
          }}>
            {hoveredEntry.title || 'A page without a name'}
          </div>
          {hoveredEntry.content && (
            <p style={{
              fontSize: '0.8rem',
              color: 'var(--text-muted)',
              fontFamily: 'var(--font-serif)',
              lineHeight: 1.35,
              margin: 0,
              maxHeight: '48px',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}>
              {hoveredEntry.content}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
