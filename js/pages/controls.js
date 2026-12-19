// Station controls: pick a control and its room opens, live, with whoever is in it. The code that runs it is on the console beside the room:
// type what belongs in the gap, run it, and watch the crew and the lights answer. Click around the room (and the crew) for clues.
// What you type really runs (js/control-run.js), so more than one answer can be right.
import { icon } from '../icons.js';
import { el, text, button } from '../ui.js';
import { storyState } from '../story.js';
import { AREAS } from '../explore-data.js';
import { ROOM_SPOTS } from '../room-spots.js';
import { CONTROLS, COMMANDS, controlsIn, GATES, NIGHT_AT, nightVision } from '../controls.js';
import { runControl } from '../control-run.js';
import { crewAt, NAMES } from '../activity.js';
import { moodNow } from '../living.js';
import { miniStage } from '../stage/mini.js';
import { begun } from './shared.js';
import { helper } from '../cheats.js';
import { ROOMS } from './map.js';

let selected = null, typedFor = new Map(), actors = {}, logEl = null;
const lines = [{ k: 'sys', t: 'ARES station console. Pick a control above, type into the gap, press Run. Type help for more.' }];
export const leaveControls = () => { selected = null; actors = {}; };

const say = (k, t) => { lines.push({ k, t }); if (logEl?.isConnected) { logEl.append(el('div', { className: `tl ${k}` }, k === 'me' ? `> ${t}` : t)); logEl.scrollTop = logEl.scrollHeight; } };
const cheer = ok => { for (const a of Object.values(actors)) { a.react(ok ? 'wave' : 'startle'); a.face = ok ? 'happy' : 'worried'; a.dir && (a.dir.hold = 2.4, a.dir.scene = ok ? 'happy' : 'worried'); } };

export function controls({ evals, store, rerender }) {
  const state = storyState(evals, store.storyAttempts());
  if (!state.started && !begun()) { location.replace('#/'); return el('div'); }
  const list = controlsIn(state.act.id), fixed = list.filter(c => state.found.has(c.id)).length;
  if (!list.some(c => c.id === selected)) selected = (list.find(c => !state.found.has(c.id)) ?? list[0]).id;
  const open = list.find(c => c.id === selected);

  const tab = c => { const ok = state.found.has(c.id);
    return el('button', { type: 'button', className: `ct-tab${ok ? ' ok' : ''}`, 'aria-pressed': String(c.id === selected), title: c.topic, onclick: () => { selected = c.id; actors = {}; rerender(); } },
      el('span', { className: 'st', 'aria-hidden': 'true' }), icon(c.icon, 16), ' ', c.name, Object.values(GATES).includes(c.id) && text('span', 'gate', ok ? 'door open' : 'locks a door')); };

  return el('div', { className: 'stack controls' },
    el('a', { href: '#/home', textContent: '← Station' }),
    el('div', { className: 'chat-head' },
      el('div', {}, el('h1', { textContent: 'Station controls' }), text('div', 'muted', 'Pick a control and its room opens. Real code runs this place: type the fix, run it, and watch what the station does.')),
      el('div', { className: 'row tight' }, text('span', 'tag', `${fixed}/${list.length} online`),
        text('span', `tag ${nightVision(state.found) ? 'good' : ''}`, nightVision(state.found) ? 'Night vision on' : `Night vision at ${NIGHT_AT} online`))),
    el('div', { className: 'ct-tabs', role: 'group', 'aria-label': 'Controls' }, list.map(tab)),
    room(open, state, store, rerender),
    terminal(state, store, rerender));
}

// The room, live, and the code beside it.
function room(c, state, store, rerender) {
  const ok = state.found.has(c.id), area = AREAS[c.area], slug = area.slug, here = crewAt(state).filter(p => p.area === c.area);
  const host = el('div', { className: `rv-stage ct-stage${ok ? ' live' : ''}` }, el('img', { src: `img/rooms/${slug}.jpg`, alt: `${ROOMS[c.area].name}. ${area.blurb}`, width: 1600, height: 900 }));
  host.append(text('span', 'ct-state', ok ? '● LIVE' : '▲ FAULT'));
  for (const [key, spot] of Object.entries(area.spots)) {
    if (spot.type === 'egg' || !ROOM_SPOTS[slug]?.[key]) continue; const [x, y, w, h] = ROOM_SPOTS[slug][key];
    host.append(el('button', { type: 'button', className: 'hs', style: `left:${x}%;top:${y}%;width:${w}%;height:${h}%`, 'aria-label': spot.name, title: spot.name, onclick: () => say('sys', `${spot.name}: ${spot.text}`) }));
  }
  const crew = el('div', { className: 'ct-crew' }, here.map(p => el('button', { type: 'button', onclick: () => { actors[p.who]?.say(`This one is about ${c.topic.toLowerCase()}.`); say('hab', `${NAMES[p.who]}: this one is about ${c.topic.toLowerCase()}. ${ok ? '' : 'The goal is on the console.'}`); } }, `${NAMES[p.who]}`)));
  here.length && host.append(crew);
  miniStage(host, { slug, people: here, mood: moodNow(state), alarm: !ok }).then(r => { if (r) { actors = r.actors; if (pendingCheer !== null) { const v = pendingCheer; pendingCheer = null; setTimeout(() => cheer(v), 500); } } });

  const gap = el('input', { type: 'text', className: `gap${ok ? ' ok' : ''}`, value: ok ? c.answer : typedFor.get(c.id) ?? '', size: Math.max(4, c.answer.length + 1), spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Fill the gap', disabled: ok });
  gap.addEventListener('input', () => typedFor.set(c.id, gap.value));
  const run = () => {
    if (ok) return; say('me', `run ${c.name.toLowerCase().replace(/ /g, '-')}  ${gap.value.trim() ? `[${gap.value.trim()}]` : ''}`);
    const r = runControl(c, gap.value); if (r.saw) say('sys', `→ ${r.saw}`);
    say(r.ok ? 'good' : 'hab', r.ok ? `OK. ${r.note}` : `FAULT. ${r.note}`);
    if (r.ok) { say('good', `What this showed: ${c.learned}`); pendingCheer = true; cheer(true); setTimeout(() => store.recordStory(c.id, '1', true), 1500); } else cheer(false);
  };
  gap.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); run(); } });
  const file = el('pre', { className: 'ct-file', 'aria-label': 'Code' }, c.code.map(line => { const [pre, post] = line.split('{{}}'); return post === undefined ? el('div', {}, pre) : el('div', {}, pre, gap, post); }));
  return el('section', { className: 'ct-room', 'aria-label': c.name },
    host,
    el('div', { className: 'ct-ed' },
      el('div', { className: 'row between' }, el('h2', { textContent: c.name }), text('span', 'tag', ROOMS[c.area].name)),
      el('p', { className: 'goal' }, el('strong', { textContent: 'Goal: ' }), c.goal),
      file,
      !ok && el('div', { className: 'ct-snips' }, 'Ideas:', ...c.options.map(o => el('button', { type: 'button', onclick: () => { gap.value = o; typedFor.set(c.id, o); gap.focus(); } }, o))),
      el('div', { className: 'row' }, !ok && button('▶ Run', run, 'primary'), !ok && helper('Use the answer ▸', () => { gap.value = c.answer; typedFor.set(c.id, c.answer); run(); }), ok && text('span', 'tag good', 'Running · ' + c.learned))));
}
let pendingCheer = null;

// The console: output of every run, and a few commands, some nobody told you about.
function terminal(state, store, rerender) {
  const input = el('input', { type: 'text', className: 'term-in', placeholder: 'type a command (help)', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Console' });
  const log = el('div', { className: 'term-log', role: 'log', 'aria-live': 'polite' }, lines.map(l => el('div', { className: `tl ${l.k}` }, l.k === 'me' ? `> ${l.t}` : l.t)));
  logEl = log;
  const submit = e => {
    e.preventDefault();
    const raw = input.value.trim(), cmd = raw.toLowerCase(); if (!raw) return; input.value = '';
    say('me', raw);
    const secret = COMMANDS.find(c => c.match.test(cmd) && (!c.needs || state.found.has(c.needs)));
    if (cmd === 'help') for (const t of ['status    what is online', 'who       where the crew are right now', 'hint      a nudge on the open control', 'clear     wipe this screen', 'Other things answer, if you ask the right way.']) say('sys', t);
    else if (cmd === 'status') for (const c of controlsIn(state.act.id)) say('sys', `${state.found.has(c.id) ? 'ok   ' : 'FAULT'}  ${c.name}`);
    else if (cmd === 'who') for (const p of crewAt(state)) say('sys', `${NAMES[p.who].padEnd(8)} ${ROOMS[p.area].name}: ${p.doing}`);
    else if (cmd === 'hint') { const c = CONTROLS.find(c => c.id === selected); say('hab', c ? `HAB: ${c.topic}. Read the goal twice, then try the ideas.` : 'HAB: pick a control first.'); }
    else if (cmd === 'clear') { lines.splice(1); log.replaceChildren(el('div', { className: 'tl sys' }, lines[0].t)); }
    else if (secret) {
      for (const t of secret.say) say('hab', t);
      if (!state.found.has(secret.id)) { say('good', '★ Secret found.'); store.recordStory(secret.id, '1', true); }
    } else say('sys', `${raw.split(' ')[0]}: command not found. HAB has noted it.`);
  };
  requestAnimationFrame(() => { log.scrollTop = log.scrollHeight; });
  return el('form', { className: 'terminal', onsubmit: submit }, text('div', 'term-bar', 'CONSOLE · ARES-1'), log, el('label', { className: 'term-line' }, text('span', 'prompt', '>'), input));
}
