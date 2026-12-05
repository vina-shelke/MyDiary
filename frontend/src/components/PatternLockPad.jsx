import React, { useState, useRef, useCallback } from 'react';

const GRID_COORDS = [
  { id: 0, x: 48, y: 48 },
  { id: 1, x: 120, y: 48 },
  { id: 2, x: 192, y: 48 },
  { id: 3, x: 48, y: 120 },
  { id: 4, x: 120, y: 120 },
  { id: 5, x: 192, y: 120 },
  { id: 6, x: 48, y: 192 },
  { id: 7, x: 120, y: 192 },
  { id: 8, x: 192, y: 192 }
];

const SIZE = 240;
const HIT_RADIUS = 26;

/**
 * Interactive 3x3 Android-style pattern grid supporting touch/mouse drag
 * and accessible tap/keyboard fallback.
 */
export function PatternLockPad({
  onComplete,
  disabled = false,
  error = false,
  minDots = 4,
  helperText = 'Draw your pattern (connect at least 4 dots)'
}) {
  const svgRef = useRef(null);
  const [nodes, setNodes] = useState([]);
  const [drawing, setDrawing] = useState(false);
  const [cursorPt, setCursorPt] = useState(null);

  const getSvgPoint = useCallback((clientX, clientY) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * SIZE,
      y: ((clientY - rect.top) / rect.height) * SIZE
    };
  }, []);

  const findHitNode = useCallback((pt) => {
    if (!pt) return null;
    for (const dot of GRID_COORDS) {
      const dx = pt.x - dot.x;
      const dy = pt.y - dot.y;
      if (Math.hypot(dx, dy) <= HIT_RADIUS) {
        return dot.id;
      }
    }
    return null;
  }, []);

  const addNodeIfNeeded = useCallback((seq, nextId) => {
    if (nextId === null || nextId === undefined || seq.includes(nextId)) {
      return seq;
    }
    // Automatically bridge skipped center nodes along horizontal, vertical, or diagonal lines
    if (seq.length > 0) {
      const prevId = seq[seq.length - 1];
      const prevRow = Math.floor(prevId / 3);
      const prevCol = prevId % 3;
      const nextRow = Math.floor(nextId / 3);
      const nextCol = nextId % 3;
      const rowDiff = Math.abs(prevRow - nextRow);
      const colDiff = Math.abs(prevCol - nextCol);
      if ((rowDiff === 2 && colDiff === 0) || (colDiff === 2 && rowDiff === 0) || (rowDiff === 2 && colDiff === 2)) {
        const midId = ((prevRow + nextRow) / 2) * 3 + (prevCol + nextCol) / 2;
        if (!seq.includes(midId)) {
          return [...seq, midId, nextId];
        }
      }
    }
    return [...seq, nextId];
  }, []);

  const handlePointerDown = (e) => {
    if (disabled) return;
    e.preventDefault();
    if (e.currentTarget.setPointerCapture) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore if unsupported
      }
    }
    const pt = getSvgPoint(e.clientX, e.clientY);
    const hit = findHitNode(pt);
    setDrawing(true);
    setCursorPt(pt);
    setNodes(hit !== null ? [hit] : []);
  };

  const handlePointerMove = (e) => {
    if (!drawing || disabled) return;
    const pt = getSvgPoint(e.clientX, e.clientY);
    if (!pt) return;
    setCursorPt(pt);
    const hit = findHitNode(pt);
    if (hit !== null) {
      setNodes(prev => addNodeIfNeeded(prev, hit));
    }
  };

  const finishStroke = useCallback((finalNodes) => {
    setDrawing(false);
    setCursorPt(null);
    if (finalNodes.length >= minDots && typeof onComplete === 'function') {
      onComplete(finalNodes.join('-'), () => setNodes([]));
    }
  }, [minDots, onComplete]);

  const handlePointerUp = () => {
    if (!drawing) return;
    finishStroke(nodes);
  };

  const handleDotClickTap = (id) => {
    if (disabled || drawing) return;
    const next = addNodeIfNeeded(nodes, id);
    setNodes(next);
  };

  const activeColor = error ? '#ef4444' : 'var(--accent-primary)';
  const linePoints = nodes
    .map(id => GRID_COORDS[id])
    .filter(Boolean)
    .map(d => `${d.x},${d.y}`)
    .join(' ');
  const lastDot = nodes.length > 0 ? GRID_COORDS[nodes[nodes.length - 1]] : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.55rem' }}>
      <div style={{
        padding: '0.5rem',
        borderRadius: 'var(--radius-md)',
        backgroundColor: 'var(--bg-secondary)',
        border: `1px solid ${error ? 'rgba(239, 68, 68, 0.4)' : 'var(--border-light)'}`,
        touchAction: 'none',
        userSelect: 'none'
      }}>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          width={SIZE}
          height={SIZE}
          role="group"
          aria-label="Pattern unlock grid"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{
            display: 'block',
            maxWidth: '100%',
            height: 'auto',
            cursor: disabled ? 'not-allowed' : 'pointer',
            touchAction: 'none'
          }}
        >
          {nodes.length > 1 && (
            <polyline
              points={linePoints}
              fill="none"
              stroke={activeColor}
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.72"
            />
          )}
          {drawing && lastDot && cursorPt && (
            <line
              x1={lastDot.x}
              y1={lastDot.y}
              x2={cursorPt.x}
              y2={cursorPt.y}
              stroke={activeColor}
              strokeWidth="3"
              strokeLinecap="round"
              opacity="0.45"
            />
          )}
          {GRID_COORDS.map((dot) => {
            const selected = nodes.includes(dot.id);
            return (
              <g key={dot.id} onClick={() => handleDotClickTap(dot.id)}>
                <circle
                  cx={dot.x}
                  cy={dot.y}
                  r={selected ? 21 : 17}
                  fill={selected ? 'var(--accent-tint)' : 'transparent'}
                  stroke={selected ? activeColor : 'var(--border-subtle)'}
                  strokeWidth={selected ? '1.8' : '1'}
                  opacity={selected ? 0.95 : 0.45}
                />
                <circle
                  cx={dot.x}
                  cy={dot.y}
                  r={selected ? 8 : 6}
                  fill={selected ? activeColor : 'var(--text-muted)'}
                />
              </g>
            );
          })}
        </svg>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          {nodes.length > 0 && nodes.length < minDots
            ? `${nodes.length}/${minDots} dots connected`
            : helperText}
        </span>
        {nodes.length > 0 && (
          <>
            <button
              type="button"
              onClick={() => setNodes([])}
              className="btn-ghost"
              style={{ fontSize: '0.75rem', padding: '0.15rem 0.45rem' }}
            >
              Reset
            </button>
            {nodes.length >= minDots && (
              <button
                type="button"
                onClick={() => onComplete?.(nodes.join('-'), () => setNodes([]))}
                className="btn-primary"
                disabled={disabled}
                style={{ fontSize: '0.76rem', padding: '0.25rem 0.65rem' }}
              >
                Confirm Pattern
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
