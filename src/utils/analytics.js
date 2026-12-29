import { getEmotionDisplay, normalizeIntensity } from '../data/emotionUi';

export function toDayKey(date) {
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function filterByRange(log, range, customFrom, customTo) {
  const list = (log || []).filter((x) => x && x.at);
  const today = startOfDay(new Date());

  if (range === 'custom') {
    const from = customFrom ? startOfDay(new Date(`${customFrom}T00:00:00`)).getTime() : -Infinity;
    const to = customTo ? startOfDay(new Date(`${customTo}T00:00:00`)).getTime() + 86400000 - 1 : Infinity;
    return list.filter((x) => {
      const t = new Date(x.at).getTime();
      return t >= from && t <= to;
    });
  }

  const days = { '7d': 7, '30d': 30, '90d': 90 }[range] || 30;
  const cutoff = new Date(today);
  cutoff.setDate(cutoff.getDate() - (days - 1));
  return list.filter((x) => new Date(x.at) >= cutoff);
}

export function tallyEmotions(log) {
  const map = new Map();
  (log || []).forEach((item) => {
    const key = item.eid || 'unknown';
    const prev = map.get(key) || { id: key, count: 0, intensitySum: 0 };
    prev.count += 1;
    prev.intensitySum += Number(item.level) || 0;
    map.set(key, prev);
  });
  return Array.from(map.values())
    .map((x) => ({
      ...getEmotionDisplay(x.id),
      count: x.count,
      avgIntensity: Number((x.intensitySum / x.count).toFixed(1)),
    }))
    .sort((a, b) => b.count - a.count);
}

export function dailySeries(log, days) {
  const today = startOfDay(new Date());
  const grouped = new Map();
  (log || []).forEach((entry) => {
    const key = toDayKey(entry.at);
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(entry);
  });

  const result = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const day = new Date(today);
    day.setDate(today.getDate() - offset);
    const key = toDayKey(day);
    const entries = grouped.get(key) || [];
    const counts = {};
    let sum = 0;
    const feelings = new Set();
    entries.forEach((e) => {
      counts[e.eid] = (counts[e.eid] || 0) + 1;
      sum += normalizeIntensity(e.level);
      if (e.fname) feelings.add(e.fname);
    });
    const dominantEid = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
    const display = dominantEid ? getEmotionDisplay(dominantEid) : null;
    result.push({
      key,
      shortLabel: day.toLocaleDateString(undefined, { weekday: 'short' }),
      dateLabel: day.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      fullDate: day.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }),
      intensity: entries.length ? Number((sum / entries.length).toFixed(1)) : 0,
      count: entries.length,
      eid: dominantEid,
      emotionName: display?.name || 'None',
      color: display?.color || '#DCD0EF',
      feelings: Array.from(feelings),
    });
  }
  return result;
}

export function monthlySeries(log, months = 6) {
  const now = new Date();
  const grouped = new Map();
  (log || []).forEach((entry) => {
    const d = new Date(entry.at);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(entry);
  });

  const result = [];
  for (let offset = months - 1; offset >= 0; offset -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const entries = grouped.get(key) || [];
    const counts = {};
    let sum = 0;
    entries.forEach((e) => {
      counts[e.eid] = (counts[e.eid] || 0) + 1;
      sum += normalizeIntensity(e.level);
    });
    const dominantEid = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
    const display = dominantEid ? getEmotionDisplay(dominantEid) : null;
    result.push({
      key,
      label: d.toLocaleDateString(undefined, { month: 'short' }),
      fullLabel: d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }),
      count: entries.length,
      avgIntensity: entries.length ? Number((sum / entries.length).toFixed(1)) : 0,
      eid: dominantEid,
      dominant: display?.name || '—',
      color: display?.color || '#DCD0EF',
    });
  }
  return result;
}

/** Consecutive calendar days with at least one check-in, ending today or yesterday. */
export function checkInStreak(log) {
  const days = new Set((log || []).map((x) => toDayKey(x.at)));
  if (!days.size) return { current: 0, longest: 0 };

  const sortedKeys = Array.from(days).sort();
  let longest = 0;
  let run = 0;
  let prev = null;
  sortedKeys.forEach((key) => {
    const d = startOfDay(new Date(`${key}T00:00:00`)).getTime();
    if (prev !== null && Math.round((d - prev) / 86400000) === 1) {
      run += 1;
    } else {
      run = 1;
    }
    longest = Math.max(longest, run);
    prev = d;
  });

  const today = startOfDay(new Date());
  let cursor = new Date(today);
  if (!days.has(toDayKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  let current = 0;
  while (days.has(toDayKey(cursor))) {
    current += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return { current, longest };
}

export function emotionalPatterns(log) {
  const counts = tallyEmotions(log);
  const days = dailySeries(log, 30);
  const withEntries = days.filter((d) => d.count > 0);
  const avg = withEntries.length
    ? Number((withEntries.reduce((s, d) => s + d.intensity, 0) / withEntries.length).toFixed(1))
    : 0;
  const highDays = withEntries.filter((d) => d.intensity >= 7).length;
  const top = counts[0] || null;
  const words = Object.entries(
    (log || []).reduce((acc, item) => {
      if (item.fname) acc[item.fname] = (acc[item.fname] || 0) + 1;
      return acc;
    }, {})
  ).sort((a, b) => b[1] - a[1]);

  const notes = [];
  if (top) notes.push(`${top.name} appeared most often (${top.count} of ${log.length} check-ins).`);
  if (words.length) notes.push(`“${words[0][0]}” was your most frequently named feeling word (${words[0][1]} times).`);
  if (withEntries.length) notes.push(`Average intensity across active days was ${avg}/10, with ${highDays} high-intensity day${highDays === 1 ? '' : 's'} (7+).`);
  if (!notes.length) notes.push('Log a few check-ins to reveal your personal emotional patterns.');
  return { notes, top, avg, highDays, topWords: words.slice(0, 5) };
}

export function averageIntensity(log) {
  if (!log?.length) return 0;
  const sum = log.reduce((s, x) => s + normalizeIntensity(x.level), 0);
  return Number((sum / log.length).toFixed(1));
}
