import React, { useState, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { formatEntryDate } from '../utils/date';
import { applyCustomFilters } from '../utils/filters';
import { parseEntryMetadata } from '../utils/entryMetadata';
import { exportOrShareFile } from '../utils/nativeShare';
import { AuthImage } from './AuthImage';
import { RichDiaryContent } from './RichDiaryContent';
import {
  IconClose,
  IconPrinter,
  IconDownload,
  IconStar,
  IconWaxSeal,
  IconBook
} from './Icons';

const COVER_STYLES = [
  { id: 'linen', label: 'Classic Linen', bg: '#F4EFEA', text: '#2C2A29', accent: '#B8860B', border: '#D8CFC4' },
  { id: 'midnight', label: 'Midnight Nocturne', bg: '#0F172A', text: '#F8FAFC', accent: '#93C5FD', border: '#334155' },
  { id: 'sage', label: 'Botanical Sage', bg: '#1E2E24', text: '#F0FDF4', accent: '#86EFAC', border: '#2D4A37' },
  { id: 'blush', label: 'Blush Velvet', bg: '#4A2835', text: '#FFF1F2', accent: '#FDA4AF', border: '#703A4F' }
];

export function KeepsakeBookModal({
  isOpen,
  onClose,
  entries = [],
  filteredEntries = null,
  isFiltered = false,
  savedFilters = []
}) {
  const { currentUser } = useAuth();

  const [coverStyleId, setCoverStyleId] = useState('linen');
  const [filterScope, setFilterScope] = useState('all'); // 'all' | 'favorites' | 'year' | 'month' | 'filtered' | 'saved'
  const [selectedSavedId, setSelectedSavedId] = useState('');
  const [bookTitle, setBookTitle] = useState(
    currentUser?.displayName
      ? `The Collected Memoirs of ${currentUser.displayName}`
      : 'My Keepsake Journal'
  );
  const [authorName, setAuthorName] = useState(currentUser?.displayName || 'The Author');
  const [includePhotos, setIncludePhotos] = useState(true);
  const [includeSketches, setIncludeSketches] = useState(true);

  const selectedCover = useMemo(() => {
    return COVER_STYLES.find(c => c.id === coverStyleId) || COVER_STYLES[0];
  }, [coverStyleId]);

  // Filter entries based on user selection
  const bookEntries = useMemo(() => {
    if (filterScope === 'filtered' && Array.isArray(filteredEntries)) {
      return [...filteredEntries].sort((a, b) => (a.entryDate || '').localeCompare(b.entryDate || ''));
    }
    if (filterScope === 'saved' && selectedSavedId) {
      const sf = savedFilters.find(item => item.id === selectedSavedId);
      if (sf) {
        return applyCustomFilters(entries, sf.filters, 'timeline')
          .sort((a, b) => (a.entryDate || '').localeCompare(b.entryDate || ''));
      }
    }
    const list = [...entries].sort((a, b) => (a.entryDate || '').localeCompare(b.entryDate || ''));
    if (filterScope === 'favorites') {
      return list.filter(e => e.isFavorite);
    }
    if (filterScope === 'year') {
      const currentYear = new Date().getFullYear().toString();
      return list.filter(e => e.entryDate && e.entryDate.startsWith(currentYear));
    }
    if (filterScope === 'month') {
      const currentMonth = new Date().toISOString().slice(0, 7);
      return list.filter(e => e.entryDate && e.entryDate.startsWith(currentMonth));
    }
    return list;
  }, [entries, filteredEntries, filterScope, selectedSavedId, savedFilters]);

  // Statistics for frontispiece
  const stats = useMemo(() => {
    const total = bookEntries.length;
    const withPhotos = bookEntries.filter(e => e.photos && e.photos.length > 0).length;
    const earliest = bookEntries[0]?.entryDate ? formatEntryDate(bookEntries[0].entryDate) : null;
    const latest = bookEntries[bookEntries.length - 1]?.entryDate ? formatEntryDate(bookEntries[bookEntries.length - 1].entryDate) : null;
    return { total, withPhotos, earliest, latest };
  }, [bookEntries]);

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadMarkdown = async () => {
    let md = `# ${bookTitle}\n*By ${authorName}*\n\n`;
    md += `*Compiled on ${new Date().toLocaleDateString()} · ${stats.total} entries*\n\n---\n\n`;

    bookEntries.forEach(e => {
      md += `## ${e.title || 'Untitled Entry'}\n`;
      md += `**Date:** ${e.entryDate || ''} | **Mood:** ${e.mood || 'Unspecified'}\n\n`;
      md += `${e.content || ''}\n\n`;
      if (e.tags && e.tags.length > 0) {
        md += `*Tags: ${e.tags.map(t => `#${t.name || t}`).join(', ')}*\n\n`;
      }
      md += `---\n\n`;
    });

    await exportOrShareFile({
      filename: `${bookTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`,
      text: md,
      mimeType: 'text/markdown',
      title: bookTitle
    });
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 1200, padding: 0 }}>
      <div
        className="modal-content"
        role="dialog"
        aria-modal="true"
        aria-label="Keepsake Bound Book"
        onClick={e => e.stopPropagation()}
        style={{
          maxWidth: '1000px',
          width: '96vw',
          height: '92dvh',
          display: 'flex',
          flexDirection: 'column',
          padding: 0,
          overflow: 'hidden',
          backgroundColor: 'var(--bg-primary)'
        }}
      >
        {/* Modal Top Bar (Hidden during print) */}
        <div
          className="no-print"
          style={{
            padding: 'clamp(0.75rem, 2vw, 1rem) clamp(0.9rem, 2.5vw, 1.5rem)',
            borderBottom: '1px solid var(--border-light)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
            backgroundColor: 'var(--bg-card)',
            flexShrink: 0
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0, flex: '1 1 220px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--accent-tint)',
              color: 'var(--accent-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}>
              <IconBook size={20} />
            </div>
            <div style={{ minWidth: 0 }}>
              <h2 style={{ fontSize: 'clamp(1.05rem, 3vw, 1.25rem)', fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>
                The Keepsake Press — Bound Memoir &amp; PDF Export
              </h2>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0 }}>
                Typeset your private journal into a literary hardcover book ready for print or digital preservation.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={handleDownloadMarkdown}
              className="btn-ghost"
              style={{ fontSize: '0.85rem', gap: '0.4rem', padding: '0.5rem 0.85rem' }}
              title="Export as plain Markdown document"
            >
              <IconDownload size={15} /> Export Markdown
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="btn-primary"
              style={{ fontSize: '0.85rem', gap: '0.45rem', padding: '0.5rem 1.15rem' }}
            >
              <IconPrinter size={16} /> Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="btn-ghost"
              aria-label="Close"
              style={{ padding: '0.5rem' }}
            >
              <IconClose size={20} />
            </button>
          </div>
        </div>

        {/* Customization Options Toolbar (Hidden during print) */}
        <div
          className="no-print touch-scroll-x"
          style={{
            padding: '0.75rem 1.5rem',
            backgroundColor: 'var(--bg-secondary)',
            borderBottom: '1px solid var(--border-light)',
            display: 'flex',
            alignItems: 'center',
            gap: '1.25rem',
            flexWrap: 'wrap',
            fontSize: '0.85rem',
            flexShrink: 0
          }}
        >
          {/* Cover Style Picker */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>Cover Style:</span>
            {COVER_STYLES.map(style => (
              <button
                key={style.id}
                type="button"
                onClick={() => setCoverStyleId(style.id)}
                style={{
                  padding: '0.25rem 0.65rem',
                  borderRadius: 'var(--radius-pill)',
                  border: '1px solid',
                  borderColor: coverStyleId === style.id ? 'var(--accent-primary)' : 'var(--border-light)',
                  backgroundColor: coverStyleId === style.id ? 'var(--accent-tint)' : 'var(--bg-card)',
                  color: coverStyleId === style.id ? 'var(--accent-primary)' : 'var(--text-secondary)',
                  fontWeight: coverStyleId === style.id ? 600 : 400,
                  cursor: 'pointer'
                }}
              >
                {style.label}
              </button>
            ))}
          </div>

          {/* Scope Picker */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
            <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>Include:</span>
            {[
              { id: 'all', label: `All (${entries.length})` },
              { id: 'favorites', label: `Favorites (${entries.filter(e => e.isFavorite).length})` },
              { id: 'year', label: 'This Year' },
              { id: 'month', label: 'This Month' },
              ...(isFiltered && Array.isArray(filteredEntries)
                ? [{ id: 'filtered', label: `Filtered View (${filteredEntries.length})` }]
                : [])
            ].map(scope => (
              <button
                key={scope.id}
                type="button"
                onClick={() => setFilterScope(scope.id)}
                style={{
                  padding: '0.25rem 0.65rem',
                  borderRadius: 'var(--radius-pill)',
                  border: '1px solid',
                  borderColor: filterScope === scope.id ? 'var(--accent-primary)' : 'var(--border-light)',
                  backgroundColor: filterScope === scope.id ? 'var(--accent-tint)' : 'var(--bg-card)',
                  color: filterScope === scope.id ? 'var(--accent-primary)' : 'var(--text-secondary)',
                  fontWeight: filterScope === scope.id ? 600 : 400,
                  cursor: 'pointer'
                }}
              >
                {scope.label}
              </button>
            ))}

            {savedFilters.length > 0 && (
              <select
                value={filterScope === 'saved' ? selectedSavedId : ''}
                onChange={e => {
                  const id = e.target.value;
                  if (id) {
                    setSelectedSavedId(id);
                    setFilterScope('saved');
                  } else {
                    setSelectedSavedId('');
                    setFilterScope('all');
                  }
                }}
                aria-label="Export by Saved Custom Filter"
                style={{
                  padding: '0.24rem 0.6rem',
                  fontSize: '0.8rem',
                  borderRadius: 'var(--radius-pill)',
                  borderColor: filterScope === 'saved' ? 'var(--accent-primary)' : 'var(--border-light)',
                  backgroundColor: filterScope === 'saved' ? 'var(--accent-tint)' : 'var(--bg-card)',
                  color: filterScope === 'saved' ? 'var(--accent-primary)' : 'var(--text-secondary)'
                }}
              >
                <option value="">Custom Filter...</option>
                {savedFilters.map(sf => (
                  <option key={sf.id} value={sf.id}>
                    {sf.icon || '✨'} {sf.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Photo & Sketch Toggles */}
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer', color: 'var(--text-secondary)' }}>
            <input
              type="checkbox"
              checked={includePhotos}
              onChange={e => setIncludePhotos(e.target.checked)}
              style={{ accentColor: 'var(--accent-primary)' }}
            />
            <span>Photos</span>
          </label>
        </div>

        {/* Scrollable Book Preview Body */}
        <div style={{
          flex: 1,
          overflowY: 'auto',
          padding: 'clamp(0.75rem, 2.5vw, 2rem) clamp(0.5rem, 2vw, 1.5rem)',
          backgroundColor: '#EBE7E1',
          display: 'flex',
          justifyContent: 'center'
        }}>
          <div
            className="keepsake-book-wrapper"
            style={{
              width: '100%',
              maxWidth: '800px',
              backgroundColor: '#FFFFFF',
              boxShadow: '0 8px 30px rgba(0, 0, 0, 0.12)',
              borderRadius: 'var(--radius-md)',
              overflow: 'hidden'
            }}
          >
            {/* 1. FRONT COVER */}
            <div
              className="book-page book-cover"
              style={{
                backgroundColor: selectedCover.bg,
                color: selectedCover.text,
                padding: '5rem 3.5rem',
                minHeight: '680px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                border: `8px double ${selectedCover.border}`,
                margin: '1.5rem',
                borderRadius: 'var(--radius-sm)',
                boxShadow: 'inset 0 0 40px rgba(0, 0, 0, 0.35)'
              }}
            >
              <div style={{ textAlign: 'center' }}>
                <div style={{
                  display: 'inline-block',
                  color: selectedCover.accent,
                  fontSize: '0.85rem',
                  letterSpacing: '0.25em',
                  textTransform: 'uppercase',
                  borderBottom: `1px solid ${selectedCover.accent}`,
                  paddingBottom: '0.5rem',
                  marginBottom: '2rem'
                }}>
                  Personal Memoir & Archives
                </div>
                <h1
                  contentEditable
                  suppressContentEditableWarning
                  onBlur={e => setBookTitle(e.currentTarget.textContent)}
                  style={{
                    fontFamily: 'var(--font-serif)',
                    fontSize: 'clamp(2rem, 5vw, 3rem)',
                    fontWeight: 600,
                    lineHeight: 1.25,
                    marginBottom: '1rem',
                    color: selectedCover.accent,
                    outline: 'none',
                    cursor: 'text'
                  }}
                  title="Click to edit title"
                >
                  {bookTitle}
                </h1>
                <div
                  contentEditable
                  suppressContentEditableWarning
                  onBlur={e => setAuthorName(e.currentTarget.textContent)}
                  style={{
                    fontFamily: 'var(--font-hand)',
                    fontSize: '1.65rem',
                    color: selectedCover.text,
                    opacity: 0.9,
                    outline: 'none',
                    cursor: 'text'
                  }}
                  title="Click to edit author"
                >
                  By {authorName}
                </div>
              </div>

              <div style={{ textAlign: 'center' }}>
                <div className="wax-seal wax-seal-ruby wax-seal-md" style={{ margin: '0 auto 1.5rem auto' }}>
                  <IconWaxSeal size={22} />
                </div>
                <div style={{
                  fontSize: '0.8rem',
                  letterSpacing: '0.15em',
                  textTransform: 'uppercase',
                  opacity: 0.75
                }}>
                  Private Edition · {new Date().getFullYear()}
                </div>
              </div>
            </div>

            {/* PAGE BREAK FOR PRINT */}
            <div className="page-break" />

            {/* 2. TITLE PAGE & FRONTISPIECE */}
            <div
              className="book-page keepsake-book-cover"
              style={{
                backgroundColor: '#FAF9F6',
                color: '#2C2A29',
                borderBottom: '1px solid #E5E0D8'
              }}
            >
              <div style={{ textAlign: 'center', marginBottom: '3.5rem' }}>
                <h2 style={{
                  fontFamily: 'var(--font-serif)',
                  fontSize: '2rem',
                  fontWeight: 600,
                  color: '#2C2A29',
                  marginBottom: '0.5rem'
                }}>
                  {bookTitle}
                </h2>
                <div style={{
                  fontSize: '0.9rem',
                  color: '#78716C',
                  fontStyle: 'italic',
                  fontFamily: 'var(--font-serif)'
                }}>
                  A preserved journal of reflections, memories, and moments
                </div>
              </div>

              {/* Literary Epigraph */}
              <div style={{
                maxWidth: '460px',
                margin: '0 auto 4rem auto',
                textAlign: 'center',
                padding: '1.5rem 2rem',
                borderTop: '1px solid #E5E0D8',
                borderBottom: '1px solid #E5E0D8'
              }}>
                <p style={{
                  fontFamily: 'var(--font-serif)',
                  fontStyle: 'italic',
                  fontSize: '1.05rem',
                  lineHeight: 1.7,
                  color: '#44403C',
                  margin: '0 0 0.5rem 0'
                }}>
                  "We write to taste life twice, in the moment and in retrospect."
                </p>
                <div style={{ fontSize: '0.85rem', color: '#78716C', letterSpacing: '0.05em' }}>
                  — Anaïs Nin
                </div>
              </div>

              {/* Volume Statistics */}
              <div style={{
                maxWidth: '480px',
                margin: '0 auto',
                backgroundColor: '#FFFFFF',
                borderRadius: 'var(--radius-sm)',
                padding: '1.25rem 1.75rem',
                border: '1px solid #E5E0D8',
                fontSize: '0.85rem',
                color: '#57534E'
              }}>
                <div style={{ fontWeight: 600, marginBottom: '0.5rem', color: '#2C2A29', letterSpacing: '0.05em', textTransform: 'uppercase', fontSize: '0.75rem' }}>
                  Volume Archives & Details
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 160px), 1fr))', gap: '0.65rem' }}>
                  <div>Total Entries: <strong>{stats.total}</strong></div>
                  <div>Entries with Photos: <strong>{stats.withPhotos}</strong></div>
                  {stats.earliest && <div>Earliest Entry: <strong>{stats.earliest}</strong></div>}
                  {stats.latest && <div>Latest Entry: <strong>{stats.latest}</strong></div>}
                </div>
              </div>
            </div>

            {/* PAGE BREAK FOR PRINT */}
            <div className="page-break" />

            {/* 3. DIARY PAGES */}
            <div style={{ padding: '0' }}>
              {bookEntries.length === 0 ? (
                <div style={{ padding: '4rem 2rem', textAlign: 'center', color: '#78716C' }}>
                  No entries found for this selection.
                </div>
              ) : (
                bookEntries.map((entry, idx) => (
                  <article
                    key={entry.id || idx}
                    className="book-page book-entry-page"
                    style={{
                      borderBottom: '1px dashed #E5E0D8',
                      position: 'relative'
                    }}
                  >
                    {/* Running Header */}
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'baseline',
                      borderBottom: '1px solid #E5E0D8',
                      paddingBottom: '0.5rem',
                      marginBottom: '1.75rem',
                      fontSize: '0.78rem',
                      letterSpacing: '0.05em',
                      textTransform: 'uppercase',
                      color: '#78716C'
                    }}>
                      <span>{formatEntryDate(entry.entryDate)}</span>
                      <span>Page {idx + 1}</span>
                    </div>

                    {/* Entry Header */}
                    <div style={{ marginBottom: '1.25rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                        {entry.mood && (
                          <span style={{
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            padding: '0.15rem 0.5rem',
                            borderRadius: 'var(--radius-pill)',
                            backgroundColor: '#F5F5F4',
                            color: '#44403C'
                          }}>
                            {entry.mood}
                          </span>
                        )}
                        {entry.isFavorite && (
                          <span style={{ color: '#D97706', display: 'flex', alignItems: 'center' }}>
                            <IconStar size={13} filled={true} />
                          </span>
                        )}
                      </div>

                      <h3 style={{
                        fontFamily: 'var(--font-serif)',
                        fontSize: '1.75rem',
                        fontWeight: 600,
                        color: '#1C1917',
                        margin: 0,
                        lineHeight: 1.3
                      }}>
                        {entry.title || "A page without a name"}
                      </h3>
                    </div>

                    {/* Content Body with Classical Drop-Cap & Formatted Checklists */}
                    <div
                      className="book-entry-content"
                      style={{
                        fontFamily: 'var(--font-serif)',
                        fontSize: '1.05rem',
                        lineHeight: 1.85,
                        color: '#292524',
                        marginBottom: '1.75rem'
                      }}
                    >
                      <RichDiaryContent
                        content={parseEntryMetadata(entry).cleanContent}
                        style={{ color: '#292524', lineHeight: 1.85 }}
                      />
                    </div>

                    {/* Embedded Photos Plate */}
                    {includePhotos && entry.photos && entry.photos.length > 0 && (
                      <div style={{
                        marginTop: '1.5rem',
                        paddingTop: '1.25rem',
                        borderTop: '1px solid #F5F5F4'
                      }}>
                        <div style={{
                          display: 'grid',
                          gridTemplateColumns: entry.photos.length === 1 ? '1fr' : 'repeat(auto-fit, minmax(200px, 1fr))',
                          gap: '1rem'
                        }}>
                          {entry.photos.map(photo => (
                            <div
                              key={photo.id}
                              style={{
                                padding: '6px 6px 12px 6px',
                                backgroundColor: '#FFFFFF',
                                border: '1px solid #E7E5E4',
                                borderRadius: '2px',
                                boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
                              }}
                            >
                              <AuthImage
                                photo={photo}
                                alt={photo.caption || 'Memory plate'}
                                style={{
                                  width: '100%',
                                  height: '220px',
                                  objectFit: 'cover',
                                  display: 'block'
                                }}
                              />
                              {photo.caption && (
                                <div style={{
                                  fontSize: '0.78rem',
                                  color: '#78716C',
                                  fontStyle: 'italic',
                                  marginTop: '6px',
                                  textAlign: 'center'
                                }}>
                                  {photo.caption}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Tags Footer */}
                    {entry.tags && entry.tags.length > 0 && (
                      <div style={{
                        marginTop: '1.25rem',
                        fontSize: '0.78rem',
                        color: '#A8A29E',
                        fontStyle: 'italic'
                      }}>
                        Tagged: {entry.tags.map(t => `#${t.name || t}`).join('  ')}
                      </div>
                    )}
                  </article>
                ))
              )}
            </div>

            {/* 4. BACK COVER / EPILOGUE */}
            <div
              className="book-page book-cover"
              style={{
                backgroundColor: selectedCover.bg,
                color: selectedCover.text,
                padding: '4rem 3.5rem',
                minHeight: '400px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center',
                textAlign: 'center',
                border: `8px double ${selectedCover.border}`,
                margin: '1.5rem',
                borderRadius: 'var(--radius-sm)'
              }}
            >
              <div className="wax-seal wax-seal-ruby wax-seal-lg" style={{ marginBottom: '1.5rem' }}>
                <IconWaxSeal size={26} />
              </div>
              <h4 style={{
                fontFamily: 'var(--font-serif)',
                fontSize: '1.45rem',
                fontWeight: 600,
                color: selectedCover.accent,
                marginBottom: '0.5rem'
              }}>
                The End of This Volume
              </h4>
              <p style={{
                maxWidth: '460px',
                fontSize: '0.9rem',
                lineHeight: 1.6,
                opacity: 0.85,
                margin: '0 auto'
              }}>
                These memories, feelings, and words remain sealed in your private trust. May every future rereading bring peace, reflection, and gratitude.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
