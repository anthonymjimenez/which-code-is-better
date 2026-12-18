// Placement, level progression and the daily session, all derived from the attempt log.
export const PLACEMENT_LENGTH = 12;
export const WINDOW = 10;
export const PROMOTE = 8;          // solid answers in the last WINDOW to move up
export const DEMOTE = 3;           // this few in a full window moves down
export const SESSION = 10;

const clamp = level => Math.min(6, Math.max(1, level));
const byTime = (a, b) => a.at - b.at || a.id.localeCompare(b.id);
export const isPlacement = a => /^p\d+$/.test(a.kind ?? '');
export const runOf = a => Number(a.kind.slice(1));

// A tapped line counts if our notes name it, or if it differs between the two snippets:
// someone who points at any real difference has seen the point.
export function acceptedLines(e) {
  if (e.accept) return new Set(e.accept);      // story tickets name the guilty lines outright
  const ok = new Set(e.notes.flatMap(n => n.lines.map(l => n.snippet + l)));
  const lines = side => e.snippets[side].split('\n').map(l => l.trim());
  for (const [side, otherSide] of [['A', 'B'], ['B', 'A']]) {
    const there = new Set(lines(otherSide));
    lines(side).forEach((l, i) => { if (/\w/.test(l) && !there.has(l)) ok.add(side + (i + 1)); });
  }
  return ok;
}

// Right snippet for a right reason. Answers saved before line tapping have no line.
export const isSolid = (a, e) => a.correct && (!a.line || (!!e && acceptedLines(e).has(a.line)));

// A stable shuffle, so a reload shows the same placement question rather than a fresh one.
const hash = (id, seed) => (Math.imul(id ^ Math.imul(seed, 0x45d9f3b), 0x9e3779b1) >>> 0);

function nextQuestion(evals, level, used, seen, seed) {
  const topics = new Set([...used].map(id => evals.find(e => e.id === id)?.category));
  const rank = e => [Math.abs(e.level - level), seen.has(e.id) ? 1 : 0, topics.has(e.category) ? 1 : 0, hash(e.id, seed)];
  const compare = (a, b) => { const x = rank(a), y = rank(b); return x.map((v, i) => v - y[i]).find(Boolean) ?? 0; };
  return evals.filter(e => !used.has(e.id)).sort(compare)[0];
}

// Replays one placement run: a staircase that climbs on solid answers and steps down on misses.
export function placement(evals, attempts, run) {
  const byId = new Map(evals.map(e => [e.id, e]));
  const answers = attempts.filter(a => a.kind === `p${run}`).sort(byTime).slice(0, PLACEMENT_LENGTH);
  const seen = new Set(attempts.filter(a => a.kind !== `p${run}`).map(a => a.evalId));
  const used = new Set(), levels = [];
  let level = 3;
  for (const a of answers) {
    const e = byId.get(a.evalId);
    used.add(a.evalId);
    if (!e) continue;
    levels.push(e.level);
    level = clamp(level + (isSolid(a, e) ? 1 : a.correct ? 0 : -1));
  }
  const done = answers.length >= PLACEMENT_LENGTH;
  const tail = levels.slice(-8);
  return {
    run, answered: answers.length, done,
    next: done ? null : nextQuestion(evals, level, used, seen, run),
    level: done ? clamp(Math.round(tail.reduce((s, l) => s + l, 0) / tail.length)) : null,
    missed: answers.filter(a => !isSolid(a, byId.get(a.evalId))),
  };
}

export const latestRun = attempts => Math.max(0, ...attempts.filter(isPlacement).map(runOf));

// The level the learner is on: the last finished placement, moved by practice since then.
export function position(evals, attempts) {
  const byId = new Map(evals.map(e => [e.id, e]));
  let placed = null;
  for (let run = latestRun(attempts); run > 0 && !placed; run--) {
    const result = placement(evals, attempts, run);
    if (result.done) placed = { ...result, at: Math.max(...attempts.filter(a => a.kind === `p${run}`).map(a => a.at)) };
  }
  let level = placed?.level ?? 1;
  let window = [];
  const seen = new Set();
  for (const a of [...attempts].sort(byTime)) {
    const e = byId.get(a.evalId);
    const first = !seen.has(a.evalId);
    seen.add(a.evalId);
    // Only first tries count, so repeating a known question cannot move you up.
    if (!e || !first || isPlacement(a) || (placed && a.at <= placed.at) || e.level !== level) continue;
    window = [...window, isSolid(a, e)].slice(-WINDOW);
    const solid = window.filter(Boolean).length;
    if (solid >= PROMOTE && level < 6) { level++; window = []; }
    else if (window.length === WINDOW && solid <= DEMOTE && level > 1) { level--; window = []; }
  }
  return { level, solid: window.filter(Boolean).length, answered: window.length, placed };
}

// Mistake tags on questions whose most recent answer was not solid, most frequent first.
export function habits(evals, summary) {
  const counts = new Map();
  for (const e of evals) {
    const a = summary.latest.get(e.id);
    if (a && !isSolid(a, e)) counts.set(e.mistake, (counts.get(e.mistake) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([key, missed]) => ({ key, missed }));
}

// Up to 3 due reviews, up to 3 on the top habit, the rest at the current level.
export function planSession(evals, summary, level, rand = Math.random) {
  const shuffle = list => list.map(x => [rand(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const byId = new Map(evals.map(e => [e.id, e]));
  const taken = new Set();
  const take = (list, n) => list.filter(e => !taken.has(e.id)).slice(0, n).map(e => (taken.add(e.id), e.id));
  const fresh = evals.filter(e => !summary.latest.has(e.id));
  const habit = habits(evals, summary)[0]?.key;
  const review = take(summary.due.map(id => byId.get(id)).filter(Boolean), 3);
  const focus = take(shuffle(fresh.filter(e => e.mistake === habit && e.level <= level + 1)), 3);
  const core = take(shuffle(fresh.filter(e => e.level === level)), SESSION - review.length - focus.length);
  // When the level runs out, move outwards to the nearest unanswered questions.
  const spare = take([...shuffle(fresh)].sort((a, b) => Math.abs(a.level - level) - Math.abs(b.level - level)),
    SESSION - review.length - focus.length - core.length);
  const extra = take(summary.due.map(id => byId.get(id)).filter(Boolean), SESSION - taken.size);
  return { habit, review: [...review, ...extra], focus, core: [...core, ...spare], ids: shuffle([...taken]) };
}
