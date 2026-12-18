// Perfect Testing: before deciding, run the code on an input you choose. Each run costs a token and a
// ticket comes with two, so picking the input that would break it is the skill. Kept in this browser.
import { el, text } from './ui.js';
import { run } from './act1.js';
import { CODE } from './acts.js';
import { PEOPLE } from './story-data.js';
import { AREAS } from './explore-data.js';
import { ROOMS } from './pages/map.js';
import { orb } from './pages/ai.js';

export const RUNS = 2;
const KEY = 'wcib.bench';
const memory = {};       // used when storage is blocked
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return memory; } };
const save = all => { try { localStorage.setItem(KEY, JSON.stringify(all)); } catch {} };

// Saved tokens come from errands. Every run past a ticket's own two has used one up.
export const spareCells = state => Math.max(0, state.cells - Object.values(load()).reduce((sum, runs) => sum + Math.max(0, runs.length - RUNS), 0));

// `versions` is [[name, source]]. `key` separates a ticket from its incident and from a replayed shift.
export function bench(ticket, key, versions, state, rerender) {
  const runs = CODE[ticket.id]?.runs;
  if (!runs) return false;
  const used = load()[key] ?? [];
  const left = Math.max(0, RUNS - used.length);
  const spare = spareCells(state);
  const errand = state.errands[0];
  const use = i => {
    const all = load();
    all[key] = memory[key] = [...used, i];
    save(all);
    rerender();
  };
  const tokens = left + spare;
  return el('section', { className: 'bench', 'aria-label': 'Perfect Testing, by Perfect AI' },
    el('div', { className: 'bench-head' }, orb(), el('div', {}, el('strong', { className: 'gaudy', textContent: 'Perfect Testing' }), text('span', '', 'by Perfect AI')),
      el('span', { className: 'tokens', role: 'status', 'aria-label': `${tokens} token${tokens === 1 ? '' : 's'}` },
        Array.from({ length: RUNS }, (_, i) => el('i', { className: i < left ? 'full' : '', 'aria-hidden': 'true' })), spare > 0 && text('b', '', `+${spare}`), text('small', '', 'tokens'))),
    text('p', 'bench-line', 'I will not guess what happens. Name an input and I will run it, for one token.'),
    el('div', { className: 'bench-inputs' }, runs.map(([label], i) =>
      el('button', { type: 'button', id: `run-${i}`, textContent: label, disabled: used.includes(i) || tokens < 1, onclick: () => use(i) }))),
    // Running dry is when the rest of the station can help you.
    left < 1 && (spare > 0 ? el('p', { className: 'bench-power', textContent: `This ticket’s tokens are spent. You have ${spare} saved up.` })
      : errand && el('a', { className: 'bench-power', href: `#/station/${AREAS[errand.area].slug}`,
        textContent: `Out of tokens. ${PEOPLE[errand.who][0]} needs something from ${ROOMS[errand.area].name}, and pays one →` })),
    el('div', { className: 'bench-out', 'aria-live': 'polite' }, used.length ? [...used].reverse().map(i => {
      const [label, script] = runs[i];
      return el('div', { className: 'result' }, el('pre', {}, el('code', { textContent: script })),
        versions.map(([name, source]) => el('div', {}, text('span', '', name), el('code', { textContent: run(source, script) }))));
    }) : text('p', 'muted', 'Which input would break it? Spend a token and see.')));
}
