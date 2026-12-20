// Every camera on the station, live: who is in each room and what they are doing, refreshed every few seconds.
// Rooms whose control is broken have no signal. Night vision shows what the day cameras miss.
import { el, text, button } from '../ui.js';
import { storyState } from '../story.js';
import { AREAS, areasIn } from '../explore-data.js';
import { lockedBy, nightVision, NIGHT_AT, GATES, controlById } from '../controls.js';
import { crewAt, sightingsAt, slotOf, faceOf, NAMES } from '../activity.js';
import { SHIFTS } from '../acts.js';
import { begun, face } from './shared.js';
import { ROOMS } from './map.js';
import { solOf, clockOf } from './hud.js';

let night = false, big = null;
export const leaveCameras = () => { big = null; };
const spot = (who, slot) => { let h = 0; for (const c of `${who}${slot}`) h = (h * 33 + c.charCodeAt(0)) >>> 0; return [18 + (h % 64), 58 + ((h >>> 8) % 24)]; };

// The few jobs the camera roll holds: dead cameras to bring back, and something to catch on night vision.
function jobsPanel(state) {
  const list = Object.entries(GATES).filter(([area]) => areasIn(state.act.id).some(([k]) => k === area)).map(([area, id]) => ({ done: state.found.has(id), who: 'marcus',
    text: `${ROOMS[area].name}: the camera has no signal.`, go: state.found.has(id) ? 'Back online' : `Fix “${controlById.get(id).name}” in Station controls →` }));
  if (state.found.has(605)) list.push({ done: state.found.has(831), who: 'okafor', text: 'Something moves in the Kitchen at night.', go: state.found.has(831) ? 'Caught on camera' : 'Catch it on night vision' });
  const open = list.filter(j => !j.done);
  return list.length > 0 && el('section', { className: 'cam-jobs' }, text('h2', '', 'Camera jobs'),
    list.map(j => el(j.done ? 'div' : 'a', { className: `cam-job${j.done ? ' done' : ''}`, ...(!j.done && j.go.includes('→') && { href: '#/controls' }) }, face(j.who, 'tiny'), el('span', {}, text('strong', '', j.text), text('small', '', j.go)))));
}

export function cameras({ evals, store, rerender }) {
  const state = storyState(evals, store.storyAttempts());
  if (!state.started && !begun()) { location.replace('#/'); return el('div'); }
  const canNight = nightVision(state.found);
  if (night && !canNight) night = false;
  const rooms = areasIn(state.act.id).map(([key]) => key);
  const feeds = new Map();           // area -> { root, layer }

  const feed = (area, i) => {
    const slug = AREAS[area].slug, lock = lockedBy(state.found, area);
    const layer = el('div', { className: 'cam-people' });
    const stamp = text('span', 'cam-stamp', '');
    const root = el('figure', { className: `cam-feed${lock ? ' dead' : ''}${area === big ? ' big' : ''}`, tabindex: 0, role: 'button', 'aria-label': `${ROOMS[area].name} camera`, onclick: () => { location.hash = lock ? '#/controls' : `#/station/${slug}`; }, onkeydown: e => { if (e.key === 'Enter') location.hash = lock ? '#/controls' : `#/station/${slug}`; } },
      el('img', { src: `img/rooms/${slug}.jpg`, alt: '', width: 640, height: 360, loading: 'lazy' }),
      lock ? el('div', { className: 'nosignal' }, text('strong', '', 'NO SIGNAL'), el('a', { href: '#/controls', textContent: `Fix “${lock.name}” in Controls →` }), text('i', '', '')) : layer,
      el('figcaption', {}, el('span', { className: 'rec' }, '● REC'), text('b', '', `CAM-${String(i + 1).padStart(2, '0')} · ${ROOMS[area].name}`), stamp));
    feeds.set(area, { layer, stamp, lock });
    return root;
  };

  const grid = el('div', { className: `cam-wall${night ? ' night' : ''}` }, rooms.map(feed));

  // The same people in the same rooms for everyone at this moment; they walk to a new spot every slot.
  const refresh = () => {
    const slot = slotOf(), people = crewAt(state, slot), seen = sightingsAt(state, slot, night);
    for (const [area, f] of feeds) {
      if (f.lock) continue;
      const here = people.filter(p => p.area === area);
      const sight = seen.filter(s => s.area === area);
      const now = new Date();
      f.stamp.textContent = `SOL ${solOf(Math.min(state.shift, SHIFTS.length - 1), state.act)} ${clockOf(state)}:${String(now.getSeconds()).padStart(2, '0')}`;
      // Move the faces that were already there, so they walk instead of blinking in.
      const mine = new Map([...f.layer.querySelectorAll('.person')].map(n => [n.dataset.who, n]));
      for (const p of here) {
        const [x, y] = spot(p.who, slot);
        let n = mine.get(p.who);
        if (!n) { n = el('span', { className: `person${p.wandering ? ' wander' : ''}`, 'data-who': p.who, style: `left:${x}%;top:${y}%` }, el('img', { src: faceOf(p.who), alt: '', width: 36, height: 36 }), text('em', '', `${NAMES[p.who]} · ${p.doing}`)); f.layer.append(n); }
        else { mine.delete(p.who); n.style.left = `${x}%`; n.style.top = `${y}%`; n.querySelector('em').textContent = `${NAMES[p.who]} · ${p.doing}`; }
      }
      for (const n of mine.values()) if (!n.classList.contains('sight')) n.remove();
      f.layer.querySelectorAll('.sight').forEach(n => { if (!sight.some(s => String(s.id) === n.dataset.id)) n.remove(); });
      for (const s of sight) if (!f.layer.querySelector(`.sight[data-id="${s.id}"]`)) {
        const got = state.found.has(s.id);
        f.layer.append(el('button', { type: 'button', className: `sight${got ? ' got' : ''}`, 'data-id': s.id, style: `left:${30 + (s.id * 13) % 40}%;top:${30 + (s.id * 7) % 25}%`, 'aria-label': got ? s.name : 'Something on the camera',
          onclick: e => { e.stopPropagation(); if (!got) store.recordStory(s.id, '1', true); else rerender(); } }, got ? '★' : '?'));
      }
    }
  };
  refresh();
  const timer = setInterval(() => { if (!grid.isConnected) { clearInterval(timer); return; } refresh(); }, 4000);

  const note = (() => { const f = [...feeds.values()]; return f.some(x => x.lock) ? 'Some cameras are dead. Their doors are locked from Station controls.' : ''; })();
  return el('div', { className: 'stack cameras' },
    el('a', { href: '#/office', textContent: '← Office' }),
    el('div', { className: 'chat-head' },
      el('div', {}, el('h1', { textContent: 'Station cameras' }), text('div', 'muted', `${rooms.length} rooms, live. Click a feed to go there.${note ? ` ${note}` : ''}`)),
      el('div', { className: 'row tight' }, button(night ? '☾ Night vision on' : canNight ? '☾ Night vision' : `☾ Locked · ${NIGHT_AT} controls`, () => { if (canNight) { night = !night; rerender(); } }, night ? 'primary' : ''))),
    jobsPanel(state), grid,
    el('p', { className: 'muted cam-hint' }, canNight ? 'Not everything on a camera is part of the day. Watch for a ?.' : 'Some things only show up at night.'));
}
