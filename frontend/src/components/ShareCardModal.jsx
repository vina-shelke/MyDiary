import React, { useState, useEffect, useRef } from 'react';
import { formatEntryDate } from '../utils/date';
import { parseEntryMetadata } from '../utils/entryMetadata';
import { markdownToPlainPreview } from '../utils/markdown';
import { exportOrShareFile } from '../utils/nativeShare';
import { IconClose, IconDownload, IconShare } from './Icons';

const CARD_THEMES = [
  { id: 'ivory', label: 'Warm Ivory', bg: '#FBF9F5', card: '#FFFFFF', text: '#2C2623', muted: '#7A726D', accent: '#946F7A', border: '#E8E2D8' },
  { id: 'midnight', label: 'Starlit Ink', bg: '#121521', card: '#1A1E30', text: '#F2F0FA', muted: '#9EA4C0', accent: '#B8A8CC', border: '#2D334D' },
  { id: 'sage', label: 'Botanical Sage', bg: '#EFF5F0', card: '#FAFDFB', text: '#233627', muted: '#607B66', accent: '#526E55', border: '#D4E2D7' },
  { id: 'blush', label: 'Rosewood Letter', bg: '#FDF3F5', card: '#FFFFFF', text: '#3A2129', muted: '#8E6672', accent: '#A65B68', border: '#EED6DD' }
];

export function ShareCardModal({ isOpen, onClose, entry }) {
  const [cardThemeId, setCardThemeId] = useState('ivory');
  const [includeDate, setIncludeDate] = useState(true);
  const [includeMood, setIncludeMood] = useState(true);
  const [quoteText, setQuoteText] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const canvasRef = useRef(null);

  useEffect(() => {
    if (isOpen && entry) {
      const { cleanContent } = parseEntryMetadata(entry);
      const plain = markdownToPlainPreview(cleanContent);
      setQuoteText(plain.slice(0, 260));
      setCustomTitle(entry.title || 'Quiet Reflection');
    }
  }, [isOpen, entry]);

  const activeTheme = CARD_THEMES.find(t => t.id === cardThemeId) || CARD_THEMES[0];

  useEffect(() => {
    if (!isOpen || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1080;
    const H = 1080;
    canvas.width = W;
    canvas.height = H;

    // Outer background
    ctx.fillStyle = activeTheme.bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle decorative frame
    ctx.fillStyle = activeTheme.card;
    ctx.strokeStyle = activeTheme.border;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(72, 72, W - 144, H - 144, 28);
    ctx.fill();
    ctx.stroke();

    // Accent bar
    ctx.fillStyle = activeTheme.accent;
    ctx.fillRect(140, 148, 72, 5);

    // Date / Mood header
    let yCursor = 198;
    const metaParts = [];
    if (includeDate && entry?.entryDate) metaParts.push(formatEntryDate(entry.entryDate));
    if (includeMood && entry?.mood) metaParts.push(`Mood: ${entry.mood}`);

    if (metaParts.length > 0) {
      ctx.fillStyle = activeTheme.muted;
      ctx.font = '600 26px "Plus Jakarta Sans", -apple-system, sans-serif';
      ctx.fillText(metaParts.join('   ·   ').toUpperCase(), 140, yCursor);
      yCursor += 64;
    }

    // Title
    ctx.fillStyle = activeTheme.text;
    ctx.font = '700 52px Georgia, serif';
    const titleLines = wrapText(ctx, customTitle || 'Quiet Reflection', W - 280);
    for (const line of titleLines.slice(0, 2)) {
      ctx.fillText(line, 140, yCursor);
      yCursor += 64;
    }

    yCursor += 24;

    // Passage body
    ctx.fillStyle = activeTheme.text;
    ctx.font = 'italic 36px Georgia, serif';
    const bodyLines = wrapText(ctx, `“${quoteText || '...'}”`, W - 280);
    for (const line of bodyLines.slice(0, 9)) {
      ctx.fillText(line, 140, yCursor);
      yCursor += 52;
    }

    // Footer signature
    ctx.fillStyle = activeTheme.muted;
    ctx.font = '500 24px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillText('MyDiary · Keepsake Passage', 140, H - 135);
  }, [isOpen, activeTheme, includeDate, includeMood, quoteText, customTitle, entry]);

  if (!isOpen || !entry) return null;

  const handleDownloadPng = () => {
    if (!canvasRef.current) return;
    canvasRef.current.toBlob(async (blob) => {
      if (!blob) return;
      await exportOrShareFile({
        filename: `mydiary-card-${entry.entryDate || 'memory'}.png`,
        blob,
        mimeType: 'image/png',
        title: 'MyDiary Keepsake Card'
      });
    }, 'image/png');
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 1180 }}>
      <div
        className="modal-content"
        onClick={e => e.stopPropagation()}
        style={{
          maxWidth: '780px',
          width: '96vw',
          maxHeight: '92dvh',
          display: 'flex',
          flexDirection: 'column',
          padding: 0,
          overflow: 'hidden'
        }}
      >
        <div style={{
          padding: '1rem 1.4rem',
          borderBottom: '1px solid var(--border-light)',
          backgroundColor: 'var(--bg-secondary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <IconShare size={18} style={{ color: 'var(--accent-primary)' }} />
            <h2 style={{ fontSize: '1.2rem', fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>
              Create Keepsake Share Card
            </h2>
          </div>
          <button type="button" onClick={onClose} className="btn-ghost" aria-label="Close" style={{ padding: '0.35rem' }}>
            <IconClose size={20} />
          </button>
        </div>

        <div style={{
          flex: 1,
          overflowY: 'auto',
          padding: 'clamp(0.9rem, 2.5vw, 1.25rem)',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
          gap: '1.25rem',
          alignItems: 'start'
        }}>
          {/* Canvas Preview */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
            <canvas
              ref={canvasRef}
              style={{
                width: '100%',
                maxWidth: '340px',
                aspectRatio: '1 / 1',
                borderRadius: 'var(--radius-md)',
                boxShadow: 'var(--shadow-elevated)',
                border: '1px solid var(--border-light)'
              }}
            />
            <button type="button" onClick={handleDownloadPng} className="btn-primary" style={{ width: '100%', maxWidth: '340px' }}>
              <IconDownload size={15} /> Download PNG Card
            </button>
          </div>

          {/* Customization Controls */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                Card Palette
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                {CARD_THEMES.map(t => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setCardThemeId(t.id)}
                    style={{
                      padding: '0.32rem 0.65rem',
                      fontSize: '0.78rem',
                      borderRadius: 'var(--radius-sm)',
                      border: '1.5px solid',
                      borderColor: cardThemeId === t.id ? 'var(--accent-primary)' : 'var(--border-light)',
                      backgroundColor: cardThemeId === t.id ? 'var(--accent-tint)' : 'var(--bg-secondary)',
                      color: 'var(--text-primary)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem'
                    }}
                  >
                    <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: t.bg, border: '1px solid rgba(0,0,0,0.2)' }} />
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>
                Card Title
              </label>
              <input
                type="text"
                value={customTitle}
                onChange={e => setCustomTitle(e.target.value)}
                style={{ width: '100%', fontSize: '0.85rem', padding: '0.45rem 0.7rem' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>
                Passage / Quote (editable for privacy)
              </label>
              <textarea
                rows={4}
                value={quoteText}
                onChange={e => setQuoteText(e.target.value)}
                maxLength={320}
                style={{ width: '100%', fontSize: '0.85rem', padding: '0.55rem 0.7rem', resize: 'vertical' }}
              />
            </div>

            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', cursor: 'pointer' }}>
                <input type="checkbox" checked={includeDate} onChange={e => setIncludeDate(e.target.checked)} />
                <span>Show Date</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', cursor: 'pointer' }}>
                <input type="checkbox" checked={includeMood} onChange={e => setIncludeMood(e.target.checked)} />
                <span>Show Mood</span>
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function wrapText(ctx, text, maxWidth) {
  const words = String(text || '').split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}
