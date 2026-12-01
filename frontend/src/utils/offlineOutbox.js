const OUTBOX_PREFIX = 'mydiary_offline_outbox_';

export function getOutboxKey(userId) {
  return `${OUTBOX_PREFIX}${userId || 'guest'}`;
}

export function listOfflineOutbox(userId) {
  try {
    const raw = localStorage.getItem(getOutboxKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeOutbox(userId, items) {
  try {
    localStorage.setItem(getOutboxKey(userId), JSON.stringify(items));
    return true;
  } catch {
    return false;
  }
}

/**
 * Stores an already-encrypted (or prepared) entry payload when offline.
 */
export function enqueueOfflineEntry(userId, { entryId = null, payload }) {
  const current = listOfflineOutbox(userId);
  const item = {
    queueId: `oq_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    entryId,
    payload,
    queuedAt: new Date().toISOString()
  };
  writeOutbox(userId, [...current, item]);
  return item;
}

export function removeOfflineEntry(userId, queueId) {
  const next = listOfflineOutbox(userId).filter(item => item.queueId !== queueId);
  writeOutbox(userId, next);
  return next;
}

/**
 * Flushes queued offline entries to the backend API in chronological order.
 */
export async function flushOfflineOutbox(userId, apiClient) {
  const items = listOfflineOutbox(userId);
  if (items.length === 0) return { synced: 0, remaining: 0 };

  let synced = 0;
  const failed = [];

  for (const item of items) {
    try {
      if (item.entryId) {
        await apiClient.updateEntry(item.entryId, item.payload);
      } else {
        await apiClient.createEntry(item.payload);
      }
      synced++;
    } catch (err) {
      // Stop on network error (status === 0); drop unrecoverable 4xx only if server rejected permanently? Keep safe in failed.
      failed.push(item);
      if (err?.status === 0) {
        const restIdx = items.indexOf(item) + 1;
        failed.push(...items.slice(restIdx));
        break;
      }
    }
  }

  writeOutbox(userId, failed);
  return { synced, remaining: failed.length };
}
