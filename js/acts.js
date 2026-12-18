// The acts. An act is its shifts and everything that hangs off them. To add one, write its content
// files, fill in the entry below and number it by the rules in ids.js. Nothing else needs to change:
// the story, the chats, the desk and the log all read from here.
import { TICKETS as TICKETS_1, SHIFTS as SHIFTS_1, ENDINGS as ENDINGS_1 } from './story-data.js';
import { CODE as CODE_1 } from './act1.js';
import { TALKS as TALKS_1 } from './talks.js';
import { BEATS as BEATS_1, HANDOFFS as HANDOFFS_1 } from './story-beats.js';
import { ERRANDS as ERRANDS_1 } from './explore-data.js';
import { idProblems } from './ids.js';

// How each of them remembers the day: the first line if you answered them, the second if you did not.
const EPILOGUE_1 = {
  okafor: ['Logged you as senior. Took out the word “acting”.', 'Filed your first day. It is a short file.'],
  marcus: ['Now tests with nothing in it. Tells people it was his idea.', 'Still tries it with a full locker.'],
  jo: ['Has a page of things you said. Some of them you did say.', 'Learned by watching. Had questions.'],
  priya: ['Told the ship you write back.', 'Sent one more message. It is still unread.'],
  hab: ['Has moved your coffee ration up the queue.', 'Has you on record as “the quiet one”.'],
};

export const ACTS = [
  { id: 1, name: 'First day', what: 'Keep everyone fed and breathing', skill: 'Arrays and basics',
    shifts: SHIFTS_1, tickets: TICKETS_1, code: CODE_1, talks: TALKS_1, beats: BEATS_1, handoffs: HANDOFFS_1, errands: ERRANDS_1,
    endings: ENDINGS_1, epilogue: EPILOGUE_1, finale: { eyebrow: 'Day one survived', title: 'Act 1 complete', bar: 'End of day one.' } },
  { id: 2, name: 'Habitat', what: 'Crew records and power', skill: 'Objects' },
  { id: 3, name: 'Greenhouse', what: 'Sensors and controllers', skill: 'Closures and state' },
  { id: 4, name: 'The relay', what: 'Talking to Earth on a delay', skill: 'Async and promises' },
  { id: 5, name: 'Airlocks and rovers', what: 'Many things at once', skill: 'Concurrency' },
  { id: 6, name: 'Life support', what: 'No room for error', skill: 'Security and performance' },
];

const problems = idProblems(ACTS);
if (problems.length) throw new Error(problems.join(' '));

const written = ACTS.filter(a => a.shifts);
const all = key => written.flatMap(a => a[key] ?? []);

export const TICKETS = all('tickets');
export const TALKS = all('talks');
export const ERRANDS = all('errands');
export const CODE = Object.assign({}, ...written.map(a => a.code));
export const BEATS = Object.assign({}, ...written.map(a => a.beats));
export const talkById = new Map(TALKS.map(t => [t.id, t]));

// Shifts run on from one act to the next; each one knows its act and its place in it.
export const SHIFTS = written.flatMap(act => act.shifts.map((shift, index) => ({ ...shift, act, index })));
export const HANDOFFS = written.flatMap(a => a.shifts.map((_, i) => a.handoffs?.[i] ?? null));      // one per shift, or none
export const handoffByTalk = new Map(HANDOFFS.flatMap((h, shift) => (h ? [[h.talk, shift]] : [])));

// A ticket's code, swapped into the tested question it points at.
function rewrite(e, ticketByEval) {
  const t = ticketByEval.get(e.id), c = t && CODE[t.id];
  if (!c) return e;
  const good = e.better, bad = good === 'A' ? 'B' : 'A';
  return { ...e, story: true, snippets: { [good]: c.good, [bad]: c.bad },
    accept: [...c.flaw.map(n => bad + n), ...c.fix.map(n => good + n)],
    notes: [{ snippet: good, lines: c.fix, text: c.why[1] }, { snippet: bad, lines: c.flaw, text: c.why[0] }] };
}

const cache = new WeakMap();
export function storyEvals(evals) {
  if (!cache.has(evals)) {
    const ticketByEval = new Map(TICKETS.map(t => [t.eval, t]));
    cache.set(evals, evals.map(e => (e.story ? e : rewrite(e, ticketByEval))));
  }
  return cache.get(evals);
}
