import { el, text } from '../ui.js';
import { ACTS, TICKETS } from '../story-data.js';
import { storyState } from '../story.js';
import { habits } from '../path.js';
import { chip } from './shared.js';

export function stationLog({ evals, mistakes, store, summary }) {
  const state = storyState(evals, store.storyAttempts());
  const evalOf = new Map(evals.map(e => [e.id, e]));
  const tags = new Map();
  for (const id of state.slipped) { const tag = evalOf.get(TICKETS.find(t => t.id === id).eval).mistake; tags.set(tag, (tags.get(tag) ?? 0) + 1); }
  for (const h of habits(evals, summary)) tags.set(h.key, (tags.get(h.key) ?? 0) + h.missed);
  const slips = [...tags].sort((a, b) => b[1] - a[1]).slice(0, 3);
  const right = state.log.filter(l => l.quality !== 'wrong').length;
  const wrong = state.log.filter(l => l.quality === 'wrong').length;
  const stat = (n, label) => el('div', { className: 'panel stat' }, text('div', 'big', n), text('div', 'muted', label));

  return el('div', { className: 'stack' },
    text('h1', '', 'Station log'),
    text('p', 'muted', 'Each system you are cleared for brings harder code and more at stake.'),
    el('ol', { className: 'acts' }, ACTS.map(([name, what, skill], i) => {
      const here = i === 0 && !state.cleared, cleared = i === 0 && state.cleared;
      return el('li', { className: cleared ? 'done' : here ? 'here' : 'later' },
        text('span', 'num', i + 1), text('strong', '', name), text('span', 'muted', what), chip(skill),
        text('span', 'label', cleared ? 'Cleared' : here ? 'You are here' : 'Being written'));
    })),
    el('div', { className: 'grid' }, stat(`${right}`, 'calls you got right'), stat(`${wrong}`, 'calls that went wrong'), stat(`${state.trust}`, 'crew trust')),
    slips.length > 0 && el('section', { className: 'panel stack tight' }, text('h2', '', 'Where you slip'),
      el('ul', { className: 'plain' }, slips.map(([tag]) => el('li', { textContent: mistakes[tag] ?? tag })))),
    state.log.length > 0 && el('section', { className: 'panel stack tight' }, text('h2', '', 'What happened'),
      el('ul', { className: 'plain' }, state.log.slice(-8).reverse().map(l => el('li', { className: 'row between' },
        el('span', { textContent: `${l.incident ? 'Incident: ' : ''}${l.ticket.title}` }),
        text('span', `mono ${l.quality === 'wrong' ? 'bad' : 'good'}`, l.collapsed ? 'station down' : `${l.after >= l.before ? '+' : '−'}${Math.abs(l.after - l.before)}`))))),
    el('div', { className: 'row' }, el('a', { className: 'button', href: '#/review', textContent: 'Drill results' }),
      el('a', { className: 'button', href: '#/progress', textContent: 'Full record and your data' }), el('a', { href: '#/about', textContent: 'About' })));
}
