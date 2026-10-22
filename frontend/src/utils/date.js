export function formatEntryDate(dateString) {
  if (!dateString) return '';
  // dateString is YYYY-MM-DD
  const parts = dateString.split('-');
  if (parts.length !== 3) return dateString;

  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);

  const date = new Date(year, month, day);

  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  }).format(date);
}

export function formatDayOfWeek(dateString) {
  if (!dateString) return '';
  const parts = dateString.split('-');
  if (parts.length !== 3) return '';

  const date = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
  return new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(date);
}

export function getTodayString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDayNumber(dateString) {
  if (!dateString) return '';
  const parts = dateString.split('-');
  return parts.length >= 3 ? String(parseInt(parts[2], 10)) : '';
}

export function formatMonthShort(dateString) {
  if (!dateString) return '';
  const parts = dateString.split('-');
  if (parts.length !== 3) return '';
  const date = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
  return new Intl.DateTimeFormat('en-US', { month: 'short' }).format(date).toUpperCase();
}

export function formatMonthYear(dateString) {
  if (!dateString) return '';
  const parts = dateString.split('-');
  if (parts.length !== 3) return '';
  const date = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
  return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(date);
}

export function isEntrySealed(entry) {
  if (!entry || !entry.sealedUntil) return false;
  const today = getTodayString();
  return entry.sealedUntil > today;
}

export function formatRelativeCountdown(targetDateString) {
  if (!targetDateString) return '';
  const today = new Date(getTodayString());
  const target = new Date(targetDateString);
  const diffTime = target - today;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) return 'Unlocks today!';
  if (diffDays === 1) return 'Unlocks tomorrow';
  if (diffDays < 30) return `Unlocks in ${diffDays} days`;
  const months = Math.floor(diffDays / 30);
  const remDays = diffDays % 30;
  if (remDays === 0) return `Unlocks in ${months} month${months > 1 ? 's' : ''}`;
  return `Unlocks in ${months} mo, ${remDays} d`;
}

/**
 * Calculates continuous consecutive days written ending on today or yesterday.
 * Never shaming, encouraging gentle consistency.
 */
export function calculateStreak(entries = []) {
  if (!entries || entries.length === 0) return 0;
  
  const datesWritten = new Set(
    entries
      .map(e => e.entryDate)
      .filter(Boolean)
  );

  const todayStr = getTodayString();
  const d = new Date(todayStr);

  // If written today, start counting from today. If not yet written today, start checking from yesterday.
  let streak = 0;
  if (!datesWritten.has(todayStr)) {
    d.setDate(d.getDate() - 1);
  }

  while (true) {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const checkStr = `${year}-${month}-${day}`;

    if (datesWritten.has(checkStr)) {
      streak++;
      d.setDate(d.getDate() - 1);
    } else {
      break;
    }
  }

  return streak;
}
