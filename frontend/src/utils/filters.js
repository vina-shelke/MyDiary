import { isEntrySealed, getTodayString } from './date.js';

export const DEFAULT_FILTERS = {
  search: '',
  moods: [],
  tags: [],
  tagMatchMode: 'any', // 'any' | 'all'
  dateFrom: '',
  dateTo: '',
  mediaTypes: [], // 'photo' | 'audio' | 'drawing' | 'diagram' | 'none'
  favoriteOnly: false,
  capsuleStatus: 'all', // 'all' | 'sealed' | 'unsealed'
  hasWaxSeal: false,
  minWords: 0,
  sortBy: 'newest' // 'newest' | 'oldest' | 'longest'
};

export const FILTER_ICONS = ['✨', '🌿', '📸', '🎙️', '💌', '🕯️', '🔖', '🌙', '⭐', '🎨'];

/**
 * Strips internal metadata HTML comments (waxSeal, sealedUntil) before searching or counting words.
 */
export function stripEntryMetadataComments(content) {
  if (!content) return '';
  return content
    .replace(/<!--waxSeal:(.*?)-->\n?/g, '')
    .replace(/<!--sealedUntil:(.*?)-->\n?/g, '');
}

/**
 * Counts words in an entry's title + visible content.
 */
export function countEntryWords(entry) {
  if (!entry) return 0;
  const cleanBody = stripEntryMetadataComments(entry.content || '');
  const combined = `${entry.title || ''} ${cleanBody}`.trim();
  if (!combined) return 0;
  return combined.split(/\s+/).filter(Boolean).length;
}

/**
 * Detects whether an entry has an artisanal wax seal (either structured field or embedded comment).
 */
export function hasEntryWaxSeal(entry) {
  if (!entry) return false;
  if (entry.waxSeal) return true;
  if (entry.content && /<!--waxSeal:(.*?)-->/.test(entry.content)) return true;
  return false;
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
    moods: Array.isArray(partial.moods) ? [...partial.moods] : [],
    tags: Array.isArray(partial.tags) ? [...partial.tags] : [],
    mediaTypes: Array.isArray(partial.mediaTypes) ? [...partial.mediaTypes] : []
  };
}

/**
 * Returns true if any filter criterion differs from DEFAULT_FILTERS.
 */
export function isAnyFilterActive(filters = DEFAULT_FILTERS) {
  return Boolean(
    (filters.search && filters.search.trim()) ||
    (filters.moods && filters.moods.length > 0) ||
    (filters.tags && filters.tags.length > 0) ||
    filters.dateFrom ||
    filters.dateTo ||
    (filters.mediaTypes && filters.mediaTypes.length > 0) ||
    filters.favoriteOnly ||
    (filters.capsuleStatus && filters.capsuleStatus !== 'all') ||
    filters.hasWaxSeal ||
    (filters.minWords && filters.minWords > 0) ||
    (filters.sortBy && filters.sortBy !== 'newest')
  );
}

/**
 * Counts how many custom/advanced filter groups are currently active
 * (excludes basic search/single-date/single-mood/single-tag when counting advanced extras,
 * or counts all active filter dimensions cleanly).
 */
export function countActiveCustomCriteria(filters = DEFAULT_FILTERS) {
  let count = 0;
  if (filters.dateFrom || filters.dateTo) count++;
  if (filters.moods && filters.moods.length > 0) count++;
  if (filters.tags && filters.tags.length > 0) count++;
  if (filters.mediaTypes && filters.mediaTypes.length > 0) count++;
  if (filters.favoriteOnly) count++;
  if (filters.capsuleStatus && filters.capsuleStatus !== 'all') count++;
  if (filters.hasWaxSeal) count++;
  if (filters.minWords && filters.minWords > 0) count++;
  if (filters.sortBy && filters.sortBy !== 'newest') count++;
  return count;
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

    // Multi-mood filter
    if (filters.moods.length > 0) {
      const entryMood = (entry.mood || '').toLowerCase();
      if (!filters.moods.some(m => m.toLowerCase() === entryMood)) {
        return false;
      }
    }

    // Multi-tag filter (Any vs All)
    if (filters.tags.length > 0) {
      const entryTagNames = (entry.tags || [])
        .map(t => (typeof t === 'string' ? t : t?.name || '').trim().toLowerCase())
        .filter(Boolean);

      if (filters.tagMatchMode === 'all') {
        const allMatch = filters.tags.every(t => entryTagNames.includes(t.toLowerCase()));
        if (!allMatch) return false;
      } else {
        const anyMatch = filters.tags.some(t => entryTagNames.includes(t.toLowerCase()));
        if (!anyMatch) return false;
      }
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

    // Wax Seal filter
    if (filters.hasWaxSeal && !hasEntryWaxSeal(entry)) {
      return false;
    }

    // Minimum Word Count filter
    if (filters.minWords > 0) {
      if (sealed) return false;
      if (countEntryWords(entry) < filters.minWords) return false;
    }

    // Client-side text search (title, tags, and unsealed visible content)
    if (query) {
      const titleMatch = Boolean(entry.title && entry.title.toLowerCase().includes(query));
      const cleanBody = sealed ? '' : stripEntryMetadataComments(entry.content || '');
      const contentMatch = Boolean(cleanBody && cleanBody.toLowerCase().includes(query));
      const tagMatch = (entry.tags || []).some(t => {
        const name = typeof t === 'string' ? t : t?.name || '';
        return name.toLowerCase().includes(query.replace(/^#/, ''));
      });
      if (!titleMatch && !contentMatch && !tagMatch) {
        return false;
      }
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

export function loadSavedFilters(userId) {
  try {
    const raw = localStorage.getItem(getSavedFiltersStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(item => item && typeof item.id === 'string' && typeof item.name === 'string')
      .map(item => ({
        ...item,
        icon: item.icon || '✨',
        filters: normalizeFilters(item.filters || {})
      }));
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
