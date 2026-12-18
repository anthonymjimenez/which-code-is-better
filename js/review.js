// Spaced review: a missed eval is due at once, then returns after 1, 3, 7 and 21 days
// of correct answers. After the last one it leaves the queue.
export const GAPS = [1, 3, 7, 21];
const DAY = 86400000;

export function schedule(entry, right, now) {
  if (!right) return { stage: 0, due: now };
  if (!entry || entry.due > now) return entry;          // early answers do not advance
  if (entry.stage >= GAPS.length) return undefined;     // learned
  return { stage: entry.stage + 1, due: now + GAPS[entry.stage] * DAY };
}

export const dayKey = date =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

// A practice day runs until 4am, so a session that passes midnight counts once.
export const LATE_HOURS = 4;
export const practiceDay = at => dayKey(new Date(at - LATE_HOURS * 3600000));

// Consecutive practice days ending today, or yesterday if today has none yet.
export function streak(days, today) {
  const seen = new Set(days);
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12);
  if (!seen.has(dayKey(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  for (; seen.has(dayKey(d)); d.setDate(d.getDate() - 1)) n++;
  return n;
}
