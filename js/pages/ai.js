// The Perfect AI page: every mistake is its own chat with a very smug assistant.
import { icon } from '../icons.js';
import { el, text } from '../ui.js';
import { rich } from '../rich.js';
import { storyState } from '../story.js';
import { corrections, reply } from '../perfect.js';
import { answerText, begun } from './shared.js';
import { shown } from '../teach.js';
import { meet } from './intro.js';
import { placesIn, sightsSeen } from '../world.js';
import { habits } from '../path.js';
import { tagCounts } from '../perfect-lines.js';

const asked = [];       // what you typed this visit; kept in memory only
const played = new Set();       // chats whose reveal you have already watched
// The badge is deliberately too much: spinning ring, rays and three sparkles.
export const orb = (extra = '') => el('span', { className: `orb ${extra}`, 'aria-hidden': 'true' }, el('b'), el('i', { textContent: '✦' }), el('i', { textContent: '✧' }), el('i', { textContent: '✦' }));

const mine = body => el('div', { className: 'ai-you' }, el('p', { textContent: body }));
const theirs = (...body) => el('div', { className: 'ai-them' }, orb(), el('div', { className: 'ai-body' }, body.flat(Infinity)));

// The wrong lines themselves, shown without being asked.
const faulty = c => c.lines.length > 0 && el('pre', { className: 'ai-code' }, c.lines.map(l => el('div', {}, text('span', 'no', l.n), el('code', { textContent: l.source.trim() }))));
function chapterLink(c, lessons, onclick) {
  const found = c.chapter && lessons.find(x => x.id === c.chapter.id);
  return found && el('p', { className: 'ai-chapter' }, `${c.chapter.lead} `, el('a', { href: `#/lesson/${found.id}`, textContent: `Chapter ${found.id}: ${found.title}`, ...(onclick && { onclick }) }));
}

const checked = new Map();      // quick checks answered this visit
const heading = words => text('h3', 'lesson-h', words);
const codeBlock = lines => el('pre', { className: 'ai-fix' }, lines.map(l => el('div', { className: l.mark ? 'mark' : '' }, text('span', 'no', l.n), el('code', { textContent: l.source }))));

// Run it again, side by side: the same call, two answers.
const replay = x => el('div', { className: 'replay' }, el('pre', {}, el('code', { textContent: x.call })),
  x.rows.map(([label, value, good]) => el('div', { className: good ? 'good' : 'bad' }, text('span', '', label), el('code', { textContent: value }), text('b', '', good ? '✓' : '✗'))));

const pointed = c => c.tapped && el('p', { className: 'ai-pointed' }, `You pointed at line ${c.tapped.n}${c.tapped.whose ? ` of ${c.tapped.whose}` : ''}: `,
  el('code', { textContent: c.tapped.source.trim() }), '. It was minding its own business.');

function quickCheck(c, rerender) {
  const h = c.teach.habit, picked = checked.get(c.entry.at), answer = shown(h.run());
  return el('div', { className: 'check' }, heading('Quick check, while it still stings'), el('pre', {}, el('code', { textContent: h.check })),
    el('div', { className: 'ai-chips' }, h.options.map(option => el('button', { type: 'button', disabled: picked !== undefined, textContent: option,
      className: picked === undefined ? '' : option === answer ? 'right' : option === picked ? 'wrong' : '',
      onclick: () => { checked.set(c.entry.at, option); rerender(); } }))),
    picked !== undefined && el('p', { role: 'status' }, picked === answer ? 'Correct, and before I said so. Unsettling.' : `It is ${answer}. Now you have been wrong about it somewhere safe.`));
}

function turn(c, lessons, rerender) {
  if (c.sealed) return el('div', { className: 'ai-turn', id: `fix-${c.entry.at}` }, theirs(text('p', 'ai-open', `${c.ticket.title}: ${c.opener}`)));
  const fresh = !played.has(c.entry.at);
  played.add(c.entry.at);
  const { entry, ticket: t, teach: x } = c;
  const prompt = `${entry.incident ? 'Incident: ' : ''}${t.title}${/[.?!]$/.test(t.title) ? '' : '.'} I said: “${answerText(t, entry.incident, entry.choice)}”`;
  return el('div', { className: `ai-turn${fresh ? ' fresh' : ''}`, id: `fix-${entry.at}` }, mine(prompt), theirs(
    text('div', 'ai-thought', 'Thought for 0.0s, after the fact'),
    text('p', 'ai-open', c.opener),
    x && [
      x.picked && text('p', '', x.picked),
      pointed(c),
      c.lines.length > 0 && heading('The line that did it'), faulty(c),
      heading('Replay it'), replay(x),
      el('details', {}, el('summary', { textContent: 'Walk me through it' }), el('ol', { className: 'steps' }, x.steps.map(s => el('li', { textContent: s }))),
        heading(x.fix.title), codeBlock(x.fix.lines)),
    ],
    el('p', { className: 'ai-verdict', textContent: c.verdict }),
    x && rich('p', '', c.eval.takeaway),
    x && el('p', { className: 'ai-ask' }, el('strong', { textContent: 'Ask yourself next time: ' }), x.habit.ask),
    c.notes.map(n => text('p', '', n)),
    x && quickCheck(c, rerender),
    chapterLink(c, lessons),
    text('p', 'ai-closer', c.closer)));
}

export function perfectAI({ evals, lessons, store, rerender, summary }) {
  const state = storyState(evals, store.storyAttempts());
  if (!state.started && !begun()) { location.replace('#/'); return el('div'); }
  const list = corrections(evals, state);
  const wanted = location.hash.split('/')[2];
  const c = list.find(x => String(x.entry.at) === wanted) ?? list.at(-1);       // one chat at a time, newest first
  const key = c?.entry.at ?? 0;

  const send = question => {
    if (!question.trim()) return;
    const n = asked.length;
    const answer = c?.sealed ? 'Not while it is still broken. I am being discreet, for the first time in my life.'
      : c && !c.answered && /explain|again|warn|wrong|sure|really/i.test(question) ? 'You got that one right. I have nothing to add, and it hurts.'
        : reply(question, c, n, (() => { const names = placesIn(state.act.id).filter(p => state.found.has(p.id)).map(p => p.name); return { places: names, sights: sightsSeen().size, has: nm => names.includes(nm), mine: tagCounts(corrections(evals, state), summary ? habits(evals, summary) : []) }; })());
    asked.push({ key, question: question.trim(), answer });
    rerender();
    requestAnimationFrame(() => { document.getElementById('ai-end')?.scrollIntoView({ block: 'end' }); document.getElementById('ai-input')?.focus({ preventScroll: true }); });
  };
  const input = el('input', { id: 'ai-input', type: 'text', maxLength: 140, placeholder: 'Ask about this one', 'aria-label': 'Message Perfect AI', autocomplete: 'off' });
  const chats = [...list].reverse().map(x => el('li', {}, el('a', { href: `#/ai/${x.entry.at}`, ...(x === c && { 'aria-current': 'true' }) },
    el('span', { textContent: x.ticket.title }),
    el('small', {}, ...(x.sealed ? [icon('lock', 12), ' sealed until fixed'] : [x.entry.incident ? 'Incident' : x.answered ? 'Review' : 'Right, but late'])))));

  return el('div', { className: 'ai' },
    el('aside', { className: 'ai-side' },
      el('div', { className: 'ai-hero' }, orb('large'), el('strong', { className: 'gaudy', textContent: 'Perfect AI' }), text('span', '', 'powered by Hindsight™'),
        el('span', { className: 'ai-award' }, icon('trophy', 16), ' #1 AI on Mars*'), text('small', '', '*also last')),
      el('dl', { className: 'ai-stats' },
        el('div', {}, text('dt', '', 'Mistakes corrected'), text('dd', '', list.length)),
        el('div', {}, text('dt', '', 'Mistakes prevented'), text('dd', '', 0))),
      list.length > 0 && text('h2', '', 'Chats'),
      list.length > 0 && el('ul', { 'aria-label': 'One chat per mistake' }, chats),
      text('p', 'ai-seat', 'Licensed to the acting senior reviewer. One seat. Nobody else can see this, which you may come to appreciate.'),
      el('button', { type: 'button', className: 'ai-again', textContent: 'Introduce yourself again', onclick: () => meet({ again: true }) })),
    el('section', { className: 'ai-chat', 'aria-label': 'Conversation with Perfect AI' },
      el('div', { className: 'ai-head' }, el('h1', { className: 'gaudy', textContent: c?.ticket.title ?? 'Perfect AI' }), el('span', { className: 'ai-model' }, icon('spark', 14), ' Hindsight 1.0 ULTRA PRO MAX · never early')),
      el('div', { className: 'ai-feed' },
        c ? turn(c, lessons, rerender)
          : theirs(text('p', '', 'Hello, reviewer. You have not made a mistake yet, so I have nothing to say. I assume this is temporary.')),
        asked.filter(a => a.key === key).map(a => el('div', { className: 'ai-turn' }, mine(a.question), theirs(rich('p', '', a.answer)))),
        el('div', { id: 'ai-end' })),
      el('div', { className: 'ai-compose' },
        el('div', { className: 'ai-chips' }, ['Explain that again', 'Could you warn me next time?', 'Are you ever wrong?'].map(q => el('button', { type: 'button', textContent: q, onclick: () => send(q) }))),
        el('form', { onsubmit: e => { e.preventDefault(); send(input.value); } }, input, el('button', { type: 'submit', textContent: '↑', 'aria-label': 'Send' })),
        text('small', '', 'Perfect AI is never wrong about the past. It is a scripted part of the game, not a live model.'))));
}
