import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { api } from '../services/api';
import { useAuth } from './AuthContext';
import { getThemeById } from '../utils/themes';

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
  }, [effectiveThemeId, previewTheme, theme]);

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
          }
        })
        .catch(err => console.error('Failed to load user preferences:', err.message));
    }
  }, [currentUser]);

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
          pageStyle: updates.pageStyle !== undefined ? updates.pageStyle : pageStyle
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
    setPreviewTheme(null);
  };

  return (
    <ThemeContext.Provider value={{
      theme,
      effectiveThemeId,
      currentThemeObj,
      previewTheme,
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
