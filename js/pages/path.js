import { el, text, button } from '../ui.js';
import { PLACEMENT_LENGTH, WINDOW, PROMOTE, placement, latestRun, position, habits, planSession } from '../path.js';
import { startSession } from '../round.js';
import { question } from './round.js';

const SKIP = 'wcib.skipPlacement';
const RETAKE = 'wcib.run';
const read = (storage, key) => { try { return window[storage].getItem(key); } catch { return null; } };
const write = (storage, key, value) => { try { window[storage].setItem(key, value); } catch {} };
let pending = {};                       // the snippet chosen, before a line is tapped

const link = (label, href, className = 'button primary') => el('a', { className, href, textContent: label });

export function start({ store }) {
  const skip = link('Skip and start at level 1', '#/today', '');
  skip.onclick = () => write('localStorage', SKIP, '1');
  const run = latestRun(store.attempts());
  return el('div', { className: 'center stack' },
    text('h1', '', 'Find out where to start'),
    text('p', 'dim', `Answer ${PLACEMENT_LENGTH} questions, about 5 minutes. They get harder when you are right and easier when you are not. You get a starting level and a path built around what you missed.`),
    text('p', 'muted', 'No score to pass. If you do not know, say so. It places you better than a lucky guess.'),
    el('div', { className: 'row' }, link(run ? 'Continue the quiz' : 'Find my level', '#/placement'), skip));
}

function currentRun(attempts) {
  return Math.max(latestRun(attempts), Number(read('sessionStorage', RETAKE)) || 1);
}

export function placementPage({ evals, store, rerender }) {
  const attempts = store.attempts();
  const state = placement(evals, attempts, currentRun(attempts));
  if (state.done) { location.replace('#/result'); return el('div'); }
  const e = state.next;
  const meter = el('div', { className: 'bar', 'aria-hidden': 'true' }, el('span', { style: `width:${(100 * state.answered) / PLACEMENT_LENGTH}%` }));
  return el('div', { className: 'stack' }, meter, question({
    e, swap: (e.id + state.run) % 2 === 1, pending: pending[e.id], reveal: false,
    label: `Placement · question ${state.answered + 1} of ${PLACEMENT_LENGTH} · no feedback until the end`,
    choose: side => { pending = { [e.id]: side }; rerender(); },
    answer: (pick, line) => {
      pending = {};
      store.record(e.id, pick, pick === e.better, { line, kind: `p${state.run}` });
      scrollTo(0, 0);
    },
  }));
}

export function result({ evals, mistakes, store, summary }) {
  const attempts = store.attempts();
  const { placed } = position(evals, attempts);
  if (!placed) { location.replace('#/start'); return el('div'); }
  const byId = new Map(evals.map(e => [e.id, e]));
  const counts = new Map();
  for (const a of placed.missed) {
    const tag = byId.get(a.evalId)?.mistake;
    if (tag) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  const top = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 2);
  const name = evals.find(e => e.level === placed.level).levelName;
  const retake = button('Retake the quiz', () => {
    write('sessionStorage', RETAKE, latestRun(attempts) + 1);
    location.hash = '#/placement';
  });
  return el('div', { className: 'center stack' },
    text('h1', '', `Start at level ${placed.level}`),
    text('p', 'dim', `${name}. You got ${PLACEMENT_LENGTH - placed.missed.length} of ${PLACEMENT_LENGTH} right, line included.`),
    top.length > 0 && el('div', { className: 'panel stack' }, text('h2', '', 'Your first habits to work on'),
      el('ul', { className: 'plain' }, top.map(([tag, n]) => el('li', {}, el('strong', { textContent: mistakes[tag] ?? tag }), text('p', 'muted', `Missed ${n} in the quiz`))))),
    text('p', 'muted', 'Twelve questions give a starting point, not a verdict. Your path adjusts as you answer.'),
    el('div', { className: 'row' }, link('See my path', '#/today'), retake));
}

export function today({ evals, mistakes, store, summary }) {
  const attempts = store.attempts();
  if (!attempts.length && !read('localStorage', SKIP)) return start({ store });
  const here = position(evals, attempts);
  const plan = planSession(evals, summary, here.level);
  const names = new Map(evals.map(e => [e.level, e.levelName]));
  const mix = (n, title, detail) => n > 0 && el('li', { className: 'row' }, text('span', 'mono', n), el('div', {}, el('strong', { textContent: title }), text('p', 'muted', detail)));

  const step = level => {
    const state = level < here.level ? 'done' : level === here.level ? 'here' : '';
    const meter = state === 'here' && el('div', { className: 'stack' },
      el('div', { className: 'meter', role: 'img', 'aria-label': `${here.solid} solid answers of your last ${here.answered}` },
        Array.from({ length: WINDOW }, (_, i) => el('span', { className: i < here.solid ? 'on' : '' }))),
      text('p', 'muted', `${here.answered ? `${here.solid} of your last ${here.answered} new questions right at this level.` : 'No new questions answered at this level yet.'} ${
        level < 6 ? `${PROMOTE} of ${WINDOW} moves you up.` : 'This is the top level.'}`));
    return el('li', { className: state }, text('span', 'step', level), el('div', { className: 'stack', style: 'flex:1' },
      el('div', { className: 'row between' }, el('strong', { textContent: names.get(level) }),
        text('span', 'label', state === 'done' ? 'Below you' : state === 'here' ? 'You are here' : 'Ahead')), meter));
  };

  const session = el('section', { className: 'panel accent-top side stack' },
    text('h2', '', plan.ids.length ? `Your session: ${plan.ids.length} questions` : 'Nothing left for today'),
    el('ul', { className: 'plain' },
      mix(plan.core.length, `Level ${here.level}`, names.get(here.level)),
      mix(plan.focus.length, 'A habit to fix', mistakes[plan.habit] ?? ''),
      mix(plan.review.length, 'Due for review', 'Questions you have missed before')),
    plan.ids.length > 0 && button('Start today’s session', () => startSession(plan.ids), 'primary'),
    link('Practise something specific instead', '#/choose', ''),
    !here.placed && link(latestRun(attempts) ? 'Finish the placement quiz' : 'Take the placement quiz', '#/placement', ''));

  return el('div', { className: 'stack' }, text('h1', '', 'Today'),
    el('div', { className: 'cols' }, session,
      el('section', { className: 'wide stack' }, text('h2', '', 'Your path'), el('ol', { className: 'path' }, [1, 2, 3, 4, 5, 6].map(step)))));
}
