// The test bench: before deciding, run the code on an input you choose. There is power for two runs,
// so picking the input that would break it is the skill. Which runs were used is kept in this browser.
import { el, text } from './ui.js';
import { run } from './act1.js';
import { CODE } from './acts.js';
import { PEOPLE } from './story-data.js';
import { AREAS } from './explore-data.js';
import { ROOMS } from './pages/map.js';

export const RUNS = 2;
const KEY = 'wcib.bench';
const memory = {};       // used when storage is blocked
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return memory; } };
const save = all => { try { localStorage.setItem(KEY, JSON.stringify(all)); } catch {} };

// Spare cells come from errands. Every run past a ticket's own two has used one up.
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
  return el('section', { className: 'bench', 'aria-label': 'Test bench' },
    el('div', { className: 'bench-head' }, el('strong', { textContent: '🧪 Test bench' }),
      el('span', { className: 'cells', role: 'img', 'aria-label': `${left} runs left` }, Array.from({ length: RUNS }, (_, i) => el('i', { className: i < left ? 'full' : '' })))),
    el('div', { className: 'bench-inputs' }, runs.map(([label], i) =>
      el('button', { type: 'button', id: `run-${i}`, textContent: label, disabled: used.includes(i) || (left < 1 && spare < 1), onclick: () => use(i) }))),
    // Running dry is when the rest of the station can help you.
    left < 1 && (spare > 0 ? el('p', { className: 'bench-power', textContent: `⚡ ${spare} spare cell${spare === 1 ? '' : 's'}. One more run costs one.` })
      : errand && el('a', { className: 'bench-power', href: `#/station/${AREAS[errand.area].slug}`,
        textContent: `Out of power. ${PEOPLE[errand.who][0]} needs something from ${ROOMS[errand.area].name}, and pays in a spare cell →` })),
    el('div', { className: 'bench-out', 'aria-live': 'polite' }, used.length ? [...used].reverse().map(i => {
      const [label, script] = runs[i];
      return el('div', { className: 'result' }, el('pre', {}, el('code', { textContent: script })),
        versions.map(([name, source]) => el('div', {}, text('span', '', name), el('code', { textContent: run(source, script) }))));
    }) : text('p', 'muted', 'Choose an input. Which one would break it?')));
}
