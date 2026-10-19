import React from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { getThemeById } from '../utils/themes';
import { IconPalette } from './Icons';

export function ThemePreviewBanner({ onOpenStudio }) {
  const { previewTheme, applyPreview, cancelPreview } = useTheme();

  if (!previewTheme) return null;

  const themeObj = getThemeById(previewTheme);

  return (
    <div style={{
      position: 'relative',
      zIndex: 101,
      backgroundColor: 'var(--bg-secondary)',
      borderBottom: '1px solid var(--border-light)',
      padding: '0.65rem 1.25rem',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '1rem',
      boxShadow: 'var(--shadow-subtle)',
      animation: 'slideDown 200ms ease'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
        <span style={{
          fontSize: '0.75rem',
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          fontWeight: 600,
          backgroundColor: 'var(--accent-subtle)',
          color: 'var(--accent-color)',
          padding: '0.2rem 0.55rem',
          borderRadius: 'var(--radius-pill)'
        }}>
          Live Preview
        </span>
        <span style={{ fontSize: '0.88rem', color: 'var(--text-primary)', fontWeight: 500 }}>
          Previewing theme: <strong>{themeObj.name}</strong>
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
        {onOpenStudio && (
          <button
            type="button"
            onClick={onOpenStudio}
            className="btn-ghost"
            style={{ fontSize: '0.85rem', gap: '0.4rem' }}
          >
            <IconPalette size={15} />
            <span>Theme Studio</span>
          </button>
        )}
        <button
          type="button"
          onClick={cancelPreview}
          className="btn-secondary"
          style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }}
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={applyPreview}
          className="btn-primary"
          style={{ padding: '0.45rem 1.15rem', fontSize: '0.85rem' }}
        >
          Apply Theme
        </button>
      </div>
    </div>
  );
}
