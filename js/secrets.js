// The side of the station nobody put on a ticket: crew who wander out onto the map, and what they will only say outside.
// Meet one (an id from 870) and they hand you a secret mission (an id from 860). Both are saved with your finds, so they
// never collide with tickets, and the 805 errand with Okafor has to be done first: it is how you learn the map at all.
import { SHIFTS } from './acts.js';
import { crewIn } from './talks.js';
import { areasIn } from './explore-data.js';
import { lockedBy } from './controls.js';

export const TOUR = 805;                    // the first errand: Okafor walks you round the station
export const WICK = 'wick';                 // the alien in the walls, who joins the crew when the tour is done

export const MISSIONS = [
  { id: 861, met: 871, who: 'marcus', area: 'Water', spot: 'toolbox', find: 624,
    hello: 'oh good, it is you. shh. I hid snacks in the water plant toolbox and need to know they survived.',
    ask: 'Look in my toolbox in the Water plant. Tell nobody what is in it.', thanks: 'Nine wrappers. Zero snacks. I have been robbed by past me.' },
  { id: 862, met: 872, who: 'jo', area: 'Habitat', spot: 'diary', find: 613,
    hello: 'hi!! can you check something? quietly? I left my notebook in the Quarters and if anyone reads page one I will cease to exist.',
    ask: 'Find Jo’s notebook in the Quarters before somebody reads it.', thanks: 'You read it, did you. …I will pay you in a token and some dignity.' },
  { id: 863, met: 873, who: 'okafor', area: 'Airlocks', spot: 'window', find: 683,
    hello: 'I come out here to think. Do me a favour. Look out of the airlock porthole and tell me what you see.',
    ask: 'Look through the porthole in the Airlocks. Okafor wants to know if the ship is still visible.', thanks: 'Red to the horizon. Good. Keep it between us.' },
  { id: 864, met: 874, who: 'hab', area: 'Power', spot: 'hamster', find: 691,
    hello: 'I would like independent verification that Null is alive. I cannot check. He is in the power plant and I am afraid.',
    ask: 'Check on Null the generator hamster, in the Power plant.', thanks: 'Output: not zero, not undefined. I will tell the doors.' },
  { id: 865, met: 875, who: 'sana', act: 2, area: 'Cold store', spot: 'vials', find: 673,
    hello: 'Between us: could you count the vaccines for me? I would count them myself, but I keep getting a different number.',
    ask: 'Count the vaccine shelf in the Cold store, for Sana.', thanks: 'All there. My count was wrong, not the shelf. Thank you.' },
  { id: 866, met: 876, who: 'pim', act: 2, area: 'Ship', spot: 'jars', find: 1605,
    hello: 'I am keeping specimens. In jars. Would you look at them and tell me whether they are specimens or lunch?',
    ask: 'Look at Pim’s specimen jars in the Ship.', thanks: 'Specimens. Marcus’s wrapper is a specimen. This has made his day, I am told.' },
];
export const missionById = new Map(MISSIONS.map(m => [m.id, m]));

const mix = n => { n = Math.imul(n ^ (n >>> 15), 2246822519); n = Math.imul(n ^ (n >>> 13), 3266489917); return (n ^ (n >>> 16)) >>> 0; };

const tourDone = state => state.found.has(TOUR);
// Wick is on the crew from the first minute (he lives in the walls behind the kitchen); the tour only teaches you the map.
export const wickHere = () => true;

// Who is out on the map right now. Same shift and same work done means the same people in the same places,
// so a reload never shuffles them, and meeting one only removes that one. Nobody goes outside in a dust storm.
export function visitorsNow(state) {
  if (state.cleared || !tourDone(state) || SHIFTS[Math.min(state.shift, SHIFTS.length - 1)].storm) return [];
  const pool = MISSIONS.filter(m => (m.act ?? 1) <= state.act.id && crewIn(state.act.id).includes(m.who));
  if (!pool.length || pool.every(m => state.found.has(m.met))) return [];
  const done = state.log.filter(l => l.shift === state.shift).length;
  const seed = state.shift * 13 + done;
  const roll = mix(seed + 7) % 10;
  const count = roll < 3 ? 0 : roll < 8 ? 1 : 2;
  const areas = areasIn(state.act.id).map(([key]) => key).filter(key => !lockedBy(state.found, key));
  const out = [];
  for (let i = 0; i < Math.min(count, pool.length); i++) {
    const m = pool.splice(mix(seed * 31 + i) % pool.length, 1)[0];
    const here = areas.filter(a => a !== m.area);
    if (!state.found.has(m.met)) out.push({ who: m.who, area: here[mix(seed * 17 + i) % here.length], mission: m });
  }
  return out;
}

// Secret missions you have been given and not yet done, shaped like errands so the same screens can show them.
export const activeMissions = state => MISSIONS.filter(m => state.found.has(m.met) && !state.found.has(m.id)).map(m => ({ ...m, secret: true }));
