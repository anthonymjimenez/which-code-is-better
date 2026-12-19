// Perfect Testing: before deciding, run the code on an input you choose. Each run costs a token and a
// ticket comes with two, so picking the input that would break it is the skill. Kept in this browser.
import { el, text } from './ui.js';
import { run } from './act1.js';
import { CODE, SHIFTS } from './acts.js';
import { PEOPLE } from './story-data.js';
import { AREAS } from './explore-data.js';
import { ROOMS } from './pages/map.js';
import { orb } from './pages/ai.js';

export const RUNS = 2;
// Storm shifts are short on everything: one token a ticket. The key ends in .shift.restores.
export const allowance = key => (SHIFTS[Number(String(key).split('.')[1])]?.storm ? 1 : RUNS);
const KEY = 'wcib.bench';
let justRan = null;      // the run that was just made, so only it animates
const memory = {};       // used when storage is blocked
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return memory; } };
const save = all => { try { localStorage.setItem(KEY, JSON.stringify(all)); } catch {} };

// Saved tokens come from errands. Every run past a ticket's own two has used one up.
export const spareCells = state => Math.max(0, state.cells - Object.entries(load()).reduce((sum, [key, runs]) => sum + Math.max(0, runs.length - allowance(key)), 0));

// Asking Perfect AI for an old story costs the same token as a test run. It is stored as 'ai' in the same list.
export const askedAI = key => (load()[key] ?? []).includes('ai');
export const tokensLeft = (key, state) => Math.max(0, allowance(key) - (load()[key] ?? []).length) + spareCells(state);
export function askAI(key) {
  const all = load();
  all[key] = memory[key] = [...(all[key] ?? []), 'ai'];
  save(all);
}

// `versions` is [[name, source]]. `key` separates a ticket from its incident and from a replayed shift.
export function bench(ticket, key, versions, state, rerender) {
  const runs = CODE[ticket.id]?.runs;
  if (!runs) return false;
  const used = load()[key] ?? [];
  const cap = allowance(key);
  const left = Math.max(0, cap - used.length);
  const spare = spareCells(state);
  const errand = state.errands[0];
  const use = i => {
    const all = load();
    all[key] = memory[key] = [...used, i];
    save(all);
    justRan = `${key}:${i}`;
    rerender();
  };
  const tokens = left + spare;
  // One table is the whole tool: every input is a row, every version of the code is a column, and what the code
  // did fills in as you run. Disagreement and crashes show up on their own, so you read evidence, not instructions.
  const odd = out => /error|NaN|undefined|Infinity/i.test(out);
  const rows = runs.map(([label, script], i) => {
    const done = used.includes(i), fresh = justRan === `${key}:${i}`;
    const outs = done ? versions.map(([, source]) => run(source, script)) : [];
    const differ = outs.length > 1 && new Set(outs).size > 1;
    return el('div', { className: `trow${done ? ' ran' : ''}${differ ? ' differ' : ''}${fresh ? ' fresh' : ''}` },
      el('div', { className: 'tin' }, text('b', '', label), el('code', { textContent: script })),
      ...versions.map((_, v) => el('div', { className: `tout${done && odd(outs[v]) ? ' odd' : ''}` }, done ? el('code', { textContent: outs[v] }) : text('span', 'tdash', '·  ·  ·'))),
      el('div', { className: 'tact' }, done ? text('span', 'tdone', differ ? '≠' : '✓')
        : el('button', { type: 'button', id: `run-${i}`, disabled: tokens < 1, onclick: () => use(i) }, text('i', 'coin'), 'Run')));
  });
  return el('section', { className: 'bench', 'aria-label': 'Perfect Testing, by Perfect AI' },
    el('div', { className: 'bench-head' }, orb(), el('div', {}, el('strong', { className: 'gaudy', textContent: 'Perfect Testing' }), text('span', '', 'by Perfect AI')),
      el('span', { className: 'tokens', role: 'status', 'aria-label': `${tokens} token${tokens === 1 ? '' : 's'}` },
        Array.from({ length: cap }, (_, i) => el('i', { className: i < left ? 'full' : '', 'aria-hidden': 'true' })), spare > 0 && text('b', '', `+${spare}`), text('small', '', 'tokens'))),
    el('p', { className: 'tmust' }, text('b', '', 'Must'), CODE[ticket.id].goal),
    el('div', { className: 'ttable', style: `--cols:${versions.length}` },
      el('div', { className: 'thead' }, text('span', '', 'Input'), ...versions.map(([name]) => text('span', '', versions.length > 1 ? name : 'Output')), text('span', '', '')),
      rows),
    // Running dry is when the rest of the station can help you.
    left < 1 && (spare > 0 ? el('p', { className: 'bench-power', textContent: `This ticket’s tokens are spent. You have ${spare} saved up.` })
      : errand && el('a', { className: 'bench-power', href: `#/station/${AREAS[errand.area].slug}`,
        textContent: `Out of tokens. ${PEOPLE[errand.who][0]} needs something from ${ROOMS[errand.area].name}, and pays one →` })));
}
