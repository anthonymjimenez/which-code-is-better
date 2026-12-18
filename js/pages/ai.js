// The Perfect AI page: your mistakes, kept as one long conversation with a very smug assistant.
import { el, text } from '../ui.js';
import { rich } from '../rich.js';
import { storyState } from '../story.js';
import { corrections, reply } from '../perfect.js';
import { answerText, begun } from './shared.js';
import { shown } from '../teach.js';
import { meet } from './intro.js';

const asked = [];       // what you typed this visit; kept in memory only
let landed = false, typed = 0;      // land on the newest correction once, and only animate it once
export const leaveAI = () => { landed = false; };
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

function turn(c, latest, lessons, rerender) {
  const fresh = latest && c.entry.at !== typed;
  if (fresh) typed = c.entry.at;
  const { entry, ticket: t, teach: x } = c;
  const prompt = `${entry.incident ? 'Incident: ' : ''}${t.title}. I said: “${answerText(t, entry.incident, entry.choice)}”`;
  return el('div', { className: `ai-turn${fresh ? ' fresh' : ''}`, id: `fix-${entry.at}` }, mine(prompt), theirs(
    text('div', 'ai-thought', 'Thought for 0.0s, after the fact'),
    text('p', 'ai-open', c.opener),
    x && [
      x.picked && text('p', '', x.picked),
      pointed(c),
      c.lines.length > 0 && heading('The line that did it'), faulty(c),
      heading('Replay it'), replay(x),
      heading('What actually happened'), el('ol', { className: 'steps' }, x.steps.map(s => el('li', { textContent: s }))),
      heading(x.fix.title), codeBlock(x.fix.lines),
    ],
    el('p', { className: 'ai-verdict', textContent: c.verdict }),
    x && rich('p', '', c.eval.takeaway),
    x && el('p', { className: 'ai-ask' }, el('strong', { textContent: 'Ask yourself next time: ' }), x.habit.ask),
    c.notes.map(n => text('p', '', n)),
    x && quickCheck(c, rerender),
    chapterLink(c, lessons),
    text('p', 'ai-closer', c.closer)));
}

export function perfectAI({ evals, lessons, store, rerender }) {
  const state = storyState(evals, store.storyAttempts());
  if (!state.started && !begun()) { location.replace('#/'); return el('div'); }
  const list = corrections(evals, state);
  const last = list.findLast(c => c.answered);

  if (!landed) {
    landed = true;
    if (list.length > 1) requestAnimationFrame(() => document.getElementById(`fix-${list.at(-1).entry.at}`)?.scrollIntoView({ block: 'start' }));
  }

  const send = question => {
    if (!question.trim()) return;
    asked.push({ question: question.trim(), answer: reply(question, last, asked.length) });
    rerender();
    requestAnimationFrame(() => { document.getElementById('ai-end')?.scrollIntoView({ block: 'end' }); document.getElementById('ai-input')?.focus({ preventScroll: true }); });
  };
  const input = el('input', { id: 'ai-input', type: 'text', maxLength: 140, placeholder: 'Ask about the past', 'aria-label': 'Message Perfect AI', autocomplete: 'off' });

  return el('div', { className: 'ai' },
    el('aside', { className: 'ai-side' },
      el('div', { className: 'ai-hero' }, orb('large'), el('strong', { className: 'gaudy', textContent: 'Perfect AI' }), text('span', '', 'powered by Hindsight™'),
        text('span', 'ai-award', '🏆 #1 AI on Mars*'), text('small', '', '*also last')),
      el('dl', { className: 'ai-stats' },
        el('div', {}, text('dt', '', 'Mistakes corrected'), text('dd', '', list.length)),
        el('div', {}, text('dt', '', 'Mistakes prevented'), text('dd', '', 0))),
      list.length > 0 && text('h2', '', 'History'),
      el('ul', {}, [...list].reverse().map(c => el('li', {}, el('button', { type: 'button', textContent: c.ticket.title,
        onclick: () => document.getElementById(`fix-${c.entry.at}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }) })))),
      text('p', 'ai-seat', 'Licensed to the acting senior reviewer. One seat. Nobody else can see this, which you may come to appreciate.'),
      el('button', { type: 'button', className: 'ai-again', textContent: 'Introduce yourself again', onclick: () => meet({ again: true }) })),
    el('section', { className: 'ai-chat', 'aria-label': 'Conversation with Perfect AI' },
      el('div', { className: 'ai-head' }, el('h1', { className: 'gaudy', textContent: 'Perfect AI' }), text('span', 'ai-model', '✨ Hindsight 1.0 ULTRA PRO MAX · never early')),
      el('div', { className: 'ai-feed' },
        theirs(text('p', '', list.length ? 'Welcome back, reviewer. I have kept every one of these. For your growth.'
          : 'Hello, reviewer. You have not made a mistake yet, so I have nothing to say. I assume this is temporary.')),
        list.map((c, i) => turn(c, i === list.length - 1, lessons, rerender)),
        asked.map(a => el('div', { className: 'ai-turn' }, mine(a.question), theirs(rich('p', '', a.answer)))),
        el('div', { id: 'ai-end' })),
      el('div', { className: 'ai-compose' },
        el('div', { className: 'ai-chips' }, ['Explain that again', 'Could you warn me next time?', 'Are you ever wrong?'].map(q => el('button', { type: 'button', textContent: q, onclick: () => send(q) }))),
        el('form', { onsubmit: e => { e.preventDefault(); send(input.value); } }, input, el('button', { type: 'submit', textContent: '↑', 'aria-label': 'Send' })),
        text('small', '', 'Perfect AI is never wrong about the past. It is a scripted part of the game, not a live model.'))));
}

// The pop-up that follows a mistake: what you did, the lines that were wrong and why, at once.
// `onClose` also runs when you follow a link out of it.
export function popup(c, lessons, onClose) {
  const { entry, ticket: t, teach: x } = c;
  return el('aside', { className: 'ai-pop', role: 'status' },
    el('div', { className: 'ai-pop-head' }, orb(), el('div', {}, el('strong', { textContent: 'Perfect AI' }), text('span', '', 'powered by Hindsight')),
      el('button', { type: 'button', textContent: '×', 'aria-label': 'Dismiss', onclick: () => onClose() })),
    text('p', 'ai-open', c.opener),
    text('p', 'ai-did', `${t.title}. You said: “${answerText(t, entry.incident, entry.choice)}”`),
    x?.picked && text('p', '', x.picked),
    x && faulty(c),
    x && replay(x),
    text('p', 'ai-verdict', c.verdict),
    x ? el('details', { className: 'walk' }, el('summary', { textContent: 'Walk me through it' }),
      el('ol', { className: 'steps' }, x.steps.map(s => el('li', { textContent: s }))), pointed(c),
      el('p', { className: 'ai-ask' }, el('strong', { textContent: 'Ask yourself next time: ' }), x.habit.ask))
      : c.notes.map(n => text('p', '', n)),
    chapterLink(c, lessons, () => onClose()),
    el('a', { href: '#/ai', textContent: 'Full lesson, with a quick check →', onclick: () => onClose() }));
}
