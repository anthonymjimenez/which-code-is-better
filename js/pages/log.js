import { el, text } from '../ui.js';
import { ACTS, SHIFTS, TICKETS, SECTIONS, storyEvals } from '../acts.js';
import { SECTION_SLIP, slipsIn } from '../buddy-data.js';
import { storyState } from '../story.js';
import { habits } from '../path.js';
import { chip } from './shared.js';

export function stationLog({ evals, mistakes, store, summary }) {
  const state = storyState(evals, store.storyAttempts());
  const evalOf = new Map(storyEvals(evals).map(e => [e.id, e]));
  const tags = new Map();
  for (const id of state.slipped) { const tag = evalOf.get(TICKETS.find(t => t.id === id).eval).mistake; tags.set(tag, (tags.get(tag) ?? 0) + 1); }
  for (const sec of SECTIONS) { const n = slipsIn(state.manual.get(sec.id), sec), tag = SECTION_SLIP[sec.id]; if (n && tag) tags.set(tag, (tags.get(tag) ?? 0) + n); }
  for (const h of habits(evals, summary)) tags.set(h.key, (tags.get(h.key) ?? 0) + h.missed);
  const slips = [...tags].sort((a, b) => b[1] - a[1]).slice(0, 3);

  return el('div', { className: 'stack' },
    text('h1', '', 'Station log'),
    text('p', 'muted', 'Each system you are cleared for brings harder code and more at stake.'),
    el('ol', { className: 'acts' }, ACTS.map((act, i) => {
      const { name, what, skill } = act;
      const cleared = !!act.shifts && state.shift > SHIFTS.findLastIndex(s => s.act === act);
      const here = !cleared && state.act === act;
      return el('li', { className: cleared ? 'done' : here ? 'here' : 'later' },
        text('span', 'num', i + 1), text('strong', '', name), text('span', 'muted', what), chip(skill),
        text('span', 'label', cleared ? 'Cleared' : here ? 'You are here' : 'Being written'));
    })),
    slips.length > 0 && el('section', { className: 'panel stack tight' }, text('h2', '', 'Where you slip'),
      el('ul', { className: 'plain' }, slips.map(([tag]) => el('li', { textContent: mistakes[tag] ?? tag })))),
    el('div', { className: 'row' }, el('a', { className: 'button primary', href: '#/me', textContent: 'Your record and history' }), el('a', { className: 'button', href: '#/review', textContent: 'Drill results' }),
      el('a', { className: 'button', href: '#/progress', textContent: 'Full record and your data' }), el('a', { href: '#/about', textContent: 'About' })));
}
