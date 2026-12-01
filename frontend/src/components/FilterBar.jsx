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
  IconCheck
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

const MOODS = [
  { id: 'happy', label: 'Happy' },
  { id: 'calm', label: 'Calm' },
  { id: 'grateful', label: 'Grateful' },
  { id: 'sad', label: 'Sad' },
  { id: 'anxious', label: 'Anxious' },
  { id: 'hopeful', label: 'Hopeful' }
];

const MEDIA_OPTIONS = [
  { id: 'photo', label: 'Photos', Icon: IconPhoto },
  { id: 'audio', label: 'Audio', Icon: IconMicrophone },
  { id: 'drawing', label: 'Drawings', Icon: IconPencil },
  { id: 'diagram', label: 'Diagrams', Icon: IconDiagram },
  { id: 'none', label: 'Text Only', Icon: null }
];

const DATE_PRESETS = [
  { id: 'today', label: 'Today' },
  { id: 'last7', label: 'Last 7 days' },
  { id: 'last30', label: 'Last 30 days' },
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
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'longest', label: 'Longest first' },
  { value: 'title', label: 'Title A–Z' },
  { value: 'attachments', label: 'Most media' }
];

const SEARCH_SCOPES = [
  { id: 'all', label: 'All fields' },
  { id: 'title', label: 'Titles only' },
  { id: 'content', label: 'Body only' },
  { id: 'tags', label: 'Tags only' }
];

export function FilterBar({
  filters = DEFAULT_FILTERS,
  onChangeFilters,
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
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [filterName, setFilterName] = useState('');
  const [filterIcon, setFilterIcon] = useState('✨');
  const [editingSavedId, setEditingSavedId] = useState(null);
  const [saveFeedback, setSaveFeedback] = useState('');
  const searchInputRef = useRef(null);

  const isFiltered = isAnyFilterActive(filters);
  const customCount = countActiveCustomCriteria(filters);
  const summaryChips = getActiveFilterSummaryChips(filters);

  // Keyboard shortcuts: '/' or Cmd/Ctrl+K focuses search; Cmd/Ctrl+Shift+F toggles Custom Filters
  useEffect(() => {
    const handleKeyDown = (e) => {
      const tagName = (e.target?.tagName || '').toLowerCase();
      const isTyping = tagName === 'input' || tagName === 'textarea' || tagName === 'select' || e.target?.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setIsPanelOpen(prev => !prev);
        return;
      }

      if (!isTyping && e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const singleDateValue =
    filters.dateFrom && filters.dateFrom === filters.dateTo ? filters.dateFrom : '';
  const hasDateRange = Boolean(
    (filters.dateFrom || filters.dateTo) && filters.dateFrom !== filters.dateTo
  );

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
      setSaveFeedback('Please enter a name for your custom filter.');
      return;
    }
    if (!isAnyFilterActive(filters)) {
      setSaveFeedback('Choose at least one filter criterion before saving.');
      return;
    }

    onSaveCustomFilter({
      id: editingSavedId || undefined,
      name: trimmed,
      icon: filterIcon,
      filters
    });

    setSaveFeedback(editingSavedId ? 'Custom filter updated!' : 'Custom filter saved!');
    setFilterName('');
    setEditingSavedId(null);
    setTimeout(() => setSaveFeedback(''), 2500);
  };

  const handleStartEditSaved = (sf, e) => {
    e.stopPropagation();
    onApplySavedFilter(sf, { forceApply: true });
    setEditingSavedId(sf.id);
    setFilterName(sf.name);
    setFilterIcon(sf.icon || '✨');
    setIsPanelOpen(true);
    setSaveFeedback('');
  };

  const handleCancelEdit = () => {
    setEditingSavedId(null);
    setFilterName('');
    setFilterIcon('✨');
    setSaveFeedback('');
  };

  const chipStyle = (active, dangerTint = false) => ({
    padding: '0.25rem 0.65rem',
    borderRadius: 'var(--radius-sm)',
    border: '1px solid',
    borderColor: active ? (dangerTint ? '#B23B3B' : 'var(--accent-primary)') : 'var(--border-light)',
    backgroundColor: active ? (dangerTint ? 'rgba(178, 59, 59, 0.1)' : 'var(--accent-tint)') : 'var(--bg-secondary)',
    color: active ? (dangerTint ? '#B23B3B' : 'var(--accent-primary)') : 'var(--text-secondary)',
    fontWeight: active ? 600 : 400,
    fontSize: '0.78rem',
    flexShrink: 0,
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.3rem',
    cursor: 'pointer',
    transition: 'all var(--transition-fast)'
  });

  return (
    <div
      className="filter-bar-card"
      style={{
        backgroundColor: 'var(--bg-card)',
        border: '1px solid var(--border-light)',
        borderRadius: 'var(--radius-md)',
        padding: 'clamp(0.75rem, 2vw, 1.15rem)',
        marginBottom: '1.5rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.65rem',
        boxShadow: 'var(--shadow-subtle)'
      }}
    >
      {/* Top Search, Date & Custom Filters Toggle Row */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '0.5rem',
        alignItems: 'center'
      }}>
        {/* Search Box */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          flex: '1 1 220px',
          minWidth: 0,
          backgroundColor: 'var(--bg-secondary)',
          borderRadius: 'var(--radius-sm)',
          padding: '0.45rem 0.85rem',
          border: '1px solid var(--border-light)',
          transition: 'border-color var(--transition-fast)'
        }}>
          <IconSearch size={15} className="text-muted" />
          <input
            ref={searchInputRef}
            type="text"
            placeholder="Search memories (press / or ⌘K)..."
            value={filters.search}
            onChange={e => updateField({ search: e.target.value })}
            style={{
              border: 'none',
              outline: 'none',
              padding: 0,
              fontSize: '0.85rem',
              width: '100%',
              backgroundColor: 'transparent',
              boxShadow: 'none'
            }}
          />
          {filters.search && (
            <button
              type="button"
              onClick={() => updateField({ search: '' })}
              className="btn-ghost"
              style={{ padding: '0.15rem', borderRadius: 'var(--radius-xs)' }}
              aria-label="Clear search"
            >
              <IconClose size={13} />
            </button>
          )}
        </div>

        {/* Single-Day Date Box or Date Range Pill */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.45rem',
          backgroundColor: 'var(--bg-secondary)',
          borderRadius: 'var(--radius-sm)',
          padding: '0.45rem 0.75rem',
          border: '1px solid',
          borderColor: (singleDateValue || hasDateRange) ? 'var(--accent-primary)' : 'var(--border-light)',
          flexShrink: 0
        }}>
          <IconCalendar size={14} className="text-muted" />
          {hasDateRange ? (
            <button
              type="button"
              onClick={() => setIsPanelOpen(true)}
              style={{
                fontSize: '0.8rem',
                color: 'var(--accent-primary)',
                fontWeight: 600,
                padding: 0,
                border: 'none',
                background: 'none'
              }}
              title="Edit date range in Custom Filters"
            >
              {filters.dateFrom || 'Any'} &rarr; {filters.dateTo || 'Today'}
            </button>
          ) : (
            <input
              type="date"
              value={singleDateValue}
              onChange={e => {
                const v = e.target.value;
                updateField({ dateFrom: v, dateTo: v });
              }}
              title="Filter by memory date"
              style={{
                border: 'none',
                outline: 'none',
                padding: 0,
                fontSize: '0.825rem',
                backgroundColor: 'transparent',
                color: 'var(--text-secondary)',
                boxShadow: 'none'
              }}
            />
          )}
          {(singleDateValue || hasDateRange) && (
            <button
              type="button"
              onClick={() => updateField({ dateFrom: '', dateTo: '' })}
              className="btn-ghost"
              style={{ padding: '0.15rem', borderRadius: 'var(--radius-xs)' }}
              aria-label="Clear date filter"
            >
              <IconClose size={13} />
            </button>
          )}
        </div>

        {/* Custom Filters Builder Toggle */}
        <button
          type="button"
          onClick={() => setIsPanelOpen(prev => !prev)}
          aria-expanded={isPanelOpen}
          className={isPanelOpen ? 'btn-primary' : 'btn-secondary'}
          title="Open Custom Filters builder (⌘⇧F)"
          style={{
            padding: '0.45rem 0.85rem',
            fontSize: '0.82rem',
            gap: '0.4rem',
            flexShrink: 0,
            borderColor: !isPanelOpen && customCount > 0 ? 'var(--accent-primary)' : undefined
          }}
        >
          <IconSliders size={14} />
          <span>Custom Filters</span>
          {customCount > 0 && (
            <span style={{
              fontSize: '0.72rem',
              fontWeight: 700,
              padding: '0.05rem 0.42rem',
              borderRadius: 'var(--radius-pill)',
              backgroundColor: isPanelOpen ? 'rgba(255,255,255,0.22)' : 'var(--accent-tint)',
              color: isPanelOpen ? 'var(--accent-text)' : 'var(--accent-primary)',
              lineHeight: 1.3
            }}>
              {customCount}
            </span>
          )}
        </button>

        {/* Clear Filters Button */}
        {isFiltered && (
          <button
            type="button"
            onClick={onClear}
            className="btn-ghost"
            style={{
              fontSize: '0.8rem',
              color: 'var(--accent-primary)',
              borderRadius: 'var(--radius-sm)',
              padding: '0.35rem 0.65rem',
              backgroundColor: 'var(--accent-tint)',
              flexShrink: 0
            }}
          >
            Clear
          </button>
        )}
      </div>

      {/* Quick Mood & Tag chip row */}
      <div
        className="touch-scroll-x"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.35rem',
          paddingTop: '0.5rem',
          paddingBottom: '0.2rem',
          borderTop: '1px solid var(--border-light)',
          fontSize: '0.8rem'
        }}
      >
        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 500, marginRight: '0.2rem', flexShrink: 0 }}>
          Mood:
        </span>
        <button
          type="button"
          onClick={() => updateField({ moods: [] })}
          style={chipStyle(filters.moods.length === 0)}
        >
          All
        </button>
        {MOODS.map(m => {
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

        {availableTags.length > 0 && (
          <>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 500, marginLeft: '0.4rem', marginRight: '0.2rem', flexShrink: 0 }}>
              Tag:
            </span>
            {availableTags.slice(0, 8).map(t => {
              const active = filters.tags.includes(t);
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => toggleArrayItem('tags', t)}
                  style={{
                    ...chipStyle(active),
                    color: active ? 'var(--accent-primary)' : 'var(--text-muted)'
                  }}
                >
                  #{t}
                </button>
              );
            })}
          </>
        )}
      </div>

      {/* Active Custom Summary Chips (when panel is collapsed) */}
      {!isPanelOpen && summaryChips.length > 0 && (
        <div
          className="touch-scroll-x"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.35rem',
            paddingTop: '0.45rem',
            borderTop: '1px solid var(--border-light)',
            fontSize: '0.75rem'
          }}
        >
          <span style={{ color: 'var(--text-muted)', fontWeight: 500, flexShrink: 0 }}>Active:</span>
          {summaryChips.map(chip => (
            <button
              key={chip.key}
              type="button"
              onClick={() => updateField(chip.clearPatch)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
                padding: '0.16rem 0.55rem',
                borderRadius: 'var(--radius-pill)',
                backgroundColor: 'var(--accent-tint)',
                color: 'var(--accent-primary)',
                border: '1px solid var(--accent-primary)',
                fontSize: '0.74rem',
                fontWeight: 500,
                flexShrink: 0
              }}
              title="Click to remove this filter"
            >
              <span>{chip.label}</span>
              <IconClose size={11} />
            </button>
          ))}
        </div>
      )}

      {/* Saved Custom Filters Strip + Smart Quick Presets */}
      <div
        className="touch-scroll-x"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.4rem',
          paddingTop: '0.5rem',
          borderTop: '1px solid var(--border-light)',
          fontSize: '0.78rem'
        }}
      >
        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 500, marginRight: '0.15rem', flexShrink: 0 }}>
          {savedFilters.length > 0 ? 'Saved Filters:' : 'Quick Presets:'}
        </span>

        {savedFilters.length > 0 ? (
          savedFilters.map((sf, idx) => {
            const isActive = activeSavedFilterId === sf.id;
            return (
              <div
                key={sf.id}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  borderRadius: 'var(--radius-pill)',
                  border: '1px solid',
                  borderColor: isActive ? 'var(--accent-primary)' : 'var(--border-subtle)',
                  backgroundColor: isActive ? 'var(--accent-tint)' : 'var(--bg-secondary)',
                  color: isActive ? 'var(--accent-primary)' : 'var(--text-primary)',
                  padding: '0.2rem 0.35rem 0.2rem 0.6rem',
                  gap: '0.28rem',
                  flexShrink: 0,
                  transition: 'all var(--transition-fast)'
                }}
              >
                <button
                  type="button"
                  onClick={() => onApplySavedFilter(sf)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.28rem',
                    fontSize: '0.78rem',
                    fontWeight: isActive ? 600 : 500,
                    padding: 0
                  }}
                  title={`Apply custom filter "${sf.name}"`}
                >
                  <span>{sf.icon || '✨'}</span>
                  <span>{sf.name}</span>
                </button>

                {onTogglePinSavedFilter && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onTogglePinSavedFilter(sf.id);
                    }}
                    className="btn-ghost"
                    style={{
                      padding: '0.1rem 0.2rem',
                      borderRadius: '50%',
                      fontSize: '0.68rem',
                      color: sf.pinned ? 'var(--accent-primary)' : 'var(--text-faint)'
                    }}
                    title={sf.pinned ? 'Unpin default startup filter' : 'Pin as default startup filter'}
                    aria-label={sf.pinned ? `Unpin ${sf.name}` : `Pin ${sf.name}`}
                  >
                    📌
                  </button>
                )}

                {onReorderSavedFilter && savedFilters.length > 1 && isActive && (
                  <>
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); onReorderSavedFilter(sf.id, 'left'); }}
                        className="btn-ghost"
                        style={{ padding: '0.08rem 0.2rem', fontSize: '0.7rem', color: 'var(--text-muted)' }}
                        title="Move left"
                        aria-label={`Move ${sf.name} left`}
                      >
                        &lsaquo;
                      </button>
                    )}
                    {idx < savedFilters.length - 1 && (
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); onReorderSavedFilter(sf.id, 'right'); }}
                        className="btn-ghost"
                        style={{ padding: '0.08rem 0.2rem', fontSize: '0.7rem', color: 'var(--text-muted)' }}
                        title="Move right"
                        aria-label={`Move ${sf.name} right`}
                      >
                        &rsaquo;
                      </button>
                    )}
                  </>
                )}

                <button
                  type="button"
                  onClick={(e) => handleStartEditSaved(sf, e)}
                  className="btn-ghost"
                  style={{ padding: '0.12rem', borderRadius: '50%', color: 'var(--text-muted)' }}
                  title={`Edit "${sf.name}"`}
                  aria-label={`Edit custom filter ${sf.name}`}
                >
                  <IconEdit size={11} />
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (editingSavedId === sf.id) handleCancelEdit();
                    onDeleteSavedFilter(sf.id);
                  }}
                  className="btn-ghost"
                  style={{ padding: '0.12rem', borderRadius: '50%', color: 'var(--text-muted)' }}
                  title={`Delete "${sf.name}"`}
                  aria-label={`Delete custom filter ${sf.name}`}
                >
                  <IconClose size={11} />
                </button>
              </div>
            );
          })
        ) : (
          SMART_FILTER_PRESETS.map(preset => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onChangeFilters(preset.getFilters())}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
                padding: '0.2rem 0.65rem',
                borderRadius: 'var(--radius-pill)',
                border: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--bg-secondary)',
                color: 'var(--text-secondary)',
                fontSize: '0.76rem',
                flexShrink: 0
              }}
              title={`Try "${preset.name}" preset`}
            >
              <span>{preset.icon}</span>
              <span>{preset.name}</span>
            </button>
          ))
        )}

        {isFiltered && !activeSavedFilterId && !isPanelOpen && (
          <button
            type="button"
            onClick={() => setIsPanelOpen(true)}
            style={{
              padding: '0.22rem 0.65rem',
              borderRadius: 'var(--radius-pill)',
              border: '1px dashed var(--accent-primary)',
              color: 'var(--accent-primary)',
              fontSize: '0.76rem',
              fontWeight: 500,
              flexShrink: 0
            }}
          >
            + Save as custom filter
          </button>
        )}
      </div>

      {/* Expandable Custom Filter Builder Panel */}
      {isPanelOpen && (
        <div
          className="custom-filter-panel"
          style={{
            marginTop: '0.25rem',
            paddingTop: '0.95rem',
            borderTop: '1px solid var(--border-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.95rem'
          }}
        >
          {/* Grid of Filter Dimensions */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 230px), 1fr))',
            gap: '1rem'
          }}>
            {/* 1. Date Range & Quick Window */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Date Range
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                <input
                  type="date"
                  value={filters.dateFrom}
                  onChange={e => updateField({ dateFrom: e.target.value })}
                  aria-label="Filter from date"
                  style={{ flex: '1 1 110px', padding: '0.35rem 0.55rem', fontSize: '0.8rem', backgroundColor: 'var(--bg-secondary)' }}
                />
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>to</span>
                <input
                  type="date"
                  value={filters.dateTo}
                  onChange={e => updateField({ dateTo: e.target.value })}
                  aria-label="Filter to date"
                  style={{ flex: '1 1 110px', padding: '0.35rem 0.55rem', fontSize: '0.8rem', backgroundColor: 'var(--bg-secondary)' }}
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
                      style={{ ...chipStyle(active), fontSize: '0.72rem', padding: '0.18rem 0.5rem' }}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Attachments / Media Type */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Attachments &amp; Media
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                {MEDIA_OPTIONS.map(({ id, label, Icon }) => {
                  const active = filters.mediaTypes.includes(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => toggleArrayItem('mediaTypes', id)}
                      style={chipStyle(active)}
                    >
                      {Icon && <Icon size={12} />}
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', marginTop: '0.2rem' }}>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', alignSelf: 'center' }}>Search in:</span>
                {SEARCH_SCOPES.map(sc => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => updateField({ searchScope: sc.id })}
                    style={{ ...chipStyle(filters.searchScope === sc.id), fontSize: '0.71rem', padding: '0.16rem 0.48rem' }}
                  >
                    {sc.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 3. Keepsake Traits, Wax Seal Types & Time Capsules */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Memory Traits &amp; Wax Seals
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                <button
                  type="button"
                  onClick={() => updateField({ favoriteOnly: !filters.favoriteOnly })}
                  style={chipStyle(filters.favoriteOnly)}
                >
                  <IconStar size={12} filled={filters.favoriteOnly} />
                  <span>Favorites Only</span>
                </button>
                <button
                  type="button"
                  onClick={() => updateField({ hasWaxSeal: !filters.hasWaxSeal })}
                  style={chipStyle(filters.hasWaxSeal)}
                >
                  <IconWaxSeal size={12} />
                  <span>Any Wax Seal</span>
                </button>
                <button
                  type="button"
                  onClick={() => updateField({ hasStickers: !filters.hasStickers })}
                  style={chipStyle(!!filters.hasStickers)}
                >
                  <span>🏷️</span>
                  <span>Has Stickers</span>
                </button>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                {WAX_SEAL_TYPES.map(ws => {
                  const active = filters.waxSealTypes.includes(ws.id);
                  return (
                    <button
                      key={ws.id}
                      type="button"
                      onClick={() => toggleArrayItem('waxSealTypes', ws.id)}
                      style={{ ...chipStyle(active), fontSize: '0.71rem', padding: '0.16rem 0.48rem' }}
                    >
                      <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: ws.color }} />
                      <span>{ws.label}</span>
                    </button>
                  );
                })}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', marginTop: '0.1rem' }}>
                {[
                  { id: 'all', label: 'All Entries' },
                  { id: 'sealed', label: 'Time Capsules' },
                  { id: 'unsealed', label: 'Open Entries' }
                ].map(opt => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateField({ capsuleStatus: opt.id })}
                    style={{ ...chipStyle(filters.capsuleStatus === opt.id), fontSize: '0.72rem', padding: '0.18rem 0.5rem' }}
                  >
                    {opt.id === 'sealed' && <IconLock size={11} />}
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', marginTop: '0.1rem' }}>
                {[
                  { id: 'hide', label: 'Hide Extra-Private' },
                  { id: 'include', label: 'Include Private' },
                  { id: 'only', label: 'Private Only' }
                ].map(opt => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateField({ hiddenVisibility: opt.id })}
                    style={{ ...chipStyle((filters.hiddenVisibility || 'hide') === opt.id), fontSize: '0.71rem', padding: '0.16rem 0.48rem' }}
                  >
                    <IconLock size={11} />
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 4. Length & Sort Order */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Entry Length &amp; Sort
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                {LENGTH_PRESETS.map(opt => {
                  const active = filters.minWords === opt.minWords && filters.maxWords === opt.maxWords;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateField({ minWords: opt.minWords, maxWords: opt.maxWords })}
                      style={{ ...chipStyle(active), fontSize: '0.73rem', padding: '0.18rem 0.5rem' }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', marginTop: '0.15rem' }}>
                {SORT_OPTIONS.map(opt => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => updateField({ sortBy: opt.value })}
                    style={{ ...chipStyle(filters.sortBy === opt.value), fontSize: '0.73rem', padding: '0.18rem 0.5rem' }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Exclude Moods (Negation) */}
          <div style={{
            paddingTop: '0.65rem',
            borderTop: '1px solid var(--border-light)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '0.35rem'
          }}>
            <span style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--text-secondary)', marginRight: '0.2rem' }}>
              Exclude Moods:
            </span>
            {MOODS.map(m => (
              <button
                key={m.id}
                type="button"
                onClick={() => toggleArrayItem('excludeMoods', m.id)}
                style={{ ...chipStyle(filters.excludeMoods.includes(m.id), true), fontSize: '0.72rem', padding: '0.18rem 0.5rem' }}
              >
                &minus; {m.label}
              </button>
            ))}
          </div>

          {/* Full Tag Multi-Select, Exclude Tags & Match Mode */}
          {availableTags.length > 0 && (
            <div style={{
              paddingTop: '0.65rem',
              borderTop: '1px solid var(--border-light)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Include Tags ({availableTags.length})
                </label>
                <div className="segmented-control" style={{ padding: '2px' }}>
                  <button
                    type="button"
                    onClick={() => updateField({ tagMatchMode: 'any' })}
                    className={`segmented-item ${filters.tagMatchMode === 'any' ? 'active' : ''}`}
                    style={{ padding: '0.18rem 0.55rem', fontSize: '0.74rem' }}
                  >
                    Match Any Tag
                  </button>
                  <button
                    type="button"
                    onClick={() => updateField({ tagMatchMode: 'all' })}
                    className={`segmented-item ${filters.tagMatchMode === 'all' ? 'active' : ''}`}
                    style={{ padding: '0.18rem 0.55rem', fontSize: '0.74rem' }}
                  >
                    Match All Tags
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
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.35rem', marginTop: '0.15rem' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginRight: '0.15rem' }}>
                  Exclude Tags:
                </span>
                {availableTags.map(t => (
                  <button
                    key={`ex-${t}`}
                    type="button"
                    onClick={() => toggleArrayItem('excludeTags', t)}
                    style={{ ...chipStyle(filters.excludeTags.includes(t), true), fontSize: '0.72rem', padding: '0.16rem 0.48rem' }}
                  >
                    &minus; #{t}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Save Custom Filter Form */}
          <form
            onSubmit={handleSaveSubmit}
            style={{
              paddingTop: '0.75rem',
              borderTop: '1px solid var(--border-light)',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.65rem'
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.45rem', flex: '1 1 min(100%, 320px)' }}>
              {/* Icon Picker */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', flexWrap: 'wrap' }}>
                {FILTER_ICONS.map(ic => (
                  <button
                    key={ic}
                    type="button"
                    onClick={() => setFilterIcon(ic)}
                    style={{
                      width: '26px',
                      height: '26px',
                      borderRadius: 'var(--radius-xs)',
                      border: '1px solid',
                      borderColor: filterIcon === ic ? 'var(--accent-primary)' : 'transparent',
                      backgroundColor: filterIcon === ic ? 'var(--accent-tint)' : 'var(--bg-secondary)',
                      fontSize: '0.82rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                    title={`Use ${ic} icon`}
                  >
                    {ic}
                  </button>
                ))}
              </div>

              <input
                type="text"
                value={filterName}
                onChange={e => setFilterName(e.target.value)}
                placeholder={editingSavedId ? 'Rename custom filter...' : 'Name this custom filter (e.g., Travel Photos)'}
                maxLength={32}
                style={{
                  flex: '1 1 180px',
                  padding: '0.38rem 0.7rem',
                  fontSize: '0.82rem',
                  backgroundColor: 'var(--bg-secondary)'
                }}
              />

              <button
                type="submit"
                className="btn-primary"
                style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem' }}
              >
                <IconCheck size={14} />
                <span>{editingSavedId ? 'Update Filter' : 'Save Filter'}</span>
              </button>

              {editingSavedId && (
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="btn-ghost"
                  style={{ padding: '0.38rem 0.65rem', fontSize: '0.78rem' }}
                >
                  Cancel
                </button>
              )}
            </div>

            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 500 }}>
              Showing {filteredCount} of {totalCount} {totalCount === 1 ? 'memory' : 'memories'}
            </div>
          </form>

          {saveFeedback && (
            <div style={{
              fontSize: '0.78rem',
              fontWeight: 500,
              color: saveFeedback.includes('Please') || saveFeedback.includes('Choose')
                ? '#B23B3B'
                : 'var(--accent-primary)'
            }}>
              {saveFeedback}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
