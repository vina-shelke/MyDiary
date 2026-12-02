import React, { useState, useMemo } from 'react';
import { AuthImage } from './AuthImage';
import { PhotoViewerModal } from './PhotoViewerModal';
import { formatEntryDate, isEntrySealed } from '../utils/date';
import { IconClose, IconPhoto, IconPencil, IconDiagram } from './Icons';

export function MediaGalleryModal({ isOpen, onClose, entries = [], onSelectEntry }) {
  const [filterType, setFilterType] = useState('all'); // 'all' | 'photo' | 'drawing' | 'diagram'
  const [selectedPhoto, setSelectedPhoto] = useState(null);

  const visualItems = useMemo(() => {
    const list = [];
    for (const entry of entries) {
      if (isEntrySealed(entry)) continue;
      for (const att of entry.photos || []) {
        const type = att.attachmentType || 'photo';
        if (type === 'audio') continue;
        if (filterType !== 'all' && type !== filterType) continue;
        list.push({ att, entry, type });
      }
    }
    return list;
  }, [entries, filterType]);

  if (!isOpen) return null;

  return (
    <>
      <div className="modal-overlay" onClick={onClose} style={{ zIndex: 1080 }}>
        <div
          className="modal-content"
          role="dialog"
          aria-modal="true"
          aria-label="Polaroid and Sketch Gallery"
          onClick={e => e.stopPropagation()}
          style={{
            maxWidth: '960px',
            width: '96vw',
            height: '90dvh',
            display: 'flex',
            flexDirection: 'column',
            padding: 0,
            overflow: 'hidden'
          }}
        >
          {/* Header */}
          <div style={{
            padding: '1.1rem 1.5rem',
            borderBottom: '1px solid var(--border-light)',
            backgroundColor: 'var(--bg-secondary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <div style={{
                width: '36px',
                height: '36px',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--accent-tint)',
                color: 'var(--accent-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <IconPhoto size={18} />
              </div>
              <div>
                <h2 style={{ fontSize: '1.28rem', fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>
                  Polaroid &amp; Sketch Gallery
                </h2>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: 0 }}>
                  {visualItems.length} encrypted visual {visualItems.length === 1 ? 'keepsake' : 'keepsakes'} across your journal
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
              <div className="segmented-control">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'photo', label: 'Photos', Icon: IconPhoto },
                  { id: 'drawing', label: 'Sketches', Icon: IconPencil },
                  { id: 'diagram', label: 'Diagrams', Icon: IconDiagram }
                ].map(({ id, label }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setFilterType(id)}
                    className={`segmented-item ${filterType === id ? 'active' : ''}`}
                    style={{ fontSize: '0.78rem', padding: '0.3rem 0.65rem' }}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button type="button" onClick={onClose} className="btn-ghost" aria-label="Close gallery" style={{ padding: '0.35rem' }}>
                <IconClose size={20} />
              </button>
            </div>
          </div>

          {/* Grid Body */}
          <div style={{ flex: 1, overflowY: 'auto', padding: 'clamp(1rem, 3vw, 1.75rem)' }}>
            {visualItems.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '4rem 1rem', color: 'var(--text-muted)', fontFamily: 'var(--font-serif)' }}>
                No photos, sketches, or diagrams found for this filter.
              </div>
            ) : (
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 165px), 1fr))',
                gap: 'clamp(0.75rem, 2.5vw, 1.25rem)',
                alignItems: 'start'
              }}>
                {visualItems.map(({ att, entry, type }) => (
                  <div
                    key={`${entry.id}-${att.id}`}
                    className="polaroid-frame"
                    style={{ width: '100%', cursor: 'pointer', display: 'flex', flexDirection: 'column' }}
                    onClick={() => setSelectedPhoto(att)}
                  >
                    <AuthImage
                      src={att.url}
                      alt={att.caption || entry.title || 'Diary visual'}
                      isEncrypted={att.isEncrypted}
                      nonce={att.nonce}
                      mimeType={att.mimeType}
                      encryptedMetadata={att.encryptedMetadata}
                      style={{
                        width: '100%',
                        height: '175px',
                        objectFit: type === 'photo' ? 'cover' : 'contain',
                        backgroundColor: '#FCFBF8',
                        display: 'block',
                        borderRadius: '2px'
                      }}
                    />
                    <div style={{ marginTop: '0.55rem', display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                      <div style={{ fontFamily: 'var(--font-hand)', fontSize: '1.05rem', fontWeight: 600, color: '#2D2725', lineHeight: 1.2 }}>
                        {att.caption || entry.title || 'Untitled Moment'}
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.72rem', color: '#78716C' }}>
                        <span>{formatEntryDate(entry.entryDate)}</span>
                        {onSelectEntry && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onClose();
                              onSelectEntry(entry);
                            }}
                            style={{
                              fontSize: '0.72rem',
                              fontWeight: 600,
                              color: '#946F7A',
                              textDecoration: 'underline'
                            }}
                          >
                            Open Entry
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <PhotoViewerModal
        isOpen={!!selectedPhoto}
        photo={selectedPhoto}
        onClose={() => setSelectedPhoto(null)}
      />
    </>
  );
}
