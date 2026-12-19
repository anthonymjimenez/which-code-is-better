// The living map: who is standing where on the station right now. Crew drift between buildings, errand givers wait at the
// building they sent you to (with a ? over their head), and wanderers with a secret to share carry a ! until you reach them.
// All of it is worked out from the story and the clock, so the map, the cameras and the rooms always agree.
import { SHIFTS } from './acts.js';
import { areasIn } from './explore-data.js';
import { lockedBy } from './controls.js';
import { crewAt, slotOf, faceOf, NAMES } from './activity.js';
import { activeMissions } from './secrets.js';

const NEWEST = 2;
const mix = n => { n = Math.imul(n ^ (n >>> 15), 2246822519); n = Math.imul(n ^ (n >>> 13), 3266489917); return (n ^ (n >>> 16)) >>> 0; };

// What the light is like. Matches the station page's mood.
export function moodNow(state) {
  if (state.cleared) return 'dusk';
  const s = SHIFTS[Math.min(state.shift, SHIFTS.length - 1)];
  return s.storm ? 'storm' : s.name === 'Night cycle' ? 'dusk' : s.name === 'Morning' || s.name === 'Arrival' ? 'dawn' : 'day';
}

// Every figure on the map: { key, kind, who, area, bubble, ... }. Errand givers come first so nobody stands in two places.
export function actorsNow(state, slot = slotOf()) {
  const out = [];
  const given = new Set();
  const asks = [...state.errands.filter(e => e.tour), ...state.errands.slice(-NEWEST), ...activeMissions(state)];
  for (const e of asks) {
    if (given.has(e.who) || lockedBy(state.found, e.area) && !e.secret) continue;
    given.add(e.who);
    out.push({ key: `ask.${e.id}`, kind: 'errand', who: e.who, area: e.area, bubble: e.secret ? '✦' : '?', errand: e });
  }
  for (const p of crewAt(state, slot)) {
    if (given.has(p.who)) continue;
    out.push({ key: `crew.${p.who}`, kind: p.wandering ? 'visitor' : 'crew', who: p.who, area: p.area, bubble: p.wandering ? '!' : '', doing: p.doing });
  }
  const storm = !state.cleared && SHIFTS[Math.min(state.shift, SHIFTS.length - 1)].storm;
  const areas = areasIn(state.act.id).map(([k]) => k).filter(k => !lockedBy(state.found, k));
  // Little things that roam the rooms: sprites in img/roamers (render/roamers.py).
  for (const [id, name, homes, does] of BOTS) {
    // each one only turns up where it makes sense: Null stays in the power plant, the snowman in the cold store, the cleaners and carriers in the rooms they work
    const ok = areas.filter(k => homes.includes(k)); if (!ok.length) continue;
    const fixed = homes.length === 1, area = fixed ? ok[0] : storm ? (ok.includes('Habitat') ? 'Habitat' : ok[0]) : ok[mix((slot >> 1) * 3 + id.length * 17 + id.charCodeAt(0)) % ok.length];
    out.push({ key: `bot.${id}`, kind: 'bot', bot: id, name, area, doing: storm && !fixed ? 'docked until the dust passes' : does[mix((slot >> 2) + id.charCodeAt(1)) % does.length] });
  }
  return out;
}
export const BOTS = [
  ['scrub', 'Scrub', ['Kitchen', 'Habitat', 'Medical', 'Life support', 'Pressure', 'Oxygen', 'Water'], ['mopping a spot that is already clean', 'lost, and being brave about it', 'polishing one tile, again', 'apologising to a wall']],
  ['trundle', 'Trundle', ['Logistics', 'Fabrication', 'Kitchen', 'Cold store', 'Airlocks', 'Water'], ['delivering a crate to the wrong room', 'carrying something it will not explain', 'queueing behind itself', 'looking worried, as designed']],
  ['pip', 'Pip', ['Kitchen', 'Habitat', 'Life support', 'Medical', 'Oxygen', 'Fabrication', 'Logistics'], ['hovering with a parcel nobody ordered', 'bumping the ceiling politely', 'looking for a landing spot', 'delivering the same parcel again']],
  ['null', 'Null', ['Power'], ['rolling about in his ball, thrilled', 'running the backup generator, sort of', 'staring at a cable like a rival', 'putting the lights out of time on purpose']],
  ['snowman', 'The snowman', ['Cold store'], ['not melting', 'standing very still, on purpose', 'admiring the frost', 'being nobody’s responsibility']],
];
export { faceOf, NAMES };
