import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { api } from '../services/api';
import { useAuth } from './AuthContext';
import { getThemeById } from '../utils/themes';
import {
  DEFAULT_WALLPAPER,
  WALLPAPER_PRESETS,
  normalizeWallpaper,
  resolveWallpaperVisuals
} from '../utils/wallpapers';
import { getLibraryWallpaper, listLibraryWallpapers } from '../utils/wallpaperLibrary';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const { currentUser } = useAuth();

  // Active theme (default soft-aesthetic, backward compatible with light/dark)
  const [theme, setThemeState] = useState(() => {
    const saved = localStorage.getItem('mydiary_theme');
    if (!saved || saved === 'light') return 'soft-aesthetic';
    if (saved === 'dark') return 'dark-academia';
    return saved;
  });

  // Temporary preview theme (null when not previewing)
  const [previewTheme, setPreviewTheme] = useState(null);

  // Wallpaper state
  const [wallpaper, setWallpaperState] = useState(() => {
    try {
      const saved = localStorage.getItem('mydiary_wallpaper');
      return saved ? normalizeWallpaper(JSON.parse(saved)) : { ...DEFAULT_WALLPAPER };
    } catch {
      return { ...DEFAULT_WALLPAPER };
    }
  });
  const [previewWallpaper, setPreviewWallpaper] = useState(null);
  const [wallpaperStorageError, setWallpaperStorageError] = useState(null);
  const [resolvedCustomUrlMap, setResolvedCustomUrlMap] = useState({});
  const [currentHour, setCurrentHour] = useState(() => new Date().getHours());
  const [shuffledSelection, setShuffledSelection] = useState(null);

  // Accent color (keep accent color mode as it is!)
  const [accentColor, setAccentColorState] = useState(() => localStorage.getItem('mydiary_accent') || 'mauve');

  // Font size
  const [fontSize, setFontSizeState] = useState(() => localStorage.getItem('mydiary_fontSize') || 'normal');

  // Page style (paper style)
  const [pageStyle, setPageStyleState] = useState(() => localStorage.getItem('mydiary_pageStyle') || 'clean');

  // Curated font family
  const [fontFamily, setFontFamilyState] = useState(() => localStorage.getItem('mydiary_fontFamily') || 'cormorant');

  // Decorative textures/elements toggle
  const [decorationsEnabled, setDecorationsEnabledState] = useState(() => {
    const saved = localStorage.getItem('mydiary_decorations');
    return saved !== null ? saved === 'true' : true;
  });

  // The effective theme displayed right now (live preview takes precedence)
  const effectiveThemeId = previewTheme || theme;
  const currentThemeObj = useMemo(() => getThemeById(effectiveThemeId), [effectiveThemeId]);

  const effectiveWallpaper = useMemo(() => {
    if (previewWallpaper) return normalizeWallpaper(previewWallpaper);
    if (wallpaper.shuffleMode && !wallpaper.autoDayNight && shuffledSelection) {
      return normalizeWallpaper({ ...wallpaper, ...shuffledSelection });
    }
    return normalizeWallpaper(wallpaper);
  }, [previewWallpaper, shuffledSelection, wallpaper]);

  // Shuffle wallpaper on initial load if shuffleMode is enabled (and not autoDayNight)
  useEffect(() => {
    let active = true;
    if (!wallpaper.shuffleMode || wallpaper.autoDayNight) {
      return;
    }
    (async () => {
      try {
        const lib = await listLibraryWallpapers();
        const pool = [
          ...WALLPAPER_PRESETS.map(p => ({ type: 'preset', presetId: p.id, customLibraryId: null, customUrl: '' })),
          ...lib.map(item => ({ type: 'custom', presetId: null, customLibraryId: item.id, customUrl: '' }))
        ];
        if (active && pool.length > 0) {
          const pick = pool[Math.floor(Math.random() * pool.length)];
          setShuffledSelection(pick);
        }
      } catch {
        if (active && WALLPAPER_PRESETS.length > 0) {
          const pick = WALLPAPER_PRESETS[Math.floor(Math.random() * WALLPAPER_PRESETS.length)];
          setShuffledSelection({ type: 'preset', presetId: pick.id, customLibraryId: null, customUrl: '' });
        }
      }
    })();
    return () => { active = false; };
  }, [wallpaper.shuffleMode, wallpaper.autoDayNight]);

  // Resolve IndexedDB custom wallpaper when customLibraryId is set
  useEffect(() => {
    let active = true;
    const libId = effectiveWallpaper.type === 'custom' ? effectiveWallpaper.customLibraryId : null;
    if (!libId || resolvedCustomUrlMap[libId]) {
      return;
    }
    getLibraryWallpaper(libId)
      .then(item => {
        if (active && item?.dataUrl) {
          setResolvedCustomUrlMap(prev => ({ ...prev, [libId]: item.dataUrl }));
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, [effectiveWallpaper.type, effectiveWallpaper.customLibraryId, resolvedCustomUrlMap]);

  const resolvedCustomUrl =
    effectiveWallpaper.type === 'custom' && effectiveWallpaper.customLibraryId
      ? (resolvedCustomUrlMap[effectiveWallpaper.customLibraryId] || '')
      : '';

  // Keep currentHour fresh when autoDayNight is active
  useEffect(() => {
    if (!effectiveWallpaper.autoDayNight) return;
    const id = setInterval(() => setCurrentHour(new Date().getHours()), 60_000);
    return () => clearInterval(id);
  }, [effectiveWallpaper.autoDayNight]);

  const activeWallpaperVisuals = useMemo(
    () => resolveWallpaperVisuals(effectiveWallpaper, { resolvedCustomUrl, hour: currentHour }),
    [effectiveWallpaper, resolvedCustomUrl, currentHour]
  );

  // Apply attributes to DOM root
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', effectiveThemeId);
    document.body.setAttribute('data-theme', effectiveThemeId);
    if (currentThemeObj?.isDark) {
      document.documentElement.setAttribute('data-theme-dark', 'true');
    } else {
      document.documentElement.removeAttribute('data-theme-dark');
    }
    if (!previewTheme) {
      localStorage.setItem('mydiary_theme', theme);
    }
  }, [effectiveThemeId, previewTheme, theme, currentThemeObj]);

  useEffect(() => {
    if (activeWallpaperVisuals.active) {
      document.documentElement.setAttribute('data-has-wallpaper', 'true');
      document.documentElement.setAttribute(
        'data-wallpaper-glass',
        effectiveWallpaper.glassCards ? 'true' : 'false'
      );
    } else {
      document.documentElement.removeAttribute('data-has-wallpaper');
      document.documentElement.removeAttribute('data-wallpaper-glass');
    }
  }, [activeWallpaperVisuals.active, effectiveWallpaper.glassCards]);

  useEffect(() => {
    document.documentElement.setAttribute('data-accent', accentColor);
    localStorage.setItem('mydiary_accent', accentColor);
  }, [accentColor]);

  useEffect(() => {
    document.documentElement.setAttribute('data-font-size', fontSize);
    localStorage.setItem('mydiary_fontSize', fontSize);
  }, [fontSize]);

  useEffect(() => {
    document.documentElement.setAttribute('data-font-family', fontFamily);
    localStorage.setItem('mydiary_fontFamily', fontFamily);
  }, [fontFamily]);

  useEffect(() => {
    document.documentElement.setAttribute('data-decorations', decorationsEnabled ? 'true' : 'false');
    localStorage.setItem('mydiary_decorations', decorationsEnabled ? 'true' : 'false');
  }, [decorationsEnabled]);

  useEffect(() => {
    localStorage.setItem('mydiary_pageStyle', pageStyle);
  }, [pageStyle]);

  // Sync preferences from backend when user logs in
  useEffect(() => {
    if (currentUser) {
      api.getPreferences()
        .then(pref => {
          if (pref) {
            if (pref.theme) {
              const mapped = pref.theme === 'light' ? 'soft-aesthetic' : (pref.theme === 'dark' ? 'dark-academia' : pref.theme);
              setThemeState(mapped);
            }
            if (pref.accentColor) setAccentColorState(pref.accentColor);
            if (pref.fontSize) setFontSizeState(pref.fontSize);
            if (pref.pageStyle) setPageStyleState(pref.pageStyle);
            if (pref.fontFamily) setFontFamilyState(pref.fontFamily);
            if (pref.decorationsEnabled !== undefined) setDecorationsEnabledState(Boolean(pref.decorationsEnabled));
            if (pref.wallpaperConfig) {
              try {
                const parsedWp = normalizeWallpaper(JSON.parse(pref.wallpaperConfig));
                setWallpaperState(parsedWp);
                localStorage.setItem('mydiary_wallpaper', JSON.stringify(parsedWp));
              } catch {
                // Ignore malformed backend wallpaper config
              }
            }
          }
        })
        .catch(err => console.error('Failed to load user preferences:', err.message));
    }
  }, [currentUser]);

  const persistWallpaper = (nextWp) => {
    const normalized = normalizeWallpaper(nextWp);
    setWallpaperStorageError(null);
    try {
      localStorage.setItem('mydiary_wallpaper', JSON.stringify(normalized));
    } catch {
      setWallpaperStorageError('Browser storage limit reached for this wallpaper image. Try a smaller image.');
      return false;
    }
    setWallpaperState(normalized);
    setPreviewWallpaper(null);
    if (!normalized.shuffleMode) {
      setShuffledSelection(null);
    }

    if (currentUser) {
      const serialized = JSON.stringify(normalized);
      // Sync preset, URL, or reasonably sized wallpapers (< 500 KB) to backend preferences
      const payloadWp = serialized.length <= 512_000 ? serialized : undefined;
      api.updatePreferences({
        theme,
        accentColor,
        fontSize,
        pageStyle,
        ...(payloadWp !== undefined ? { wallpaperConfig: payloadWp } : {})
      }).catch(err => console.error('Failed to sync wallpaper to backend:', err.message));
    }
    return true;
  };

  // Persist updates to backend if logged in
  const updatePreferences = async (updates) => {
    if (updates.theme !== undefined) {
      setThemeState(updates.theme);
      setPreviewTheme(null);
    }
    if (updates.accentColor !== undefined) setAccentColorState(updates.accentColor);
    if (updates.fontSize !== undefined) setFontSizeState(updates.fontSize);
    if (updates.pageStyle !== undefined) setPageStyleState(updates.pageStyle);
    if (updates.fontFamily !== undefined) setFontFamilyState(updates.fontFamily);
    if (updates.decorationsEnabled !== undefined) setDecorationsEnabledState(updates.decorationsEnabled);

    if (currentUser) {
      try {
        await api.updatePreferences({
          theme: updates.theme !== undefined ? updates.theme : theme,
          accentColor: updates.accentColor !== undefined ? updates.accentColor : accentColor,
          fontSize: updates.fontSize !== undefined ? updates.fontSize : fontSize,
          pageStyle: updates.pageStyle !== undefined ? updates.pageStyle : pageStyle,
          fontFamily: updates.fontFamily !== undefined ? updates.fontFamily : fontFamily,
          decorationsEnabled: updates.decorationsEnabled !== undefined ? updates.decorationsEnabled : decorationsEnabled
        });
      } catch (err) {
        console.error('Failed to sync preferences to backend:', err.message);
      }
    }
  };

  // Preview flow
  const startPreview = (themeId) => {
    setPreviewTheme(themeId);
  };

  const applyPreview = () => {
    if (previewTheme) {
      updatePreferences({ theme: previewTheme });
      setPreviewTheme(null);
    }
  };

  const cancelPreview = () => {
    setPreviewTheme(null);
  };

  const setWallpaper = (nextWp) => persistWallpaper(nextWp);

  const updateWallpaper = (patch) => {
    const merged = normalizeWallpaper({ ...wallpaper, ...patch });
    return persistWallpaper(merged);
  };

  const resetWallpaper = () => persistWallpaper({ ...DEFAULT_WALLPAPER });

  const startWallpaperPreview = (wp) => {
    setPreviewWallpaper(normalizeWallpaper(wp));
  };

  const applyWallpaperPreview = () => {
    if (previewWallpaper) {
      persistWallpaper(previewWallpaper);
      setPreviewWallpaper(null);
    }
  };

  const cancelWallpaperPreview = () => {
    setPreviewWallpaper(null);
  };

  // Reset all personalization to original default
  const resetToDefault = () => {
    updatePreferences({
      theme: 'soft-aesthetic',
      accentColor: 'mauve',
      fontSize: 'normal',
      pageStyle: 'clean',
      fontFamily: 'cormorant',
      decorationsEnabled: true
    });
    persistWallpaper({ ...DEFAULT_WALLPAPER });
    setPreviewTheme(null);
    setPreviewWallpaper(null);
  };

  return (
    <ThemeContext.Provider value={{
      theme,
      effectiveThemeId,
      currentThemeObj,
      previewTheme,
      wallpaper,
      previewWallpaper,
      effectiveWallpaper,
      resolvedCustomUrl,
      activeWallpaperVisuals,
      wallpaperStorageError,
      accentColor,
      fontSize,
      pageStyle,
      fontFamily,
      decorationsEnabled,
      setTheme: (t) => updatePreferences({ theme: t }),
      setAccentColor: (a) => updatePreferences({ accentColor: a }),
      setFontSize: (s) => updatePreferences({ fontSize: s }),
      setPageStyle: (p) => updatePreferences({ pageStyle: p }),
      setFontFamily: (f) => updatePreferences({ fontFamily: f }),
      setDecorationsEnabled: (d) => updatePreferences({ decorationsEnabled: d }),
      setWallpaper,
      updateWallpaper,
      resetWallpaper,
      startWallpaperPreview,
      applyWallpaperPreview,
      cancelWallpaperPreview,
      startPreview,
      applyPreview,
      cancelPreview,
      resetToDefault,
      updatePreferences
    }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
