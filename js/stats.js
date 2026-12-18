// Pure functions over the attempt log. Every number on the site is derived from it.
import { schedule, streak, practiceDay, LATE_HOURS } from './review.js';
import { isSolid } from './path.js';

export const MIN_TO_RATE = 5;

export function isAttempt(a) {
  return !!a && typeof a.id === 'string' && a.id.length > 0 && a.id.length <= 64 &&
    Number.isInteger(a.evalId) && a.evalId > 0 && a.evalId < 100000 &&
    (a.pick === 'R'                                    // a chosen option: rationales and lesson quizzes
      ? (a.kind === 'rc' || a.kind === 'rj' || a.kind === 'lq' || a.kind === 'st') && /^[a-z0-9]{1,12}$/.test(a.choice ?? '') && a.line === undefined
      : ['A', 'B', 'U'].includes(a.pick) && (a.kind === undefined || /^(practice|p\d{1,4})$/.test(a.kind)) && a.choice === undefined) &&
    typeof a.correct === 'boolean' && !(a.pick === 'U' && a.correct) &&
    (a.line === undefined || /^[AB]\d{1,3}$/.test(a.line)) &&
    typeof a.at === 'number' && Number.isFinite(a.at) && a.at > 0 && a.at < 1e14;
}

const byTime = (a, b) => a.at - b.at || a.id.localeCompare(b.id);

export function summarize(attempts, now = Date.now(), evals = [], otherTimes = []) {
  const byId = new Map(evals.map(e => [e.id, e]));
  const solidFirst = new Set(), first = new Map(), latest = new Map(), review = new Map(), misses = new Map();
  const days = new Set(otherTimes.map(practiceDay));      // other exercises keep a streak going
  for (const a of [...attempts].sort(byTime)) {
    const solid = byId.has(a.evalId) ? isSolid(a, byId.get(a.evalId)) : a.correct;
    if (!first.has(a.evalId)) { first.set(a.evalId, a); if (solid) solidFirst.add(a.evalId); }
    latest.set(a.evalId, a);
    days.add(practiceDay(a.at));
    if (!solid) misses.set(a.evalId, (misses.get(a.evalId) ?? 0) + 1);
    // Replaying the log gives the review queue, so it never needs to be stored or synced.
    const entry = schedule(review.get(a.evalId), solid, a.at);
    if (entry) review.set(a.evalId, entry);
    else review.delete(a.evalId);
  }
  const due = [...review].filter(([, r]) => r.due <= now).sort((x, y) => x[1].due - y[1].due).map(([id]) => id);
  return { first, solidFirst, latest, review, misses, due, days: [...days], streak: streak([...days], new Date(now - LATE_HOURS * 3600000)) };
}

// First-try results grouped by any property of an eval (level, category, mistake).
export function group(evals, summary, keyOf) {
  const groups = new Map();
  for (const e of evals) {
    const key = keyOf(e);
    const g = groups.get(key) ?? { key, total: 0, tried: 0, right: 0 };
    g.total++;
    const a = summary.first.get(e.id);
    if (a) { g.tried++; if (summary.solidFirst.has(e.id)) g.right++; }
    groups.set(key, g);
  }
  return [...groups.values()];
}

export function strengths(groups) {
  const rated = groups.filter(g => g.tried >= MIN_TO_RATE).map(g => ({ ...g, rate: g.right / g.tried }));
  return {
    strong: rated.filter(g => g.rate >= 0.8).sort((a, b) => b.rate - a.rate || b.tried - a.tried),
    weak: rated.filter(g => g.rate < 0.8).sort((a, b) => a.rate - b.rate || b.tried - a.tried),
  };
}

function shuffled(list, rand) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Due reviews first, then unanswered, then anything else in the selection.
export function buildRound(evals, summary, { levels = [], topics = [], mistake, size = 10 }, rand = Math.random) {
  const pool = evals.filter(e => (!levels.length || levels.includes(e.level)) &&
    (!topics.length || topics.includes(e.category)) && (!mistake || e.mistake === mistake));
  const ids = new Set(pool.map(e => e.id));
  const due = summary.due.filter(id => ids.has(id));
  const fresh = shuffled(pool.filter(e => !summary.latest.has(e.id)).map(e => e.id), rand);
  const rest = shuffled(pool.filter(e => summary.latest.has(e.id) && !due.includes(e.id)).map(e => e.id), rand);
  const all = [...due, ...fresh, ...rest];
  return size === 'all' ? all : all.slice(0, size);
}
