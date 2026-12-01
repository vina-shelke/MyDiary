export const BASE_MOODS = [
  { id: 'happy', label: 'Happy', color: '#F59E0B', emoji: '☀️' },
  { id: 'calm', label: 'Calm', color: '#06B6D4', emoji: '🌊' },
  { id: 'grateful', label: 'Grateful', color: '#EC4899', emoji: '🌸' },
  { id: 'sad', label: 'Reflective', color: '#6366F1', emoji: '🌧️' },
  { id: 'anxious', label: 'Restless', color: '#8B5CF6', emoji: '🍃' },
  { id: 'hopeful', label: 'Hopeful', color: '#10B981', emoji: '✨' }
];

export const SUB_FEELING_SUGGESTIONS = [
  'peaceful',
  'inspired',
  'nostalgic',
  'energized',
  'tender',
  'focused',
  'tired',
  'curious',
  'brave',
  'grounded'
];

export const STICKERS = [
  { id: 'fern', emoji: '🌿', label: 'Pressed Fern' },
  { id: 'moon', emoji: '🌙', label: 'Crescent Moon' },
  { id: 'coffee', emoji: '☕', label: 'Morning Cup' },
  { id: 'sparkles', emoji: '✨', label: 'Starlight' },
  { id: 'dove', emoji: '🕊️', label: 'Peace' },
  { id: 'mail', emoji: '📮', label: 'Air Mail' },
  { id: 'film', emoji: '🎞️', label: 'Film Frame' },
  { id: 'leaf', emoji: '🍂', label: 'Autumn Leaf' },
  { id: 'candle', emoji: '🕯️', label: 'Candlelight' },
  { id: 'compass', emoji: '🧭', label: 'Wanderer' }
];

export function getStickerById(id) {
  return STICKERS.find(s => s.id === id) || null;
}

/**
 * Strips all internal HTML metadata comments from entry content.
 */
export function stripAllMetadataComments(content) {
  if (!content) return '';
  return content
    .replace(/<!--waxSeal:(.*?)-->\n?/g, '')
    .replace(/<!--sealedUntil:(.*?)-->\n?/g, '')
    .replace(/<!--subMoods:(.*?)-->\n?/g, '')
    .replace(/<!--stickers:(.*?)-->\n?/g, '')
    .replace(/<!--linkedEntries:(.*?)-->\n?/g, '')
    .replace(/<!--privateHidden:(.*?)-->\n?/g, '')
    .trimStart();
}

/**
 * Parses structured & embedded metadata from an entry cleanly.
 */
export function parseEntryMetadata(entry) {
  const raw = entry?.content || '';

  const matchOne = (key) => {
    const m = raw.match(new RegExp(`<!--${key}:(.*?)-->`));
    return m && m[1] ? m[1].trim() : null;
  };

  const waxSeal = entry?.waxSeal || matchOne('waxSeal') || null;
  const sealedUntil = entry?.sealedUntil || matchOne('sealedUntil') || null;

  let subMoods = Array.isArray(entry?.subMoods) ? entry.subMoods : null;
  if (!subMoods) {
    const rawSub = matchOne('subMoods');
    subMoods = rawSub ? rawSub.split(',').map(s => s.trim()).filter(Boolean) : [];
  }

  let stickers = Array.isArray(entry?.stickers) ? entry.stickers : null;
  if (!stickers) {
    const rawStickers = matchOne('stickers');
    stickers = rawStickers ? rawStickers.split(',').map(s => s.trim()).filter(Boolean) : [];
  }

  let linkedEntryIds = Array.isArray(entry?.linkedEntryIds) ? entry.linkedEntryIds : null;
  if (!linkedEntryIds) {
    const rawLinked = matchOne('linkedEntries');
    linkedEntryIds = rawLinked
      ? rawLinked.split(',').map(s => s.trim()).filter(Boolean)
      : [];
  }

  const isHidden = entry?.isHidden !== undefined
    ? Boolean(entry.isHidden)
    : matchOne('privateHidden') === 'true';

  return {
    waxSeal,
    sealedUntil,
    subMoods,
    stickers,
    linkedEntryIds,
    isHidden,
    cleanContent: stripAllMetadataComments(raw)
  };
}

/**
 * Embeds metadata comments into plaintext content (used when vault is locked/unencrypted).
 */
export function embedMetadataComments(cleanBody, meta = {}) {
  const lines = [];
  if (meta.waxSeal) lines.push(`<!--waxSeal:${meta.waxSeal}-->`);
  if (meta.sealedUntil) lines.push(`<!--sealedUntil:${meta.sealedUntil}-->`);
  if (Array.isArray(meta.subMoods) && meta.subMoods.length > 0) {
    lines.push(`<!--subMoods:${meta.subMoods.join(',')}-->`);
  }
  if (Array.isArray(meta.stickers) && meta.stickers.length > 0) {
    lines.push(`<!--stickers:${meta.stickers.join(',')}-->`);
  }
  if (Array.isArray(meta.linkedEntryIds) && meta.linkedEntryIds.length > 0) {
    lines.push(`<!--linkedEntries:${meta.linkedEntryIds.join(',')}-->`);
  }
  if (meta.isHidden) {
    lines.push(`<!--privateHidden:true-->`);
  }
  if (lines.length === 0) return cleanBody || '';
  return `${lines.join('\n')}\n${cleanBody || ''}`;
}

const CUSTOM_MOODS_PREFIX = 'mydiary_custom_moods_';

export function loadCustomMoods(userId) {
  try {
    const raw = localStorage.getItem(`${CUSTOM_MOODS_PREFIX}${userId || 'guest'}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter(m => m && m.id && m.label)
      : [];
  } catch {
    return [];
  }
}

export function saveCustomMood(userId, { label, color = '#946F7A', emoji = '💫' }) {
  const cleanLabel = String(label || '').trim();
  if (!cleanLabel) return loadCustomMoods(userId);
  const id = cleanLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `mood-${Date.now()}`;
  const current = loadCustomMoods(userId).filter(m => m.id !== id);
  const next = [...current, { id, label: cleanLabel, color, emoji }];
  try {
    localStorage.setItem(`${CUSTOM_MOODS_PREFIX}${userId || 'guest'}`, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function deleteCustomMood(userId, moodId) {
  const next = loadCustomMoods(userId).filter(m => m.id !== moodId);
  try {
    localStorage.setItem(`${CUSTOM_MOODS_PREFIX}${userId || 'guest'}`, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}
