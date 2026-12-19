// The collection: every secret in the game in one place, found or not, with a hint for the ones you have not found.
// The portraits were the first kind. The rest are things in the rooms, sightings on the cameras, lines typed at the
// console, favours the crew only ask outside, and the station controls. Titles are earned from them.
import { AREAS } from './explore-data.js';
import { SIGHTINGS } from './activity.js';
import { COMMANDS, CONTROLS } from './controls.js';
import { MISSIONS } from './secrets.js';
import { PEOPLE } from './story-data.js';
import { placesIn } from './world.js';

const TITLE = 'wcib.title';
export const myTitle = () => { try { return localStorage.getItem(TITLE) ?? ''; } catch { return ''; } };
export const saveTitle = title => { try { localStorage.setItem(TITLE, title); } catch {} };

const spots = act => Object.entries(AREAS).filter(([, a]) => (a.act ?? 1) <= act).flatMap(([area, a]) => Object.values(a.spots).map(s => ({ ...s, area })));

export function groups(state) {
  const f = state.found, act = state.act.id;
  const room = a => `Look around the ${a === 'Habitat' ? 'Quarters' : a === 'Logistics' ? 'Rover bay' : a === 'Water' ? 'Water plant' : a}.`;
  return [
    { key: 'faces', name: 'Portraits', blurb: 'Faces to wear. Some are people.', items: spots(act).filter(s => s.face).map(s => ({ id: s.id, name: s.name, text: s.text, hint: room(s.area) })) },
    { key: 'hidden', name: 'Hidden things', blurb: 'No marker. You have to notice.', items: spots(act).filter(s => s.type === 'egg').map(s => ({ id: s.id, name: s.name, text: s.text, hint: room(s.area) })) },
    { key: 'cameras', name: 'Caught on camera', blurb: 'Watch the feeds. Some only show at night.', items: SIGHTINGS.filter(s => (s.act ?? 1) <= act).map(s => ({ id: s.id, name: s.name, text: s.text, hint: `Watch the ${s.area} camera${s.night ? ' on night vision' : ''}.` })) },
    { key: 'console', name: 'Typed at the console', blurb: 'The station console answers some things nobody told you about.', items: COMMANDS.map(c => ({ id: c.id, name: 'A console line', text: c.say.join(' '), hint: 'Try typing something a programmer would say. Or a cat.' })) },
    { key: 'crew', name: 'Crew secrets', blurb: 'People say things outside they never say on the feed.', items: MISSIONS.filter(m => (m.act ?? 1) <= act).map(m => ({ id: m.id, name: `${PEOPLE[m.who][0]}’s favour`, text: m.thanks, hint: `Catch ${PEOPLE[m.who][0]} out on the map.` })) },
    { key: 'places', name: 'Out on Mars', blurb: 'Past the fence. Pan the world map and the fog clears.', items: placesIn(act).map(p => ({ id: p.id, name: p.name, text: p.text, hint: 'Explore the world map. Drag it to survey new ground.' })) },
    { key: 'controls', name: 'Station controls', blurb: 'Fix the code, run the station.', items: CONTROLS.filter(c => (c.act ?? 1) <= act).map(c => ({ id: c.id, name: c.name, text: c.learned, hint: `Open Station controls and fix the ${c.name.toLowerCase()}.` })) },
  ].map(g => ({ ...g, items: g.items.map(i => ({ ...i, found: f.has(i.id) })) }));
}

// Earned from what you have found. `how` is shown until you have it.
export function titles(state) {
  const f = state.found, g = Object.fromEntries(groups(state).map(x => [x.key, x.items]));
  const n = key => g[key].filter(i => i.found).length, all = key => g[key].every(i => i.found);
  return [
    { name: 'Wall Whisperer', how: 'Find who lives behind the kitchen.', earned: f.has(605) },
    { name: 'Biscuit’s Person', how: 'Find a portrait of the cat.', earned: f.has(611) },
    { name: 'Night Owl', how: 'Catch something on night vision.', earned: g.cameras.some(i => i.found && SIGHTINGS.find(s => s.id === i.id)?.night) },
    { name: 'Camera Shy', how: 'Catch three sightings.', earned: n('cameras') >= 3 },
    { name: 'Root Access', how: 'Fix every control.', earned: all('controls') },
    { name: 'Shell Shocked', how: 'Find three console secrets.', earned: n('console') >= 3 },
    { name: 'Confidant', how: 'Do three secret favours.', earned: n('crew') >= 3 },
    { name: 'Everything Seen', how: 'Find every hidden thing.', earned: all('hidden') },
    { name: 'Station Legend', how: 'Find 40 secrets of any kind.', earned: Object.values(g).flat().filter(i => i.found).length >= 40 },
  ];
}
