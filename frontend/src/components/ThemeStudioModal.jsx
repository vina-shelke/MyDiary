import React, { useState } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { THEMES, THEME_CATEGORIES, FONT_FAMILIES, getThemeById } from '../utils/themes';
import { IconClose, IconSearch, IconSun, IconMoon, IconCheck } from './Icons';

const ACCENTS = [
  { id: 'mauve', label: 'Dusty Mauve', color: '#946F7A' },
  { id: 'lavender', label: 'Muted Lavender', color: '#756687' },
  { id: 'terracotta', label: 'Terracotta', color: '#A3624E' },
  { id: 'sage', label: 'Vintage Sage', color: '#637765' },
  { id: 'slate', label: 'Soft Slate', color: '#596778' }
];

const PAGE_STYLES = [
  { id: 'clean', label: 'Clean Ivory' },
  { id: 'lined', label: 'Ruled Notebook' },
  { id: 'textured', label: 'Subtle Grain' },
  { id: 'grid', label: 'Delicate Grid' }
];

export function ThemeStudioModal({ isOpen, onClose }) {
  const {
    theme,
    previewTheme,
    accentColor,
    pageStyle,
    fontFamily,
    decorationsEnabled,
    setTheme,
    setAccentColor,
    setPageStyle,
    setFontFamily,
    setDecorationsEnabled,
    startPreview,
    applyPreview,
    cancelPreview,
    resetToDefault
  } = useTheme();

  // Navigation tab in modal: 'gallery' | 'customize'
  const [activeTab, setActiveTab] = useState('gallery');

  // Filter & search states
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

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

  const handleApplyTheme = (themeId) => {
    setTheme(themeId);
    onClose();
  };

  const handlePreviewTheme = (themeId) => {
    startPreview(themeId);
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 1050 }}>
      <div
        className="modal-content"
        style={{
          maxWidth: '1040px',
          width: '95vw',
          maxHeight: '92vh',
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
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '1.25rem 1.75rem',
          borderBottom: '1px solid var(--border-light)',
          backgroundColor: 'var(--bg-secondary)'
        }}>
          <div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 500, margin: 0 }}>
              MyDiary Theme Studio
            </h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: '0.2rem 0 0 0' }}>
              Transform your personal journal with 20 distinct aesthetic identities
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            {/* Gallery vs Customization Tabs */}
            <div style={{
              display: 'flex',
              backgroundColor: 'var(--bg-card)',
              borderRadius: 'var(--radius-md)',
              padding: '0.2rem',
              border: '1px solid var(--border-subtle)'
            }}>
              <button
                type="button"
                onClick={() => setActiveTab('gallery')}
                style={{
                  padding: '0.35rem 0.85rem',
                  fontSize: '0.825rem',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: activeTab === 'gallery' ? 'var(--accent-primary)' : 'transparent',
                  color: activeTab === 'gallery' ? 'var(--accent-text)' : 'var(--text-secondary)',
                  fontWeight: activeTab === 'gallery' ? 600 : 400
                }}
              >
                Theme Gallery (20)
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('customize')}
                style={{
                  padding: '0.35rem 0.85rem',
                  fontSize: '0.825rem',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: activeTab === 'customize' ? 'var(--accent-primary)' : 'transparent',
                  color: activeTab === 'customize' ? 'var(--accent-text)' : 'var(--text-secondary)',
                  fontWeight: activeTab === 'customize' ? 600 : 400
                }}
              >
                Personalization
              </button>
            </div>

            <button onClick={onClose} className="btn-ghost" aria-label="Close studio">
              <IconClose size={20} />
            </button>
          </div>
        </div>

        {/* Tab 1: Theme Gallery */}
        {activeTab === 'gallery' && (
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
            {/* Search and Category Filter Toolbar */}
            <div style={{
              padding: '1rem 1.75rem',
              borderBottom: '1px solid var(--border-light)',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '1rem',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: 'var(--bg-card)'
            }}>
              {/* Category Pills */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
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
                      fontWeight: selectedCategory === cat.id ? 600 : 400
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
                minWidth: '220px'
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
                    width: '100%'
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
              overflowY: 'auto',
              padding: '1.75rem',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
              gap: '1.5rem',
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
                      transition: 'all var(--transition-normal)'
                    }}
                  >
                    {/* Miniature Theme Presentation Header */}
                    <div style={{
                      backgroundColor: t.palette[0],
                      padding: '1.25rem 1.25rem 1rem 1.25rem',
                      borderBottom: `1px solid ${t.isDark ? '#333333' : '#E5E0D8'}`,
                      position: 'relative'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.65rem' }}>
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
                          fontSize: '1.1rem',
                          fontWeight: 600,
                          color: t.isDark ? '#F0ECF8' : '#2C2623',
                          marginBottom: '0.25rem'
                        }}>
                          {t.name}
                        </div>
                        <div style={{
                          fontSize: '0.75rem',
                          lineHeight: 1.4,
                          color: t.isDark ? '#B6AED0' : '#685E56',
                          fontFamily: t.fontSerif,
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden'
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
                              border: '1px solid rgba(0,0,0,0.1)'
                            }}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Bottom Action Footer */}
                    <div style={{
                      padding: '0.85rem 1.25rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      backgroundColor: 'var(--bg-card)',
                      marginTop: 'auto',
                      gap: '0.5rem'
                    }}>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          startPreview(t.id);
                          onClose();
                        }}
                        className="btn-ghost"
                        title="Close studio to inspect diary in this theme"
                        style={{ fontSize: '0.825rem' }}
                      >
                        {isPreviewing ? 'Explore in Diary →' : 'Live Preview'}
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleApplyTheme(t.id);
                        }}
                        className={isActive ? 'btn-secondary' : 'btn-primary'}
                        style={{ padding: '0.35rem 0.85rem', fontSize: '0.825rem' }}
                      >
                        {isActive ? 'Current Theme' : 'Apply Theme'}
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
                borderTop: '2px solid var(--accent-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
                flexWrap: 'wrap',
                boxShadow: 'var(--shadow-elevated)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                  <span style={{
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    backgroundColor: '#D4AF37',
                    color: '#1A1A1A',
                    padding: '0.2rem 0.55rem',
                    borderRadius: 'var(--radius-sm)'
                  }}>
                    Live Preview
                  </span>
                  <span style={{ fontSize: '0.95rem', fontWeight: 500, color: 'var(--text-primary)' }}>
                    Previewing: <strong>{getThemeById(previewTheme)?.name}</strong> ({getThemeById(previewTheme)?.categoryLabel})
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                  <button
                    type="button"
                    onClick={cancelPreview}
                    className="btn-secondary"
                    style={{ padding: '0.4rem 0.85rem', fontSize: '0.85rem' }}
                  >
                    Revert
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="btn-ghost"
                    style={{ padding: '0.4rem 0.85rem', fontSize: '0.85rem' }}
                    title="Close studio to inspect diary timeline and entries in this theme"
                  >
                    Explore in Diary &rarr;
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

        {/* Tab 2: Personalization (Keeps Accent Color Mode as requested!) */}
        {activeTab === 'customize' && (
          <div style={{ flex: 1, overflowY: 'auto', padding: '2rem' }}>
            <div style={{ maxWidth: '640px', margin: '0 auto' }}>
              <h3 style={{ fontSize: '1.4rem', fontWeight: 500, marginBottom: '0.4rem' }}>
                Theme Personalization
              </h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '1.75rem' }}>
                Customize accents, typography, and paper presentation on top of your selected theme.
              </p>

              {/* 1. Accent Color Mode (PRESERVED AS REQUESTED) */}
              <div style={{ marginBottom: '2rem', paddingBottom: '1.75rem', borderBottom: '1px solid var(--border-light)' }}>
                <label style={{ display: 'block', fontSize: '1rem', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '0.35rem' }}>
                  Accent Color Mode
                </label>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.85rem' }}>
                  Refined accent tones applied to buttons, active navigation, links, and highlights.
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
                        fontWeight: accentColor === acc.id ? 600 : 400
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

              {/* 2. Curated Font Family */}
              <div style={{ marginBottom: '2rem', paddingBottom: '1.75rem', borderBottom: '1px solid var(--border-light)' }}>
                <label style={{ display: 'block', fontSize: '1rem', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '0.35rem' }}>
                  Heading Typography
                </label>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.85rem' }}>
                  Choose the typographic voice for diary titles, headings, and dates.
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
                        alignItems: 'center'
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

              {/* 3. Paper Style */}
              <div style={{ marginBottom: '2rem', paddingBottom: '1.75rem', borderBottom: '1px solid var(--border-light)' }}>
                <label style={{ display: 'block', fontSize: '1rem', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '0.35rem' }}>
                  Diary Page Style
                </label>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.85rem' }}>
                  Background treatment for the writing editor and reading pages.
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
                        fontSize: '0.875rem'
                      }}
                    >
                      {ps.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 4. Decorative Elements Toggle */}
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

              {/* Reset to Default */}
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
      </div>
    </div>
  );
}
