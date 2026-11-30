import React from 'react';
import { useTheme } from '../contexts/ThemeContext';

export function WallpaperLayer({ customClassName = '', showVignette = true }) {
  const { activeWallpaperVisuals } = useTheme();
  const {
    active,
    imageStyle,
    scrimOpacity,
    vignetteOpacity,
    tintOpacity,
    ambientMotion
  } = activeWallpaperVisuals || {};

  if (!active || !imageStyle) return null;

  return (
    <div className={`mydiary-wallpaper-layer ${customClassName}`.trim()} aria-hidden="true">
      <div
        className={`mydiary-wallpaper-image ${ambientMotion ? 'mydiary-wallpaper-drift' : ''}`.trim()}
        style={imageStyle}
      />
      {tintOpacity > 0 && (
        <div
          className="mydiary-wallpaper-tint"
          style={{
            backgroundColor: 'var(--bg-primary)',
            opacity: tintOpacity
          }}
        />
      )}
      {scrimOpacity > 0 && (
        <div
          className="mydiary-wallpaper-scrim"
          style={{
            backgroundColor: `rgba(0, 0, 0, ${scrimOpacity})`
          }}
        />
      )}
      {showVignette && vignetteOpacity > 0 && (
        <div
          className="mydiary-wallpaper-vignette"
          style={{
            background: `radial-gradient(circle at center, transparent 42%, rgba(0, 0, 0, ${vignetteOpacity}) 100%)`
          }}
        />
      )}
    </div>
  );
}
