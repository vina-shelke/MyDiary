import { isEntrySealed, getTodayString } from './date.js';
import { parseEntryMetadata, stripAllMetadataComments } from './entryMetadata.js';

export const DEFAULT_FILTERS = {
  search: '',
  searchScope: 'all', // 'all' | 'title' | 'content' | 'tags'
  moods: [],
  excludeMoods: [],
  tags: [],
  excludeTags: [],
  tagMatchMode: 'any', // 'any' | 'all'
  dateFrom: '',
  dateTo: '',
  mediaTypes: [], // 'photo' | 'audio' | 'drawing' | 'diagram' | 'none'
  favoriteOnly: false,
  capsuleStatus: 'all', // 'all' | 'sealed' | 'unsealed'
  hasWaxSeal: false,
  waxSealTypes: [], // 'ruby' | 'sage' | 'midnight' | 'amber' | 'rose' | 'terracotta'
  hasStickers: false,
  hiddenVisibility: 'hide', // 'hide' | 'include' | 'only'
  minWords: 0,
  maxWords: 0,
  sortBy: 'newest' // 'newest' | 'oldest' | 'longest' | 'title' | 'attachments'
};

export const FILTER_ICONS = ['✨', '🌿', '📸', '🎙️', '💌', '🕯️', '🔖', '🌙', '⭐', '🎨'];

export const WAX_SEAL_TYPES = [
  { id: 'ruby', label: 'Ruby', color: '#B91C1C' },
  { id: 'sage', label: 'Sage', color: '#2E5624' },
  { id: 'midnight', label: 'Midnight', color: '#1E293B' },
  { id: 'amber', label: 'Amber', color: '#B45309' },
  { id: 'rose', label: 'Rose', color: '#BE185D' },
  { id: 'terracotta', label: 'Terracotta', color: '#9A3412' }
];

export const SMART_FILTER_PRESETS = [
  {
    id: 'smart_recent_7',
    name: 'Last 7 Days',
    icon: '🌿',
    getFilters: () => ({ ...DEFAULT_FILTERS, ...getDatePresetRange('last7') })
  },
  {
    id: 'smart_starred_photos',
    name: 'Starred Photos',
    icon: '📸',
    getFilters: () => ({ ...DEFAULT_FILTERS, favoriteOnly: true, mediaTypes: ['photo'] })
  },
  {
    id: 'smart_voice_notes',
    name: 'Voice Notes',
    icon: '🎙️',
    getFilters: () => ({ ...DEFAULT_FILTERS, mediaTypes: ['audio'] })
  },
  {
    id: 'smart_deep_reflections',
    name: 'Deep Reflections',
    icon: '🕯️',
    getFilters: () => ({ ...DEFAULT_FILTERS, minWords: 150, sortBy: 'longest' })
  },
  {
    id: 'smart_time_capsules',
    name: 'Time Capsules',
    icon: '💌',
    getFilters: () => ({ ...DEFAULT_FILTERS, capsuleStatus: 'sealed' })
  }
];

/**
 * Strips internal metadata HTML comments before searching or counting words.
 */
export function stripEntryMetadataComments(content) {
  return stripAllMetadataComments(content);
}

/**
 * Counts words in an entry's title + visible content.
 */
export function countEntryWords(entry) {
  if (!entry) return 0;
  const cleanBody = stripAllMetadataComments(entry.content || '');
  const combined = `${entry.title || ''} ${cleanBody}`.trim();
  if (!combined) return 0;
  return combined.split(/\s+/).filter(Boolean).length;
}

/**
 * Extracts the wax seal type id from an entry (if present).
 */
export function getEntryWaxSealType(entry) {
  return parseEntryMetadata(entry).waxSeal;
}

/**
 * Detects whether an entry has an artisanal wax seal (either structured field or embedded comment).
 */
export function hasEntryWaxSeal(entry) {
  return Boolean(getEntryWaxSealType(entry));
}

/**
 * Returns the set of attachment types present on an entry.
 */
export function getEntryMediaTypes(entry) {
  const types = new Set();
  const attachments = entry?.photos || [];
  for (const att of attachments) {
    const t = att.attachmentType || 'photo';
    types.add(t);
  }
  return types;
}

/**
 * Normalizes a partial filter object against DEFAULT_FILTERS.
 */
export function normalizeFilters(partial = {}) {
  return {
    ...DEFAULT_FILTERS,
    ...partial,
    searchScope: ['all', 'title', 'content', 'tags'].includes(partial.searchScope) ? partial.searchScope : 'all',
    moods: Array.isArray(partial.moods) ? [...partial.moods] : [],
    excludeMoods: Array.isArray(partial.excludeMoods) ? [...partial.excludeMoods] : [],
    tags: Array.isArray(partial.tags) ? [...partial.tags] : [],
    excludeTags: Array.isArray(partial.excludeTags) ? [...partial.excludeTags] : [],
    mediaTypes: Array.isArray(partial.mediaTypes) ? [...partial.mediaTypes] : [],
    waxSealTypes: Array.isArray(partial.waxSealTypes) ? [...partial.waxSealTypes] : [],
    minWords: Number(partial.minWords) > 0 ? Number(partial.minWords) : 0,
    maxWords: Number(partial.maxWords) > 0 ? Number(partial.maxWords) : 0,
    hasStickers: Boolean(partial.hasStickers),
    hiddenVisibility: ['hide', 'include', 'only'].includes(partial.hiddenVisibility)
      ? partial.hiddenVisibility
      : 'hide',
    sortBy: ['newest', 'oldest', 'longest', 'title', 'attachments'].includes(partial.sortBy)
      ? partial.sortBy
      : 'newest'
  };
}

/**
 * Returns true if any filter criterion differs from DEFAULT_FILTERS.
 */
export function isAnyFilterActive(rawFilters = DEFAULT_FILTERS) {
  const filters = normalizeFilters(rawFilters);
  return Boolean(
    (filters.search && filters.search.trim()) ||
    filters.moods.length > 0 ||
    filters.excludeMoods.length > 0 ||
    filters.tags.length > 0 ||
    filters.excludeTags.length > 0 ||
    filters.dateFrom ||
    filters.dateTo ||
    filters.mediaTypes.length > 0 ||
    filters.favoriteOnly ||
    (filters.capsuleStatus && filters.capsuleStatus !== 'all') ||
    filters.hasWaxSeal ||
    filters.waxSealTypes.length > 0 ||
    filters.hasStickers ||
    filters.hiddenVisibility !== 'hide' ||
    filters.minWords > 0 ||
    filters.maxWords > 0 ||
    (filters.sortBy && filters.sortBy !== 'newest')
  );
}

/**
 * Counts how many custom/advanced filter dimensions are currently active.
 */
export function countActiveCustomCriteria(rawFilters = DEFAULT_FILTERS) {
  const filters = normalizeFilters(rawFilters);
  let count = 0;
  if (filters.dateFrom || filters.dateTo) count++;
  if (filters.moods.length > 0) count++;
  if (filters.excludeMoods.length > 0) count++;
  if (filters.tags.length > 0) count++;
  if (filters.excludeTags.length > 0) count++;
  if (filters.mediaTypes.length > 0) count++;
  if (filters.favoriteOnly) count++;
  if (filters.capsuleStatus !== 'all') count++;
  if (filters.hasWaxSeal || filters.waxSealTypes.length > 0) count++;
  if (filters.hasStickers) count++;
  if (filters.hiddenVisibility !== 'hide') count++;
  if (filters.minWords > 0 || filters.maxWords > 0) count++;
  if (filters.sortBy !== 'newest') count++;
  if (filters.searchScope !== 'all') count++;
  return count;
}

/**
 * Builds removable summary chips describing active custom constraints.
 */
export function getActiveFilterSummaryChips(rawFilters = DEFAULT_FILTERS) {
  const filters = normalizeFilters(rawFilters);
  const chips = [];

  if (filters.dateFrom || filters.dateTo) {
    const label =
      filters.dateFrom && filters.dateTo && filters.dateFrom === filters.dateTo
        ? `Date: ${filters.dateFrom}`
        : `Dates: ${filters.dateFrom || 'Any'} → ${filters.dateTo || 'Today'}`;
    chips.push({ key: 'date', label, clearPatch: { dateFrom: '', dateTo: '' } });
  }
  if (filters.excludeMoods.length > 0) {
    chips.push({
      key: 'excludeMoods',
      label: `Exclude mood: ${filters.excludeMoods.join(', ')}`,
      clearPatch: { excludeMoods: [] }
    });
  }
  if (filters.excludeTags.length > 0) {
    chips.push({
      key: 'excludeTags',
      label: `Exclude tags: ${filters.excludeTags.map(t => `#${t}`).join(', ')}`,
      clearPatch: { excludeTags: [] }
    });
  }
  if (filters.mediaTypes.length > 0) {
    chips.push({
      key: 'mediaTypes',
      label: `Media: ${filters.mediaTypes.join(', ')}`,
      clearPatch: { mediaTypes: [] }
    });
  }
  if (filters.favoriteOnly) {
    chips.push({
      key: 'favoriteOnly',
      label: 'Favorites only',
      clearPatch: { favoriteOnly: false }
    });
  }
  if (filters.capsuleStatus !== 'all') {
    chips.push({
      key: 'capsuleStatus',
      label: filters.capsuleStatus === 'sealed' ? 'Time Capsules' : 'Open Entries',
      clearPatch: { capsuleStatus: 'all' }
    });
  }
  if (filters.waxSealTypes.length > 0) {
    chips.push({
      key: 'waxSealTypes',
      label: `Wax Seal: ${filters.waxSealTypes.join(', ')}`,
      clearPatch: { waxSealTypes: [], hasWaxSeal: false }
    });
  } else if (filters.hasWaxSeal) {
    chips.push({
      key: 'hasWaxSeal',
      label: 'Has Wax Seal',
      clearPatch: { hasWaxSeal: false }
    });
  }
  if (filters.minWords > 0 || filters.maxWords > 0) {
    const parts = [];
    if (filters.minWords > 0) parts.push(`${filters.minWords}+`);
    if (filters.maxWords > 0) parts.push(`≤${filters.maxWords}`);
    chips.push({
      key: 'wordRange',
      label: `Length: ${parts.join(' & ')} words`,
      clearPatch: { minWords: 0, maxWords: 0 }
    });
  }
  if (filters.hasStickers) {
    chips.push({
      key: 'hasStickers',
      label: 'Has Stickers',
      clearPatch: { hasStickers: false }
    });
  }
  if (filters.hiddenVisibility !== 'hide') {
    chips.push({
      key: 'hiddenVisibility',
      label: filters.hiddenVisibility === 'only' ? 'Hidden Entries Only' : 'Including Hidden',
      clearPatch: { hiddenVisibility: 'hide' }
    });
  }
  if (filters.searchScope !== 'all') {
    chips.push({
      key: 'searchScope',
      label: `Search in: ${filters.searchScope}`,
      clearPatch: { searchScope: 'all' }
    });
  }
  if (filters.sortBy !== 'newest') {
    const sortNames = {
      oldest: 'Oldest first',
      longest: 'Longest first',
      title: 'Title A–Z',
      attachments: 'Most media'
    };
    chips.push({
      key: 'sortBy',
      label: `Sort: ${sortNames[filters.sortBy] || filters.sortBy}`,
      clearPatch: { sortBy: 'newest' }
    });
  }

  return chips;
}

/**
 * Computes date range strings (YYYY-MM-DD) for quick date presets.
 */
export function getDatePresetRange(presetId) {
  const todayStr = getTodayString();
  const [y, m, d] = todayStr.split('-').map(Number);
  const today = new Date(y, m - 1, d);

  const fmt = (dt) => {
    const yr = dt.getFullYear();
    const mo = String(dt.getMonth() + 1).padStart(2, '0');
    const dy = String(dt.getDate()).padStart(2, '0');
    return `${yr}-${mo}-${dy}`;
  };

  if (presetId === 'today') {
    return { dateFrom: todayStr, dateTo: todayStr };
  }
  if (presetId === 'last7') {
    const start = new Date(today);
    start.setDate(start.getDate() - 6);
    return { dateFrom: fmt(start), dateTo: todayStr };
  }
  if (presetId === 'last30') {
    const start = new Date(today);
    start.setDate(start.getDate() - 29);
    return { dateFrom: fmt(start), dateTo: todayStr };
  }
  if (presetId === 'thisMonth') {
    const start = new Date(y, m - 1, 1);
    return { dateFrom: fmt(start), dateTo: todayStr };
  }
  if (presetId === 'thisYear') {
    const start = new Date(y, 0, 1);
    return { dateFrom: fmt(start), dateTo: todayStr };
  }
  return { dateFrom: '', dateTo: '' };
}

/**
 * Filters and sorts diary entries client-side (preserving E2EE privacy).
 */
export function applyCustomFilters(entries = [], rawFilters = DEFAULT_FILTERS, currentView = 'timeline') {
  const filters = normalizeFilters(rawFilters);
  const query = (filters.search || '').trim().toLowerCase();

  const filtered = entries.filter(entry => {
    const meta = parseEntryMetadata(entry);

    // Extra-private / hidden entry visibility
    if (filters.hiddenVisibility === 'hide' && meta.isHidden) {
      return false;
    }
    if (filters.hiddenVisibility === 'only' && !meta.isHidden) {
      return false;
    }

    // View-level constraint
    if (currentView === 'memorybox' && !entry.isFavorite) {
      return false;
    }

    // Favorite-only custom filter
    if (filters.favoriteOnly && !entry.isFavorite) {
      return false;
    }

    // Date range filter
    if (filters.dateFrom && (!entry.entryDate || entry.entryDate < filters.dateFrom)) {
      return false;
    }
    if (filters.dateTo && (!entry.entryDate || entry.entryDate > filters.dateTo)) {
      return false;
    }

    // Multi-mood include & exclude filter (matches primary mood or sub-feelings)
    const entryMood = (entry.mood || '').toLowerCase();
    const allEntryMoods = [
      ...(entryMood ? [entryMood] : []),
      ...meta.subMoods.map(s => s.toLowerCase())
    ];
    if (filters.moods.length > 0) {
      if (!filters.moods.some(m => allEntryMoods.includes(m.toLowerCase()))) {
        return false;
      }
    }
    if (filters.excludeMoods.length > 0) {
      if (allEntryMoods.some(em => filters.excludeMoods.some(m => m.toLowerCase() === em))) {
        return false;
      }
    }

    // Multi-tag include & exclude filter
    const entryTagNames = (entry.tags || [])
      .map(t => (typeof t === 'string' ? t : t?.name || '').trim().toLowerCase())
      .filter(Boolean);

    if (filters.tags.length > 0) {
      if (filters.tagMatchMode === 'all') {
        const allMatch = filters.tags.every(t => entryTagNames.includes(t.toLowerCase()));
        if (!allMatch) return false;
      } else {
        const anyMatch = filters.tags.some(t => entryTagNames.includes(t.toLowerCase()));
        if (!anyMatch) return false;
      }
    }
    if (filters.excludeTags.length > 0) {
      const hasExcluded = filters.excludeTags.some(t => entryTagNames.includes(t.toLowerCase()));
      if (hasExcluded) return false;
    }

    // Media / Attachment type filter
    if (filters.mediaTypes.length > 0) {
      const entryMedia = getEntryMediaTypes(entry);
      if (filters.mediaTypes.includes('none')) {
        if (entryMedia.size > 0) return false;
      } else {
        const hasAnyRequestedMedia = filters.mediaTypes.some(mt => entryMedia.has(mt));
        if (!hasAnyRequestedMedia) return false;
      }
    }

    // Time Capsule status filter
    const sealed = isEntrySealed(entry);
    if (filters.capsuleStatus === 'sealed' && !sealed) {
      return false;
    }
    if (filters.capsuleStatus === 'unsealed' && sealed) {
      return false;
    }

    // Wax Seal filter (any or specific type)
    const sealType = meta.waxSeal;
    if (filters.waxSealTypes.length > 0) {
      if (!sealType || !filters.waxSealTypes.some(s => s.toLowerCase() === sealType)) {
        return false;
      }
    } else if (filters.hasWaxSeal && !sealType) {
      return false;
    }

    // Stickers filter
    if (filters.hasStickers && meta.stickers.length === 0) {
      return false;
    }

    // Word Count range filter
    if (filters.minWords > 0 || filters.maxWords > 0) {
      if (sealed) return false;
      const wc = countEntryWords(entry);
      if (filters.minWords > 0 && wc < filters.minWords) return false;
      if (filters.maxWords > 0 && wc > filters.maxWords) return false;
    }

    // Client-side text search (respecting searchScope & sealed secrecy)
    if (query) {
      const scope = filters.searchScope || 'all';
      const titleMatch = Boolean(entry.title && entry.title.toLowerCase().includes(query));
      const cleanBody = sealed ? '' : stripEntryMetadataComments(entry.content || '');
      const contentMatch = Boolean(cleanBody && cleanBody.toLowerCase().includes(query));
      const tagMatch = (entry.tags || []).some(t => {
        const name = typeof t === 'string' ? t : t?.name || '';
        return name.toLowerCase().includes(query.replace(/^#/, ''));
      });

      if (scope === 'title' && !titleMatch) return false;
      if (scope === 'content' && !contentMatch) return false;
      if (scope === 'tags' && !tagMatch) return false;
      if (scope === 'all' && !titleMatch && !contentMatch && !tagMatch) return false;
    }

    return true;
  });

  // Sort results
  if (filters.sortBy === 'oldest') {
    return [...filtered].sort((a, b) => {
      const dateCmp = (a.entryDate || '').localeCompare(b.entryDate || '');
      if (dateCmp !== 0) return dateCmp;
      return String(a.createdAt || '').localeCompare(String(b.createdAt || ''));
    });
  }

  if (filters.sortBy === 'longest') {
    return [...filtered].sort((a, b) => {
      const wordDiff = countEntryWords(b) - countEntryWords(a);
      if (wordDiff !== 0) return wordDiff;
      return (b.entryDate || '').localeCompare(a.entryDate || '');
    });
  }

  if (filters.sortBy === 'title') {
    return [...filtered].sort((a, b) => {
      const ta = (a.title || 'zzz').toLowerCase();
      const tb = (b.title || 'zzz').toLowerCase();
      return ta.localeCompare(tb);
    });
  }

  if (filters.sortBy === 'attachments') {
    return [...filtered].sort((a, b) => {
      const diff = (b.photos?.length || 0) - (a.photos?.length || 0);
      if (diff !== 0) return diff;
      return (b.entryDate || '').localeCompare(a.entryDate || '');
    });
  }

  // Default: 'newest'
  return [...filtered].sort((a, b) => {
    const dateCmp = (b.entryDate || '').localeCompare(a.entryDate || '');
    if (dateCmp !== 0) return dateCmp;
    return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
  });
}

const STORAGE_PREFIX = 'mydiary_custom_filters_';

export function getSavedFiltersStorageKey(userId) {
  return `${STORAGE_PREFIX}${userId || 'guest'}`;
}

export function normalizeSavedFiltersList(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter(item => item && typeof item.id === 'string' && typeof item.name === 'string')
    .map(item => ({
      ...item,
      icon: item.icon || '✨',
      pinned: Boolean(item.pinned),
      filters: normalizeFilters(item.filters || {})
    }));
}

export function loadSavedFilters(userId) {
  try {
    const raw = localStorage.getItem(getSavedFiltersStorageKey(userId));
    if (!raw) return [];
    return normalizeSavedFiltersList(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function persistSavedFilters(userId, savedFilters) {
  try {
    localStorage.setItem(getSavedFiltersStorageKey(userId), JSON.stringify(savedFilters));
    return true;
  } catch {
    return false;
  }
}

export function moveSavedFilterItem(list, id, direction) {
  const idx = list.findIndex(item => item.id === id);
  if (idx === -1) return list;
  const targetIdx = direction === 'left' ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= list.length) return list;
  const copy = [...list];
  const [removed] = copy.splice(idx, 1);
  copy.splice(targetIdx, 0, removed);
  return copy;
}
