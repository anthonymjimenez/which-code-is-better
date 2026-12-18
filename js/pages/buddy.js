// Perfect AI as company. It waits in the corner of every page and helps with where you are: what you were
// doing, what the symbols mean, and a mistake somebody else already made. It never marks your paper early.
import { el, text } from '../ui.js';
import { rich } from '../rich.js';
import { PEOPLE } from '../story-data.js';
import { CODE, SECTIONS, SHIFTS, storyEvals } from '../acts.js';
import { storyState, isChoice, byId, INCIDENT } from '../story.js';
import { isIncidentId } from '../ids.js';
import { corrections, localSource, rightCall } from '../perfect.js';
import { HABITS, shown } from '../teach.js';
import { slotsOf } from '../act2.js';
import { reviewById } from '../reviews.js';
import { wordsIn, ARCHIVE, SECTION_SLIP, PRAISE } from '../buddy-data.js';
import { orb } from './ai.js';
import { ticketHref, chip, begun } from './shared.js';

const heading = words => text('h3', 'buddy-h', words);
const tried = new Map();        // puzzles answered this visit
let dock = null, open = false, place = '', hush = null;
const SPEAKS = 6000;              // how long a remark stays up
const said = new Map();           // each remark this visit, and when it stops showing

// The symbols in the code, each one tappable.
function glossary(source) {
  const words = wordsIn(source);
  return words.length > 0 && el('section', { className: 'buddy-block' }, heading('Words in this code'),
    el('div', { className: 'buddy-words' }, words.map(([word, meaning]) => el('details', {}, el('summary', {}, el('code', { textContent: word })), el('p', { textContent: meaning })))));
}

// Somebody else's mistake, with a puzzle you can safely get wrong.
function archive(tag, redraw) {
  const habit = HABITS[tag];
  if (!habit) return false;
  const picked = tried.get(tag), answer = shown(habit.run());
  return el('section', { className: 'buddy-block' }, heading('Something that already happened'),
    text('p', '', ARCHIVE[tag]),
    el('pre', {}, el('code', { textContent: habit.check })),
    el('div', { className: 'ai-chips' }, habit.options.map(option => el('button', { type: 'button', disabled: picked !== undefined, textContent: option,
      className: picked === undefined ? '' : option === answer ? 'right' : option === picked ? 'wrong' : '', onclick: () => { tried.set(tag, option); redraw(); } }))),
    picked !== undefined && el('p', { role: 'status' }, picked === answer ? 'Correct, and nothing had to break.' : `It is ${answer}. You were wrong somewhere free.`),
    el('p', { className: 'ai-ask' }, el('strong', { textContent: 'The question to carry: ' }), habit.ask));
}

const go = (href, label) => el('a', { className: 'buddy-go', href, textContent: label });

// The single next thing, so nobody is left wondering.
function whereNow(state) {
  if (state.due.length) return ['Something you shipped is on fire. I will explain later. Go.', go(ticketHref(state.due[0], true), `Fix: ${state.due[0].title} →`)];
  if (state.asks.length) return [`${PEOPLE[state.asks[0].from][0]} asked you something and is still looking at you.`, go('#/', 'Answer in Messages →')];
  if (state.writing && !state.tickets.length) return ['A review is waiting, and the last job is locked behind it.', go(`#/pr/${state.writing.id}`, `Write: ${state.writing.title} →`)];
  if (state.urgent) return ['There is an urgent one. I recognise urgency, about a day later.', go(ticketHref(state.urgent), `Do first: ${state.urgent.title} →`)];
  if (state.tickets.length) return ['Your desk has work on it. This much I can see.', go(ticketHref(state.tickets[0]), `Open: ${state.tickets[0].title} →`)];
  return [state.cleared ? 'Nothing is broken. I have never been so unemployed.' : 'All quiet. Suspicious, but quiet.', go('#/station', 'Poke around the station →')];
}

// Before a decision: how to look, the words, and an old story. After it: the debrief.
function content(context, page, state, redraw) {
  if (page === 'ticket') {
    const id = Number(location.hash.split('/')[2]), incident = isIncidentId(id);
    const t = byId.get(incident ? id - INCIDENT : id);
    if (t) {
      const e = storyEvals(context.evals).find(x => x.id === t.eval);
      const source = Object.keys(e.snippets).map(side => localSource(e, t, side)).join('\n');
      const waiting = incident ? state.due.includes(t) : state.tickets.includes(t);
      if (!waiting) return { line: 'Decided. Now I know everything.', body: [glossary(source)] };
      return { line: 'I cannot see how this one ends. I can show you how to look.', body: [
        el('section', { className: 'buddy-block' }, heading('How to look'), el('ol', { className: 'steps' },
          el('li', {}, 'Read the “Must” line. That is the whole job.'),
          el('li', {}, 'Pick the most awkward input: empty, zero, missing, or the same thing twice.'),
          el('li', {}, CODE[t.id].runs ? 'Spend a token on Perfect Testing before you decide.' : 'Trace the code with that input, one line at a time.'))),
        glossary(source), archive(e.mistake, redraw)] };
    }
  }
  if (page === 'pr') {
    const review = reviewById.get(Number(location.hash.split('/')[2]));
    if (review) {
      return { line: 'You are doing the thing I never do: saying it before it breaks.', body: [
        el('section', { className: 'buddy-block' }, heading('How to review'), el('ol', { className: 'steps' },
          el('li', {}, 'Read the rule. Each clause in it is a test you can run.'),
          el('li', {}, 'Ignore what is merely untidy. Block on what gives a wrong result.'),
          el('li', {}, 'Feed it the awkward value for each clause: empty, zero, exactly the limit, two of the same.'),
          el('li', {}, 'Say what went in, what should come out, and what to change.'))),
        glossary(review.lines.join('\n')), archive(review.tag, redraw)] };
    }
  }
  if (page === 'manual') {
    const open = SECTIONS.find(s => !state.manual.get(s.id)?.merged);
    if (open) {
      const done = state.manual.get(open.id)?.done ?? new Set();
      const slot = slotsOf(open).find(x => !done.has(x));
      const how = slot === 'code' ? 'Read the rule first. Then feed each draft the value most likely to upset it.'
        : slot[0] === 'e' ? 'You are the computer now. Put the exact value in and follow the line, character by character.'
          : slot === 'comment' ? 'A good comment promises only what the code does. Check it against your own answers above.'
            : 'A good reason names the input that behaves differently. “It is better” names nothing.';
      return { line: how, body: [el('section', { className: 'buddy-block' }, heading('You are on'), text('p', '', open.title)),
        glossary(open.code.map(v => v.src).join('\n')), archive(SECTION_SLIP[open.id], redraw)] };
    }
  }
  const [line, link] = whereNow(state);
  const last = corrections(context.evals, state).findLast(c => c.answered && !c.sealed);
  const ask = state.asks[0];
  const code = ask && storyEvals(context.evals).find(x => x.id === ask.eval);
  return { line, body: [el('section', { className: 'buddy-block' }, heading('Where you were'), link),
    code && glossary(Object.keys(code.snippets).map(side => localSource(code, ask, side)).join('\n')),
    last && el('section', { className: 'buddy-block' }, heading('Last time it went wrong'), text('p', '', last.ticket.title),
      last.teach && el('p', { className: 'ai-ask' }, el('strong', { textContent: 'Ask yourself: ' }), last.teach.habit.ask),
      go(`#/ai/${last.entry.at}`, 'Go over it →'))] };
}

// Called after every draw of the app. `fresh` is a mistake made just now.
// The bar can arrive late (it waits for messages to finish), so this runs again whenever the page grows.
const BARS = '#main .composer:not([hidden]), #main .workorder, #main .reply:not([hidden]), #main .find.panel';
const lift = () => {
  const bar = document.querySelector(BARS);
  const box = bar?.getBoundingClientRect();
  const inTheWay = box && !open && box.bottom > innerHeight - 90 && box.top < innerHeight - 16;
  dock?.style.setProperty('--lift', inTheWay ? `${Math.round(innerHeight - box.top - 6)}px` : '0px');
};
let watching = false;

export function buddy(context, page, fresh) {
  if (!watching) { watching = true; new ResizeObserver(lift).observe(document.getElementById('main')); addEventListener('scroll', lift, { passive: true }); }
  const state = storyState(context.evals, context.store.storyAttempts());
  const here = `${page}${location.hash}`;
  if (here !== place) { open = false; place = here; }
  dock?.remove(); dock = null;
  clearTimeout(hush);
  if (page === 'ai' || (!state.started && !begun()) || document.body.classList.contains('opening')) return;
  const draw = () => {
    const { line, body } = content(context, page, state, draw);
    const words = fresh && page !== 'ticket' ? 'I know why that happened. Now.' : line;
    const orbit = el('button', { type: 'button', className: 'buddy-orb', 'aria-expanded': String(open), 'aria-label': 'Perfect AI', onclick: () => { open = !open; draw(); } }, orb());
    // Never twice, and not where the page already points the way (the map, the desk, the manual, Perfect Testing).
    const room = !['manual', 'station', 'desk'].includes(page) && !(page === 'ticket' && document.querySelector('#main .bench'));
    if (room && !said.has(words)) said.set(words, Date.now() + SPEAKS);
    const left = room ? said.get(words) - Date.now() : 0;
    clearTimeout(hush);
    const bubble = !open && left > 0 && el('button', { type: 'button', className: 'buddy-bubble', textContent: words, onclick: () => { open = true; draw(); } });
    const panel = open && el('aside', { className: 'buddy-panel', 'aria-label': 'Perfect AI' },
      el('div', { className: 'buddy-head' }, orb(), el('div', {}, el('strong', { className: 'gaudy', textContent: 'Perfect AI' }), text('span', '', 'never early, always here')),
        el('button', { type: 'button', textContent: '×', 'aria-label': 'Close', onclick: () => { open = false; draw(); } })),
      text('p', 'buddy-line', words), body);
    const next = el('div', { className: `buddy${open ? ' open' : ''}` }, panel, bubble, orbit);
    dock?.remove(); dock = next;
    document.body.append(next);
    // It steps up out of the way of whatever is asking you to answer.
    requestAnimationFrame(lift);
    if (bubble) hush = setTimeout(() => bubble.remove(), left);
  };
  draw();
}

// On a ticket you have decided, it is the one who talks you through it.
export function debrief(evals, state, entry, t, e, reveal) {
  const c = corrections(evals, state).find(x => x.entry.at === entry.at);
  const sealed = c?.sealed || (!c && !reveal);
  const wrong = c?.answered && !sealed;
  return el('section', { className: `debrief${wrong ? ' wrong' : ''}`, 'aria-label': 'Perfect AI' },
    el('div', { className: 'buddy-head' }, orb(), el('div', {}, el('strong', { className: 'gaudy', textContent: 'Perfect AI' }),
      text('span', '', sealed ? 'sealed until you fix it' : wrong ? 'thought for 0.0s, after the fact' : 'almost useful'))),
    text('p', 'debrief-open', sealed ? 'I know exactly what went wrong. I will tell you once you no longer need to hear it.' : c ? c.opener : PRAISE[t.id % PRAISE.length]),
    wrong && c.lines.length > 0 && el('pre', { className: 'ai-code' }, c.lines.map(l => el('div', {}, text('span', 'no', l.n), el('code', { textContent: l.source.trim() })))),
    wrong && text('p', 'ai-verdict', rightCall(t, e, entry.incident)),
    !sealed && reveal && rich('p', '', e.takeaway),
    !sealed && reveal && el('details', {}, el('summary', { textContent: 'Line by line' }),
      e.notes.map(n => el('p', {}, el('strong', { textContent: `Line ${n.lines.join(' and ')}, ${n.snippet === e.better ? 'sound version' : 'faulty version'}: ` }), n.text))),
    wrong && el('a', { className: 'buddy-go', href: `#/ai/${entry.at}`, textContent: 'Walk me through it →' }));
}
