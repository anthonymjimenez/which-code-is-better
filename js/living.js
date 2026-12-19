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
  if (areas.includes('Logistics')) out.push({ key: 'rover', kind: 'rover', area: storm ? 'Logistics' : areas[mix(slot >> 1) % areas.length], doing: storm ? 'parked until the dust passes' : 'out on a supply run' });
  return out;
}
export { faceOf, NAMES };
