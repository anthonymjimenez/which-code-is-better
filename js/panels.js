// The station's controls, where they are: a panel on the wall of each room that runs on code. You walk up to it,
// the code opens right there, and the room answers when you run it. (The fixes are the ones in js/controls.js.)
import { el, text, button } from './ui.js';
import { CONTROLS, controlsIn } from './controls.js';
import { runControl } from './control-run.js';
import { ROOM_SPOTS } from './room-spots.js';
import { helper } from './cheats.js';
import { sfx } from './sfx.js';

export const panelsIn = (area, act) => controlsIn(act).filter(c => c.area === area);
const typed = new Map();
let openIn = null, chosen = null;            // the panel left open, so a redraw keeps it open

// a bit of bare wall: the first place that no prop is already using
export function wall(slug, also = []) {
  const used = [...Object.values(ROOM_SPOTS[slug] ?? {}), ...also];
  const clash = ([x, y]) => used.reduce((n, [sx, sy, sw, sh]) => n + Math.max(0, Math.min(x + 5, sx + sw / 2) - Math.max(x - 5, sx - sw / 2)) * Math.max(0, Math.min(y + 8, sy + sh / 2) - Math.max(y - 8, sy - sh / 2)), 0);
  return [[12, 42], [87, 42], [22, 24], [78, 24], [36, 22], [64, 22], [12, 20], [88, 20], [30, 14]].sort((a, b) => clash(a) - clash(b))[0];
}

function consoleFor(list, state, store, close) {
  const c = list.find(x => x.id === chosen) ?? list.find(x => !state.found.has(x.id)) ?? list[0];
  const box = el('div', { className: 'cb-console', role: 'dialog', 'aria-label': c.name, onclick: e => e.stopPropagation() });
  const draw = current => {
    const ok = state.found.has(current.id);
    const out = el('div', { className: 'pn-out', role: 'status' }, ok ? text('p', 'good', `Running. ${current.learned}`) : text('p', 'bad', 'Fault. Fill the gap and run it.'));
    const gap = el('input', { type: 'text', className: 'pn-gap', value: ok ? current.answer : typed.get(current.id) ?? '', size: Math.max(4, current.answer.length + 1), spellcheck: false, autocomplete: 'off', 'aria-label': 'Fill the gap', disabled: ok });
    gap.addEventListener('input', () => typed.set(current.id, gap.value));
    const fill = value => { gap.value = value; typed.set(current.id, value); };
    const run = () => {
      const r = runControl(current, gap.value);
      out.replaceChildren(r.saw ? text('p', 'saw', `→ ${r.saw}`) : '', text('p', r.ok ? 'good' : 'bad', r.ok ? `OK. ${r.note}` : `FAULT. ${r.note}`), r.ok ? text('p', 'saw', current.learned) : '');
      sfx('beep');
      const view = box.closest('.room-view') ?? box.closest('.explore');
      view?.classList.remove('cb-jolt'); void view?.offsetWidth; view?.classList.add(r.ok ? 'cb-power-up' : 'cb-jolt');
      if (r.ok) setTimeout(() => store.recordStory(current.id, '1', true), 2200);      // the room redraws, working
    };
    gap.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); run(); } });
    box.replaceChildren(...[
      el('div', { className: 'pn-head' }, el('i', { className: ok ? 'ok' : '' }), text('strong', '', current.name), button('✕', close, 'pn-x')),
      list.length > 1 && el('div', { className: 'pn-tabs' }, list.map(x => button(x.name, () => { chosen = x.id; draw(x); }, x === current ? 'on' : ''))),
      text('p', 'pn-goal', current.goal),
      el('pre', { className: 'pn-code' }, current.code.map(line => { const [pre, post] = line.split('{{}}'); return post === undefined ? el('div', {}, pre) : el('div', {}, pre, gap, post); })),
      !ok && el('div', { className: 'pn-ideas' }, current.options.map(o => button(o, () => { fill(o); gap.focus(); }))),
      !ok && el('div', { className: 'row' }, button('▶ Run', run, 'primary'), helper('Use the answer ▸', () => { fill(current.answer); run(); })),
      out].filter(Boolean));
  };
  draw(c);
  return box;
}

// Put the room's panel on its wall. `host` is the picture; a locked room has none, so the console sits in the notice.
export function addPanel({ page, area, slug, state, store }) {
  const list = panelsIn(area, state.act.id);
  if (!list.length) return;
  const view = page.querySelector('.room-view'), host = view?.querySelector('.rv-stage'), locked = page.querySelector('.room-locked');
  if (locked) {
    const room = locked.closest('.explore');
    room.classList.add('cb-shutdoor');                       // the room behind the door, dark, rather than nothing
    room.style.setProperty('--room', `url("../img/rooms/${slug}.jpg")`);
    locked.querySelector('a')?.remove();
    locked.querySelector('p').textContent = 'The door runs on the code below. Fix it and it opens.';
    locked.append(consoleFor(list, state, store, () => locked.querySelector('.cb-console').remove()));
    return;
  }
  if (!host) return;
  const faulty = list.filter(c => !state.found.has(c.id));
  view.classList.toggle('cb-fault', faulty.length > 0);
  const shut = () => { openIn = null; view.querySelector('.cb-console')?.remove(); };
  const open = () => { openIn = slug; view.querySelector('.cb-console')?.remove(); view.append(consoleFor(list, state, store, shut)); };
  const [x, y] = wall(slug);
  host.append(el('button', { type: 'button', className: `cb-panel${faulty.length ? ' fault' : ''}`, style: `left:${x}%;top:${y}%`,
    'aria-label': `${area} controls, ${faulty.length ? 'fault' : 'running'}`, onclick: e => { e.stopPropagation(); open(); } },
    el('i', {}), text('b', '', faulty.length ? 'FAULT' : 'OK'), text('span', '', list.length > 1 ? `${area} console` : list[0].name)));
  if (openIn === slug) open();
}
export const leavePanels = () => { openIn = null; chosen = null; };
