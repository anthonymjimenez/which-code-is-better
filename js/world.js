// Mars beyond the fence. A 3200 x 2000 world with the station in the middle. Ground is fogged until you have surveyed it
// (panning the map surveys what is under the middle of your screen), places out there turn up in the fog, and now and then
// the clock sends a signal, a dust devil or a meteor across it.
export const W = 6400, H = 4000, CELL = 200, STATION = { x: 2700, y: 1690 };
export const HOME = { x: STATION.x + 790, y: STATION.y + 470 };          // the rover bay

// Places you can only find by exploring. `at` is the first shift they are out there; `act` the act they belong to.
// `visit` ones you can get out at and look around inside. `lead` is what the crew have heard about it.
export const PLACES = [
  { id: 881, visit: 'site-lander', icon: 'lander', name: 'Ares-0, the first lander', x: 700, y: 640, at: 0, lead: 'Okafor keeps a photo of a lander nobody has logged.', text: 'The first thing anyone landed here. Its panels are buried to the knees. Someone has scratched “MIND THE GAP” into the leg, and under it, smaller, “which gap”.', crop: [10, 70] },
  { id: 884, visit: 'site-ship', icon: 'ship', name: 'A very small ship', x: 800, y: 3200, at: 0, lead: 'Jo swears something purple went past the window and landed.', text: 'A ship the size of a rover, nose in the dust. The hatch is open, and the cockpit is full of purple smudges. On the dashboard is a sticker of a toaster.', crop: [30, 90] },
  { id: 886, icon: 'rock', name: 'The singing rock', x: 3400, y: 3700, at: 0, lead: 'Marcus: “At night the south hums. It is resonance. It is resonance.”', text: 'Stand next to it when the wind turns and it plays one long note. Marcus says it is resonance. Marcus has been out here four times.', crop: [50, 80] },
  { id: 887, icon: 'turbine', name: 'The wind farm', x: 1500, y: 1500, at: 0, lead: 'The power log shows a few watts coming from nowhere in the north-west.', text: 'Three turbines, still turning, wired to nothing. The power log has been counting their watts for years. Someone sprayed “THANKS” on the nearest tower.', crop: [80, 30] },
  { id: 889, icon: 'lake', name: 'The frozen lake', x: 1300, y: 2400, at: 1, lead: 'An old survey shows a flat white patch due west of the station.', text: 'A perfectly flat disc of ice, ringed with salt. Three long cracks cross it. Something wrote its name in the frost, and the frost has not yet forgotten.', crop: [75, 55] },
  { id: 890, icon: 'arch', name: 'The stone arch', x: 2000, y: 3300, at: 1, lead: 'A natural arch shows on the old satellite pass, south-west.', text: 'Wind made this, over a very long time, and then politely stopped. If you stand under it at noon your shadow is the wrong shape.', crop: [35, 70] },
  { id: 882, visit: 'site-cave', icon: 'cave', name: 'The ice cave', x: 5500, y: 700, at: 1, lead: 'Okafor’s old map has a blue smudge in the far north-east.', text: 'A cave mouth breathing cold. Inside, the ceiling is a single sheet of ice, and in it, very clearly, a handprint. Too many fingers. Not yours.', crop: [80, 60] },
  { id: 885, icon: 'rover', name: 'Rover Zero', x: 3100, y: 260, at: 1, lead: 'The rover’s own log mentions “the one before me”, due north.', text: 'The rover before the rover. Its log still runs. The last entry reads “Left the lights on for whoever is next.” The lights are on.', crop: [90, 50] },
  { id: 896, icon: 'lighthouse', name: 'The lighthouse', x: 400, y: 2000, at: 2, lead: 'There is a lighthouse far to the west. There is no sea.', text: 'A striped lighthouse at the edge of the world, sweeping a beam over nothing. Its logbook has one entry per night: “Still no ships. Still here.”', crop: [5, 50] },
  { id: 895, icon: 'dig', name: 'The dig site', x: 6000, y: 2000, at: 2, lead: 'Sana asked, quietly, whether Mars ever had anything alive. Then she asked about the east.', text: 'A trench, a tent, and a row of small white bones laid out in order. Whoever dug them up has labelled each one “probably a cat”.', crop: [95, 50] },
  { id: 883, visit: 'site-dish', icon: 'dish', name: 'The listening dish', x: 5600, y: 3200, at: 2, lead: 'A dish nobody put on the maintenance list is listening to the ground.', text: 'A dish nobody put on the maintenance list. It is pointed at the ground. It has been listening to the ground for a long time, and it says the ground is humming.', crop: [60, 20] },
  { id: 898, icon: 'slab', name: 'The black slab', x: 3900, y: 3800, at: 2, lead: 'Wick keeps drawing the same tall dark rectangle. Always to the south.', text: 'A tall black slab, perfectly smooth, with one small gold light in its face. It is warm. It hums three notes. Then it stops, politely.', crop: [55, 95] },
  { id: 1881, act: 2, icon: 'leaf', name: 'The green patch', x: 4600, y: 420, at: 3, lead: 'The census drone reports a colour it does not have a word for. Green.', text: 'A circle of green, in all that red. Something grows here that nobody planted. It leans toward the station like a plant toward a window.', crop: [20, 40] },
  { id: 1885, act: 2, icon: 'scope', name: 'The ruined observatory', x: 1100, y: 900, at: 4, lead: 'Priya’s old notes mention a dome she never finished. North-west.', text: 'A dome that lost its roof, a telescope still pointing home. A sticky note on the eyepiece says: “Look. I dare you.” It is in Priya’s handwriting.', crop: [8, 30] },
  { id: 1883, act: 2, visit: 'site-shelter', icon: 'shelter', name: 'The storm shelter', x: 6050, y: 1300, at: 5, lead: 'When the dust comes, the old maps point east, to a shelter.', text: 'Somebody built a shelter here and stocked it for twelve. There is a note: “For the ones who come after. Be kind to the cat.”', crop: [40, 60] },
];
export const placesIn = act => PLACES.filter(p => (p.act ?? 1) <= act);
// Which way and how far, from a point, as the crew would say it.
const DIRS = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
export const bearing = (x1, y1, x2, y2) => Math.atan2(y2 - y1, x2 - x1);
export const compass = (x1, y1, x2, y2) => DIRS[((Math.round(bearing(x1, y1, x2, y2) / (Math.PI / 4)) % 8) + 8) % 8];
export const km = d => (d * .003).toFixed(1);

// Pipes between the work areas, by layer. Dots run along them in the direction the thing flows.
export const LAYERS = {
  power: { name: 'Power', icon: 'bolt', colour: '#ffd24a', links: [['Power', 'Fabrication'], ['Power', 'Logistics'], ['Power', 'Airlocks'], ['Fabrication', 'Life support']] },
  air: { name: 'Air', icon: 'wind', colour: '#8fe3ee', links: [['Oxygen', 'Life support'], ['Life support', 'Habitat'], ['Habitat', 'Kitchen'], ['Life support', 'Pressure'], ['Pressure', 'Airlocks']] },
  water: { name: 'Water', icon: 'drop', colour: '#5aa8ff', links: [['Water', 'Kitchen'], ['Water', 'Cold store'], ['Kitchen', 'Medical'], ['Water', 'Oxygen']] },
};

const mix = n => { n = Math.imul(n ^ (n >>> 15), 2246822519); n = Math.imul(n ^ (n >>> 13), 3266489917); return (n ^ (n >>> 16)) >>> 0; };
export const WINDOW_MS = 60000;
// What the world is doing in this minute. Everyone gets the same one.
export function eventNow(now = Date.now()) {
  const win = Math.floor(now / WINDOW_MS), h = mix(win * 7 + 3), into = (now % WINDOW_MS) / 1000;
  const kind = ['ping', 'devil', 'meteor', 'ping', 'devil'][h % 5];
  const x = 300 + (mix(win * 3 + 1) % (W - 600)), y = 250 + (mix(win * 5 + 2) % (H - 500));
  return { win, kind, x, y, into, ends: WINDOW_MS / 1000 - into, from: [x, y], to: [W - x, H - y] };
}

const KEY = 'wcib.world2';
const mem = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const put = m => { try { localStorage.setItem(KEY, JSON.stringify(m)); } catch { /* private mode */ } };
export const surveyed = () => new Set(mem().fog || []);
export const cellOf = (x, y) => `${Math.floor(x / CELL)},${Math.floor(y / CELL)}`;
// Clears the fog around a point. Returns how many cells were new.
export function survey(x, y, r = 300) {
  const m = mem(), fog = new Set(m.fog || []), before = fog.size, c = Math.ceil(r / CELL);
  for (let i = -c; i <= c; i++) for (let j = -c; j <= c; j++) {
    const cx = Math.floor(x / CELL) + i, cy = Math.floor(y / CELL) + j;
    if (cx < 0 || cy < 0 || cx >= W / CELL || cy >= H / CELL) continue;
    if (Math.hypot((cx + .5) * CELL - x, (cy + .5) * CELL - y) <= r) fog.add(`${cx},${cy}`);
  }
  m.fog = [...fog]; put(m); return fog.size - before;
}
export const roverAt = () => mem().rover || { ...HOME, h: Math.PI * .75 };
export const parkRover = r => { const m = mem(); m.rover = r; put(m); };
export const layersOn = () => mem().layers || ['power'];
export const setLayers = l => { const m = mem(); m.layers = l; put(m); };
export const clearedShare = () => surveyed().size / ((W / CELL) * (H / CELL));
// The station itself is always known.
export function seedFog() { if (!(mem().fog || []).length) survey(STATION.x + 500, STATION.y + 310, 700); }

// Things you pass while driving (baked into img/world.jpg by render/world_poi.py). Seeing one is its own small reward.
export const SIGHTS = [
  [2500, 1000, 'Someone stacked these. The wind does not stack.', 'A cairn'],
  [3700, 1000, 'A flag, bleached white by years of sun.', 'A faded flag'],
  [2300, 2350, 'A toolbox, lid open. No name on it.', 'A toolbox'],
  [3900, 3150, 'A solar panel, snapped off something much larger.', 'A broken panel'],
  [1700, 2750, 'A survey beacon, still blinking after all this time.', 'A beacon'],
  [4500, 2050, 'A core drill someone walked away from mid-hole.', 'A core drill'],
  [3000, 3350, 'Rocks laid in a spiral. Neat. Deliberate.', 'A stone spiral'],
  [3600, 520, 'A hatch set in the ground. Welded shut from the outside.', 'A sealed hatch'],
  [1900, 1200, 'A bent antenna, still pointing at the station.', 'A bent antenna'],
  [5000, 2900, 'A spool of red cable that runs off into the dust.', 'A cable spool'],
  [800, 1500, 'Crates under a tarp. The tarp is brand new.', 'Covered crates'],
  [4400, 1600, 'A weather mast. Its log stops mid-sentence.', 'A weather mast'],
  [2600, 3750, 'A census drone, face down. Its light is still on.', 'A fallen drone'],
  [3600, 3350, 'A survey tent, folded flat by a storm.', 'A flattened tent'],
  [2900, 520, 'Oxygen cylinders, all of them full.', 'Oxygen cylinders'],
  [1300, 3550, 'A rover wheel, half buried. Not ours.', 'A rover wheel'],
  [4000, 720, 'A ladder up to nothing at all.', 'A ladder'],
  [5000, 1450, 'A ring of standing stones, knee high.', 'Standing stones'],
].map(([x, y, line, name], i) => ({ i, x, y, line, name }));
export const sightsSeen = () => new Set(mem().sights || []);
export const markSight = i => { const m = mem(), a = new Set(m.sights || []); a.add(i); m.sights = [...a]; m.sightAt = { ...(m.sightAt || {}), [i]: m.sightAt?.[i] ?? Date.now() }; put(m); };
export const sightTime = i => mem().sightAt?.[i] ?? 0;

// Supply caches: sealed crates scattered over the plain. Driving over one tops up the rover's battery, so a long trip is
// something you plan (and the scan pulse is how you find them). Positions come from a fixed hash, the same for everyone.
export const CACHE_BOOST = 22;
export const CACHES = Array.from({ length: 16 }, (_, i) => {
  let x, y, n = 0;
  do { x = 350 + (mix(i * 11 + 5 + n) % (W - 700)); y = 300 + (mix(i * 17 + 9 + n) % (H - 600)); n += 101; }
  while (Math.hypot(x - STATION.x - 500, y - STATION.y - 310) < 700 || PLACES.some(p => Math.hypot(p.x - x, p.y - y) < 260) || SIGHTS.some(s => Math.hypot(s.x - x, s.y - y) < 200));
  return { i, x, y };
});
export const cachesTaken = () => new Set(mem().caches || []);
export const takeCache = i => { const m = mem(), a = new Set(m.caches || []); a.add(i); m.caches = [...a]; put(m); };
