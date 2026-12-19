// A station with people in it. Where the crew are, what they are doing and what the cameras catch changes
// every few seconds, but is worked out from the clock alone, so two screens at the same moment agree.
import { SHIFTS } from './acts.js';
import { areasIn } from './explore-data.js';
import { crewIn } from './talks.js';
import { visitorsNow, wickHere } from './secrets.js';
import { lockedBy } from './controls.js';
import { PEOPLE } from './story-data.js';

export const SLOT_MS = 12000;
export const slotOf = (now = Date.now()) => Math.floor(now / SLOT_MS);
const mix = n => { n = Math.imul(n ^ (n >>> 15), 2246822519); n = Math.imul(n ^ (n >>> 13), 3266489917); return (n ^ (n >>> 16)) >>> 0; };
const salt = s => [...s].reduce((a, c) => a * 31 + c.charCodeAt(0), 7);

// Where each one tends to be, and what they are doing there (any room not listed gets a generic line).
const WHO = {
  okafor: { homes: ['Airlocks', 'Pressure', 'Life support', 'Kitchen'], does: ['checking a clipboard twice', 'looking at the ceiling on purpose', 'reading the safety record', 'drinking coffee she says she did not make'] },
  marcus: { homes: ['Water', 'Power', 'Fabrication', 'Logistics'], does: ['arguing with a valve', 'holding a wrench like a question', 'hiding a snack', 'reading a manual upside down'] },
  jo: { homes: ['Kitchen', 'Logistics', 'Oxygen', 'Habitat'], does: ['making toast, carefully', 'counting crates under her breath', 'naming an algae column', 'writing something she hides when you look'] },
  sana: { act: 2, homes: ['Medical', 'Habitat', 'Cold store'], does: ['counting vials', 'taking a pulse that is not there', 'refilling the sweets jar'] },
  pim: { act: 2, homes: ['Ship', 'Fabrication', 'Habitat', 'Kitchen'], does: ['humming in a key nobody has named', 'inspecting a sock', 'asking what a button is for', 'making a name badge'] },
  hab: { homes: ['Life support', 'Power', 'Pressure', 'Logistics'], does: ['running a diagnostic, loudly', 'announcing the toast count to nobody', 'rolling quietly towards a problem', 'updating a log nobody asked for'] },
  wick: { wick: true, homes: ['Kitchen', 'Habitat', 'Oxygen', 'Water'], does: ['pretending to be a vent', 'stealing a biscuit, politely', 'waving from a grille', 'hiding, badly'] },
  biscuit: { pet: true, homes: ['Habitat', 'Kitchen', 'Cold store', 'Medical'], does: ['asleep, upside down', 'sitting on something important', 'staring at nothing', 'being weighed, against her wishes'] },
};
export const NAMES = { biscuit: 'Biscuit', ...Object.fromEntries(Object.entries(PEOPLE).map(([k, v]) => [k, v[0]])) };
export const faceOf = who => (who === 'biscuit' ? 'img/avatars/cat.jpg' : `img/crew-${who}.jpg`);

// Who is in which room at this moment. Wanderers on the map are always where the map says they are.
export function crewAt(state, slot = slotOf()) {
  // A room with a dead door and a dead camera has nobody in it.
  const areas = new Set(areasIn(state.act.id).map(([key]) => key).filter(key => !lockedBy(state.found, key)));
  const storm = !state.cleared && SHIFTS[Math.min(state.shift, SHIFTS.length - 1)].storm;
  const out = new Map();
  for (const v of visitorsNow(state)) out.set(v.who, { who: v.who, area: v.area, doing: 'wants a word', wandering: true });
  for (const [who, b] of Object.entries(WHO)) {
    if (out.has(who) || (b.act ?? 1) > state.act.id || (b.wick ? !wickHere(state) : !b.pet && !crewIn(state.act.id).includes(who))) continue;
    const homes = (storm ? ['Habitat', 'Life support'] : b.homes).filter(a => areas.has(a));
    // each person moves on their own beat (36 to 72 seconds in a place) so the same faces do not always share a room, and routines have time to play
    const own = Math.floor((slot + salt(who) % 6) / (3 + salt(who) % 4));
    const h = mix(own * 7 + salt(who));
    out.set(who, { who, area: homes[h % homes.length], doing: storm ? 'sheltering, doors shut' : b.does[(h >>> 8) % b.does.length] });
  }
  return [...out.values()];
}

// Things only a camera catches. Each one has a room, and some only show on night vision.
export const SIGHTINGS = [
  { id: 831, area: 'Kitchen', night: true, name: 'The vent, from outside', text: 'A purple shape in the grille gives the camera a thumbs-up. Wick has found his own feed.' },
  { id: 832, area: 'Habitat', night: false, name: 'Biscuit, asleep', text: 'Biscuit is asleep on Jo’s pillow, upside down. She is not in the weighing queue. She would like that noted.' },
  { id: 833, area: 'Power', night: true, name: 'Null at the wheel', text: 'Null the hamster is running in the wheel. The station lights flicker in time. Marcus has never noticed.' },
  { id: 834, area: 'Life support', night: true, name: 'The chair', text: 'Priya’s old chair turns a quarter turn by itself, then stops. Nobody mentions it.' },
  { id: 835, area: 'Fabrication', night: false, name: 'A tiny hat', text: 'The fabricator prints a very small hat. Nobody asked it to. It is exactly the toaster’s size.' },
  { id: 836, act: 2, area: 'Ship', night: true, name: 'Three notes', text: 'The ship hums three notes, then the window shows somewhere green. Then it shows the station again.' },
];

// What each camera shows right now. A sighting turns up on roughly one slot in four, and stays for that slot.
export function sightingsAt(state, slot = slotOf(), night = false) {
  return SIGHTINGS.filter(s => (s.act ?? 1) <= state.act.id && (!s.night || night) && mix(slot * 5 + s.id) % 4 === 0);
}
