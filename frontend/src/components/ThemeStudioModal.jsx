import React, { useState, useEffect } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { THEMES, THEME_CATEGORIES, FONT_FAMILIES, getThemeById } from '../utils/themes';
import {
  WALLPAPER_PRESETS,
  WALLPAPER_CATEGORIES,
  WALLPAPER_POSITIONS,
  getWallpaperDisplayName,
  compressWallpaperImage
} from '../utils/wallpapers';
import {
  listLibraryWallpapers,
  saveLibraryWallpaper,
  deleteLibraryWallpaper
} from '../utils/wallpaperLibrary';
import {
  IconClose,
  IconSearch,
  IconSun,
  IconMoon,
  IconCheck,
  IconUpload,
  IconLink,
  IconWallpaper,
  IconTrash
} from './Icons';

const ACCENTS = [
  { id: 'mauve', label: 'Dusty Mauve', color: '#946F7A' },
  { id: 'lavender', label: 'Muted Lavender', color: '#756687' },
  { id: 'terracotta', label: 'Terracotta', color: '#A3624E' },
  { id: 'sage', label: 'Vintage Sage', color: '#637765' },
  { id: 'slate', label: 'Soft Slate', color: '#596778' }
];

const FONT_SIZES = [
  { id: 'small', label: 'Compact' },
  { id: 'normal', label: 'Default' },
  { id: 'large', label: 'Generous' }
];

const PAGE_STYLES = [
  { id: 'clean', label: 'Clean Ivory' },
  { id: 'lined', label: 'Ruled Notebook' },
  { id: 'textured', label: 'Subtle Grain' },
  { id: 'grid', label: 'Delicate Grid' }
];

export function ThemeStudioModal({ isOpen, onClose, initialTab = 'gallery' }) {
  const {
    theme,
    currentThemeObj,
    previewTheme,
    wallpaper,
    previewWallpaper,
    wallpaperStorageError,
    accentColor,
    fontSize,
    pageStyle,
    fontFamily,
    decorationsEnabled,
    setTheme,
    setAccentColor,
    setFontSize,
    setPageStyle,
    setFontFamily,
    setDecorationsEnabled,
    setWallpaper,
    updateWallpaper,
    resetWallpaper,
    startWallpaperPreview,
    applyWallpaperPreview,
    cancelWallpaperPreview,
    startPreview,
    applyPreview,
    cancelPreview,
    resetToDefault
  } = useTheme();

  // Navigation tab in modal: 'gallery' | 'wallpaper' | 'customize'
  const [activeTab, setActiveTab] = useState(initialTab);

  // Sync activeTab when modal opens with a specific initialTab
  useEffect(() => {
    if (isOpen && initialTab) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  // Filter & search states
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Wallpaper states
  const [wallpaperCategory, setWallpaperCategory] = useState('all');
  const [customUrlInput, setCustomUrlInput] = useState('');
  const [wallpaperStatus, setWallpaperStatus] = useState('');
  const [uploadingWallpaper, setUploadingWallpaper] = useState(false);
  const [libraryWallpapers, setLibraryWallpapers] = useState([]);

  useEffect(() => {
    if (isOpen && activeTab === 'wallpaper') {
      listLibraryWallpapers().then(setLibraryWallpapers).catch(() => {});
    }
  }, [isOpen, activeTab]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Filter themes
  const filteredThemes = THEMES.filter(t => {
    const matchesCategory = selectedCategory === 'all' || t.category === selectedCategory;
    const query = searchQuery.trim().toLowerCase();
    const matchesQuery = !query ||
      t.name.toLowerCase().includes(query) ||
      t.description.toLowerCase().includes(query) ||
      t.categoryLabel.toLowerCase().includes(query);
    return matchesCategory && matchesQuery;
  });

  // Filter wallpaper presets
  const filteredWallpapers = WALLPAPER_PRESETS.filter(wp => {
    return wallpaperCategory === 'all' || wp.category === wallpaperCategory;
  });

  const handleApplyTheme = (themeId) => {
    setTheme(themeId);
    onClose();
  };

  const handlePreviewTheme = (themeId) => {
    startPreview(themeId);
  };

  const handleLiveDemoInDiary = (themeId) => {
    startPreview(themeId);
    onClose();
  };

  const buildPresetWallpaperConfig = (preset) => ({
    ...wallpaper,
    type: 'preset',
    presetId: preset.id,
    customLibraryId: null,
    customUrl: '',
    autoDayNight: false,
    opacity: preset.defaultOpacity ?? 80,
    fit: preset.backgroundRepeat === 'repeat' ? 'tile' : 'cover'
  });

  const handleSelectPresetWallpaper = (preset) => {
    setWallpaperStatus('');
    setWallpaper(buildPresetWallpaperConfig(preset));
  };

  const handlePreviewPresetWallpaper = (preset, closeAfter = false) => {
    setWallpaperStatus('');
    startWallpaperPreview(buildPresetWallpaperConfig(preset));
    if (closeAfter) onClose();
  };

  const handleWallpaperUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingWallpaper(true);
    setWallpaperStatus('');
    try {
      const dataUrl = await compressWallpaperImage(file);
      const savedItem = await saveLibraryWallpaper({ name: file.name, dataUrl });
      const nextLib = await listLibraryWallpapers();
      setLibraryWallpapers(nextLib);

      const ok = setWallpaper({
        ...wallpaper,
        type: 'custom',
        presetId: null,
        customLibraryId: savedItem.id,
        customUrl: '',
        autoDayNight: false,
        opacity: wallpaper.type === 'none' ? 80 : wallpaper.opacity,
        fit: 'cover'
      });
      if (ok) {
        setWallpaperStatus(`Saved "${file.name}" to your wallpaper library & applied it.`);
      }
    } catch (err) {
      setWallpaperStatus(err.message || 'Failed to load wallpaper image.');
    } finally {
      setUploadingWallpaper(false);
      e.target.value = '';
    }
  };

  const handleSelectLibraryWallpaper = (item) => {
    setWallpaperStatus('');
    setWallpaper({
      ...wallpaper,
      type: 'custom',
      presetId: null,
      customLibraryId: item.id,
      customUrl: '',
      autoDayNight: false,
      opacity: wallpaper.type === 'none' ? 80 : wallpaper.opacity,
      fit: 'cover'
    });
  };

  const handleDeleteLibraryWallpaper = async (id, e) => {
    e.stopPropagation();
    await deleteLibraryWallpaper(id);
    const nextLib = await listLibraryWallpapers();
    setLibraryWallpapers(nextLib);
    if (wallpaper.customLibraryId === id) {
      resetWallpaper();
      setWallpaperStatus('Deleted custom wallpaper.');
    }
  };

  const handleApplyCustomUrl = (e) => {
    e.preventDefault();
    const trimmed = customUrlInput.trim();
    if (!trimmed) {
      setWallpaperStatus('Please enter an image URL first.');
      return;
    }
    if (!/^https?:\/\/|^data:image\//i.test(trimmed)) {
      setWallpaperStatus('Please enter a valid http(s):// image URL.');
      return;
    }
    setWallpaperStatus('');
    setWallpaper({
      ...wallpaper,
      type: 'custom',
      presetId: null,
      customLibraryId: null,
      customUrl: trimmed,
      autoDayNight: false,
      opacity: wallpaper.type === 'none' ? 80 : wallpaper.opacity,
      fit: 'cover'
    });
    setCustomUrlInput('');
    setWallpaperStatus('Custom image URL wallpaper applied!');
  };

  const isDarkMode = currentThemeObj?.isDark || theme === 'dark-academia' || theme === 'dark';

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 1050 }}>
      <div
        className="modal-content"
        role="dialog"
        aria-modal="true"
        aria-label="Theme and Wallpaper Studio"
        style={{
          maxWidth: '1060px',
          width: '96vw',
          height: '92dvh',
          maxHeight: '92dvh',
          display: 'flex',
          flexDirection: 'column',
          padding: 0,
          overflow: 'hidden'
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Top Header */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '0.75rem',
          padding: 'clamp(0.9rem, 2vw, 1.25rem) clamp(1rem, 3vw, 1.75rem)',
          borderBottom: '1px solid var(--border-light)',
          backgroundColor: 'var(--bg-secondary)',
          flexShrink: 0
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', flexWrap: 'wrap' }}>
            <div style={{ minWidth: 0, flex: '1 1 200px' }}>
              <h2 style={{ fontSize: 'clamp(1.2rem, 3.5vw, 1.45rem)', fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>
                MyDiary Theme &amp; Wallpaper Studio
              </h2>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: '0.2rem 0 0 0' }}>
                Transform your personal journal with 20 themes, scenic wallpapers &amp; custom styling
              </p>
            </div>

            <button onClick={onClose} className="btn-ghost" aria-label="Close studio" style={{ padding: '0.4rem', flexShrink: 0, marginLeft: 'auto' }}>
              <IconClose size={20} />
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            {/* Gallery vs Wallpapers vs Customization Tabs */}
            <div style={{
              display: 'flex',
              flexWrap: 'wrap',
              backgroundColor: 'var(--bg-card)',
              borderRadius: 'var(--radius-md)',
              padding: '0.25rem',
              border: '1px solid var(--border-subtle)',
              gap: '0.15rem'
            }}>
              <button
                type="button"
                onClick={() => setActiveTab('gallery')}
                style={{
                  padding: '0.4rem 0.9rem',
                  fontSize: '0.825rem',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: activeTab === 'gallery' ? 'var(--accent-primary)' : 'transparent',
                  color: activeTab === 'gallery' ? 'var(--accent-text)' : 'var(--text-secondary)',
                  fontWeight: activeTab === 'gallery' ? 600 : 400,
                  border: 'none',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                Theme Gallery (20)
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('wallpaper')}
                style={{
                  padding: '0.4rem 0.9rem',
                  fontSize: '0.825rem',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: activeTab === 'wallpaper' ? 'var(--accent-primary)' : 'transparent',
                  color: activeTab === 'wallpaper' ? 'var(--accent-text)' : 'var(--text-secondary)',
                  fontWeight: activeTab === 'wallpaper' ? 600 : 400,
                  border: 'none',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  transition: 'all 0.15s ease'
                }}
              >
                <IconWallpaper size={14} />
                <span>Wallpapers</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('customize')}
                style={{
                  padding: '0.4rem 0.9rem',
                  fontSize: '0.825rem',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: activeTab === 'customize' ? 'var(--accent-primary)' : 'transparent',
                  color: activeTab === 'customize' ? 'var(--accent-text)' : 'var(--text-secondary)',
                  fontWeight: activeTab === 'customize' ? 600 : 400,
                  border: 'none',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                Appearance
              </button>
            </div>
          </div>
        </div>

        {/* Tab 1: Theme Gallery */}
        {activeTab === 'gallery' && (
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflow: 'hidden' }}>
            {/* Search and Category Filter Toolbar */}
            <div style={{
              padding: 'clamp(0.75rem, 2vw, 0.9rem) clamp(1rem, 3vw, 1.75rem)',
              borderBottom: '1px solid var(--border-light)',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.75rem',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: 'var(--bg-card)',
              flexShrink: 0
            }}>
              {/* Category Pills (Touch scrollable on mobile, wraps cleanly on tablet/desktop) */}
              <div
                className="touch-scroll-x theme-category-pills"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  maxWidth: '100%',
                  paddingBottom: '2px'
                }}
              >
                {THEME_CATEGORIES.map(cat => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    style={{
                      padding: '0.3rem 0.75rem',
                      fontSize: '0.825rem',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid',
                      borderColor: selectedCategory === cat.id ? 'var(--accent-primary)' : 'var(--border-subtle)',
                      backgroundColor: selectedCategory === cat.id ? 'var(--accent-tint)' : 'transparent',
                      color: selectedCategory === cat.id ? 'var(--accent-primary)' : 'var(--text-secondary)',
                      fontWeight: selectedCategory === cat.id ? 600 : 400,
                      cursor: 'pointer',
                      flexShrink: 0
                    }}
                  >
                    {cat.label} {cat.id !== 'all' ? `(${cat.count})` : ''}
                  </button>
                ))}
              </div>

              {/* Search input */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                backgroundColor: 'var(--bg-secondary)',
                borderRadius: 'var(--radius-md)',
                padding: '0.35rem 0.75rem',
                border: '1px solid var(--border-light)',
                flex: '1 1 200px',
                maxWidth: '280px'
              }}>
                <IconSearch size={15} className="text-muted" />
                <input
                  type="text"
                  placeholder="Search 20 themes..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  style={{
                    border: 'none',
                    outline: 'none',
                    padding: 0,
                    fontSize: '0.85rem',
                    backgroundColor: 'transparent',
                    width: '100%',
                    color: 'var(--text-primary)'
                  }}
                />
                {searchQuery && (
                  <button type="button" onClick={() => setSearchQuery('')} className="btn-ghost" style={{ padding: '0.1rem' }}>
                    <IconClose size={14} />
                  </button>
                )}
              </div>
            </div>

            {/* Themes Grid */}
            <div style={{
              flex: 1,
              minHeight: 0,
              overflowY: 'auto',
              padding: 'clamp(1rem, 2.5vw, 1.75rem)',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))',
              gridAutoRows: 'max-content',
              gap: '1.25rem',
              alignContent: 'start'
            }}>
              {filteredThemes.map(t => {
                const isActive = theme === t.id && !previewTheme;
                const isPreviewing = previewTheme === t.id;

                return (
                  <div
                    key={t.id}
                    onClick={() => handlePreviewTheme(t.id)}
                    style={{
                      border: '2px solid',
                      borderColor: isPreviewing ? '#D4AF37' : (isActive ? 'var(--accent-primary)' : 'var(--border-light)'),
                      borderRadius: 'var(--radius-lg)',
                      overflow: 'hidden',
                      backgroundColor: 'var(--bg-card)',
                      boxShadow: isPreviewing ? '0 0 0 2px rgba(212, 175, 55, 0.4), var(--shadow-elevated)' : (isActive ? 'var(--shadow-elevated)' : 'var(--shadow-card)'),
                      display: 'flex',
                      flexDirection: 'column',
                      cursor: 'pointer',
                      position: 'relative',
                      minHeight: '290px',
                      transition: 'all var(--transition-normal)'
                    }}
                  >
                    {/* Miniature Theme Presentation Header */}
                    <div style={{
                      backgroundColor: t.palette[0],
                      padding: '1.15rem 1.15rem 1rem 1.15rem',
                      borderBottom: `1px solid ${t.isDark ? '#333333' : '#E5E0D8'}`,
                      position: 'relative'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
                        <span style={{
                          fontSize: '0.7rem',
                          textTransform: 'uppercase',
                          letterSpacing: '0.08em',
                          fontWeight: 700,
                          color: t.palette[3] || (t.isDark ? '#A9B7C6' : '#6B555E')
                        }}>
                          {t.categoryLabel}
                        </span>

                        {/* Theme Dark/Light indicator & Status */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                          <span style={{
                            fontSize: '0.7rem',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.2rem',
                            color: t.isDark ? '#DDD' : '#666'
                          }}>
                            {t.isDark ? <IconMoon size={12} /> : <IconSun size={12} />}
                          </span>
                          {isActive && (
                            <span style={{
                              fontSize: '0.7rem',
                              fontWeight: 600,
                              backgroundColor: 'var(--accent-primary)',
                              color: 'var(--accent-text)',
                              padding: '0.15rem 0.5rem',
                              borderRadius: '10px'
                            }}>
                              Active
                            </span>
                          )}
                          {isPreviewing && (
                            <span style={{
                              fontSize: '0.7rem',
                              fontWeight: 600,
                              backgroundColor: '#D4AF37',
                              color: '#1A1A1A',
                              padding: '0.15rem 0.5rem',
                              borderRadius: '10px'
                            }}>
                              Previewing
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Mini Entry Card Mockup */}
                      <div style={{
                        backgroundColor: t.isDark ? t.palette[1] : '#FFFFFF',
                        border: `1px solid ${t.isDark ? '#2E2840' : '#EAE4DA'}`,
                        borderRadius: 'var(--radius-md)',
                        padding: '0.75rem',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.06)'
                      }}>
                        <div style={{
                          fontFamily: t.fontSerif,
                          fontSize: '1.05rem',
                          fontWeight: 600,
                          color: t.isDark ? '#F0ECF8' : '#2C2623',
                          marginBottom: '0.25rem'
                        }}>
                          {t.name}
                        </div>
                        <div style={{
                          fontSize: '0.75rem',
                          lineHeight: 1.45,
                          color: t.isDark ? '#B6AED0' : '#685E56',
                          fontFamily: t.fontSerif,
                          minHeight: '2.8em'
                        }}>
                          {t.description}
                        </div>
                      </div>

                      {/* Color Palette Swatches */}
                      <div style={{ display: 'flex', gap: '0.35rem', marginTop: '0.75rem' }}>
                        {t.palette.map((hex, i) => (
                          <div
                            key={i}
                            title={hex}
                            style={{
                              width: '18px',
                              height: '18px',
                              borderRadius: '50%',
                              backgroundColor: hex,
                              border: '1px solid rgba(0,0,0,0.15)'
                            }}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Bottom Action Footer */}
                    <div style={{
                      padding: '0.85rem 1.15rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      backgroundColor: 'var(--bg-card)',
                      borderTop: `1px solid ${t.isDark ? '#2E2840' : 'var(--border-light)'}`,
                      marginTop: 'auto',
                      gap: '0.5rem'
                    }}>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleLiveDemoInDiary(t.id);
                        }}
                        className="btn-secondary"
                        title="Close studio to inspect and test this theme in your live diary"
                        style={{ fontSize: '0.8rem', padding: '0.4rem 0.75rem', gap: '0.35rem' }}
                      >
                        Live Demo in Diary &rarr;
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleApplyTheme(t.id);
                        }}
                        className={isActive ? 'btn-ghost' : 'btn-primary'}
                        style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem' }}
                      >
                        {isActive ? 'Active Theme' : 'Apply Theme'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Sticky Bottom Preview Dock */}
            {previewTheme && (
              <div style={{
                padding: '0.85rem 1.75rem',
                backgroundColor: 'var(--bg-secondary)',
                borderTop: '2px solid #D4AF37',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
                flexWrap: 'wrap',
                boxShadow: 'var(--shadow-elevated)',
                flexShrink: 0
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                  <span style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    backgroundColor: '#D4AF37',
                    color: '#1A1A1A',
                    padding: '0.2rem 0.55rem',
                    borderRadius: 'var(--radius-sm)'
                  }}>
                    Live Preview Active
                  </span>
                  <span style={{ fontSize: '0.9rem', fontWeight: 500, color: 'var(--text-primary)' }}>
                    Previewing: <strong>{getThemeById(previewTheme)?.name}</strong> ({getThemeById(previewTheme)?.categoryLabel})
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                  <button
                    type="button"
                    onClick={cancelPreview}
                    className="btn-ghost"
                    style={{ padding: '0.4rem 0.85rem', fontSize: '0.85rem' }}
                  >
                    Revert
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="btn-secondary"
                    style={{ padding: '0.4rem 0.85rem', fontSize: '0.85rem', fontWeight: 600 }}
                    title="Close studio to inspect diary in this previewed theme"
                  >
                    Live Demo in Diary &rarr;
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      applyPreview();
                      onClose();
                    }}
                    className="btn-primary"
                    style={{ padding: '0.4rem 1rem', fontSize: '0.85rem' }}
                  >
                    Apply Theme
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Appearance & Personalization */}
        {activeTab === 'customize' && (
          <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: 'clamp(1rem, 3vw, 2rem) clamp(1rem, 2.5vw, 1.75rem)' }}>
            <div style={{ maxWidth: '640px', margin: '0 auto' }}>
              <h3 style={{ fontSize: '1.35rem', fontWeight: 600, marginBottom: '0.35rem', color: 'var(--text-primary)' }}>
                Appearance & Personalization
              </h3>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: '1.75rem' }}>
                Fine-tune theme mode, accent colors, reading font sizes, and paper presentation for your diary.
              </p>

              {/* 1. Theme Mode (Light / Dark) */}
              <div style={{ marginBottom: '2rem', paddingBottom: '1.75rem', borderBottom: '1px solid var(--border-light)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '1rem', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
                      Theme Mode
                    </label>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>
                      Quickly switch between soothing daylight paper and comfortable night reading.
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      type="button"
                      onClick={() => setTheme('soft-aesthetic')}
                      className={!isDarkMode ? 'btn-primary' : 'btn-secondary'}
                      style={{ padding: '0.45rem 1rem', fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                    >
                      <IconSun size={15} /> Light
                    </button>
                    <button
                      type="button"
                      onClick={() => setTheme('dark-academia')}
                      className={isDarkMode ? 'btn-primary' : 'btn-secondary'}
                      style={{ padding: '0.45rem 1rem', fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                    >
                      <IconMoon size={15} /> Dark
                    </button>
                  </div>
                </div>
              </div>

              {/* 2. Accent Color */}
              <div style={{ marginBottom: '2rem', paddingBottom: '1.75rem', borderBottom: '1px solid var(--border-light)' }}>
                <label style={{ display: 'block', fontSize: '1rem', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '0.35rem' }}>
                  Accent Color
                </label>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.85rem' }}>
                  Soft accent tones applied across buttons, active badges, navigation highlights, and markers.
                </p>
                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                  {ACCENTS.map(acc => (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => setAccentColor(acc.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        padding: '0.45rem 0.85rem',
                        borderRadius: 'var(--radius-sm)',
                        border: '2px solid',
                        borderColor: accentColor === acc.id ? acc.color : 'var(--border-subtle)',
                        backgroundColor: accentColor === acc.id ? 'var(--bg-secondary)' : 'transparent',
                        fontSize: '0.875rem',
                        color: 'var(--text-primary)',
                        fontWeight: accentColor === acc.id ? 600 : 400,
                        cursor: 'pointer'
                      }}
                    >
                      <span style={{
                        width: '14px',
                        height: '14px',
                        borderRadius: '50%',
                        backgroundColor: acc.color,
                        display: 'inline-block'
                      }} />
                      {acc.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. Reading Font Size */}
              <div style={{ marginBottom: '2rem', paddingBottom: '1.75rem', borderBottom: '1px solid var(--border-light)' }}>
                <label style={{ display: 'block', fontSize: '1rem', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '0.35rem' }}>
                  Reading Font Size
                </label>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.85rem' }}>
                  Scale text size across the journal timeline, reading view, and memory cards.
                </p>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  {FONT_SIZES.map(fs => (
                    <button
                      key={fs.id}
                      type="button"
                      onClick={() => setFontSize(fs.id)}
                      style={{
                        padding: '0.45rem 1.15rem',
                        borderRadius: 'var(--radius-sm)',
                        border: '1px solid',
                        borderColor: fontSize === fs.id ? 'var(--accent-primary)' : 'var(--border-subtle)',
                        backgroundColor: fontSize === fs.id ? 'var(--accent-tint)' : 'transparent',
                        color: fontSize === fs.id ? 'var(--accent-primary)' : 'var(--text-secondary)',
                        fontWeight: fontSize === fs.id ? 600 : 400,
                        fontSize: '0.875rem',
                        cursor: 'pointer'
                      }}
                    >
                      {fs.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 4. Diary Page Paper Style */}
              <div style={{ marginBottom: '2rem', paddingBottom: '1.75rem', borderBottom: '1px solid var(--border-light)' }}>
                <label style={{ display: 'block', fontSize: '1rem', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '0.35rem' }}>
                  Diary Page Paper Style
                </label>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.85rem' }}>
                  Background texture and ruling treatment for the writing editor and entry reader.
                </p>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  {PAGE_STYLES.map(ps => (
                    <button
                      key={ps.id}
                      type="button"
                      onClick={() => setPageStyle(ps.id)}
                      style={{
                        padding: '0.45rem 1rem',
                        borderRadius: 'var(--radius-sm)',
                        border: '1px solid',
                        borderColor: pageStyle === ps.id ? 'var(--accent-primary)' : 'var(--border-subtle)',
                        backgroundColor: pageStyle === ps.id ? 'var(--accent-tint)' : 'transparent',
                        color: pageStyle === ps.id ? 'var(--accent-primary)' : 'var(--text-secondary)',
                        fontWeight: pageStyle === ps.id ? 600 : 400,
                        fontSize: '0.875rem',
                        cursor: 'pointer'
                      }}
                    >
                      {ps.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 5. Heading Typography */}
              <div style={{ marginBottom: '2rem', paddingBottom: '1.75rem', borderBottom: '1px solid var(--border-light)' }}>
                <label style={{ display: 'block', fontSize: '1rem', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '0.35rem' }}>
                  Heading Typography
                </label>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.85rem' }}>
                  Typographic voice for journal entry titles, headings, and dates.
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {FONT_FAMILIES.map(ff => (
                    <button
                      key={ff.id}
                      type="button"
                      onClick={() => setFontFamily(ff.id)}
                      style={{
                        textAlign: 'left',
                        padding: '0.65rem 1rem',
                        borderRadius: 'var(--radius-md)',
                        border: '1px solid',
                        borderColor: fontFamily === ff.id ? 'var(--accent-primary)' : 'var(--border-subtle)',
                        backgroundColor: fontFamily === ff.id ? 'var(--accent-tint)' : 'var(--bg-card)',
                        color: fontFamily === ff.id ? 'var(--accent-primary)' : 'var(--text-primary)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        cursor: 'pointer'
                      }}
                    >
                      <span style={{ fontFamily: ff.serif, fontSize: '1.1rem' }}>
                        {ff.label}
                      </span>
                      {fontFamily === ff.id && <IconCheck size={16} />}
                    </button>
                  ))}
                </div>
              </div>

              {/* 6. Decorative Touches Toggle */}
              <div style={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--text-primary)' }}>
                    Theme Decorative Touches
                  </div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    Show thematic accents like Polaroid frames in Scrapbook, book edges in Dark Academia, etc.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={decorationsEnabled}
                  onChange={e => setDecorationsEnabled(e.target.checked)}
                  style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                />
              </div>

              {/* 7. Reset to Default */}
              <div style={{ paddingTop: '1rem', borderTop: '1px solid var(--border-light)', display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={resetToDefault}
                  className="btn-secondary"
                  style={{ fontSize: '0.85rem' }}
                >
                  Reset to Original Defaults
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Diary Wallpapers */}
        {activeTab === 'wallpaper' && (
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflow: 'hidden' }}>
            {/* Category Toolbar & Custom Upload */}
            <div style={{
              padding: 'clamp(0.75rem, 2vw, 0.95rem) clamp(1rem, 3vw, 1.75rem)',
              borderBottom: '1px solid var(--border-light)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem',
              backgroundColor: 'var(--bg-card)',
              flexShrink: 0
            }}>
              <div style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '0.65rem',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}>
                {/* Category Pills */}
                <div className="touch-scroll-x" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', maxWidth: '100%' }}>
                  {WALLPAPER_CATEGORIES.map(cat => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setWallpaperCategory(cat.id)}
                      style={{
                        padding: '0.3rem 0.75rem',
                        fontSize: '0.82rem',
                        borderRadius: 'var(--radius-sm)',
                        border: '1px solid',
                        borderColor: wallpaperCategory === cat.id ? 'var(--accent-primary)' : 'var(--border-subtle)',
                        backgroundColor: wallpaperCategory === cat.id ? 'var(--accent-tint)' : 'transparent',
                        color: wallpaperCategory === cat.id ? 'var(--accent-primary)' : 'var(--text-secondary)',
                        fontWeight: wallpaperCategory === cat.id ? 600 : 400,
                        cursor: 'pointer',
                        flexShrink: 0
                      }}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                {/* Upload & Reset Actions */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <label
                    className="btn-secondary"
                    style={{ padding: '0.38rem 0.85rem', fontSize: '0.8rem', cursor: 'pointer', gap: '0.4rem' }}
                  >
                    <IconUpload size={14} />
                    <span>{uploadingWallpaper ? 'Loading...' : 'Upload Image'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handleWallpaperUpload}
                      disabled={uploadingWallpaper}
                      style={{ display: 'none' }}
                    />
                  </label>

                  {wallpaper.type !== 'none' && (
                    <button
                      type="button"
                      onClick={() => {
                        resetWallpaper();
                        setWallpaperStatus('Wallpaper cleared.');
                      }}
                      className="btn-ghost"
                      style={{ padding: '0.38rem 0.75rem', fontSize: '0.8rem' }}
                    >
                      Remove Wallpaper
                    </button>
                  )}
                </div>
              </div>

              {/* Paste Custom Image URL */}
              <form onSubmit={handleApplyCustomUrl} style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  flex: '1 1 240px',
                  backgroundColor: 'var(--bg-secondary)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '0.32rem 0.7rem',
                  border: '1px solid var(--border-light)'
                }}>
                  <IconLink size={14} className="text-muted" />
                  <input
                    type="url"
                    value={customUrlInput}
                    onChange={e => setCustomUrlInput(e.target.value)}
                    placeholder="Or paste an image URL (https://...) as custom wallpaper"
                    style={{
                      border: 'none',
                      outline: 'none',
                      padding: 0,
                      fontSize: '0.82rem',
                      backgroundColor: 'transparent',
                      width: '100%',
                      boxShadow: 'none'
                    }}
                  />
                </div>
                <button type="submit" className="btn-secondary" style={{ padding: '0.38rem 0.85rem', fontSize: '0.8rem' }}>
                  Apply URL
                </button>
              </form>

              {(wallpaperStatus || wallpaperStorageError) && (
                <div style={{
                  fontSize: '0.78rem',
                  fontWeight: 500,
                  color: (wallpaperStorageError || wallpaperStatus.includes('Please') || wallpaperStatus.includes('Failed'))
                    ? '#B23B3B'
                    : 'var(--accent-primary)'
                }}>
                  {wallpaperStorageError || wallpaperStatus}
                </div>
              )}
            </div>

            {/* Scrollable Body: Tuning Controls + Library + Preset Grid */}
            <div style={{
              flex: 1,
              minHeight: 0,
              overflowY: 'auto',
              padding: 'clamp(1rem, 2.5vw, 1.75rem)',
              display: 'flex',
              flexDirection: 'column',
              gap: '1.35rem'
            }}>
              {/* Smart Wallpaper Modes (Auto Day/Night & Shuffle) */}
              <div style={{
                backgroundColor: 'var(--bg-secondary)',
                border: '1px solid var(--border-light)',
                borderRadius: 'var(--radius-md)',
                padding: '0.9rem 1.15rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.75rem'
              }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem', alignItems: 'center' }}>
                  <label style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    fontSize: '0.84rem',
                    fontWeight: 500,
                    color: 'var(--text-primary)',
                    cursor: 'pointer'
                  }}>
                    <input
                      type="checkbox"
                      checked={wallpaper.autoDayNight}
                      onChange={e => updateWallpaper({
                        autoDayNight: e.target.checked,
                        type: e.target.checked ? 'preset' : wallpaper.type,
                        presetId: e.target.checked ? wallpaper.dayPresetId : wallpaper.presetId,
                        shuffleMode: e.target.checked ? false : wallpaper.shuffleMode
                      })}
                      style={{ width: '16px', height: '16px', cursor: 'pointer' }}
                    />
                    <span>Auto Day / Night Wallpaper</span>
                  </label>

                  <label style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    fontSize: '0.84rem',
                    fontWeight: 500,
                    color: 'var(--text-primary)',
                    cursor: 'pointer'
                  }}>
                    <input
                      type="checkbox"
                      checked={wallpaper.shuffleMode}
                      onChange={e => updateWallpaper({
                        shuffleMode: e.target.checked,
                        autoDayNight: e.target.checked ? false : wallpaper.autoDayNight,
                        type: e.target.checked && wallpaper.type === 'none' ? 'preset' : wallpaper.type,
                        presetId: e.target.checked && !wallpaper.presetId ? 'morning-mist' : wallpaper.presetId
                      })}
                      style={{ width: '16px', height: '16px', cursor: 'pointer' }}
                    />
                    <span>Shuffle Wallpaper on Visit</span>
                  </label>
                </div>

                {wallpaper.autoDayNight && (
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))',
                    gap: '0.75rem',
                    paddingTop: '0.45rem',
                    borderTop: '1px solid var(--border-light)'
                  }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      <label style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                        Daytime Preset (6 AM – 7 PM)
                      </label>
                      <select
                        value={wallpaper.dayPresetId}
                        onChange={e => updateWallpaper({ dayPresetId: e.target.value })}
                        style={{ padding: '0.35rem 0.6rem', fontSize: '0.8rem', backgroundColor: 'var(--bg-card)' }}
                      >
                        {WALLPAPER_PRESETS.map(p => (
                          <option key={p.id} value={p.id}>{p.name} ({p.tone})</option>
                        ))}
                      </select>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      <label style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                        Nighttime Preset (7 PM – 6 AM)
                      </label>
                      <select
                        value={wallpaper.nightPresetId}
                        onChange={e => updateWallpaper({ nightPresetId: e.target.value })}
                        style={{ padding: '0.35rem 0.6rem', fontSize: '0.8rem', backgroundColor: 'var(--bg-card)' }}
                      >
                        {WALLPAPER_PRESETS.map(p => (
                          <option key={p.id} value={p.id}>{p.name} ({p.tone})</option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>

              {/* Live Fine-Tuning Bar (active whenever a wallpaper is selected) */}
              {(wallpaper.type !== 'none' || wallpaper.autoDayNight) && (
                <div style={{
                  backgroundColor: 'var(--bg-secondary)',
                  border: '1px solid var(--border-light)',
                  borderRadius: 'var(--radius-md)',
                  padding: '1rem 1.15rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '1rem'
                }}>
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 155px), 1fr))',
                    gap: '1rem',
                    alignItems: 'center'
                  }}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 600, marginBottom: '0.3rem', color: 'var(--text-secondary)' }}>
                        <span>Opacity</span>
                        <span>{wallpaper.opacity}%</span>
                      </div>
                      <input
                        type="range"
                        min="10"
                        max="100"
                        value={wallpaper.opacity}
                        onChange={e => updateWallpaper({ opacity: Number(e.target.value) })}
                        style={{ width: '100%', padding: 0, accentColor: 'var(--accent-primary)' }}
                      />
                    </div>

                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 600, marginBottom: '0.3rem', color: 'var(--text-secondary)' }}>
                        <span>Soft Blur</span>
                        <span>{wallpaper.blur}px</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="20"
                        value={wallpaper.blur}
                        onChange={e => updateWallpaper({ blur: Number(e.target.value) })}
                        style={{ width: '100%', padding: 0, accentColor: 'var(--accent-primary)' }}
                      />
                    </div>

                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 600, marginBottom: '0.3rem', color: 'var(--text-secondary)' }}>
                        <span>Contrast Dim</span>
                        <span>{wallpaper.dim}%</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="70"
                        value={wallpaper.dim}
                        onChange={e => updateWallpaper({ dim: Number(e.target.value) })}
                        style={{ width: '100%', padding: 0, accentColor: 'var(--accent-primary)' }}
                      />
                    </div>

                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 600, marginBottom: '0.3rem', color: 'var(--text-secondary)' }}>
                        <span>Soft Vignette</span>
                        <span>{wallpaper.vignette || 0}%</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="80"
                        value={wallpaper.vignette || 0}
                        onChange={e => updateWallpaper({ vignette: Number(e.target.value) })}
                        style={{ width: '100%', padding: 0, accentColor: 'var(--accent-primary)' }}
                      />
                    </div>

                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 600, marginBottom: '0.3rem', color: 'var(--text-secondary)' }}>
                        <span>Theme Tint Wash</span>
                        <span>{wallpaper.tint || 0}%</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="60"
                        value={wallpaper.tint || 0}
                        onChange={e => updateWallpaper({ tint: Number(e.target.value) })}
                        style={{ width: '100%', padding: 0, accentColor: 'var(--accent-primary)' }}
                      />
                    </div>
                  </div>

                  <div style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '1.15rem',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingTop: '0.75rem',
                    borderTop: '1px solid var(--border-light)'
                  }}>
                    {/* Display Fit */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Fit:</span>
                      {['cover', 'contain', 'tile'].map(fitMode => (
                        <button
                          key={fitMode}
                          type="button"
                          onClick={() => updateWallpaper({ fit: fitMode })}
                          style={{
                            padding: '0.22rem 0.55rem',
                            fontSize: '0.74rem',
                            textTransform: 'capitalize',
                            borderRadius: 'var(--radius-xs)',
                            border: '1px solid',
                            borderColor: wallpaper.fit === fitMode ? 'var(--accent-primary)' : 'var(--border-subtle)',
                            backgroundColor: wallpaper.fit === fitMode ? 'var(--accent-tint)' : 'var(--bg-card)',
                            color: wallpaper.fit === fitMode ? 'var(--accent-primary)' : 'var(--text-secondary)',
                            fontWeight: wallpaper.fit === fitMode ? 600 : 400
                          }}
                        >
                          {fitMode}
                        </button>
                      ))}
                    </div>

                    {/* Focal Position */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Focus:</span>
                      {WALLPAPER_POSITIONS.map(pos => (
                        <button
                          key={pos.id}
                          type="button"
                          onClick={() => updateWallpaper({ position: pos.id })}
                          style={{
                            padding: '0.22rem 0.5rem',
                            fontSize: '0.74rem',
                            borderRadius: 'var(--radius-xs)',
                            border: '1px solid',
                            borderColor: (wallpaper.position || 'center') === pos.id ? 'var(--accent-primary)' : 'var(--border-subtle)',
                            backgroundColor: (wallpaper.position || 'center') === pos.id ? 'var(--accent-tint)' : 'var(--bg-card)',
                            color: (wallpaper.position || 'center') === pos.id ? 'var(--accent-primary)' : 'var(--text-secondary)',
                            fontWeight: (wallpaper.position || 'center') === pos.id ? 600 : 400
                          }}
                        >
                          {pos.label}
                        </button>
                      ))}
                    </div>

                    {/* Atmosphere Toggles */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-primary)', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={wallpaper.glassCards}
                          onChange={e => updateWallpaper({ glassCards: e.target.checked })}
                          style={{ width: '15px', height: '15px', cursor: 'pointer' }}
                        />
                        <span>Frosted Glass Cards</span>
                      </label>

                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-primary)', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={Boolean(wallpaper.ambientMotion)}
                          onChange={e => updateWallpaper({ ambientMotion: e.target.checked })}
                          style={{ width: '15px', height: '15px', cursor: 'pointer' }}
                        />
                        <span>Ambient Drift</span>
                      </label>

                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-primary)', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={Boolean(wallpaper.showInFocusEditor)}
                          onChange={e => updateWallpaper({ showInFocusEditor: e.target.checked })}
                          style={{ width: '15px', height: '15px', cursor: 'pointer' }}
                        />
                        <span>Show in Focus Editor</span>
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* Personal Uploaded Wallpapers Library */}
              {libraryWallpapers.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Your Uploaded Wallpapers ({libraryWallpapers.length})
                  </div>
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 210px), 1fr))',
                    gap: '0.9rem'
                  }}>
                    {libraryWallpapers.map(item => {
                      const isActive = wallpaper.type === 'custom' && wallpaper.customLibraryId === item.id;
                      return (
                        <div
                          key={item.id}
                          onClick={() => handleSelectLibraryWallpaper(item)}
                          style={{
                            border: '2px solid',
                            borderColor: isActive ? 'var(--accent-primary)' : 'var(--border-light)',
                            borderRadius: 'var(--radius-md)',
                            overflow: 'hidden',
                            backgroundColor: 'var(--bg-card)',
                            cursor: 'pointer',
                            display: 'flex',
                            flexDirection: 'column',
                            boxShadow: isActive ? 'var(--shadow-elevated)' : 'var(--shadow-card)'
                          }}
                        >
                          <div style={{
                            height: '104px',
                            backgroundImage: `url("${item.dataUrl}")`,
                            backgroundSize: 'cover',
                            backgroundPosition: 'center',
                            position: 'relative',
                            borderBottom: '1px solid var(--border-light)'
                          }}>
                            <button
                              type="button"
                              onClick={(e) => handleDeleteLibraryWallpaper(item.id, e)}
                              className="btn-ghost"
                              title="Delete uploaded wallpaper"
                              aria-label={`Delete ${item.name}`}
                              style={{
                                position: 'absolute',
                                top: '0.4rem',
                                right: '0.4rem',
                                padding: '0.3rem',
                                borderRadius: '50%',
                                backgroundColor: 'rgba(0,0,0,0.55)',
                                color: '#FFFFFF'
                              }}
                            >
                              <IconTrash size={13} />
                            </button>
                          </div>
                          <div style={{ padding: '0.6rem 0.8rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.4rem' }}>
                            <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {item.name}
                            </span>
                            {isActive && (
                              <span style={{
                                fontSize: '0.68rem',
                                fontWeight: 600,
                                backgroundColor: 'var(--accent-primary)',
                                color: 'var(--accent-text)',
                                padding: '0.1rem 0.45rem',
                                borderRadius: '10px',
                                flexShrink: 0
                              }}>
                                Active
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Wallpapers Grid */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 240px), 1fr))',
                gap: '1.1rem',
                alignContent: 'start'
              }}>
                {/* Option 0: No Wallpaper (Theme Default) */}
                {wallpaperCategory === 'all' && (
                  <div
                    onClick={() => resetWallpaper()}
                    style={{
                      border: '2px solid',
                      borderColor: wallpaper.type === 'none' && !wallpaper.autoDayNight ? 'var(--accent-primary)' : 'var(--border-light)',
                      borderRadius: 'var(--radius-lg)',
                      overflow: 'hidden',
                      backgroundColor: 'var(--bg-card)',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      boxShadow: wallpaper.type === 'none' ? 'var(--shadow-elevated)' : 'var(--shadow-card)',
                      transition: 'all var(--transition-normal)'
                    }}
                  >
                    <div style={{
                      height: '132px',
                      backgroundColor: 'var(--bg-primary)',
                      backgroundImage: 'var(--mood-atmosphere)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderBottom: '1px solid var(--border-light)',
                      position: 'relative'
                    }}>
                      <span style={{
                        fontSize: '0.8rem',
                        fontWeight: 500,
                        color: 'var(--text-muted)',
                        padding: '0.3rem 0.7rem',
                        borderRadius: 'var(--radius-pill)',
                        backgroundColor: 'var(--bg-card)',
                        border: '1px solid var(--border-light)'
                      }}>
                        Clean Theme Canvas
                      </span>
                    </div>
                    <div style={{ padding: '0.85rem 1rem', display: 'flex', flexDirection: 'column', gap: '0.25rem', flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)' }}>
                          None (Default)
                        </span>
                        {wallpaper.type === 'none' && !wallpaper.autoDayNight && (
                          <span style={{
                            fontSize: '0.7rem',
                            fontWeight: 600,
                            backgroundColor: 'var(--accent-primary)',
                            color: 'var(--accent-text)',
                            padding: '0.12rem 0.5rem',
                            borderRadius: '10px'
                          }}>
                            Active
                          </span>
                        )}
                      </div>
                      <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.45 }}>
                        Use your active theme&apos;s clean background and mood atmosphere glow.
                      </p>
                    </div>
                  </div>
                )}

                {/* Custom URL Wallpaper Card (if currently active via URL) */}
                {wallpaper.type === 'custom' && wallpaper.customUrl && !wallpaper.customLibraryId && (
                  <div
                    style={{
                      border: '2px solid var(--accent-primary)',
                      borderRadius: 'var(--radius-lg)',
                      overflow: 'hidden',
                      backgroundColor: 'var(--bg-card)',
                      display: 'flex',
                      flexDirection: 'column',
                      boxShadow: 'var(--shadow-elevated)'
                    }}
                  >
                    <div style={{
                      height: '132px',
                      backgroundColor: 'var(--bg-secondary)',
                      backgroundImage: `url("${wallpaper.customUrl}")`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                      borderBottom: '1px solid var(--border-light)'
                    }} />
                    <div style={{ padding: '0.85rem 1rem', display: 'flex', flexDirection: 'column', gap: '0.25rem', flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)' }}>
                          Custom URL Image
                        </span>
                        <span style={{
                          fontSize: '0.7rem',
                          fontWeight: 600,
                          backgroundColor: 'var(--accent-primary)',
                          color: 'var(--accent-text)',
                          padding: '0.12rem 0.5rem',
                          borderRadius: '10px'
                        }}>
                          Active
                        </span>
                      </div>
                      <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.45 }}>
                        Your linked custom wallpaper. Adjust opacity, blur &amp; framing above.
                      </p>
                    </div>
                  </div>
                )}

                {/* Curated Scenic & Artistic Presets */}
                {filteredWallpapers.map(preset => {
                  const isActive = wallpaper.type === 'preset' && wallpaper.presetId === preset.id && !previewWallpaper;
                  const isPreviewing = previewWallpaper?.type === 'preset' && previewWallpaper?.presetId === preset.id;
                  return (
                    <div
                      key={preset.id}
                      onClick={() => handlePreviewPresetWallpaper(preset, false)}
                      style={{
                        border: '2px solid',
                        borderColor: isPreviewing ? '#D4AF37' : (isActive ? 'var(--accent-primary)' : 'var(--border-light)'),
                        borderRadius: 'var(--radius-lg)',
                        overflow: 'hidden',
                        backgroundColor: 'var(--bg-card)',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        boxShadow: isPreviewing ? '0 0 0 2px rgba(212, 175, 55, 0.35), var(--shadow-elevated)' : (isActive ? 'var(--shadow-elevated)' : 'var(--shadow-card)'),
                        transition: 'all var(--transition-normal)'
                      }}
                    >
                      <div style={{
                        height: '132px',
                        backgroundColor: 'var(--bg-primary)',
                        backgroundImage: preset.backgroundImage,
                        backgroundSize: preset.backgroundSize,
                        backgroundPosition: preset.backgroundPosition,
                        backgroundRepeat: preset.backgroundRepeat,
                        borderBottom: '1px solid var(--border-light)',
                        position: 'relative'
                      }}>
                        <span style={{
                          position: 'absolute',
                          top: '0.55rem',
                          right: '0.55rem',
                          fontSize: '0.68rem',
                          fontWeight: 600,
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em',
                          padding: '0.15rem 0.48rem',
                          borderRadius: 'var(--radius-pill)',
                          backgroundColor: 'rgba(0, 0, 0, 0.45)',
                          color: '#FFFFFF',
                          backdropFilter: 'blur(4px)'
                        }}>
                          {preset.tone}
                        </span>
                      </div>
                      <div style={{ padding: '0.85rem 1rem', display: 'flex', flexDirection: 'column', gap: '0.3rem', flex: 1 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem' }}>
                          <span style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)' }}>
                            {preset.name}
                          </span>
                          {isActive && (
                            <span style={{
                              fontSize: '0.7rem',
                              fontWeight: 600,
                              backgroundColor: 'var(--accent-primary)',
                              color: 'var(--accent-text)',
                              padding: '0.12rem 0.5rem',
                              borderRadius: '10px',
                              flexShrink: 0
                            }}>
                              Active
                            </span>
                          )}
                          {isPreviewing && (
                            <span style={{
                              fontSize: '0.7rem',
                              fontWeight: 600,
                              backgroundColor: '#D4AF37',
                              color: '#1A1A1A',
                              padding: '0.12rem 0.5rem',
                              borderRadius: '10px',
                              flexShrink: 0
                            }}>
                              Previewing
                            </span>
                          )}
                        </div>
                        <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.45 }}>
                          {preset.description}
                        </p>
                      </div>

                      <div style={{
                        padding: '0.65rem 0.9rem',
                        borderTop: '1px solid var(--border-light)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.4rem',
                        marginTop: 'auto'
                      }}>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handlePreviewPresetWallpaper(preset, true);
                          }}
                          className="btn-secondary"
                          style={{ fontSize: '0.76rem', padding: '0.32rem 0.6rem' }}
                        >
                          Live Demo &rarr;
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectPresetWallpaper(preset);
                          }}
                          className={isActive ? 'btn-ghost' : 'btn-primary'}
                          style={{ fontSize: '0.76rem', padding: '0.32rem 0.72rem' }}
                        >
                          {isActive ? 'Active' : 'Apply'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Sticky Bottom Wallpaper Preview Dock */}
            {previewWallpaper && (
              <div style={{
                padding: '0.8rem 1.75rem',
                backgroundColor: 'var(--bg-secondary)',
                borderTop: '2px solid #D4AF37',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
                flexWrap: 'wrap',
                boxShadow: 'var(--shadow-elevated)',
                flexShrink: 0
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                  <span style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    backgroundColor: '#D4AF37',
                    color: '#1A1A1A',
                    padding: '0.2rem 0.55rem',
                    borderRadius: 'var(--radius-sm)'
                  }}>
                    Wallpaper Preview
                  </span>
                  <span style={{ fontSize: '0.9rem', fontWeight: 500, color: 'var(--text-primary)' }}>
                    Previewing: <strong>{getWallpaperDisplayName(previewWallpaper)}</strong>
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                  <button
                    type="button"
                    onClick={cancelWallpaperPreview}
                    className="btn-ghost"
                    style={{ padding: '0.4rem 0.85rem', fontSize: '0.85rem' }}
                  >
                    Revert
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="btn-secondary"
                    style={{ padding: '0.4rem 0.85rem', fontSize: '0.85rem', fontWeight: 600 }}
                  >
                    Live Demo in Diary &rarr;
                  </button>
                  <button
                    type="button"
                    onClick={() => applyWallpaperPreview()}
                    className="btn-primary"
                    style={{ padding: '0.4rem 1rem', fontSize: '0.85rem' }}
                  >
                    Apply Wallpaper
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
