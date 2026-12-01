import { parseEntryMetadata } from './entryMetadata.js';
import { calculateStreak } from './date.js';

/**
 * Computes client-side "Keepsake Wrapped" analytics and Mood-Tag correlations
 * strictly from decrypted entries in memory.
 */
export function computeJournalInsights(entries = [], timeframe = 'all') {
  const now = new Date();
  const currentYear = String(now.getFullYear());
  const currentMonth = `${currentYear}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  const scoped = entries.filter(e => {
    if (!e?.entryDate) return timeframe === 'all';
    if (timeframe === 'year') return e.entryDate.startsWith(currentYear);
    if (timeframe === 'month') return e.entryDate.startsWith(currentMonth);
    return true;
  });

  let totalWords = 0;
  let totalPhotos = 0;
  let totalAudio = 0;
  let totalDrawings = 0;
  let favoriteCount = 0;

  const moodCounts = new Map();
  const tagCounts = new Map();
  const weekdayCounts = [0, 0, 0, 0, 0, 0, 0]; // Sun..Sat
  const monthCounts = new Map();
  const tagMoodMap = new Map(); // tag -> Map(mood -> count)
  const uniqueDates = new Set();

  let longestEntry = null;
  let longestWords = -1;

  for (const entry of scoped) {
    if (entry.entryDate) {
      uniqueDates.add(entry.entryDate);
      const [y, m, d] = entry.entryDate.split('-').map(Number);
      if (y && m && d) {
        const dt = new Date(y, m - 1, d);
        weekdayCounts[dt.getDay()]++;
        const mk = `${y}-${String(m).padStart(2, '0')}`;
        monthCounts.set(mk, (monthCounts.get(mk) || 0) + 1);
      }
    }

    if (entry.isFavorite) favoriteCount++;

    const { cleanContent } = parseEntryMetadata(entry);
    const words = `${entry.title || ''} ${cleanContent || ''}`.trim().split(/\s+/).filter(Boolean).length;
    totalWords += words;
    if (words > longestWords) {
      longestWords = words;
      longestEntry = entry;
    }

    const attachments = entry.photos || [];
    for (const att of attachments) {
      const t = att.attachmentType || 'photo';
      if (t === 'audio') totalAudio++;
      else if (t === 'drawing' || t === 'diagram') totalDrawings++;
      else totalPhotos++;
    }

    const mood = entry.mood ? String(entry.mood).toLowerCase() : null;
    if (mood) {
      moodCounts.set(mood, (moodCounts.get(mood) || 0) + 1);
    }

    const tags = (entry.tags || [])
      .map(t => (typeof t === 'string' ? t : t?.name || '').trim().toLowerCase())
      .filter(Boolean);

    for (const tag of tags) {
      tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
      if (mood) {
        if (!tagMoodMap.has(tag)) tagMoodMap.set(tag, new Map());
        const mMap = tagMoodMap.get(tag);
        mMap.set(mood, (mMap.get(mood) || 0) + 1);
      }
    }
  }

  const topMoods = Array.from(moodCounts.entries())
    .map(([mood, count]) => ({
      mood,
      count,
      percent: scoped.length ? Math.round((count / scoped.length) * 100) : 0
    }))
    .sort((a, b) => b.count - a.count);

  const topTags = Array.from(tagCounts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  // Mood-Tag Correlations (tags appearing >= 2 times with a dominant mood)
  const correlations = [];
  for (const [tag, mMap] of tagMoodMap.entries()) {
    let totalWithMood = 0;
    let bestMood = null;
    let bestCount = 0;
    for (const [m, c] of mMap.entries()) {
      totalWithMood += c;
      if (c > bestCount) {
        bestCount = c;
        bestMood = m;
      }
    }
    if (totalWithMood >= 2 && bestMood) {
      correlations.push({
        tag,
        mood: bestMood,
        ratio: Math.round((bestCount / totalWithMood) * 100),
        count: totalWithMood
      });
    }
  }
  correlations.sort((a, b) => b.count - a.count || b.ratio - a.ratio);

  // Most active month
  let busiestMonth = null;
  let busiestMonthCount = 0;
  for (const [mk, count] of monthCounts.entries()) {
    if (count > busiestMonthCount) {
      busiestMonthCount = count;
      busiestMonth = mk;
    }
  }

  // Longest historical streak
  const sortedUniqueDates = Array.from(uniqueDates).sort();
  let longestStreak = 0;
  let running = 0;
  let prevTime = null;
  for (const dStr of sortedUniqueDates) {
    const [y, m, d] = dStr.split('-').map(Number);
    const curTime = Date.UTC(y, m - 1, d);
    if (prevTime !== null && curTime - prevTime === 86_400_000) {
      running++;
    } else {
      running = 1;
    }
    if (running > longestStreak) longestStreak = running;
    prevTime = curTime;
  }

  const weekdayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const weekdayCadence = weekdayLabels.map((label, idx) => ({
    label,
    count: weekdayCounts[idx]
  }));

  return {
    totalEntries: scoped.length,
    totalWords,
    avgWords: scoped.length ? Math.round(totalWords / scoped.length) : 0,
    activeDays: uniqueDates.size,
    currentStreak: calculateStreak(scoped),
    longestStreak,
    favoriteCount,
    totalPhotos,
    totalAudio,
    totalDrawings,
    topMoods,
    topTags,
    correlations: correlations.slice(0, 6),
    weekdayCadence,
    busiestMonth,
    busiestMonthCount,
    longestEntry: longestEntry ? { entry: longestEntry, wordCount: longestWords } : null
  };
}
