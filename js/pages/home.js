// The station: the screen the game comes back to. The compound as it looks this shift, who needs you,
// what is wrong, and the way into each part of the work. The desk is the queue; this is the place.
import { icon } from '../icons.js';
import { el, text } from '../ui.js';
import { SHIFTS } from '../acts.js';
import { storyState } from '../story.js';
import { visitorsNow, activeMissions } from '../secrets.js';
import { AREAS } from '../explore-data.js';
import { PEOPLE } from '../story-data.js';
import { ROOMS } from './map.js';
import { stationName } from './sidebar.js';
import { habHub, roomArt } from './habhub.js';
import { queue } from './desk.js';
import { crewAt, slotOf, faceOf } from '../activity.js';
import { controlsIn, GATES } from '../controls.js';
import { systems, clockOf, solOf } from './hud.js';
import { begun, ticketHref, trustMeter } from './shared.js';

// How the compound looks, by shift. The pictures are rendered by render/home.py.
const MOOD = { Morning: 'dawn', Midday: 'day', 'Night cycle': 'dusk', Arrival: 'dawn', Census: 'day', 'Dust storm': 'storm' };
export const moodOf = state => (state.cleared ? 'dusk' : MOOD[SHIFTS[state.shift].name] ?? 'dawn');

// The station's controls, small: what is faulty first. The full console is one tap away.
function controlsRow(state) {
  const all = controlsIn(state.act.id), faulty = all.filter(c => !state.found.has(c.id));
  const show = [...faulty, ...all.filter(c => state.found.has(c.id))].slice(0, 4);
  return el('section', { className: 'home-controls', 'aria-label': 'Station controls' },
    el('div', { className: 'row between' }, el('h2', { textContent: 'Station controls' }), el('a', { href: '#/controls', textContent: faulty.length ? `${faulty.length} to fix →` : 'All online →' })),
    el('div', { className: 'hc-row' }, show.map(c => el('a', { className: `hc${state.found.has(c.id) ? ' ok' : ''}`, href: '#/controls' }, el('span', { className: 'ico' }, icon(c.icon, 20)), el('span', {}, text('strong', '', c.name),
      text('small', '', state.found.has(c.id) ? 'Online' : Object.values(GATES).includes(c.id) ? 'Locks a door' : 'Fault'))))),
    el('a', { className: 'muted hc-secrets', href: '#/secrets', textContent: 'Secrets & titles →' }));
}


export function home({ evals, store }) {
  const state = storyState(evals, store.storyAttempts());
  if (!state.started && !begun()) { location.replace('#/'); return el('div'); }
  const mood = moodOf(state);
  const list = systems(state), out = visitorsNow(state), asks = [...activeMissions(state), ...[...state.errands].reverse()];
  const people = crewAt(state, slotOf()), who = area => people.filter(p => p.area === area).slice(0, 2);

  return el('div', { className: `home mood-${mood}` },
    el('section', { className: 'home-scene', 'aria-label': 'The station right now' },
      roomArt(mood),
      el('div', { className: 'home-sky' },
        text('span', 'home-sol', `Sol ${solOf(Math.min(state.shift, SHIFTS.length - 1), state.cleared ? SHIFTS[SHIFTS.length - 1].act : SHIFTS[state.shift].act)} · ${state.cleared ? 'Day done' : clockOf(state)}${state.cleared ? '' : ` · ${SHIFTS[state.shift].name} shift`}`),
        el('h1', { textContent: stationName() })),
      el('div', { className: 'home-trust' }, trustMeter(state.trust)),
      habHub(state)),

    queue(state),

    el('section', { className: 'cams', 'aria-label': 'Station cameras' }, el('div', { className: 'row between' }, el('h2', { textContent: 'Cameras' }), el('a', { href: '#/cameras', textContent: 'Camera roll →' })),
      el('div', { className: 'cam-row' }, out.map(v => el('a', { className: 'cam visit', href: `#/station/${AREAS[v.area].slug}` },
        el('img', { src: `img/rooms/${AREAS[v.area].slug}.jpg`, alt: '', width: 320, height: 180, loading: 'lazy' }),
        el('img', { className: 'cam-face', src: `img/crew-${v.who}.jpg`, alt: '', width: 44, height: 44 }),
        el('span', { className: 'cam-tag' }, text('strong', '', ROOMS[v.area].name), text('em', '', `${PEOPLE[v.who][0]} is here`)))), list.map(s => el('a', { className: `cam ${s.look}`, href: `#/station/${AREAS[s.ticket.system]?.slug ?? ''}` },
        el('img', { src: `img/scenes/${s.ticket.id}-${s.look}.jpg`, alt: '', width: 320, height: 180, loading: 'lazy' }),
        el('span', { className: 'cam-faces' }, who(s.ticket.system).map(p => el('img', { src: faceOf(p.who), alt: p.who, width: 28, height: 28 }))),
        el('span', { className: 'cam-tag' }, text('strong', '', s.name), text('em', '', { good: 'fixed', wait: 'needs you', bad: 'broken' }[s.look])))))),

    controlsRow(state),
  );
}
