import React from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { getThemeById } from '../utils/themes';

export function ThemePreviewBanner({ onOpenStudio }) {
  const { previewTheme, applyPreview, cancelPreview } = useTheme();

  if (!previewTheme) return null;

  const themeObj = getThemeById(previewTheme);

  return (
    <div style={{
      position: 'relative',
      zIndex: 101,
      backgroundColor: 'var(--bg-secondary)',
      borderBottom: '2px solid var(--accent-primary)',
      padding: '0.65rem 1.25rem',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '1rem',
      boxShadow: 'var(--shadow-elevated)',
      animation: 'slideDown 200ms ease'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
        <span style={{
          fontSize: '0.75rem',
          textTransform: 'uppercase',
          letterSpacing: '0.08em',
          fontWeight: 700,
          backgroundColor: 'var(--accent-tint)',
          color: 'var(--accent-primary)',
          padding: '0.2rem 0.55rem',
          borderRadius: 'var(--radius-sm)'
        }}>
          Live Preview
        </span>
        <span style={{ fontSize: '0.9rem', color: 'var(--text-primary)', fontWeight: 500 }}>
          Previewing: <strong>{themeObj.name}</strong> ({themeObj.categoryLabel})
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
        {onOpenStudio && (
          <button
            type="button"
            onClick={onOpenStudio}
            className="btn-ghost"
            style={{ fontSize: '0.85rem' }}
          >
            All Themes
          </button>
        )}
        <button
          type="button"
          onClick={cancelPreview}
          className="btn-secondary"
          style={{ padding: '0.4rem 0.85rem', fontSize: '0.85rem' }}
        >
          Cancel & Revert
        </button>
        <button
          type="button"
          onClick={applyPreview}
          className="btn-primary"
          style={{ padding: '0.4rem 1rem', fontSize: '0.85rem' }}
        >
          Apply Theme ✓
        </button>
      </div>
    </div>
  );
}
