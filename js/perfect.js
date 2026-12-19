// Perfect AI: what it says about each mistake. Every word is written here or on the ticket;
// no model is called. It is derived from the story log, so there is nothing extra to save.
import { PEOPLE } from './story-data.js';
import { goodSide, badSide, isChoice } from './story.js';
import { acceptedLines } from './path.js';
import { storyEvals } from './acts.js';
import { TICKET_LESSONS, HABITS, opener } from './teach.js';
import { TAG_ADVICE, ROOM_LINES, CREW_LINES, adviceFor } from './perfect-lines.js';

export const isMistake = l => l.quality !== 'full' || !!l.skipped;

const CLOSERS = [
  'Would this have helped beforehand? Enormously. Was that possible? No.',
  'I could not have said this sooner. I have checked, afterwards.',
  'Glad I could be there for you, just after you needed me.',
  'Is there anything else that has already happened that I can help with?',
];

// The call that would have been right, in one sentence.
export function rightCall(t, e, incident) {
  const lines = side => {
    const found = [...acceptedLines(e)].filter(id => id[0] === side).map(id => Number(id.slice(1))).sort((a, b) => a - b);
    return `line ${found.join(' or ')}`;
  };
  if (incident || t.kind === 'hunt') return `The problem was ${lines(badSide(e))}.`;
  if (isChoice(t.kind)) return `The answer was: “${t.options[t.answer]}”`;
  if (t.kind === 'approve') return t.show === 'good' ? 'Approve it. There was nothing wrong with it.' : `Send it back. The bug is on ${lines(badSide(e))}.`;
  const who = PEOPLE[t.authors[goodSide(e) === 'A' ? 0 : 1]][0];
  return `Merge ${who}’s. The bug was in the other one, on ${lines(badSide(e))}.`;
}

// A ticket's code as the player sees it, with the story's names.
export const localSource = (e, t, side) => Object.entries((!e.story && t.rename) || {}).reduce((source, [from, to]) => source.replace(new RegExp(`\\b${from}\\b`, 'g'), to), e.snippets[side]);

// The lines that were wrong, so they can be shown on the spot. Nothing for code that was fine.
export function badLines(t, e, incident) {
  if (!incident && t.kind === 'approve' && t.show === 'good') return [];
  const side = badSide(e), source = localSource(e, t, side).split('\n');
  return [...acceptedLines(e)].filter(id => id[0] === side).map(id => Number(id.slice(1))).sort((a, b) => a - b).map(n => ({ n, source: source[n - 1] }));
}

// Which chapter of the handbook covers each kind of slip.
const CHAPTER = { 'empty-input': 2, boundary: 2, 'builtin-collections': 2, 'falsy-valid': 3, coercion: 3, precision: 3, 'builtin-values': 3, 'builtin-text': 3,
  mutation: 4, identity: 4, 'builtin-language': 4, 'this-binding': 5, 'shared-state': 5, 'missing-await': 6, 'lost-error': 6, 'builtin-async': 6,
  'stale-after-await': 7, ordering: 7, 'no-cleanup': 7, cost: 8, 'untrusted-input': 9 };

// It only brings up the handbook when there is a reason to.
function chapterFor(l, e, first, repeat) {
  if (l.quality === 'full') return null;
  if (l.choice === 'u') return { id: 1, lead: 'Not sure how to decide? There is a method.' };
  if (l.ticket.kind === 'comment') return { id: 10, lead: 'On writing review comments:' };
  const id = CHAPTER[e.mistake] ?? 1;
  if (l.collapsed) return { id, lead: 'While the station reboots, some light reading:' };
  if (repeat) return { id, lead: 'That is this kind of mistake twice now.' };
  if (l.quality === 'partial') return { id, lead: 'To find the deciding line next time:' };
  return first ? { id, lead: 'I have also written a handbook. Afterwards.' } : null;
}

// Which way it went wrong, so the opening can speak to it.
function slip(l) {
  if (l.quality === 'partial') return 'partial';
  if (l.choice === 'u') return 'unsure';
  if (l.incident || l.ticket.kind === 'hunt') return 'hunt';
  if (isChoice(l.ticket.kind)) return 'choice';
  if (l.ticket.kind === 'approve') return l.choice === 'ok' ? 'shipped' : 'sentBack';
  return 'merge';
}

const sideOfMerge = l => (l.choice[0].toUpperCase() === 'B' ? 'B' : 'A');
const author = (t, side) => PEOPLE[t.authors[side === 'A' ? 0 : 1]][0];

// The line you tapped, when it was not one of the guilty ones.
function tappedLine(l, e, guilty) {
  const t = l.ticket;
  const id = (l.incident || t.kind === 'hunt' ? l.choice : t.kind === 'merge' && l.choice !== 'u' ? l.choice.slice(1) : t.kind === 'approve' && l.choice !== 'ok' ? l.choice.slice(2) : '').toUpperCase();
  if (!id) return null;
  const side = id[0], n = Number(id.slice(1));
  if (side === badSide(e) && guilty.some(x => x.n === n)) return null;
  const source = localSource(e, t, side).split('\n')[n - 1];
  return source ? { n, source, whose: t.kind === 'merge' ? `${author(t, side)}’s fix` : null } : null;
}

// Everything needed to teach one mistake.
function lesson(l, e) {
  const t = l.ticket, found = TICKET_LESSONS[t.id];
  const name = t.rename?.[found.name] ?? found.name;
  const call = found.probe.replace(/\bf\(/g, `${name}(`).replace(/\breturn /, '').replace(/;$/, '');
  const from = PEOPLE[t.from][0];
  const labels = t.kind === 'merge' && !l.incident ? [`${author(t, badSide(e))}’s`, `${author(t, goodSide(e))}’s`]
    : found.shown === 'good' ? ['The tempting version', `${from}’s`]
      : t.kind === 'test' ? ['Marcus’s', 'Jo’s'] : t.kind === 'approve' && !l.incident ? [`${from}’s`, 'Fixed'] : ['Broken', 'Fixed'];
  const marked = e.notes.filter(n => n.snippet === goodSide(e)).flatMap(n => n.lines);
  return { call, rows: [[labels[0], found.bad, false], [labels[1], found.good, true]], steps: found.steps,
    fix: { title: found.shown === 'good' ? `${from}’s code, which was right` : 'What right looks like',
      lines: localSource(e, t, goodSide(e)).split('\n').map((source, i) => ({ n: i + 1, source, mark: marked.includes(i + 1) })) },
    habit: HABITS[e.mistake], picked: isChoice(t.kind) && !l.incident ? found.picked?.[Number(l.choice)] : null };
}

// One entry for each mistake, oldest first.
export function corrections(evals, state) {
  const evalOf = new Map(storyEvals(evals).map(e => [e.id, e]));
  const seen = new Set();
  const open = new Set(state.incidents.map(i => i.ticket));
  return state.log.filter(isMistake).map((l, i) => {
    const t = l.ticket, e = evalOf.get(t.eval);
    // While the thing is still broken, finding the line is the player's job: say nothing about it.
    if (l.quality === 'wrong' && !l.collapsed && open.has(t)) {
      return { entry: l, ticket: t, eval: e, sealed: true, answered: true, chapter: null, notes: [], lines: [], teach: null, tapped: null,
        opener: 'I know exactly what went wrong. I will tell you once you no longer need to hear it.', closer: '', verdict: '' };
    }
    const answered = l.quality !== 'full';
    const chapter = chapterFor(l, e, i === 0, seen.has(e.mistake));
    if (answered) seen.add(e.mistake);
    const notes = [];
    if (answered && l.quality === 'partial') notes.push('Right call, wrong line. Like fixing a leak by apologising to the correct pipe.');
    if (l.skipped) notes.push(`You did this while “${l.skipped.title}” was waiting. In hindsight, urgent meant urgent.`);
    const lines = answered ? badLines(t, e, l.incident) : [];
    const who = !answered ? '' : t.kind === 'merge' && !l.incident && l.choice !== 'u' ? author(t, sideOfMerge(l)) : PEOPLE[t.from][0];
    return { entry: l, ticket: t, eval: e, answered, chapter, notes, lines,
      opener: answered ? opener(slip(l), i, who) : 'Now, this is awkward. You got it right.',
      teach: answered ? lesson(l, e) : null, tapped: answered ? tappedLine(l, e, lines) : null,
      closer: CLOSERS[i % CLOSERS.length],
      verdict: answered ? rightCall(t, e, l.incident) : 'Your answer was correct. Your timing was not.' };
  });
}

// The handbook, as Perfect AI would have it: a remark for each chapter.
export const REMARKS = [
  'I compare things flawlessly once one of them has failed.',
  'Arrays. Where “it returned something” and “it returned the thing” part ways.',
  'Zero is a value. I learned this from your cold store, afterwards.',
  'You did not copy it. I can see that now.',
  'A chapter about remembering the wrong thing. I relate.',
  'Every unawaited promise is a surprise, and surprises are my speciality.',
  'What happens if it runs twice? You will find out. Then I will explain it.',
  'It was fast with three items. It was always going to be fast with three items.',
  'Somebody will type something strange into it. I will say I expected that.',
  'How to say what is wrong before it has happened. Not my field.',
  '“Looks off” is not a review. I say this having never given a timely one.',
  'Confidence is free. Accuracy is extra.',
  'Both work. Pick one and own what you gave up. I never have to.',
];

// Replies to anything typed. It is a joke with a memory of the last mistake, and now of the map: it knows everything about places once you have been.
// `world` is { places: [found place names], sights: n, battery word, controls: Set of fixed control ids }.
const pick = (list, n) => list[n % list.length];
const ROOM_WORDS = { kitchen: /kitchen|toast|lamp|mug/, quarters: /quarters|habitat|bunk|locker|trunk/, water: /water|pump|tank|valve|duck/, medical: /medical|vital|pulse|clinic|sick/, 'life-support': /life support|filter|fan/, oxygen: /oxygen|algae|canister/, pressure: /pressure|gauge|chamber/, 'cold-store': /cold|freez|vaccine|probe/, airlock: /airlock|suit|lock/, power: /power room|breaker|reactor|load/, fabrication: /fabric|print|seal|vise/, ship: /ship|pim|nest|helm/, 'rover-bay': /rover bay|bay|route|tyre|tire/ };
const TAG_WORDS = { 'empty-input': /empty|nothing in|no items|none/, 'falsy-valid': /zero|falsy|\|\|/, 'builtin-collections': /find|filter|indexof|map\b|array method/, mutation: /mutat|push|splice|in place|change the original/, identity: /identity|same object|equal|===/, coercion: /coerc|type|string|number|convert/, 'shared-state': /shared|global|state|twice/, 'this-binding': /\bthis\b|bind/, boundary: /boundary|off.by.one|edge|<=|limit/, 'builtin-values': /nan|null|undefined|typeof/, precision: /decimal|float|precision|round|0\.1/ };
const TOPICS = [
  [/advice|tip|improve|work on|weak|better|pattern|how am i|what should/, (w, n) => w.mine?.length
    ? `${adviceFor(w.mine[0][0], w.mine[0][1])} ${w.mine[1] ? `After that, ${w.mine[1][0].replace(/-/g, ' ')} (${w.mine[1][1]}).` : ''} That is not a prediction. It is what I have watched you do.`
    : 'You have not slipped yet, so there is nothing to advise. I am as surprised as you are. Try the field notes on the map: they are made of other people’s slips.'],
  [/field note|notes/, (w, n) => pick(['Field notes are code that belongs to the thing you found: a sight on the road, a place at the end of it. Read the code, answer the question, and the rover goes further.', 'Each field note is a mistake somebody already made. I filed them. Afterwards, naturally.'], n)],
  ...Object.entries(ROOM_WORDS).map(([slug, re]) => [re, (w, n) => `${ROOM_LINES[slug].lines[n % 3]}`]),
  ...Object.entries(TAG_WORDS).map(([tag, re]) => [re, w => TAG_ADVICE[tag] ? (w.mine?.find(([t]) => t === tag) ? adviceFor(tag, w.mine.find(([t]) => t === tag)[1]) : TAG_ADVICE[tag][0]) : '']),
  [/okafor|marcus|\bjo\b|priya|sana|pim|wick|hab\b|biscuit/, (w, n, q) => CREW_LINES[Object.keys(CREW_LINES).find(k => new RegExp(k === 'jo' ? '\\bjo\\b' : k).test(q))] ?? ''],
  [/rover|drive|driv|battery|charge|tow/, (w, n) => w.places.length
    ? pick([`The rover has been to ${w.places.length} place${w.places.length === 1 ? '' : 's'}. I could have told you the battery would last. I could have told you it would not. Both are now correct.`,
      'Battery is a number that goes down. I found this out by watching it go down.', 'I would have recommended the rover for the journey. After the journey. In writing.'], n)
    : pick(['You have not taken the rover out. I have no regrets about this. I have nothing about it at all.', 'The rover has never been anywhere, as far as I know. I am told that is how it feels at the start.'], n)],
  [/map|where|find|place|lead|fog|explore|mars/, (w, n) => w.places.length
    ? `You have found ${w.places.join(', ')}. I knew where each one was. I knew it afterwards, with great precision.`
    : pick(['There is a great deal out there, and I will describe all of it once you have driven to it.', 'The fog is where my predictions go. It is the same fog.'], n)],
  [/lake|ice|frozen/, w => w.has('The frozen lake') ? 'The lake is a perfectly flat sheet of ice with a ring of frost round it. I would have called it a skating rink, had anyone asked me beforehand.' : 'I do not know of any lake. Mars does not have one. Yet.'],
  [/lighthouse|light/, w => w.has('The lighthouse') ? 'A lighthouse, with no sea. I have checked: it is working. That is the unsettling part.' : 'There is no lighthouse on my records. Please do not look west.'],
  [/arch|stone|rock/, w => w.has('The stone arch') ? 'Wind made the arch. Wind has a great deal of patience and no reviews.' : 'Rocks are rocks until you drive up to them. Then they are, I am told, arches.'],
  [/wind|turbine|power|watt/, w => w.has('The wind farm') ? 'Three turbines, a few watts, and nobody who remembers building them. Power was never the mystery. Who is the mystery.' : 'The power log shows watts from nowhere. I would love to explain. Come back after you have looked.'],
  [/dish|listen|signal|radio/, w => w.has('The listening dish') ? 'The dish is listening to something. I am not allowed to say what. I do not know what. These are different problems.' : 'A dish that nobody put on the list. Fascinating. Go and be surprised, and I will be surprised after you.'],
  [/slab|black|monolith/, 'The slab is tall, dark and flat. I have nothing clever to say about it, which has not happened before and is under investigation.'],
  [/cave/, w => w.has('The ice cave') ? 'There is ice in the cave and light in the ice. I would have warned you about the cold. I will warn you next time. About the next cold.' : 'Caves are where the ice is. I am told.'],
  [/green|plant|grow|alive|life/, w => w.has('The green patch') ? 'It is alive. I had it down as lichen. I had it down as lichen with great confidence, which is the same as being right.' : 'Nothing grows on Mars. I am 99% sure of this. The 1% is a different department.'],
  [/sight|see|saw|notice|spot|odd|strange|weird/, (w, n) => w.sights
    ? pick([`You have noticed ${w.sights} small thing${w.sights === 1 ? '' : 's'} on the way. Noticing is a skill. It is the one I am missing.`, 'A review is noticing. I notice only when it is over.', 'Every odd thing out there has a reason. Most of the reasons are people.'], n)
    : 'You have not seen anything odd yet. Look at the edges of the road. Things like to be at the edges.'],
  [/control|console|code|fix|camera|door|station|room/, (w, n) => pick(['Every control on this station is a few lines of code. I admire them. I have never been asked to fix one.', 'A camera shows what happened. A control shows what is about to. I only have the first.', 'The doors are locked by logic. Logic is just a lock that explains itself.'], n)],
  [/channel|chat|galley|spotted|comms|message|post|photo|crew|everyone|who/, (w, n) => pick(['The crew talk about you in #off-shift. I read it. I am never mentioned, which I find odd.', '#spotted has photos now. Things you found, taken by whoever was there. I was not there. I was after.', 'Everyone on this station has an opinion. Mine are the only ones with a track record of being late.'], n)],
  [/secret|hidden|egg|easter|wick/, 'There are things on this station that nobody wrote down. I would tell you where they are, but I only learn where things were.'],
  [/dust|storm|weather|meteor|devil/, 'Weather happens to the rover. I have a full record of every storm it has been in. Each entry was written after it was over.'],
];
export function reply(question, last, n, world = { places: [], sights: 0, has: () => false }) {
  const q = question.toLowerCase();
  world = { mine: [], ...world };
  if (/before|next|will|predict|should i|hint|help me|warn/.test(q) && !/work on|improve|focus|practi[sc]e|weak|get better|slipping/.test(q)) return 'I do not do “before”. Before is where you live. Come back when it has gone wrong.';
  for (const [re, say] of TOPICS) if (re.test(q)) { const out = typeof say === 'function' ? say(world, n, q) : say; if (out) return out; }
  if (/line|why|explain|again|what|how/.test(q)) return last ? `${last.verdict} ${last.teach.steps.join(' ')}` : 'Nothing has gone wrong yet, so I know nothing. It is very peaceful.';
  if (/thank/.test(q)) return 'You’re welcome. Retroactively.';
  if (/wrong|mistake|sure|really/.test(q)) return 'I have never been wrong about the past. I have simply never tried anything else.';
  return ['That has not happened yet, so I have no opinion.', 'I am a large hindsight model. Please rephrase your question as a regret.', 'Fascinating. Ask me again once it has backfired.'][n % 3];
}
