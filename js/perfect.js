// Perfect AI: what it says about each mistake. Every word is written here or on the ticket;
// no model is called. It is derived from the story log, so there is nothing extra to save.
import { PEOPLE } from './story-data.js';
import { goodSide, badSide, isChoice } from './story.js';
import { acceptedLines } from './path.js';
import { storyEvals } from './acts.js';
import { TICKET_LESSONS, HABITS, opener } from './teach.js';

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

// Replies to anything typed. It is a joke with a memory of exactly one thing: the last mistake.
export function reply(question, last, n) {
  const q = question.toLowerCase();
  if (/before|next|will|predict|should i|hint|help me|warn/.test(q)) return 'I do not do “before”. Before is where you live. Come back when it has gone wrong.';
  if (/line|why|explain|again|what|how/.test(q)) return last ? `${last.verdict} ${last.teach.steps.join(' ')}` : 'Nothing has gone wrong yet, so I know nothing. It is very peaceful.';
  if (/thank/.test(q)) return 'You’re welcome. Retroactively.';
  if (/wrong|mistake|sure|really/.test(q)) return 'I have never been wrong about the past. I have simply never tried anything else.';
  return ['That has not happened yet, so I have no opinion.', 'I am a large hindsight model. Please rephrase your question as a regret.', 'Fascinating. Ask me again once it has backfired.'][n % 3];
}
