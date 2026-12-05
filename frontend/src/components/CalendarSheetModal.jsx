import React, { useEffect } from 'react';
import { CalendarView } from './CalendarView';
import { IconClose, IconCalendar } from './Icons';

export function CalendarSheetModal({
  isOpen,
  onClose,
  entries = [],
  activeDate = '',
  onSelectEntry,
  onNewEntryForDate,
  onFilterByDate,
  onClearDateFilter
}) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="modal-overlay bottom-sheet-overlay" onClick={onClose} style={{ zIndex: 1100 }}>
      <div
        className="modal-content bottom-sheet-card"
        role="dialog"
        aria-modal="true"
        aria-label="Calendar"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: '580px',
          width: '100%',
          maxHeight: '90dvh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          padding: 0
        }}
      >
        <div className="bottom-sheet-handle" style={{ marginTop: '0.65rem', marginBottom: 0 }} aria-hidden="true" />

        {/* Header */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0.85rem 1.15rem',
          borderBottom: '1px solid var(--border-light)',
          flexShrink: 0
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <IconCalendar size={18} style={{ color: 'var(--accent-primary)' }} />
            <h2 style={{ fontSize: '1.05rem', fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>
              Calendar
            </h2>
            {activeDate && (
              <button
                type="button"
                onClick={() => {
                  onClearDateFilter?.();
                  onClose();
                }}
                className="btn-ghost"
                style={{
                  fontSize: '0.74rem',
                  padding: '0.18rem 0.5rem',
                  borderRadius: 'var(--radius-pill)',
                  backgroundColor: 'var(--accent-tint)',
                  color: 'var(--accent-primary)'
                }}
              >
                {activeDate} ×
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-ghost"
            aria-label="Close calendar"
            style={{ minWidth: '40px', minHeight: '40px', padding: '0.4rem' }}
          >
            <IconClose size={18} />
          </button>
        </div>

        {/* Scrollable Calendar Body */}
        <div style={{ overflowY: 'auto', padding: '0.85rem 1rem 1.25rem' }}>
          <CalendarView
            entries={entries}
            initialDate={activeDate}
            onSelectEntry={(entry) => {
              onClose();
              onSelectEntry?.(entry);
            }}
            onNewEntryForDate={(dateStr) => {
              onClose();
              onNewEntryForDate?.(dateStr);
            }}
            onFilterByDate={(dateStr) => {
              onFilterByDate?.(dateStr);
              onClose();
            }}
          />
        </div>
      </div>
    </div>
  );
}
