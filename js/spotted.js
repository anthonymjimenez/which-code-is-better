// #spotted: photos taken around the station. Two things take them: what you find on the map, and how your calls turned out.
import { AREAS, areasIn } from './explore-data.js';
import { PEOPLE } from './story-data.js';
import { CAPTIONS } from './scenes.js';
import { isChoice } from './story.js';
import { placesIn, SIGHTS, sightsSeen, sightTime } from './world.js';

const roomSlug = Object.fromEntries(Object.entries(AREAS).map(([name, a]) => [name, a.slug]));
const hash = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

// Each room's regulars: the person most likely to be standing there with a phone.
const HAUNT = { Kitchen: 'jo', Habitat: 'jo', Water: 'marcus', Medical: 'sana', 'Life support': 'priya', Oxygen: 'hab', Pressure: 'okafor', 'Cold store': 'jo',
  Airlocks: 'okafor', Power: 'marcus', Fabrication: 'marcus', 'Rover bay': 'marcus', Ship: 'pim' };

// `attempts` are the saved story answers (finds are saved the same way), so each photo has the time you found it.
export function photos(state, attempts, here) {
  const at = new Map();
  for (const a of attempts) if (!at.has(a.evalId)) at.set(a.evalId, a.at);
  const out = [];
  for (const [area, def] of areasIn(state.act.id)) for (const [key, spot] of Object.entries(def.spots)) {
    if (!state.found.has(spot.id)) continue;
    const who = [HAUNT[area], 'jo', 'hab'].find(w => here.has(w)) ?? 'hab';
    out.push({ at: at.get(spot.id) ?? 0, who, src: `img/spotted/${def.slug}-${key}.jpg`, caption: spot.name, line: spot.text, room: area, spot: true });
  }
  // What the rover's camera caught out on the map: the places you reached, and the small things you drove past.
  for (const p of placesIn(state.act.id)) if (state.found.has(p.id)) out.push({ at: at.get(p.id) ?? 0, who: 'hab', src: `img/spotted/world-${p.id}.jpg`, caption: p.name, line: `Rover camera, ${p.name.toLowerCase()}.`, room: 'Out on Mars', spot: true });
  const seen = sightsSeen();
  for (const q of SIGHTS) if (seen.has(q.i)) out.push({ at: sightTime(q.i), who: 'hab', src: `img/spotted/sight-${q.i}.jpg`, caption: q.name, line: q.line, room: 'On the way', spot: true });
  // The picture the station took of how a job ended.
  for (const l of state.log) {
    if (l.collapsed || l.incident || isChoice(l.ticket.kind) || !CAPTIONS[l.ticket.id]) continue;
    const good = l.quality !== 'wrong';
    out.push({ at: l.at, who: l.ticket.from, src: `img/scenes/${l.ticket.id}-${good ? 'good' : 'bad'}.jpg`, caption: CAPTIONS[l.ticket.id][good ? 1 : 2], line: good ? l.ticket.right : l.ticket.wrong, room: l.ticket.system, scene: true });
  }
  return out.sort((a, b) => a.at - b.at);
}
