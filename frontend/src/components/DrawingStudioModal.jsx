import React, { useState, useEffect, useRef } from 'react';
import {
  IconPencil,
  IconSquare,
  IconCircle,
  IconArrowRight,
  IconType,
  IconUndo,
  IconRedo,
  IconTrash,
  IconClose,
  IconDiagram
} from './Icons';

const PALETTE = [
  { id: 'ink', color: '#2A2826', label: 'Ink Charcoal' },
  { id: 'sepia', color: '#5C4033', label: 'Vintage Sepia' },
  { id: 'rose', color: '#9B6B78', label: 'Dusty Rose' },
  { id: 'sage', color: '#5B7A63', label: 'Sage Green' },
  { id: 'navy', color: '#3B5067', label: 'Soft Navy' },
  { id: 'terracotta', color: '#A65B44', label: 'Terracotta' },
  { id: 'gold', color: '#B8860B', label: 'Warm Gold' },
  { id: 'highlighter', color: '#FFE066', label: 'Highlighter' }
];

const BRUSH_SIZES = [
  { id: 'fine', size: 2, label: 'Fine' },
  { id: 'medium', size: 5, label: 'Medium' },
  { id: 'broad', size: 12, label: 'Broad' },
  { id: 'chisel', size: 24, label: 'Chisel' }
];

const BACKGROUND_PATTERNS = [
  { id: 'clean', label: 'Clean Paper' },
  { id: 'lined', label: 'Lined Notebook' },
  { id: 'dots', label: 'Dot Grid' }
];

export function DrawingStudioModal({
  isOpen,
  initialMode = 'sketch', // 'sketch' or 'diagram'
  onClose,
  onSaveDrawing
}) {
  // Tools: 'pencil' | 'highlighter' | 'eraser' | 'rectangle' | 'circle' | 'line' | 'arrow' | 'text'
  const [tool, setTool] = useState(initialMode === 'diagram' ? 'rectangle' : 'pencil');
  const [selectedColor, setSelectedColor] = useState('#2A2826');
  const [brushSize, setBrushSize] = useState(5);
  const [backgroundPattern, setBackgroundPattern] = useState(initialMode === 'diagram' ? 'dots' : 'clean');
  const [caption, setCaption] = useState('');
  const [drawingTitle, setDrawingTitle] = useState(initialMode === 'diagram' ? 'Mind Map' : 'Handmade Sketch');
  const [isDirty, setIsDirty] = useState(false);

  // Active text input modal/prompt for text label tool
  const [textPrompt, setTextPrompt] = useState(null); // { x, y }

  const canvasRef = useRef(null);
  const isDrawingRef = useRef(false);
  const startPosRef = useRef({ x: 0, y: 0 });
  const snapshotRef = useRef(null);

  // Undo and Redo History Stacks
  const historyStackRef = useRef([]);
  const redoStackRef = useRef([]);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  // Initialize or reset canvas
  useEffect(() => {
    if (isOpen) {
      setTool(initialMode === 'diagram' ? 'rectangle' : 'pencil');
      setDrawingTitle(initialMode === 'diagram' ? 'Visual Mind Map' : 'Handmade Sketch');
      setBackgroundPattern(initialMode === 'diagram' ? 'dots' : 'clean');
      setCaption('');
      setIsDirty(false);
      historyStackRef.current = [];
      redoStackRef.current = [];
      setCanUndo(false);
      setCanRedo(false);

      // Give DOM time to render canvas then init
      setTimeout(() => {
        initCanvas();
      }, 50);
    }
  }, [isOpen, initialMode]);

  const initCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    // Set higher resolution canvas for sharp rendering on retina screens
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    drawBackground(ctx, rect.width, rect.height, backgroundPattern);
    saveHistoryState();
  };

  const drawBackground = (ctx, width, height, pattern) => {
    ctx.save();
    ctx.fillStyle = '#FCFBF8'; // Warm paper surface
    ctx.fillRect(0, 0, width, height);

    if (pattern === 'lined') {
      ctx.strokeStyle = 'rgba(180, 160, 140, 0.25)';
      ctx.lineWidth = 1;
      const lineHeight = 32;
      for (let y = lineHeight; y < height; y += lineHeight) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
    } else if (pattern === 'dots') {
      ctx.fillStyle = 'rgba(140, 130, 120, 0.35)';
      const spacing = 24;
      for (let x = spacing; x < width; x += spacing) {
        for (let y = spacing; y < height; y += spacing) {
          ctx.beginPath();
          ctx.arc(x, y, 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  };

  const saveHistoryState = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    historyStackRef.current.push(imageData);
    redoStackRef.current = [];
    setCanUndo(historyStackRef.current.length > 1);
    setCanRedo(false);
  };

  const handleUndo = () => {
    if (historyStackRef.current.length <= 1) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const currentState = historyStackRef.current.pop();
    redoStackRef.current.push(currentState);

    const previousState = historyStackRef.current[historyStackRef.current.length - 1];
    ctx.putImageData(previousState, 0, 0);

    setCanUndo(historyStackRef.current.length > 1);
    setCanRedo(true);
  };

  const handleRedo = () => {
    if (redoStackRef.current.length === 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const nextState = redoStackRef.current.pop();
    historyStackRef.current.push(nextState);
    ctx.putImageData(nextState, 0, 0);

    setCanUndo(true);
    setCanRedo(redoStackRef.current.length > 0);
  };

  const handleClearCanvas = () => {
    if (!window.confirm('Clear everything on the drawing canvas?')) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    drawBackground(ctx, rect.width, rect.height, backgroundPattern);
    saveHistoryState();
    setIsDirty(true);
  };

  // Switch background pattern while preserving drawings
  const changeBackground = (newPattern) => {
    setBackgroundPattern(newPattern);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    drawBackground(ctx, rect.width, rect.height, newPattern);
    saveHistoryState();
  };

  // Pointer event handlers (supports mouse, stylus with pressure, touch)
  const getCanvasPos = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  };

  const handlePointerDown = (e) => {
    if (textPrompt) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);

    const pos = getCanvasPos(e);
    isDrawingRef.current = true;
    startPosRef.current = pos;
    setIsDirty(true);

    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;

    // Snapshot state for shape previews
    snapshotRef.current = ctx.getImageData(0, 0, canvas.width, canvas.height);

    if (tool === 'pencil' || tool === 'highlighter' || tool === 'eraser') {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (tool === 'highlighter') {
        ctx.strokeStyle = 'rgba(255, 224, 102, 0.45)';
        ctx.lineWidth = brushSize * 3;
      } else if (tool === 'eraser') {
        ctx.strokeStyle = '#FCFBF8';
        ctx.lineWidth = brushSize * 3;
      } else {
        ctx.strokeStyle = selectedColor;
        // Stylus pressure modulation
        const pressure = e.pressure && e.pressure > 0 ? e.pressure : 0.5;
        ctx.lineWidth = Math.max(1, brushSize * (0.5 + pressure));
      }
    } else if (tool === 'text') {
      setTextPrompt({ x: pos.x, y: pos.y, text: '' });
      isDrawingRef.current = false;
    }
  };

  const handlePointerMove = (e) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const pos = getCanvasPos(e);

    if (tool === 'pencil' || tool === 'highlighter' || tool === 'eraser') {
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
    } else if (snapshotRef.current) {
      // Restore snapshot to draw clean dynamic preview of geometric shapes
      ctx.putImageData(snapshotRef.current, 0, 0);
      ctx.save();
      ctx.strokeStyle = selectedColor;
      ctx.lineWidth = brushSize;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const start = startPosRef.current;
      const w = pos.x - start.x;
      const h = pos.y - start.y;

      if (tool === 'rectangle') {
        ctx.strokeRect(start.x, start.y, w, h);
      } else if (tool === 'circle') {
        const radiusX = Math.abs(w / 2);
        const radiusY = Math.abs(h / 2);
        const centerX = start.x + w / 2;
        const centerY = start.y + h / 2;
        ctx.beginPath();
        ctx.ellipse(centerX, centerY, radiusX, radiusY, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (tool === 'line') {
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(pos.x, pos.y);
        ctx.stroke();
      } else if (tool === 'arrow') {
        // Draw directional line with arrowhead
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(pos.x, pos.y);
        ctx.stroke();

        const angle = Math.atan2(pos.y - start.y, pos.x - start.x);
        const arrowLength = Math.max(12, brushSize * 3);
        ctx.beginPath();
        ctx.moveTo(pos.x, pos.y);
        ctx.lineTo(pos.x - arrowLength * Math.cos(angle - Math.PI / 6), pos.y - arrowLength * Math.sin(angle - Math.PI / 6));
        ctx.moveTo(pos.x, pos.y);
        ctx.lineTo(pos.x - arrowLength * Math.cos(angle + Math.PI / 6), pos.y - arrowLength * Math.sin(angle + Math.PI / 6));
        ctx.stroke();
      }
      ctx.restore();
    }
  };

  const handlePointerUp = (e) => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    const canvas = canvasRef.current;
    if (canvas) {
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {}
      const ctx = canvas.getContext('2d');
      ctx.restore();
      saveHistoryState();
    }
  };

  const handleCommitText = () => {
    if (!textPrompt || !textPrompt.text.trim()) {
      setTextPrompt(null);
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.fillStyle = selectedColor;
    ctx.font = '500 16px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(textPrompt.text.trim(), textPrompt.x, textPrompt.y + 14);
    ctx.restore();
    saveHistoryState();
    setTextPrompt(null);
    setIsDirty(true);
  };

  const handleClose = () => {
    if (isDirty && !window.confirm('Discard unsaved drawing?')) {
      return;
    }
    onClose();
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.toBlob(blob => {
      if (!blob) return;
      const previewUrl = URL.createObjectURL(blob);

      onSaveDrawing({
        blob,
        previewUrl,
        title: drawingTitle.trim() || 'Handmade Drawing',
        caption: caption.trim(),
        attachmentType: initialMode === 'diagram' ? 'diagram' : 'drawing',
        mimeType: 'image/png'
      });

      onClose();
    }, 'image/png');
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={handleClose} style={{ zIndex: 1150 }}>
      <div
        className="modal-content"
        style={{
          maxWidth: '920px',
          width: '96vw',
          maxHeight: '94dvh',
          display: 'flex',
          flexDirection: 'column',
          padding: 0,
          overflow: 'hidden'
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Studio Topbar */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.5rem',
          padding: 'clamp(0.75rem, 2vw, 1rem) clamp(0.75rem, 2vw, 1.5rem)',
          borderBottom: '1px solid var(--border-light)',
          backgroundColor: 'var(--bg-secondary)',
          flexShrink: 0
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: '1 1 auto', minWidth: 0 }}>
            <span style={{ color: 'var(--accent-color)', display: 'inline-flex', flexShrink: 0 }}>
              {initialMode === 'diagram' ? <IconDiagram size={18} /> : <IconPencil size={18} />}
            </span>
            <input
              type="text"
              value={drawingTitle}
              onChange={e => { setDrawingTitle(e.target.value); setIsDirty(true); }}
              className="serif-title"
              style={{
                fontSize: 'clamp(1rem, 3vw, 1.15rem)',
                border: 'none',
                background: 'transparent',
                outline: 'none',
                color: 'var(--text-primary)',
                fontWeight: 600,
                width: '100%',
                maxWidth: '220px'
              }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {/* Background Pattern Switcher */}
            <select
              value={backgroundPattern}
              onChange={e => changeBackground(e.target.value)}
              style={{
                fontSize: '0.8rem',
                padding: '0.35rem 0.6rem',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-light)',
                backgroundColor: 'var(--bg-card)',
                color: 'var(--text-secondary)'
              }}
            >
              {BACKGROUND_PATTERNS.map(p => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>

            {/* Undo / Redo */}
            <button
              type="button"
              onClick={handleUndo}
              disabled={!canUndo}
              className="btn-ghost"
              title="Undo stroke"
              style={{ padding: '0.4rem', opacity: canUndo ? 1 : 0.4 }}
            >
              <IconUndo size={16} />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={!canRedo}
              className="btn-ghost"
              title="Redo stroke"
              style={{ padding: '0.4rem', opacity: canRedo ? 1 : 0.4 }}
            >
              <IconRedo size={16} />
            </button>
            <button
              type="button"
              onClick={handleClearCanvas}
              className="btn-ghost"
              title="Clear Canvas"
              style={{ padding: '0.4rem', color: '#B23B3B' }}
            >
              <IconTrash size={16} />
            </button>

            <button type="button" onClick={handleClose} className="btn-ghost" aria-label="Close drawing studio">
              <IconClose size={20} />
            </button>
          </div>
        </div>

        {/* Studio Tools & Palette Bar */}
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.55rem',
          padding: 'clamp(0.55rem, 1.8vw, 0.75rem) clamp(0.75rem, 2.5vw, 1.5rem)',
          borderBottom: '1px solid var(--border-light)',
          backgroundColor: 'var(--bg-card)',
          flexShrink: 0
        }}>
          {/* Drawing Tools */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setTool('pencil')}
              className={tool === 'pencil' ? 'btn-primary' : 'btn-ghost'}
              style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem', gap: '0.35rem' }}
              title="Freehand pencil / ink pen"
            >
              <IconPencil size={15} /> Pen
            </button>
            <button
              type="button"
              onClick={() => setTool('highlighter')}
              className={tool === 'highlighter' ? 'btn-primary' : 'btn-ghost'}
              style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem', gap: '0.35rem' }}
              title="Highlighter"
            >
              Highlight
            </button>
            <button
              type="button"
              onClick={() => setTool('eraser')}
              className={tool === 'eraser' ? 'btn-primary' : 'btn-ghost'}
              style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem', gap: '0.35rem' }}
              title="Eraser"
            >
              Eraser
            </button>

            <span style={{ height: '18px', width: '1px', backgroundColor: 'var(--border-light)', margin: '0 0.25rem' }} />

            {/* Shapes */}
            <button
              type="button"
              onClick={() => setTool('rectangle')}
              className={tool === 'rectangle' ? 'btn-primary' : 'btn-ghost'}
              style={{ padding: '0.35rem 0.55rem' }}
              title="Rectangle"
            >
              <IconSquare size={15} />
            </button>
            <button
              type="button"
              onClick={() => setTool('circle')}
              className={tool === 'circle' ? 'btn-primary' : 'btn-ghost'}
              style={{ padding: '0.35rem 0.55rem' }}
              title="Circle / Ellipse"
            >
              <IconCircle size={15} />
            </button>
            <button
              type="button"
              onClick={() => setTool('line')}
              className={tool === 'line' ? 'btn-primary' : 'btn-ghost'}
              style={{ padding: '0.35rem 0.55rem' }}
              title="Straight Line"
            >
              —
            </button>
            <button
              type="button"
              onClick={() => setTool('arrow')}
              className={tool === 'arrow' ? 'btn-primary' : 'btn-ghost'}
              style={{ padding: '0.35rem 0.55rem' }}
              title="Directional Arrow"
            >
              <IconArrowRight size={15} />
            </button>
            <button
              type="button"
              onClick={() => setTool('text')}
              className={tool === 'text' ? 'btn-primary' : 'btn-ghost'}
              style={{ padding: '0.35rem 0.55rem' }}
              title="Add text annotation"
            >
              <IconType size={15} />
            </button>
          </div>

          {/* Color Palette & Brush Size */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            {/* Color swatches */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              {PALETTE.map(item => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedColor(item.color)}
                  style={{
                    width: '20px',
                    height: '20px',
                    borderRadius: '50%',
                    backgroundColor: item.color,
                    border: selectedColor === item.color ? '2px solid var(--accent-primary)' : '1px solid rgba(0,0,0,0.15)',
                    transform: selectedColor === item.color ? 'scale(1.2)' : 'none',
                    cursor: 'pointer',
                    transition: 'transform 0.15s ease'
                  }}
                  title={item.label}
                />
              ))}
            </div>

            {/* Brush sizes */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              {BRUSH_SIZES.map(b => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setBrushSize(b.size)}
                  className="btn-ghost"
                  style={{
                    padding: '0.2rem 0.45rem',
                    fontSize: '0.75rem',
                    fontWeight: brushSize === b.size ? 700 : 400,
                    backgroundColor: brushSize === b.size ? 'var(--bg-tertiary)' : 'transparent',
                    color: brushSize === b.size ? 'var(--accent-primary)' : 'var(--text-secondary)'
                  }}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Main Canvas Workspace */}
        <div style={{
          position: 'relative',
          flex: 1,
          minHeight: 'clamp(200px, 42dvh, 420px)',
          maxHeight: '520px',
          overflow: 'hidden',
          backgroundColor: '#FCFBF8',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: tool === 'text' ? 'text' : tool === 'eraser' ? 'crosshair' : 'default',
          touchAction: 'none'
        }}>
          <canvas
            ref={canvasRef}
            className="drawing-touch-canvas"
            style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none' }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          />

          {/* Inline Text Prompt */}
          {textPrompt && (
            <div style={{
              position: 'absolute',
              top: `${textPrompt.y}px`,
              left: `${textPrompt.x}px`,
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--accent-primary)',
              boxShadow: 'var(--shadow-md)',
              borderRadius: 'var(--radius-sm)',
              padding: '0.35rem 0.5rem',
              display: 'flex',
              gap: '0.4rem',
              zIndex: 10
            }}>
              <input
                type="text"
                autoFocus
                placeholder="Type annotation..."
                value={textPrompt.text}
                onChange={e => setTextPrompt({ ...textPrompt, text: e.target.value })}
                onKeyDown={e => {
                  if (e.key === 'Enter') handleCommitText();
                  if (e.key === 'Escape') setTextPrompt(null);
                }}
                style={{
                  fontSize: '0.85rem',
                  border: 'none',
                  outline: 'none',
                  padding: '0.2rem 0.4rem'
                }}
              />
              <button type="button" onClick={handleCommitText} className="btn-primary" style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem' }}>
                Add
              </button>
            </div>
          )}
        </div>

        {/* Caption & Actions Footer */}
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.65rem',
          padding: 'clamp(0.7rem, 2vw, 1rem) clamp(0.75rem, 2.5vw, 1.5rem)',
          paddingBottom: 'max(0.7rem, env(safe-area-inset-bottom, 0px))',
          borderTop: '1px solid var(--border-light)',
          backgroundColor: 'var(--bg-secondary)',
          flexShrink: 0
        }}>
          <input
            type="text"
            placeholder="Add notes or caption for this visual memory..."
            value={caption}
            onChange={e => { setCaption(e.target.value); setIsDirty(true); }}
            style={{
              flex: '1 1 min(100%, 220px)',
              minWidth: 0,
              fontSize: '0.85rem',
              padding: '0.5rem 1rem',
              borderRadius: 'var(--radius-pill)',
              border: '1px solid var(--border-light)'
            }}
          />

          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginLeft: 'auto' }}>
            <button type="button" onClick={handleClose} className="btn-secondary" style={{ padding: '0.55rem 1.25rem' }}>
              Cancel
            </button>
            <button type="button" onClick={handleSave} className="btn-primary" style={{ padding: '0.55rem 1.4rem' }}>
              {initialMode === 'diagram' ? 'Attach Diagram' : 'Attach Drawing'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
