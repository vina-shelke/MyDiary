import React from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { resolveWallpaperVisuals } from '../utils/wallpapers';

export function WallpaperLayer() {
  const { effectiveWallpaper } = useTheme();
  const { active, imageStyle, scrimOpacity } = resolveWallpaperVisuals(effectiveWallpaper);

  if (!active || !imageStyle) return null;

  return (
    <div className="mydiary-wallpaper-layer" aria-hidden="true">
      <div
        className="mydiary-wallpaper-image"
        style={imageStyle}
      />
      {scrimOpacity > 0 && (
        <div
          className="mydiary-wallpaper-scrim"
          style={{
            backgroundColor: `rgba(0, 0, 0, ${scrimOpacity})`
          }}
        />
      )}
    </div>
  );
}
