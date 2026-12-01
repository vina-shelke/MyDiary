const DRAFT_PREFIX = 'mydiary_draft_';

export function getDraftKey(userId, entryId = null) {
  return `${DRAFT_PREFIX}${userId || 'guest'}_${entryId || 'new'}`;
}

export function saveEntryDraft(userId, entryId, draftData) {
  try {
    const payload = {
      ...draftData,
      savedAt: Date.now()
    };
    localStorage.setItem(getDraftKey(userId, entryId), JSON.stringify(payload));
    return payload.savedAt;
  } catch {
    return null;
  }
}

export function loadEntryDraft(userId, entryId) {
  try {
    const raw = localStorage.getItem(getDraftKey(userId, entryId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const hasMeaningfulData = Boolean(
      (parsed.title && parsed.title.trim()) ||
      (parsed.content && parsed.content.trim()) ||
      (Array.isArray(parsed.tags) && parsed.tags.length > 0) ||
      parsed.mood
    );
    return hasMeaningfulData ? parsed : null;
  } catch {
    return null;
  }
}

export function clearEntryDraft(userId, entryId) {
  try {
    localStorage.removeItem(getDraftKey(userId, entryId));
  } catch {
    // Ignore storage errors
  }
}
