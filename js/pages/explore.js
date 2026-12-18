// The station, walkable: the map, then inside each area. Things you click are kept with your answers,
// some unlock profile pictures, and now and then the crew send you looking for one.
import { el, text, button } from '../ui.js';
import { PEOPLE } from '../story-data.js';
import { storyState } from '../story.js';
import { AREAS, areasIn, facesIn } from '../explore-data.js';
import { ERRANDS } from '../acts.js';
import { ROOM_SPOTS } from '../room-spots.js';
import { stationMap, roomStates, ROOMS, NEWEST } from './map.js';
import { begun, face, chip, myFace, saveFace, unlockedFaces, ticketHref } from './shared.js';

const bySlug = new Map(Object.entries(AREAS).map(([system, a]) => [a.slug, system]));
export const roomHref = system => `#/station/${AREAS[system].slug}`;
const spotted = act => areasIn(act).flatMap(([, a]) => Object.values(a.spots));

let open = null, inside = null, scanning = false;
export const leaveStation = () => { open = null; scanning = false; if (!location.hash.startsWith('#/station/')) inside = null; };

export function station(context) {
  const { evals, store, rerender } = context;
  const state = storyState(evals, store.storyAttempts());
  if (!state.started && !begun()) { location.replace('#/'); return el('div'); }
  const system = bySlug.get(location.hash.split('/')[2]);
  const there = system && areasIn(state.act.id).some(([key]) => key === system);
  return there ? room(system, state, store, rerender) : overview(state, rerender);
}

const tally = (found, spots) => `${spots.filter(s => found.has(s.id)).length}/${spots.length}`;

const errandCard = e => el('a', { className: 'errand', href: roomHref(e.area) }, face(e.who, 'small'),
  el('span', {}, el('strong', { textContent: `${PEOPLE[e.who][0]} needs something from ${ROOMS[e.area].name}` }), text('span', '', e.ask), text('span', 'pays', '◈ Pays a Perfect Testing token')));

function overview(state, rerender) {
  inside = null;
  const faces = unlockedFaces(state.found);
  return el('div', { className: 'stack explore' },
    el('div', { className: 'chat-head' },
      el('div', {}, el('h1', { textContent: 'Station map' }), text('div', 'muted', 'Pick a building and go inside.')),
      el('div', { className: 'row tight' }, chip(`Found ${tally(state.found, spotted(state.act.id))}`), el('a', { className: 'tag', href: '#/me', textContent: `Portraits ${faces.size}/${facesIn(state.act.id).length}` }))),
    // The newest requests are on show; older ones fold away so the map stays in reach.
    [...state.errands].reverse().slice(0, 2).map(errandCard),
    state.errands.length > 2 && el('details', { className: 'older-errands' }, el('summary', { textContent: `${state.errands.length - 2} more requests waiting` }),
      [...state.errands].reverse().slice(2).map(errandCard)),
    stationMap(state, { enter: system => { location.hash = roomHref(system); } }),
    el('div', { className: 'doors' }, areasIn(state.act.id).map(([system, a]) => el('a', { href: roomHref(system), className: state.errands.slice(-NEWEST).some(e => e.area === system) ? 'wanted' : '' },
      el('img', { src: `img/rooms/${a.slug}.jpg`, alt: '', width: 240, height: 135, loading: 'lazy' }),
      el('strong', { textContent: ROOMS[system].name }), text('span', 'muted', `${tally(state.found, Object.values(a.spots))} found`)))));
}

function room(system, state, store, rerender) {
  const area = AREAS[system], name = ROOMS[system].name;
  const systems = areasIn(state.act.id).map(([key]) => key), at = systems.indexOf(system);
  const step = d => systems[(at + d + systems.length) % systems.length];
  const fresh = inside !== system;
  inside = system;
  const wanted = state.errands.find(e => e.area === system);
  const work = roomStates(state)[system].items.filter(i => i.kind === 'alarm' || i.kind === 'urgent' || i.kind === 'open');

  const look = (key, spot) => {
    open = key;
    const errand = state.errands.find(e => e.area === system && e.spot === key);
    const save = [...(state.found.has(spot.id) ? [] : [spot.id]), ...(errand ? [errand.id] : [])];
    if (!save.length) return rerender();
    for (const id of save) store.recordStory(id, '1', true);        // each one redraws
  };
  // What you found is written under the picture: bring it on screen if it is not.
  const reveal = () => requestAnimationFrame(() => document.querySelector('.find.panel')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));

  const spots = Object.entries(area.spots).map(([key, spot]) => {
    const [x, y, w, h] = ROOM_SPOTS[area.slug][key];
    const found = state.found.has(spot.id);
    return el('button', { type: 'button', id: `spot-${key}`, className: `spot ${spot.type}${found ? ' found' : ''}${open === key ? ' open' : ''}`,
      style: `left:${x}%;top:${y}%;width:${w}%;height:${h}%`, 'aria-label': found || spot.type !== 'egg' ? spot.name : 'Something here', title: found ? spot.name : '',
      onclick: () => { look(key, spot); reveal(); } }, el('i', { 'aria-hidden': 'true' }));
  });

  return el('div', { className: 'stack explore' },
    el('div', { className: 'row between' }, el('a', { href: '#/station', textContent: '← Station map' }),
      el('div', { className: 'row tight' }, el('a', { className: 'button', href: roomHref(step(-1)), textContent: `‹ ${ROOMS[step(-1)].name}` }),
        el('a', { className: 'button', href: roomHref(step(1)), textContent: `${ROOMS[step(1)].name} ›` }))),
    el('div', { className: 'chat-head' },
      el('div', {}, el('h1', { textContent: name }), text('div', 'muted', area.blurb)),
      el('div', { className: 'row tight' }, chip(`${tally(state.found, Object.values(area.spots))} found`),
        button(scanning ? 'Scanning…' : '📡 Scan room', () => { scanning = true; rerender(); setTimeout(() => { scanning = false; rerender(); }, 1800); }))),
    work.map(({ ticket: t, incident }) => el('a', { className: `room-work${incident ? ' hot' : ''}`, href: ticketHref(t, incident) },
      el('strong', { textContent: t.title }), text('span', '', incident ? 'Broken now. Fix it →' : 'Open ticket →'))),
    wanted && el('div', { className: 'errand' }, face(wanted.who, 'small'), el('span', {}, el('strong', { textContent: PEOPLE[wanted.who][0] }), text('span', '', wanted.ask), text('span', 'pays', '◈ Pays a Perfect Testing token'))),
    el('div', { className: `room-view${fresh ? ' enter' : ''}${scanning ? ' scanning' : ''}` },
      el('img', { src: `img/rooms/${area.slug}.jpg`, alt: `Inside ${name}. ${area.blurb}`, width: 1600, height: 900 }), spots),
    card(system, state, rerender));
}

// What you are looking at, under the picture.
function card(system, state, rerender) {
  const spot = AREAS[system].spots[open];
  if (!spot) return el('p', { className: 'muted find', role: 'status' }, 'Click on things. Not everything is marked.');
  const done = ERRANDS.find(e => e.area === system && e.spot === open && state.found.has(e.id));
  return el('div', { className: 'find panel', role: 'status' },
    spot.face && el('img', { className: 'face big', src: `img/avatars/${spot.face}.jpg`, alt: '', width: 88, height: 88 }),
    el('div', { className: 'stack tight' },
      el('strong', { textContent: spot.type === 'egg' ? `🥚 ${spot.name}` : spot.name }),
      text('p', '', spot.text),
      done && el('p', { className: 'good' }, el('strong', { textContent: `${PEOPLE[done.who][0]}: ` }), `${done.thanks} (crew trust up · ◈ a Perfect Testing token)`),
      spot.face && (myFace() === spot.face ? text('p', 'muted', 'This is your profile picture.')
        : el('div', { className: 'row' }, button('Use as profile picture', () => { saveFace(spot.face); rerender(); }, 'primary')))));
}
