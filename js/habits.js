// The habit is the thread: every code pair turns on one habit (its `mistake` tag), and tickets, training, the
// notebook and the retro all talk about the same one.
import { storyEvals } from './acts.js';
import { isSolid } from './path.js';
import { HABITS } from './teach.js';

export const TRAIN = 790;                 // story ids 790-799: the spare token training paid, one for each shift
export const habitName = key => HABITS[key]?.name ?? String(key).replaceAll('-', ' ');

// While something you shipped is still broken, finding out why is your job: its habit is not named yet.
export const unsealed = state => state.log.filter(l => !state.incidents.some(i => i.ticket === l.ticket));

// One row for every habit you have met, the ones still catching you first.
export function habitBook(evals, log, drills = []) {
  const byId = new Map([...evals, ...storyEvals(evals)].map(e => [e.id, e]));
  const events = [
    ...log.filter(l => !l.incident).map(l => ({ e: byId.get(l.ticket.eval), right: l.quality === 'full', at: l.at, job: true })),
    ...drills.map(a => ({ e: byId.get(a.evalId), right: !!byId.get(a.evalId) && isSolid(a, byId.get(a.evalId)), at: a.at, job: false })),
  ].filter(x => x.e?.mistake).sort((a, b) => a.at - b.at);
  const book = new Map();
  for (const x of events) {
    const h = book.get(x.e.mistake) ?? { key: x.e.mistake, jobs: 0, caught: 0, slipped: 0, trained: 0, seen: new Set(), since: new Set() };
    book.set(h.key, h);
    if (x.job) h.jobs++; else h.trained++;
    // caught again means: right, on code not seen before, since the last time it caught you
    if (x.right) { h.caught++; if (!h.seen.has(x.e.id)) h.since.add(x.e.id); }
    else { h.slipped++; h.since.clear(); }
    h.seen.add(x.e.id);
  }
  return [...book.values()]
    .map(({ seen, since, ...h }) => ({ ...h, name: habitName(h.key), ask: HABITS[h.key]?.ask ?? '', cleared: since.size >= (h.slipped ? 1 : 2) }))
    .sort((a, b) => a.cleared - b.cleared || b.slipped - a.slipped);
}

// What gets said first at a standup: the last shift's calls, the one that cost most, and its habit.
// HAB finds a new way to be pleased each time nothing broke
const CLEAN = ['Nothing came back to bite us. I have written that down twice.', 'Nothing bit us again. I have almost stopped expecting it to.', 'Nothing is broken that was not broken before you. I checked each one.', 'No incidents. I had prepared a chart for incidents. I will keep it.', 'All holding. I have told nobody, in case they get ideas.'];
export function retro(evals, log, shift) {
  const calls = log.filter(l => l.shift === shift - 1 && !l.collapsed);      // counted as the shift card counts them
  if (shift < 1 || !calls.length) return [];
  const byId = new Map(storyEvals(evals).map(e => [e.id, e]));
  const right = calls.filter(l => l.quality !== 'wrong').length;
  const worst = calls.filter(l => l.quality !== 'full').sort((a, b) => (a.after - a.before) - (b.after - b.before))[0];
  const habit = worst && byId.get(worst.ticket.eval)?.mistake;
  return [
    { who: 'hab', text: `Retro first. Last shift: ${calls.length} ${calls.length === 1 ? 'call' : 'calls'}, ${right} clean.`, screen: 'title' },
    habit ? { who: 'hab', text: `The one that cost most: “${worst.ticket.title}”. The habit to watch is ${habitName(habit)}.${HABITS[habit]?.ask ? ` Ask yourself: ${HABITS[habit].ask}` : ''}`, screen: 'title' }
      : { who: 'hab', text: CLEAN[(shift - 1) % CLEAN.length], screen: 'title' },
    habit && { who: 'okafor', text: 'It is in your notebook, with three to practise on. Not homework. Mostly.', screen: 'title' },
  ].filter(Boolean);
}
