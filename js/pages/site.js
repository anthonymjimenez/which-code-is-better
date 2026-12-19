// A place out on Mars you have driven to. The same close-up treatment as a station room, with extra things that happen on screen:
// consoles that type, a scope that draws, lights that breathe.
import { el, text, button } from '../ui.js';
import { storyState } from '../story.js';
import { PLACES } from '../world.js';
import { SITES } from '../sites.js';
import { SITE_SPOTS } from '../site-spots.js';
import { ROOM_SPOTS } from '../room-spots.js';
import { moodNow } from '../living.js';
import { layers, keepLive, flushFx, queueFx, takeOf, setTaken, takenIn, pocket, thumb, R } from '../live.js';
import { pushIn, pullOut, note, wireClose } from '../inspect.js';
import { stage } from '../fx.js';
import { sfx, setSound, soundOn } from '../sfx.js';

let open = null, zoomed = null;
for (const site of Object.values(SITES)) {
  ROOM_SPOTS[site.slug] = SITE_SPOTS[site.slug] || {};
  R[site.slug] = Object.fromEntries(Object.entries(site.spots).map(([k, v]) => [k, [v.fx[0], v.fx[1] || 0, v.fx[2] || 0, v.take || 0]]));
}

// What a press does on the picture itself, laid over the thing you pressed.
function animate(view, rect, a) {
  const [cx, cy, w, h] = rect, st = view.querySelector('.rv-stage');
  const box = el('div', { className: `sx sx-${a.type}`, style: `left:${cx - w / 2}%;top:${cy - h / 2}%;width:${w}%;height:${h}%` }); st.append(box);
  const done = ms => setTimeout(() => { box.classList.add('out'); setTimeout(() => box.remove(), 600); }, ms);
  if (a.type === 'screen') {
    const pre = el('pre'); box.append(pre, el('i', { className: 'scan' })); let l = 0, c = 0; const tick = () => {
      if (!box.isConnected) return; const line = a.lines[l]; if (line == null) return done(2600);
      pre.textContent = a.lines.slice(0, l).join('\n') + (l ? '\n' : '') + line.slice(0, ++c) + '▌'; if (c % 2) sfx('type');
      if (c >= line.length) { l++; c = 0; setTimeout(tick, 260); } else setTimeout(tick, 34);
    }; tick();
  } else if (a.type === 'scope') {
    const cv = el('canvas', { width: 480, height: 260 }); box.append(cv, el('i', { className: 'scan' })); const g = cv.getContext('2d'), t0 = performance.now();
    const loop = now => { if (!box.isConnected) return; const t = (now - t0) / 1000; g.clearRect(0, 0, 480, 260); g.fillStyle = 'rgba(6,24,16,.82)'; g.fillRect(0, 0, 480, 260);
      g.strokeStyle = 'rgba(70,255,138,.12)'; g.lineWidth = 1; for (let x = 0; x < 480; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 260); g.stroke(); } for (let y = 0; y < 260; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(480, y); g.stroke(); }
      g.strokeStyle = '#46ff8a'; g.shadowColor = '#46ff8a'; g.shadowBlur = 14; g.lineWidth = 3; g.beginPath();
      for (let x = 0; x <= 480; x += 3) { const u = x / 480, y = 130 + Math.sin(u * 9 - t * 3) * 50 * Math.sin(t * 1.3 + u * 2) + Math.sin(u * 23 + t * 5) * 14 + Math.sin(u * 3 - t) * 22; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.shadowBlur = 0; requestAnimationFrame(loop); };
    requestAnimationFrame(loop); done(5200);
  } else if (a.type === 'pulse') {
    box.style.setProperty('--c', a.color); box.style.setProperty('--s', `${a.size || 40}`); box.append(el('i', { className: 'halo' })); done(2600);
  } else if (a.type === 'leds') {
    for (let i = 0; i < a.n; i++) box.append(el('i', { className: 'led', style: `left:${(i + .5) / a.n * 100}%;animation-delay:${i * 150}ms` }));
    for (let i = 0; i < a.n; i++) setTimeout(() => sfx('beep'), i * 150); done(2000);
  }
}

export function site({ evals, store, rerender }) {
  const id = Number(location.hash.split('/')[3]), place = PLACES.find(p => p.id === id), def = SITES[id];
  const state = storyState(evals, store.storyAttempts());
  if (!place || !def) { location.replace('#/station/world'); return el('div'); }
  if (!state.found.has(id)) setTimeout(() => store.recordStory(id, '1', true), 0);       // getting out here is the find
  const slug = def.slug, spots = ROOM_SPOTS[slug];
  const live = layers({ system: '__site__', slug, state, mood: moodNow(state) });
  const buttons = Object.entries(def.spots).filter(([k]) => spots[k]).map(([key, spot]) => {
    const [x, y, w, h] = spots[key];
    return el('button', { type: 'button', id: `spot-${key}`, className: `spot look${open === key ? ' open' : ''}`, 'data-name': spot.name, style: `left:${x}%;top:${y}%;width:${w}%;height:${h}%`, 'aria-label': spot.name,
      onclick: () => { const again = open === key; open = key; queueFx(slug, key); if (again && zoomed === key) { replay(key); } else rerender(); } }, el('i', { 'aria-hidden': 'true' }));
  });
  const stageEl = el('div', { className: 'rv-stage' }, el('img', { src: `img/rooms/${slug}.jpg`, alt: `${def.name}. ${def.blurb}`, width: 1600, height: 900 }), live.nodes, buttons);
  const view = el('div', { className: 'room-view enter site-view' }, stageEl);
  const spot = open && def.spots[open], grab = open && takeOf(slug, open), held = open && takenIn(slug).includes(open);
  const close = () => pullOut(view, () => { open = null; zoomed = null; rerender(); });
  const replay = key => { flushFx(view, live); if (def.spots[key].anim) animate(view, spots[key], def.spots[key].anim); };
  if (spot) {
    const f = pushIn(view, spots[open], zoomed === open); zoomed = open;
    view.append(note({ eyebrow: grab ? 'Keepsake' : 'Look closer', title: spot.name, body: spot.text, side: f.side, onClose: close, extra: [
      grab && el('div', { className: 'rv-actions' }, button(held ? 'Put it back' : `Take ${grab[1].replace(/^The /, 'the ')}`, () => { setTaken(slug, open, !held); queueFx(slug, open, held ? 'back' : 'take'); rerender(); }, 'primary'))] }));
  } else { zoomed = null; view.append(text('div', 'rv-hint', 'Click anything. Take what you like.')); }
  view.append(el('button', { type: 'button', className: 'rv-sound', onclick: e => { setSound(!soundOn()); e.currentTarget.textContent = soundOn() ? 'Sound on' : 'Sound off'; sfx('beep'); } }, soundOn() ? 'Sound on' : 'Sound off'));
  wireClose(view, () => !!open, close);
  flushFx(view, live); keepLive(view, { system: '__site__', slug, state });
  // after a redraw the press effect has been played by flushFx; the screen/light play along with it
  requestAnimationFrame(() => {
    const fx = view._fx ||= stage(view.querySelector('.live-canvas')); if (!view.isConnected) return;
    if (open && def.spots[open].anim && zoomed === open) setTimeout(() => animate(view, spots[open], def.spots[open].anim), 700);
    const amb = () => { if (!view.isConnected) return; const x = 10 + Math.random() * 80, y = 20 + Math.random() * 60; fx.motes(x, y, 2, `rgba(${def.amb},1)`, .02); setTimeout(amb, 700 + Math.random() * 1400); }; amb();
  });
  return el('div', { className: 'stack explore site' },
    el('div', { className: 'row between' }, el('a', { className: 'button primary', href: '#/station/world', textContent: 'Back to the rover' }), text('span', 'muted', `${place.name} · out on Mars`)),
    el('div', { className: 'chat-head' }, el('div', {}, el('h1', { textContent: def.name }), text('div', 'muted', def.blurb))),
    view,
    pocket(slug).length > 0 && el('div', { className: 'pocket' }, text('span', 'muted', 'In your pockets'), ...pocket(slug).map(p => el('span', { className: 'pocket-item' }, thumb(p.slug, p.key), el('span', {}, text('b', '', p.item[1]), text('small', '', p.home ? 'From here' : 'Carrying'))))));
}
