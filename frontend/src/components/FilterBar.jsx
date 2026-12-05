import React, { useState, useEffect, useRef } from 'react';
import {
  IconSearch,
  IconClose,
  IconCalendar,
  IconSliders,
  IconStar,
  IconPhoto,
  IconMicrophone,
  IconPencil,
  IconDiagram,
  IconWaxSeal,
  IconLock,
  IconEdit,
  IconCheck,
  IconChevronDown,
  IconChevronUp
} from './Icons';
import {
  DEFAULT_FILTERS,
  FILTER_ICONS,
  WAX_SEAL_TYPES,
  SMART_FILTER_PRESETS,
  isAnyFilterActive,
  countActiveCustomCriteria,
  getActiveFilterSummaryChips,
  getDatePresetRange
} from '../utils/filters';
import { BASE_MOODS } from '../utils/entryMetadata';

const MEDIA_OPTIONS = [
  { id: 'photo', label: 'Photos', Icon: IconPhoto },
  { id: 'audio', label: 'Audio', Icon: IconMicrophone },
  { id: 'drawing', label: 'Drawings', Icon: IconPencil },
  { id: 'diagram', label: 'Diagrams', Icon: IconDiagram },
  { id: 'none', label: 'Text Only', Icon: null }
];

const DATE_PRESETS = [
  { id: 'today', label: 'Today' },
  { id: 'last7', label: '7 days' },
  { id: 'last30', label: '30 days' },
  { id: 'thisMonth', label: 'This month' },
  { id: 'thisYear', label: 'This year' }
];

const LENGTH_PRESETS = [
  { id: 'any', label: 'Any length', minWords: 0, maxWords: 0 },
  { id: 'short', label: 'Short (<50w)', minWords: 0, maxWords: 50 },
  { id: 'medium', label: '50+ words', minWords: 50, maxWords: 0 },
  { id: 'long', label: '150+ words', minWords: 150, maxWords: 0 },
  { id: 'deep', label: '300+ words', minWords: 300, maxWords: 0 }
];

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'oldest', label: 'Oldest' },
  { value: 'longest', label: 'Longest' },
  { value: 'title', label: 'Title A–Z' },
  { value: 'attachments', label: 'Most media' }
];

const SEARCH_SCOPES = [
  { id: 'all', label: 'All fields' },
  { id: 'title', label: 'Titles' },
  { id: 'content', label: 'Body' },
  { id: 'tags', label: 'Tags' }
];

export function FilterBar({
  filters = DEFAULT_FILTERS,
  onChangeFilters,
  onOpenCalendar,
  customMoods = [],
  availableTags = [],
  savedFilters = [],
  activeSavedFilterId = null,
  onApplySavedFilter,
  onSaveCustomFilter,
  onDeleteSavedFilter,
  onReorderSavedFilter,
  onTogglePinSavedFilter,
  onClear,
  filteredCount = 0,
  totalCount = 0
}) {
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showSaveForm, setShowSaveForm] = useState(false);
  const [filterName, setFilterName] = useState('');
  const [filterIcon, setFilterIcon] = useState('✨');
  const [editingSavedId, setEditingSavedId] = useState(null);
  const [saveFeedback, setSaveFeedback] = useState('');
  const searchInputRef = useRef(null);

  const isFiltered = isAnyFilterActive(filters);
  const customCount = countActiveCustomCriteria(filters);
  const summaryChips = getActiveFilterSummaryChips(filters);
  const hasDateActive = Boolean(filters.dateFrom || filters.dateTo);
  const allMoods = [...BASE_MOODS, ...customMoods];

  // Keyboard shortcuts: Cmd/Ctrl+K or '/' focuses search; Escape closes filter sheet
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isSheetOpen) {
        setIsSheetOpen(false);
        return;
      }
      const tagName = (e.target?.tagName || '').toLowerCase();
      const isTyping = tagName === 'input' || tagName === 'textarea' || tagName === 'select' || e.target?.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setIsSheetOpen(prev => !prev);
        return;
      }
      if (!isTyping && !isSheetOpen && e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSheetOpen]);

  const updateField = (patch) => {
    onChangeFilters({ ...filters, ...patch });
  };

  const toggleArrayItem = (field, item) => {
    const current = filters[field] || [];
    const exists = current.includes(item);
    let next;
    if (field === 'mediaTypes') {
      if (item === 'none') {
        next = exists ? [] : ['none'];
      } else {
        const withoutNone = current.filter(x => x !== 'none');
        next = exists ? withoutNone.filter(x => x !== item) : [...withoutNone, item];
      }
    } else {
      next = exists ? current.filter(x => x !== item) : [...current, item];
    }
    updateField({ [field]: next });
  };

  const handleSaveSubmit = (e) => {
    e.preventDefault();
    const trimmed = filterName.trim();
    if (!trimmed) {
      setSaveFeedback('Enter a name for this filter.');
      return;
    }
    if (!isAnyFilterActive(filters)) {
      setSaveFeedback('Select at least one filter before saving.');
      return;
    }

    onSaveCustomFilter({
      id: editingSavedId || undefined,
      name: trimmed,
      icon: filterIcon,
      filters
    });

    setSaveFeedback(editingSavedId ? 'Filter updated.' : 'Filter saved.');
    setFilterName('');
    setEditingSavedId(null);
    setShowSaveForm(false);
    setTimeout(() => setSaveFeedback(''), 2200);
  };

  const handleStartEditSaved = (sf, e) => {
    e.stopPropagation();
    onApplySavedFilter(sf, { forceApply: true });
    setEditingSavedId(sf.id);
    setFilterName(sf.name);
    setFilterIcon(sf.icon || '✨');
    setShowSaveForm(true);
    setIsSheetOpen(true);
    setSaveFeedback('');
  };

  const chipStyle = (active, dangerTint = false) => ({
    padding: '0.32rem 0.72rem',
    minHeight: '34px',
    borderRadius: 'var(--radius-pill)',
    border: '1px solid',
    borderColor: active ? (dangerTint ? '#B23B3B' : 'var(--accent-primary)') : 'var(--border-light)',
    backgroundColor: active ? (dangerTint ? 'rgba(178, 59, 59, 0.1)' : 'var(--accent-tint)') : 'var(--bg-secondary)',
    color: active ? (dangerTint ? '#B23B3B' : 'var(--accent-primary)') : 'var(--text-secondary)',
    fontWeight: active ? 600 : 500,
    fontSize: '0.78rem',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    cursor: 'pointer',
    transition: 'all var(--transition-fast)'
  });

  // Active chips for timeline strip (including moods, tags, search, and advanced criteria)
  const timelineActiveChips = [];
  if (filters.moods?.length > 0) {
    timelineActiveChips.push({
      key: 'moods',
      label: `Mood: ${filters.moods.join(', ')}`,
      onClear: () => updateField({ moods: [] })
    });
  }
  if (filters.tags?.length > 0) {
    timelineActiveChips.push({
      key: 'tags',
      label: filters.tags.map(t => `#${t}`).join(' '),
      onClear: () => updateField({ tags: [] })
    });
  }
  for (const chip of summaryChips) {
    timelineActiveChips.push({
      key: chip.key,
      label: chip.label,
      onClear: () => updateField(chip.clearPatch)
    });
  }

  return (
    <>
      {/* Minimal Timeline Search & Action Bar */}
      <div
        className="filter-bar-card"
        style={{
          marginBottom: '1.15rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.5rem'
        }}
      >
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.45rem',
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-light)',
          borderRadius: 'var(--radius-pill)',
          padding: '0.22rem 0.35rem 0.22rem 0.85rem',
          boxShadow: 'var(--shadow-subtle)',
          minHeight: '44px'
        }}>
          <IconSearch size={15} className="text-muted" style={{ flexShrink: 0 }} />
          <input
            ref={searchInputRef}
            type="text"
            placeholder="Search memories..."
            aria-label="Search memories"
            value={filters.search}
            onChange={e => updateField({ search: e.target.value })}
            style={{
              border: 'none',
              outline: 'none',
              padding: '0.25rem 0',
              fontSize: '0.88rem',
              flex: 1,
              minWidth: 0,
              backgroundColor: 'transparent',
              boxShadow: 'none'
            }}
          />

          {filters.search && (
            <button
              type="button"
              onClick={() => updateField({ search: '' })}
              className="btn-ghost"
              aria-label="Clear search"
              style={{
                minWidth: '34px',
                minHeight: '34px',
                padding: '0.2rem',
                borderRadius: '50%'
              }}
            >
              <IconClose size={14} />
            </button>
          )}

          {/* Compact Calendar Popup / Bottom Sheet Trigger */}
          {onOpenCalendar && (
            <button
              type="button"
              onClick={onOpenCalendar}
              className="btn-ghost"
              aria-label="Open calendar"
              title={hasDateActive ? 'Calendar (date filter active)' : 'Open calendar'}
              style={{
                minWidth: '36px',
                minHeight: '36px',
                padding: '0.35rem',
                borderRadius: '50%',
                backgroundColor: hasDateActive ? 'var(--accent-tint)' : 'transparent',
                color: hasDateActive ? 'var(--accent-primary)' : 'var(--text-secondary)',
                flexShrink: 0
              }}
            >
              <IconCalendar size={17} />
            </button>
          )}

          {/* Compact Filters Sheet Trigger */}
          <button
            type="button"
            onClick={() => setIsSheetOpen(true)}
            aria-label="Open filters"
            aria-expanded={isSheetOpen}
            className="btn-ghost"
            style={{
              minWidth: '38px',
              minHeight: '36px',
              padding: customCount > 0 ? '0.32rem 0.65rem' : '0.35rem',
              borderRadius: 'var(--radius-pill)',
              backgroundColor: customCount > 0 ? 'var(--accent-tint)' : 'var(--bg-secondary)',
              color: customCount > 0 ? 'var(--accent-primary)' : 'var(--text-primary)',
              gap: '0.3rem',
              fontSize: '0.78rem',
              fontWeight: 600,
              flexShrink: 0
            }}
            title="Custom Filters"
          >
            <IconSliders size={16} />
            {customCount > 0 && <span>{customCount}</span>}
          </button>
        </div>

        {/* Active Filter Summary Strip (only visible when filters/search are active) */}
        {isFiltered && (timelineActiveChips.length > 0 || filters.search) && (
          <div style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '0.35rem',
            paddingLeft: '0.2rem'
          }}>
            {timelineActiveChips.map(chip => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.onClear}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  padding: '0.2rem 0.58rem',
                  borderRadius: 'var(--radius-pill)',
                  backgroundColor: 'var(--accent-tint)',
                  color: 'var(--accent-primary)',
                  border: '1px solid var(--accent-primary)',
                  fontSize: '0.74rem',
                  fontWeight: 500,
                  cursor: 'pointer'
                }}
              >
                <span>{chip.label}</span>
                <IconClose size={11} />
              </button>
            ))}
            <button
              type="button"
              onClick={onClear}
              className="btn-ghost"
              style={{
                fontSize: '0.74rem',
                padding: '0.2rem 0.55rem',
                borderRadius: 'var(--radius-pill)',
                color: 'var(--text-muted)'
              }}
            >
              Clear All
            </button>
          </div>
        )}
      </div>

      {/* Redesigned Custom Filters Bottom Sheet / Dialog */}
      {isSheetOpen && (
        <div
          className="modal-overlay bottom-sheet-overlay"
          onClick={() => setIsSheetOpen(false)}
          style={{ zIndex: 1100 }}
        >
          <div
            className="modal-content bottom-sheet-card"
            role="dialog"
            aria-modal="true"
            aria-label="Custom Filters"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '640px',
              width: '100%',
              maxHeight: '90dvh',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              padding: 0
            }}
          >
            <div className="bottom-sheet-handle" style={{ marginTop: '0.65rem', marginBottom: 0 }} aria-hidden="true" />

            {/* Sticky Sheet Header */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0.85rem 1.2rem',
              borderBottom: '1px solid var(--border-light)',
              flexShrink: 0
            }}>
              <div>
                <h2 style={{ fontSize: '1.1rem', fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>
                  Filters
                </h2>
                <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  {filteredCount} of {totalCount} {totalCount === 1 ? 'memory' : 'memories'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsSheetOpen(false)}
                className="btn-ghost"
                aria-label="Close filters"
                style={{ minWidth: '40px', minHeight: '40px', padding: '0.4rem' }}
              >
                <IconClose size={18} />
              </button>
            </div>

            {/* Scrollable Categories */}
            <div style={{
              overflowY: 'auto',
              padding: '1rem 1.2rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '1.15rem',
              flex: 1
            }}>
              {/* Category 1: Saved Filters & Quick Views */}
              <section>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)' }}>
                    {savedFilters.length > 0 ? 'Saved & Quick Views' : 'Quick Views'}
                  </span>
                  {isFiltered && (
                    <button
                      type="button"
                      onClick={() => setShowSaveForm(prev => !prev)}
                      className="btn-ghost"
                      style={{ fontSize: '0.75rem', color: 'var(--accent-primary)', padding: '0.15rem 0.45rem' }}
                    >
                      {showSaveForm ? 'Cancel' : '+ Save Current'}
                    </button>
                  )}
                </div>

                {savedFilters.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.5rem' }}>
                    {savedFilters.map((sf, idx) => {
                      const active = activeSavedFilterId === sf.id;
                      return (
                        <div
                          key={sf.id}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            borderRadius: 'var(--radius-pill)',
                            border: '1px solid',
                            borderColor: active ? 'var(--accent-primary)' : 'var(--border-subtle)',
                            backgroundColor: active ? 'var(--accent-tint)' : 'var(--bg-secondary)',
                            color: active ? 'var(--accent-primary)' : 'var(--text-primary)',
                            padding: '0.2rem 0.4rem 0.2rem 0.65rem',
                            gap: '0.25rem'
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => onApplySavedFilter(sf)}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.78rem', fontWeight: active ? 600 : 500, padding: 0 }}
                          >
                            <span>{sf.icon || '✨'}</span>
                            <span>{sf.name}</span>
                          </button>
                          {onTogglePinSavedFilter && (
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); onTogglePinSavedFilter(sf.id); }}
                              className="btn-ghost"
                              style={{ padding: '0.1rem 0.18rem', fontSize: '0.68rem', opacity: sf.pinned ? 1 : 0.45 }}
                              title={sf.pinned ? 'Unpin' : 'Pin as default'}
                            >
                              📌
                            </button>
                          )}
                          {onReorderSavedFilter && savedFilters.length > 1 && active && idx > 0 && (
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); onReorderSavedFilter(sf.id, 'left'); }}
                              className="btn-ghost"
                              style={{ padding: '0.1rem 0.18rem', fontSize: '0.72rem' }}
                              aria-label="Move left"
                            >
                              &lsaquo;
                            </button>
                          )}
                          {onReorderSavedFilter && savedFilters.length > 1 && active && idx < savedFilters.length - 1 && (
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); onReorderSavedFilter(sf.id, 'right'); }}
                              className="btn-ghost"
                              style={{ padding: '0.1rem 0.18rem', fontSize: '0.72rem' }}
                              aria-label="Move right"
                            >
                              &rsaquo;
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => handleStartEditSaved(sf, e)}
                            className="btn-ghost"
                            style={{ padding: '0.15rem', color: 'var(--text-muted)' }}
                            aria-label={`Edit ${sf.name}`}
                          >
                            <IconEdit size={11} />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); onDeleteSavedFilter(sf.id); }}
                            className="btn-ghost"
                            style={{ padding: '0.15rem', color: 'var(--text-muted)' }}
                            aria-label={`Delete ${sf.name}`}
                          >
                            <IconClose size={11} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.38rem' }}>
                  {SMART_FILTER_PRESETS.map(preset => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onChangeFilters(preset.getFilters())}
                      style={chipStyle(false)}
                    >
                      <span>{preset.icon}</span>
                      <span>{preset.name}</span>
                    </button>
                  ))}
                </div>

                {showSaveForm && (
                  <form
                    onSubmit={handleSaveSubmit}
                    style={{
                      marginTop: '0.65rem',
                      padding: '0.75rem',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: 'var(--bg-secondary)',
                      border: '1px solid var(--border-light)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.5rem'
                    }}
                  >
                    <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap' }}>
                      {FILTER_ICONS.map(ic => (
                        <button
                          key={ic}
                          type="button"
                          onClick={() => setFilterIcon(ic)}
                          style={{
                            width: '28px',
                            height: '28px',
                            borderRadius: 'var(--radius-xs)',
                            border: '1px solid',
                            borderColor: filterIcon === ic ? 'var(--accent-primary)' : 'transparent',
                            backgroundColor: filterIcon === ic ? 'var(--accent-tint)' : 'var(--bg-card)',
                            fontSize: '0.84rem'
                          }}
                        >
                          {ic}
                        </button>
                      ))}
                    </div>
                    <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                      <input
                        type="text"
                        value={filterName}
                        onChange={e => setFilterName(e.target.value)}
                        placeholder="Filter name..."
                        maxLength={32}
                        style={{ flex: 1, minWidth: '140px', padding: '0.4rem 0.65rem', fontSize: '0.84rem' }}
                      />
                      <button type="submit" className="btn-primary" style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem' }}>
                        <IconCheck size={14} /> {editingSavedId ? 'Update' : 'Save'}
                      </button>
                    </div>
                    {saveFeedback && (
                      <span style={{ fontSize: '0.76rem', color: 'var(--accent-primary)' }}>{saveFeedback}</span>
                    )}
                  </form>
                )}
              </section>

              {/* Category 2: Moods & Tags */}
              <section style={{ borderTop: '1px solid var(--border-light)', paddingTop: '0.95rem' }}>
                <span style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                  Moods
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.38rem' }}>
                  <button
                    type="button"
                    onClick={() => updateField({ moods: [] })}
                    style={chipStyle(filters.moods.length === 0)}
                  >
                    All
                  </button>
                  {allMoods.map(m => {
                    const active = filters.moods.includes(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => toggleArrayItem('moods', m.id)}
                        style={{ ...chipStyle(active), textTransform: 'capitalize' }}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>

                {availableTags.length > 0 && (
                  <div style={{ marginTop: '0.85rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.45rem' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)' }}>
                        Tags
                      </span>
                      <div className="segmented-control" style={{ padding: '2px' }}>
                        <button
                          type="button"
                          onClick={() => updateField({ tagMatchMode: 'any' })}
                          className={`segmented-item ${filters.tagMatchMode === 'any' ? 'active' : ''}`}
                          style={{ padding: '0.16rem 0.5rem', fontSize: '0.72rem' }}
                        >
                          Any
                        </button>
                        <button
                          type="button"
                          onClick={() => updateField({ tagMatchMode: 'all' })}
                          className={`segmented-item ${filters.tagMatchMode === 'all' ? 'active' : ''}`}
                          style={{ padding: '0.16rem 0.5rem', fontSize: '0.72rem' }}
                        >
                          All
                        </button>
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                      {availableTags.map(t => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => toggleArrayItem('tags', t)}
                          style={chipStyle(filters.tags.includes(t))}
                        >
                          #{t}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </section>

              {/* Category 3: Media, Highlights & Sort */}
              <section style={{ borderTop: '1px solid var(--border-light)', paddingTop: '0.95rem' }}>
                <span style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                  Attachments &amp; Highlights
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.38rem', marginBottom: '0.65rem' }}>
                  {MEDIA_OPTIONS.map(({ id, label, Icon }) => {
                    const active = filters.mediaTypes.includes(id);
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => toggleArrayItem('mediaTypes', id)}
                        style={chipStyle(active)}
                      >
                        {Icon && <Icon size={13} />}
                        <span>{label}</span>
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => updateField({ favoriteOnly: !filters.favoriteOnly })}
                    style={chipStyle(filters.favoriteOnly)}
                  >
                    <IconStar size={13} filled={filters.favoriteOnly} />
                    <span>Favorites</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => updateField({ hasWaxSeal: !filters.hasWaxSeal })}
                    style={chipStyle(filters.hasWaxSeal)}
                  >
                    <IconWaxSeal size={13} />
                    <span>Wax Seal</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => updateField({ hasStickers: !filters.hasStickers })}
                    style={chipStyle(!!filters.hasStickers)}
                  >
                    <span>Decorated</span>
                  </button>
                </div>

                <span style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', marginBottom: '0.45rem' }}>
                  Sort By
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.38rem' }}>
                  {SORT_OPTIONS.map(opt => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => updateField({ sortBy: opt.value })}
                      style={chipStyle(filters.sortBy === opt.value)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </section>

              {/* Category 4: Expandable Advanced Filters */}
              <section style={{ borderTop: '1px solid var(--border-light)', paddingTop: '0.85rem' }}>
                <button
                  type="button"
                  onClick={() => setShowAdvanced(prev => !prev)}
                  aria-expanded={showAdvanced}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.35rem 0',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    color: 'var(--text-primary)'
                  }}
                >
                  <span>Advanced Filters</span>
                  {showAdvanced ? <IconChevronUp size={16} /> : <IconChevronDown size={16} />}
                </button>

                {showAdvanced && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem', marginTop: '0.75rem' }}>
                    {/* Date Window */}
                    <div>
                      <span style={{ display: 'block', fontSize: '0.74rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
                        Date Range
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.45rem' }}>
                        <input
                          type="date"
                          value={filters.dateFrom}
                          onChange={e => updateField({ dateFrom: e.target.value })}
                          aria-label="Filter from date"
                          style={{ flex: '1 1 120px', padding: '0.35rem 0.55rem', fontSize: '0.8rem' }}
                        />
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>to</span>
                        <input
                          type="date"
                          value={filters.dateTo}
                          onChange={e => updateField({ dateTo: e.target.value })}
                          aria-label="Filter to date"
                          style={{ flex: '1 1 120px', padding: '0.35rem 0.55rem', fontSize: '0.8rem' }}
                        />
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                        {DATE_PRESETS.map(p => {
                          const range = getDatePresetRange(p.id);
                          const active = filters.dateFrom === range.dateFrom && filters.dateTo === range.dateTo;
                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => updateField(active ? { dateFrom: '', dateTo: '' } : range)}
                              style={chipStyle(active)}
                            >
                              {p.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Privacy & Time Capsules */}
                    <div>
                      <span style={{ display: 'block', fontSize: '0.74rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
                        Private Content &amp; Locks
                      </span>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginBottom: '0.4rem' }}>
                        {[
                          { id: 'hide', label: 'Hide Private' },
                          { id: 'include', label: 'Include Private' },
                          { id: 'only', label: 'Private Only' }
                        ].map(opt => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => updateField({ hiddenVisibility: opt.id })}
                            style={chipStyle((filters.hiddenVisibility || 'hide') === opt.id)}
                          >
                            <IconLock size={12} />
                            <span>{opt.label}</span>
                          </button>
                        ))}
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                        {[
                          { id: 'all', label: 'All Capsules' },
                          { id: 'sealed', label: 'Locked Capsules' },
                          { id: 'unsealed', label: 'Unlocked Only' }
                        ].map(opt => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => updateField({ capsuleStatus: opt.id })}
                            style={chipStyle(filters.capsuleStatus === opt.id)}
                          >
                            <span>{opt.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Wax Seal Types */}
                    <div>
                      <span style={{ display: 'block', fontSize: '0.74rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
                        Wax Seal Style
                      </span>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                        {WAX_SEAL_TYPES.map(ws => {
                          const active = filters.waxSealTypes.includes(ws.id);
                          return (
                            <button
                              key={ws.id}
                              type="button"
                              onClick={() => toggleArrayItem('waxSealTypes', ws.id)}
                              style={chipStyle(active)}
                            >
                              <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: ws.color }} />
                              <span>{ws.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Length & Search Scope */}
                    <div>
                      <span style={{ display: 'block', fontSize: '0.74rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
                        Length &amp; Search Scope
                      </span>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginBottom: '0.4rem' }}>
                        {LENGTH_PRESETS.map(opt => {
                          const active = filters.minWords === opt.minWords && filters.maxWords === opt.maxWords;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => updateField({ minWords: opt.minWords, maxWords: opt.maxWords })}
                              style={chipStyle(active)}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                        {SEARCH_SCOPES.map(sc => (
                          <button
                            key={sc.id}
                            type="button"
                            onClick={() => updateField({ searchScope: sc.id })}
                            style={chipStyle(filters.searchScope === sc.id)}
                          >
                            {sc.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Exclude Moods / Tags */}
                    <div>
                      <span style={{ display: 'block', fontSize: '0.74rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
                        Exclude Moods
                      </span>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                        {BASE_MOODS.map(m => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => toggleArrayItem('excludeMoods', m.id)}
                            style={chipStyle(filters.excludeMoods.includes(m.id), true)}
                          >
                            &minus; {m.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {availableTags.length > 0 && (
                      <div>
                        <span style={{ display: 'block', fontSize: '0.74rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
                          Exclude Tags
                        </span>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                          {availableTags.map(t => (
                            <button
                              key={`ex-${t}`}
                              type="button"
                              onClick={() => toggleArrayItem('excludeTags', t)}
                              style={chipStyle(filters.excludeTags.includes(t), true)}
                            >
                              &minus; #{t}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </section>
            </div>

            {/* Sticky Bottom Sheet Action Bar */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem',
              padding: '0.85rem 1.2rem',
              paddingBottom: 'max(0.85rem, env(safe-area-inset-bottom, 0px))',
              borderTop: '1px solid var(--border-light)',
              backgroundColor: 'var(--bg-card)',
              flexShrink: 0
            }}>
              <button
                type="button"
                onClick={onClear}
                disabled={!isFiltered}
                className="btn-secondary"
                style={{ minHeight: '44px', padding: '0.5rem 1rem', fontSize: '0.86rem' }}
              >
                Clear All
              </button>
              <button
                type="button"
                onClick={() => setIsSheetOpen(false)}
                className="btn-primary"
                style={{ flex: 1, minHeight: '44px', padding: '0.5rem 1.2rem', fontSize: '0.9rem' }}
              >
                Apply Filters ({filteredCount})
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
