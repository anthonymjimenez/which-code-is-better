// The station, walkable: the map, then inside each area. Things you click are kept with your answers,
// some unlock profile pictures, and now and then the crew send you looking for one.
import { el, text, button } from '../ui.js';
import { PEOPLE } from '../story-data.js';
import { storyState } from '../story.js';
import { AREAS, areasIn, facesIn } from '../explore-data.js';
import { ERRANDS } from '../acts.js';
import { lockedBy } from '../controls.js';
import { crewAt, slotOf, faceOf, NAMES } from '../activity.js';
import { MISSIONS, visitorsNow, activeMissions } from '../secrets.js';
import { ROOM_SPOTS } from '../room-spots.js';
import { ROOM_LAYERS } from '../room-layers.js';
import { moveProp } from '../room-anim.js';
import { world } from './world.js';
import { site } from './site.js';
import { layers, keepLive, flushFx, queueFx, takeOf, setTaken, takenIn, pocket, thumb } from '../live.js';
import { pushIn, pullOut, note, wireClose } from '../inspect.js';
import { setSound, soundOn, sfx } from '../sfx.js';
import { moodNow, actorsNow } from '../living.js';
import { stationMap, roomStates, ROOMS, NEWEST } from './map.js';
import { probeNode } from './probe.js';
import { probeState, askedYet } from '../probes.js';
import { begun, face, chip, myFace, saveFace, unlockedFaces, ticketHref } from './shared.js';

const bySlug = new Map(Object.entries(AREAS).map(([system, a]) => [a.slug, system]));
export const roomHref = system => `#/station/${AREAS[system].slug}`;
const spotted = act => areasIn(act).flatMap(([, a]) => Object.values(a.spots));

let zoomed = null;
let pending = null;        // the thing just clicked, so its layer can move once the room has redrawn
let open = null, inside = null, met = null;
export const leaveStation = () => { open = null; met = null; if (!location.hash.startsWith('#/station/')) inside = null; };

export function station(context) {
  const { evals, store, rerender } = context;
  const state = storyState(evals, store.storyAttempts());
  if (!state.started && !begun()) { location.replace('#/'); return el('div'); }
  if (location.hash.split('/')[2] === 'world') return world(context);
  if (location.hash.split('/')[2] === 'site') return site(context);
  const system = bySlug.get(location.hash.split('/')[2]);
  const there = system && areasIn(state.act.id).some(([key]) => key === system);
  return there ? room(system, state, store, rerender) : world(context);      // the main map is all of Mars, with the station on it
}

const tally = (found, spots) => `${spots.filter(s => found.has(s.id)).length}/${spots.length}`;

export const errandCard = e => el('a', { className: `errand${e.secret ? ' secret' : ''}`, href: roomHref(e.area) }, face(e.who, 'small'),
  el('span', {}, el('strong', { textContent: e.secret ? `Secret mission from ${PEOPLE[e.who][0]}` : `${PEOPLE[e.who][0]} needs something from ${ROOMS[e.area].name}` }), text('span', '', e.ask), text('span', 'pays', '◈ Pays a Perfect Testing token')));

// Okafor walks you round the map the first time. It stays until the errand is done.
const tour = () => el('section', { className: 'tour panel', 'aria-label': 'Okafor shows you the station' }, face('okafor', 'small'),
  el('div', { className: 'stack tight' }, el('strong', { textContent: 'Okafor walks the station with you' }),
    el('ol', {}, [
      ['The map', 'Each building is a work area. A pin on it means someone needs something there: ! is broken, ? is a favour, the number is how many.'],
      ['Go inside', 'Choose a building, then “Go inside”. Every room is a picture you can look around.'],
      ['Look around', 'Click on things. Not everything is marked.'],
      ['Your errand', 'Biscuits keep vanishing from the Kitchen. Find out where they go. A finished errand pays a Perfect Testing token.']].map(([h, t]) => el('li', {}, el('b', { textContent: `${h}. ` }), t)))));

// The map is the page: the whole station, edge to edge. Pins say who needs what; a building opens its card, and the card opens the room.
function overview(state) {
  inside = null;
  const faces = unlockedFaces(state.found);
  return el('div', { className: 'map-page' },
    el('div', { className: 'map-hud' }, text('strong', '', 'Station map'),
      chip(`Found ${tally(state.found, spotted(state.act.id))}`), el('a', { className: 'tag world-link', href: '#/station/world', textContent: 'Explore Mars →' }), el('a', { className: 'tag', href: '#/me', textContent: `Portraits ${faces.size}/${facesIn(state.act.id).length}` })),
    stationMap(state, { enter: system => { location.hash = roomHref(system); } })
  );
}

function room(system, state, store, rerender) {
  const area = AREAS[system], name = ROOMS[system].name;
  const systems = areasIn(state.act.id).map(([key]) => key), at = systems.indexOf(system);
  const step = d => systems[(at + d + systems.length) % systems.length];
  const fresh = inside !== system;
  if (fresh) met = null;
  inside = system;
  const asked = [...state.errands, ...activeMissions(state)];
  const wanted = asked.find(e => e.area === system);
  const here = visitorsNow(state).filter(v => v.area === system);
  const lock = lockedBy(state.found, system);
  const work = roomStates(state)[system].items.filter(i => i.kind === 'alarm' || i.kind === 'urgent' || i.kind === 'open');

  const look = (key, spot) => {
    open = key;
    const errand = asked.find(e => e.area === system && e.spot === key);
    const save = [...(state.found.has(spot.id) ? [] : [spot.id]), ...(errand ? [errand.id] : [])];
    if (!save.length) return rerender();
    for (const id of save) store.recordStory(id, '1', true);        // each one redraws
  };

  // Things that are their own picture glow in their real outline when you point at them.
  const lit = (e, key, on) => { const st = e.currentTarget.closest('.rv-stage'); st?.querySelector(`.rlayer[data-key="${key}"]`)?.classList.toggle('hot', on); e.currentTarget.closest('.room-view')?._stage?.hot(key, on); };
  const gone = new Set(takenIn(area.slug)), made = ROOM_LAYERS[area.slug];
  const props = (made || []).filter(k => !gone.has(k)).map(k => { const [cx, cy] = ROOM_SPOTS[area.slug][k];
    return el('img', { className: `rlayer${open === k ? ' lit' : ''}`, 'data-key': k, src: `img/rooms/${area.slug}/${k}.png`, alt: '', draggable: false, width: 1600, height: 900, style: `transform-origin:${cx}% ${cy}%` }); });
  const spots = Object.entries(area.spots).filter(([key]) => ROOM_SPOTS[area.slug][key]).map(([key, spot]) => {
    const [x, y, w, h] = ROOM_SPOTS[area.slug][key];
    const found = state.found.has(spot.id);
    return el('button', { type: 'button', id: `spot-${key}`, className: `spot ${spot.task && askedYet(spot.task, state.shift) && !probeState(spot.task).right ? 'has-code ' : ''}${spot.type}${found ? ' found' : ''}${open === key ? ' open' : ''}`, 'data-name': found || spot.type !== 'egg' ? spot.name : '',
      style: `left:${x}%;top:${y}%;width:${w}%;height:${h}%`, 'aria-label': found || spot.type !== 'egg' ? spot.name : 'Something here', title: found ? spot.name : '',
      onmouseenter: e => lit(e, key, true), onmouseleave: e => lit(e, key, false), onfocus: e => lit(e, key, true), onblur: e => lit(e, key, false),
      onclick: () => { pending = key; queueFx(area.slug, key); look(key, spot); } }, el('i', { 'aria-hidden': 'true' }));
  });

  return el('div', { className: 'stack explore' },
    el('div', { className: 'row between' }, el('a', { href: '#/inside', textContent: '← Station' }),
      el('div', { className: 'row tight room-step' }, el('a', { className: 'button', href: roomHref(step(-1)), textContent: `‹ ${ROOMS[step(-1)].name}` }),
        el('a', { className: 'button', href: roomHref(step(1)), textContent: `${ROOMS[step(1)].name} ›` }))),
    el('div', { className: 'chat-head' },
      el('div', {}, el('h1', { textContent: name }), text('div', 'muted', area.blurb)),
      el('div', { className: 'row tight' }, chip(`${tally(state.found, Object.values(area.spots))} found`),
        )),
    el('div', { className: 'room-now', 'aria-label': 'On the camera now' }, text('span', 'live-dot', '● LIVE'),
      ...(lock ? [text('span', 'muted', 'No signal')] : actorsNow(state).filter(p => p.area === system && p.who).map(p => el('span', { className: 'live-chip' }, el('img', { src: faceOf(p.who), alt: '', width: 24, height: 24 }), text('b', '', NAMES[p.who]), ` ${p.errand ? 'is waiting for you' : p.doing}`))),
      !lock && !actorsNow(state).some(p => p.area === system && p.who) && text('span', 'muted', 'Nobody in here right now')),
    work.map(({ ticket: t, incident }) => el('a', { className: `room-work${incident ? ' hot' : ''}`, href: ticketHref(t, incident) },
      el('strong', { textContent: t.title }), text('span', '', incident ? 'Broken now. Fix it →' : 'Open ticket →'))),
    !lock && callsIn(state, system),
    met && el('div', { className: 'visitor-card met' }, face(met.who, 'small'), el('span', {}, el('strong', { textContent: PEOPLE[met.who][0] }), text('span', '', met.hello),
      el('a', { href: roomHref(met.area), textContent: `Secret mission: ${met.ask} →` }))),
    here.map(v => el('div', { className: 'visitor-card' }, face(v.who, 'small'), el('span', {}, el('strong', { textContent: `${PEOPLE[v.who][0]} is here` }),
      text('span', '', 'Out on the station, away from the feed. They look like they want a word.')),
      button(`Talk to ${PEOPLE[v.who][0]}`, () => { met = v.mission; store.recordStory(v.mission.met, '1', true); }, 'primary'))),
    wanted && el('div', { className: `errand${wanted.secret ? ' secret' : ''}` }, face(wanted.who, 'small'), el('span', {}, el('strong', { textContent: wanted.secret ? `${PEOPLE[wanted.who][0]} · secret mission` : PEOPLE[wanted.who][0] }), text('span', '', wanted.ask), text('span', 'pays', '◈ Pays a Perfect Testing token'))),
    state.errands.some(e => e.tour) && !wanted?.tour && el('p', { className: 'okafor-tip muted' }, face('okafor', 'tiny'), ' Okafor: Click on things. Not everything is marked.'),
    lock ? el('div', { className: 'room-locked panel' }, el('strong', { textContent: `${name.includes('’s') ? name : `The ${name}`} door is locked.` }), text('p', '', `Its control is faulty: “${lock.name}”. Fix the code in Station controls and the door opens.`), el('a', { className: 'button primary', href: '#/controls', textContent: 'Open Station controls →' }))
      : (() => {
        const live = layers({ system, slug: area.slug, state, mood: moodNow(state) });
        const stageEl = el('div', { className: 'rv-stage' }, el('img', { src: made ? `img/rooms/${area.slug}/bg.jpg` : `img/rooms/${area.slug}.jpg`, alt: `Inside ${name}. ${area.blurb}`, width: 1600, height: 900 }), props, live.nodes, spots);
        const view = el('div', { className: `room-view${fresh ? ' enter' : ''}` }, stageEl);
        const spot = open && area.spots[open];
        const close = () => pullOut(view, () => { open = null; zoomed = null; rerender(); });
        if (spot) {
          const f = pushIn(view, ROOM_SPOTS[area.slug][open], zoomed === open); zoomed = open;
          view.append(card(system, state, rerender, f.side, close));
        } else { zoomed = null; view.append(text('div', 'rv-hint', 'Click anything. Not everything is marked.')); }
        view.append(el('button', { type: 'button', className: 'rv-sound', onclick: e => { setSound(!soundOn()); e.currentTarget.textContent = soundOn() ? 'Sound on' : 'Sound off'; sfx('beep'); } }, soundOn() ? 'Sound on' : 'Sound off'));
        wireClose(view, () => !!open, close);
        flushFx(view, live);
        if (pending) { const k = pending; pending = null; requestAnimationFrame(() => moveProp(view, k)); }
        keepLive(view, { system, slug: area.slug, state, mood: moodNow(state), alarm: work.some(w => w.incident), gone: [...gone] });
        return view;
      })(),
    !lock && pocket(area.slug).length > 0 && el('div', { className: 'pocket' }, text('span', 'muted', 'In your pockets'), ...pocket(area.slug).map(p => el('button', { type: 'button', className: 'pocket-item', title: p.home ? 'Put it back' : `Belongs in ${p.slug}`, disabled: !p.home,
      onclick: () => { setTaken(p.slug, p.key, false); queueFx(p.slug, p.key, 'back'); rerender(); } }, thumb(p.slug, p.key), el('span', {}, text('b', '', p.item[1]), text('small', '', p.home ? 'Put back' : 'Carrying'))))));
}

// The last few things you decided about this room, and whether they are holding.
function callsIn(state, system) {
  const latest = new Map();           // ticket -> its most recent call
  for (const l of state.log) if (l.ticket.system === system && !l.collapsed) latest.set(l.ticket, l);
  const calls = [...latest.values()].slice(-3);
  return calls.length > 0 && el('div', { className: 'room-calls', 'aria-label': 'What your calls did here' }, calls.map(l => {
    const broken = l.quality === 'wrong' || state.incidents.some(i => i.ticket === l.ticket);
    return el('a', { className: `room-call${broken ? ' broken' : ''}`, href: ticketHref(l.ticket, l.incident) },
      el('img', { src: `img/scenes/${l.ticket.id}-${broken ? 'bad' : 'good'}.jpg`, alt: '', width: 96, height: 54, loading: 'lazy' }),
      el('span', {}, el('strong', { textContent: l.ticket.title }), text('small', '', broken ? 'Your call: still broken' : 'Your call: holding')));
  }));
}

// What you are looking at: a note beside the close-up.
function card(system, state, rerender, side, close) {
  const shift = state.shift;
  const slug = AREAS[system].slug, grab = open && takeOf(slug, open), held = open && takenIn(slug).includes(open);
  const spot = AREAS[system].spots[open];
  const done = [...ERRANDS, ...MISSIONS].find(e => e.area === system && e.spot === open && state.found.has(e.id));
  const kind = spot.type === 'egg' ? 'Hidden thing' : spot.face ? 'Portrait' : spot.type === 'item' ? 'Keepsake' : 'Look closer';
  return note({ eyebrow: kind, title: spot.name, body: spot.text, side, onClose: close, extra: [
    spot.task && askedYet(spot.task, shift) && probeNode(spot.task, rerender),
    spot.face && el('img', { className: 'rv-face', src: `img/avatars/${spot.face}.jpg`, alt: '', width: 72, height: 72 }),
    done && el('p', { className: 'rv-good' }, el('strong', { textContent: `${PEOPLE[done.who][0]}: ` }), `${done.thanks} Crew trust up, plus a Perfect Testing token.`),
    grab && el('div', { className: 'rv-actions' }, button(held ? `Put ${grab[1].replace(/^The /, 'the ')} back` : `Take ${grab[1].replace(/^The /, 'the ')}`, () => { setTaken(slug, open, !held); queueFx(slug, open, held ? 'back' : 'take'); rerender(); }, 'primary')),
    spot.face && (myFace() === spot.face ? text('p', 'rv-muted', 'This is your profile picture.') : el('div', { className: 'rv-actions' }, button('Use as profile picture', () => { saveFace(spot.face); rerender(); }, 'primary'))),
  ] });
}
