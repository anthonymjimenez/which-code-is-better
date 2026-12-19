// Station controls: real code that runs the station. Fix the line, run it, watch the camera. Each control teaches one idea,
// opens things up (doors, night vision) and some of them the game cannot go on without.
import { el, text, button } from '../ui.js';
import { storyState } from '../story.js';
import { AREAS } from '../explore-data.js';
import { CONTROLS, COMMANDS, controlsIn, GATES, NIGHT_AT, nightVision } from '../controls.js';
import { crewAt, NAMES } from '../activity.js';
import { begun } from './shared.js';
import { ROOMS } from './map.js';

let selected = null;
const picked = new Map(), result = new Map();
const lines = [{ k: 'sys', t: 'ARES station console. Type help.' }];
export const leaveControls = () => { selected = null; };

export function controls({ evals, store, rerender }) {
  const state = storyState(evals, store.storyAttempts());
  if (!state.started && !begun()) { location.replace('#/'); return el('div'); }
  const list = controlsIn(state.act.id), fixed = list.filter(c => state.found.has(c.id)).length;
  const open = list.find(c => c.id === selected);

  const card = c => {
    const ok = state.found.has(c.id);
    return el('button', { type: 'button', className: `ctl${ok ? ' ok' : ' fault'}${c.id === selected ? ' on' : ''}`, 'aria-pressed': String(c.id === selected),
      onclick: () => { selected = c.id === selected ? null : c.id; rerender(); } },
      el('img', { src: `img/rooms/${AREAS[c.area].slug}.jpg`, alt: '', width: 320, height: 180, loading: 'lazy' }),
      el('span', { className: 'ctl-icon', 'aria-hidden': 'true' }, c.icon),
      el('span', { className: 'ctl-body' }, text('strong', '', c.name), text('small', '', ok ? 'Online' : 'Fault · needs a fix'), text('em', '', c.topic)),
      Object.values(GATES).includes(c.id) && text('span', 'ctl-gate', ok ? 'Door open' : 'Locks a door'));
  };

  return el('div', { className: 'stack controls' },
    el('a', { href: '#/home', textContent: '← Station' }),
    el('div', { className: 'chat-head' },
      el('div', {}, el('h1', { textContent: 'Station controls' }), text('div', 'muted', 'Real code runs this place. Fix the line, run it, and watch what the station does.')),
      el('div', { className: 'row tight' }, text('span', 'tag', `${fixed}/${list.length} online`),
        text('span', `tag ${nightVision(state.found) ? 'good' : ''}`, nightVision(state.found) ? 'Night vision on' : `Night vision at ${NIGHT_AT} online`))),
    el('div', { className: 'ctl-grid' }, list.map(card)),
    open && panel(open, state, store, rerender),
    terminal(state, store, rerender));
}

// The code with its missing piece, the choices, and what happens when you run it.
function panel(c, state, store, rerender) {
  const ok = state.found.has(c.id);
  const choice = ok ? c.answer : picked.get(c.id);
  const out = result.get(c.id);
  const code = c.code.map(line => {
    const [pre, post] = line.split('{{}}');
    return post === undefined ? el('div', { className: 'ln' }, pre) : el('div', { className: 'ln' }, pre, el('span', { className: `hole${choice ? ' filled' : ''}` }, choice ?? '    '), post);
  });
  const run = () => {
    if (!choice) return;
    const right = choice === c.answer;
    result.set(c.id, right ? { ok: true, text: c.good } : { ok: false, text: c.wrong[choice] ?? 'That does not do what the goal asks.' });
    if (right && !ok) store.recordStory(c.id, '1', true);      // redraws
    else rerender();
  };
  return el('section', { className: 'ctl-panel', 'aria-label': c.name },
    el('div', { className: 'row between' }, el('h2', { textContent: c.name }), text('span', 'tag', ROOMS[c.area].name)),
    el('p', { className: 'goal' }, el('strong', { textContent: 'Goal: ' }), c.goal),
    el('div', { className: 'ctl-work' },
      el('div', { className: `ctl-cam ${out ? (out.ok ? 'live' : 'fault') : ok ? 'live' : ''}` },
        el('img', { src: `img/rooms/${AREAS[c.area].slug}.jpg`, alt: '', width: 640, height: 360 }), text('span', 'rec', ok ? 'LIVE' : out ? 'FAULT' : 'STANDBY')),
      el('div', { className: 'stack tight' },
        el('pre', { className: 'ctl-code', 'aria-label': 'Code' }, code),
        !ok && el('div', { className: 'ctl-opts', role: 'group', 'aria-label': 'Choose the missing part' }, c.options.map(o => el('button', { type: 'button', className: `opt${choice === o ? ' on' : ''}`, 'aria-pressed': String(choice === o), onclick: () => { picked.set(c.id, o); result.delete(c.id); rerender(); } }, o))),
        el('div', { className: 'row' }, !ok && button('▶ Run', run, 'primary'), ok && text('span', 'tag good', 'Running')))),
    (out || ok) && el('div', { className: `ctl-out ${(out?.ok ?? ok) ? 'good' : 'bad'}`, role: 'status' },
      el('p', {}, el('strong', { textContent: (out?.ok ?? ok) ? 'OK. ' : 'FAULT. ' }), (out ?? { text: c.good }).text),
      (out?.ok || ok) && el('p', { className: 'learned' }, el('strong', { textContent: 'What this showed: ' }), c.learned)));
}

// A console that answers a few real commands and a few nobody told you about.
function terminal(state, store, rerender) {
  const input = el('input', { type: 'text', className: 'term-in', placeholder: 'type a command', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Console' });
  const log = el('div', { className: 'term-log', role: 'log', 'aria-live': 'polite' }, lines.map(l => el('div', { className: `tl ${l.k}` }, l.k === 'me' ? `> ${l.t}` : l.t)));
  const say = (k, t) => lines.push({ k, t });
  const submit = e => {
    e.preventDefault();
    const raw = input.value.trim(), cmd = raw.toLowerCase();
    if (!raw) return;
    say('me', raw);
    const secret = COMMANDS.find(c => c.match.test(cmd) && (!c.needs || state.found.has(c.needs)));
    if (cmd === 'help') for (const t of ['status    what is online', 'who       where the crew are right now', 'clear     wipe this screen', 'Other things answer, if you ask the right way.']) say('sys', t);
    else if (cmd === 'status') for (const c of controlsIn(state.act.id)) say('sys', `${state.found.has(c.id) ? 'ok   ' : 'FAULT'}  ${c.name}`);
    else if (cmd === 'who') for (const p of crewAt(state)) say('sys', `${NAMES[p.who].padEnd(8)} ${ROOMS[p.area].name}: ${p.doing}`);
    else if (cmd === 'clear') lines.splice(1);
    else if (secret) {
      for (const t of secret.say) say('hab', t);
      if (!state.found.has(secret.id)) { say('good', '★ Secret found.'); input.value = ''; store.recordStory(secret.id, '1', true); return; }      // redraws
    } else say('sys', `${raw.split(' ')[0]}: command not found. HAB has noted it.`);
    input.value = '';
    rerender();
  };
  requestAnimationFrame(() => { log.scrollTop = log.scrollHeight; });
  return el('form', { className: 'terminal', onsubmit: submit }, text('div', 'term-bar', 'CONSOLE · ARES-1'), log, el('label', { className: 'term-line' }, text('span', 'prompt', '>'), input));
}
