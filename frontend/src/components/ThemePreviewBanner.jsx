import React from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { getThemeById } from '../utils/themes';
import { getWallpaperDisplayName } from '../utils/wallpapers';
import { IconPalette, IconWallpaper } from './Icons';

export function ThemePreviewBanner({ onOpenStudio, onOpenWallpaper }) {
  const {
    previewTheme,
    applyPreview,
    cancelPreview,
    previewWallpaper,
    applyWallpaperPreview,
    cancelWallpaperPreview
  } = useTheme();

  if (!previewTheme && !previewWallpaper) return null;

  const isThemePreview = Boolean(previewTheme);
  const themeObj = isThemePreview ? getThemeById(previewTheme) : null;
  const wallpaperLabel = previewWallpaper ? getWallpaperDisplayName(previewWallpaper) : '';

  const handleOpenStudio = () => {
    if (isThemePreview && onOpenStudio) {
      onOpenStudio();
    } else if (!isThemePreview && onOpenWallpaper) {
      onOpenWallpaper();
    } else if (onOpenStudio) {
      onOpenStudio();
    }
  };

  const handleCancel = () => {
    if (previewTheme) cancelPreview();
    if (previewWallpaper) cancelWallpaperPreview();
  };

  const handleApply = () => {
    if (previewTheme) applyPreview();
    if (previewWallpaper) applyWallpaperPreview();
  };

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
      flexWrap: 'wrap',
      gap: '1rem',
      boxShadow: 'var(--shadow-subtle)',
      animation: 'fadeIn 180ms ease'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
        <span style={{
          fontSize: '0.72rem',
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          fontWeight: 700,
          backgroundColor: 'var(--accent-tint)',
          color: 'var(--accent-primary)',
          padding: '0.2rem 0.6rem',
          borderRadius: 'var(--radius-pill)'
        }}>
          Live Preview
        </span>
        <span style={{ fontSize: '0.88rem', color: 'var(--text-primary)', fontWeight: 500 }}>
          {isThemePreview ? (
            <>Previewing theme: <strong>{themeObj?.name}</strong></>
          ) : (
            <>Previewing wallpaper: <strong>{wallpaperLabel}</strong></>
          )}
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
        {(onOpenStudio || onOpenWallpaper) && (
          <button
            type="button"
            onClick={handleOpenStudio}
            className="btn-ghost"
            style={{ fontSize: '0.85rem', gap: '0.4rem' }}
          >
            {isThemePreview ? <IconPalette size={15} /> : <IconWallpaper size={15} />}
            <span>{isThemePreview ? 'Theme Studio' : 'Wallpaper Studio'}</span>
          </button>
        )}
        <button
          type="button"
          onClick={handleCancel}
          className="btn-secondary"
          style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }}
        >
          Revert
        </button>
        <button
          type="button"
          onClick={handleApply}
          className="btn-primary"
          style={{ padding: '0.45rem 1.15rem', fontSize: '0.85rem' }}
        >
          {isThemePreview ? 'Apply Theme' : 'Apply Wallpaper'}
        </button>
      </div>
    </div>
  );
}
