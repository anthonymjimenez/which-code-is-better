// Mars: the places and roadside things baked into img/world.jpg (by render/world.py and render/world_poi.py).
export const W = 6400, H = 4000, STATION = { x: 2700, y: 1690 };
export const HOME = { x: STATION.x + 790, y: STATION.y + 470 };          // the rover bay

// `lead` is what the crew have heard about a place. It shows as a rumour in the fog until you find it.
export const PLACES = [
  { id: 881, icon: 'lander', name: 'Ares-0, the first lander', x: 700, y: 640, lead: 'Okafor keeps a photo of a lander nobody has logged.', text: 'The first thing anyone landed here. Its panels are buried to the knees. Someone has scratched “MIND THE GAP” into the leg, and under it, smaller, “which gap”.', crop: [10, 70] },
  { id: 884, icon: 'ship', name: 'A very small ship', x: 800, y: 3200, lead: 'Jo swears something purple went past the window and landed.', text: 'A ship the size of a rover, nose in the dust. The hatch is open, and the cockpit is full of purple smudges. On the dashboard is a sticker of a toaster.', crop: [30, 90] },
  { id: 886, icon: 'rock', name: 'The singing rock', x: 3400, y: 3700, lead: 'Marcus: “At night the south hums. It is resonance. It is resonance.”', text: 'Stand next to it when the wind turns and it plays one long note. Marcus says it is resonance. Marcus has been out here four times.', crop: [50, 80] },
  { id: 887, icon: 'turbine', name: 'The wind farm', x: 1500, y: 1500, lead: 'The power log shows a few watts coming from nowhere in the north-west.', text: 'Three turbines, still turning, wired to nothing. The power log has been counting their watts for years. Someone sprayed “THANKS” on the nearest tower.', crop: [80, 30] },
  { id: 889, icon: 'lake', name: 'The frozen lake', x: 1300, y: 2400, lead: 'An old survey shows a flat white patch due west of the station.', text: 'A perfectly flat disc of ice, ringed with salt. Three long cracks cross it. Something wrote its name in the frost, and the frost has not yet forgotten.', crop: [75, 55] },
  { id: 890, icon: 'arch', name: 'The stone arch', x: 2000, y: 3300, lead: 'A natural arch shows on the old satellite pass, south-west.', text: 'Wind made this, over a very long time, and then politely stopped. If you stand under it at noon your shadow is the wrong shape.', crop: [35, 70] },
  { id: 882, icon: 'cave', name: 'The ice cave', x: 5500, y: 700, lead: 'Okafor’s old map has a blue smudge in the far north-east.', text: 'A cave mouth breathing cold. Inside, the ceiling is a single sheet of ice, and in it, very clearly, a handprint. Too many fingers. Not yours.', crop: [80, 60] },
  { id: 885, icon: 'rover', name: 'Rover Zero', x: 3100, y: 260, lead: 'The rover’s own log mentions “the one before me”, due north.', text: 'The rover before the rover. Its log still runs. The last entry reads “Left the lights on for whoever is next.” The lights are on.', crop: [90, 50] },
  { id: 896, icon: 'lighthouse', name: 'The lighthouse', x: 400, y: 2000, lead: 'There is a lighthouse far to the west. There is no sea.', text: 'A striped lighthouse at the edge of the world, sweeping a beam over nothing. Its logbook has one entry per night: “Still no ships. Still here.”', crop: [5, 50] },
  { id: 895, icon: 'dig', name: 'The dig site', x: 6000, y: 2000, lead: 'Sana asked, quietly, whether Mars ever had anything alive. Then she asked about the east.', text: 'A trench, a tent, and a row of small white bones laid out in order. Whoever dug them up has labelled each one “probably a cat”.', crop: [95, 50] },
  { id: 883, icon: 'dish', name: 'The listening dish', x: 5600, y: 3200, lead: 'A dish nobody put on the maintenance list is listening to the ground.', text: 'A dish nobody put on the maintenance list. It is pointed at the ground. It has been listening to the ground for a long time, and it says the ground is humming.', crop: [60, 20] },
  { id: 898, icon: 'slab', name: 'The black slab', x: 3900, y: 3800, lead: 'Wick keeps drawing the same tall dark rectangle. Always to the south.', text: 'A tall black slab, perfectly smooth, with one small gold light in its face. It is warm. It hums three notes. Then it stops, politely.', crop: [55, 95] },
  { id: 1881, icon: 'leaf', name: 'The green patch', x: 4600, y: 420, lead: 'The census drone reports a colour it does not have a word for. Green.', text: 'A circle of green, in all that red. Something grows here that nobody planted. It leans toward the station like a plant toward a window.', crop: [20, 40] },
  { id: 1885, icon: 'scope', name: 'The ruined observatory', x: 1100, y: 900, lead: 'Priya’s old notes mention a dome she never finished. North-west.', text: 'A dome that lost its roof, a telescope still pointing home. A sticky note on the eyepiece says: “Look. I dare you.” It is in Priya’s handwriting.', crop: [8, 30] },
  { id: 1883, icon: 'shelter', name: 'The storm shelter', x: 6050, y: 1300, lead: 'When the dust comes, the old maps point east, to a shelter.', text: 'Somebody built a shelter here and stocked it for twelve. There is a note: “For the ones who come after. Be kind to the cat.”', crop: [40, 60] },
];

// What you pass on the way. Seeing one is its own small reward.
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
