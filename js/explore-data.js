// What is inside each station area. Positions come from render/rooms.py (room-spots.js).
//   look    something to read            egg      hidden: no marker, you have to notice it
//   face    unlocks a profile picture (`face`)
// Find ids are saved with your answers: never reuse or renumber them.
const look = (id, text, name) => ({ id, type: 'look', name, text });
const egg = (id, name, text) => ({ id, type: 'egg', name, text });
const face = (id, name, picture, text) => ({ id, type: 'face', name, face: picture, text });
const item = (id, name, text) => ({ id, type: 'look', name, text });     // errand targets look like anything else

import { ROOM_TASKS } from './room-tasks.js';
export const AREAS = {
  Kitchen: { slug: 'kitchen', blurb: 'Where morale is stored, and rationed.', spots: {
    toaster: face(601, 'The toaster', 'toaster', 'It looks at you. You look at it. You have reached an understanding.'),
    tin: item(602, 'Tin marked “BUTTER?”', 'Empty. The question mark was earned.'),
    fridge: egg(603, 'Fridge note', '“COFFEE IS A PRIVILEGE.” Someone has added: “says who”. Someone else: “SAYS HAB”.'),
    mug: look(604, 'Marcus’s. It says WORKS ON MY STATION.', 'A blue mug'),
    plant: { face: 'wick', ...egg(605, 'The kitchen plant', 'The leaves part. A small purple face looks out of the pot, holds up a card that says “HI”, and ducks back down. Okafor looks at the ceiling very hard.') } } },
  Habitat: { slug: 'quarters', blurb: 'Bunks, lockers, and one resident who pays no rent.', spots: {
    cat: face(611, 'Biscuit', 'cat', 'Biscuit allows one (1) photograph. Choose it wisely.'),
    locker: look(612, 'Priya’s locker is empty except for a sticker: “Which input?”', 'Priya’s locker'),
    diary: egg(613, 'Jo’s notebook', 'Page one: “Things a senior says: ‘which inputs?’, ‘hm’, ‘show me’.” You are mostly ‘hm’.'),
    trunk: look(614, 'Spare bunk tokens, in strict bunk order. Do not sort them.', 'Token trunk'),
    socks: egg(615, 'Two socks', 'Not a pair. Nobody on this planet will claim either one.') } },
  Water: { slug: 'water', blurb: 'Tanks, pipes, and a very confident gauge.', spots: {
    duck: face(621, 'The quality duck', 'duck', 'The duck floats, therefore the water is fine. This is the whole test suite.'),
    glove: item(622, 'An oven glove', 'Why is there an oven glove in the water plant. You know why.'),
    valve: look(623, 'A tag reads: “Turned by hand once. Never again.”', 'Main valve'),
    toolbox: egg(624, 'Marcus’s toolbox', 'One wrench, nine snack wrappers, and a note: “test with empty??”') } },
  Medical: { slug: 'medical', blurb: 'Quiet, clean, and slightly suspicious of you.', spots: {
    skeleton: face(631, 'Dr. Bones’s plant crown', 'leaf', 'Dr. Bones has been wearing a plant for a hat. It suits you better.'),
    monitor: look(632, '72 beats a minute. Nobody is plugged in. Do not think about it.', 'Vitals monitor'),
    cabinet: look(633, 'Locked. It checks for the role properly now. Mostly because of you.', 'Medicine cabinet'),
    clipboard: egg(634, 'The sick log', '“Patient: M. Complaint: arm in pump. Third occurrence.”'),
    sweets: egg(635, 'A jar of “pills”', 'They are sweets. The medic has been prescribing morale.') } },
  'Life support': { slug: 'life-support', blurb: 'If this room is boring, you are doing well.', spots: {
    priyanote: item(641, 'A note, pinned low', '“For whoever is senior now: you will think you should have known. Nobody knows beforehand. Ask anyway. — P.”'),
    terminal: egg(642, 'Old terminal', 'The last command was Priya’s: `git blame`. Then, a minute later: `git forgive`.'),
    fan: look(643, 'It moves all the air you have. Please do not put a comment in it.', 'Main fan'),
    tanks: look(644, 'Emergency air. The dates are fine. You checked twice.', 'Spare tanks'),
    box: egg(645, 'Spare filters', 'The box is full of unused filters. The plan says they were installed in March.') } },
  Oxygen: { slug: 'oxygen', blurb: 'The algae are doing their best.', spots: {
    algae: look(651, 'Two columns of algae. Jo has named them Tab and Space. They do not get along.', 'Algae columns'),
    yellow: egg(652, 'The odd canister', 'Label: “Canister 0. It is empty. It still counts. — Jo”'),
    suit: face(653, 'Spare flight suit', 'orange', 'One orange suit, lightly used. The name tag has been peeled off.'),
    wheel: look(654, 'Lefty loosey, righty breathing.', 'Air wheel'),
    manuals: egg(655, 'Manuals', 'Three volumes, spines uncracked. The shrink wrap is a safety feature now.') } },
  Pressure: { slug: 'pressure', blurb: 'Where numbers are watched very closely.', spots: {
    record: look(661, 'The safety record. Every reading, none popped off the end.', 'Safety record'),
    rocket: egg(662, 'A tiny rocket', 'Scratched underneath: “26 months. Counting.”'),
    gauge: look(663, '101 kPa. The most reassuring number on Mars.', 'Middle gauge'),
    chamber: egg(664, 'Chamber window', 'Inside: a single marshmallow, very large. Someone has been doing science.'),
    pencup: look(665, 'Three pens. One works. Finding it is left as an exercise.', 'Pen cup'),
    beacon: look(666, 'Amber means “fine, but watch me”. Like Marcus.', 'Beacon') } },
  'Cold store': { slug: 'cold-store', blurb: 'Dinner and vaccines. Guard it with your life.', spots: {
    snowman: face(671, 'The snowman', 'snowman', 'Nobody built this. Three people have asked you not to mention it.'),
    butter: item(672, 'Butter', 'The last butter on Mars. It has been waiting for this.'),
    vials: look(673, 'Vaccines, all present. You may take some of the credit.', 'Vaccine shelf'),
    probe: look(674, 'It reads 0°. That is a temperature, not an absence of one.', 'Temperature probe'),
    tomato: egg(675, 'Tomatoes', 'Frozen solid. The greenhouse does not know they are here.') } },
  Airlocks: { slug: 'airlock', blurb: 'One small room between you and no air.', spots: {
    noodles: egg(681, 'Noodles', 'The 3 a.m. noodles. Still warm. It is not 3 a.m. Do not ask.'),
    log: look(682, '“03:00 snack. 03:00 snack.” It keeps good records.', 'Event panel'),
    window: look(683, 'Red to the horizon. Somewhere up there is a ship with your senior team on it.', 'Porthole'),
    suits: look(684, 'Two suits, both checked. One has a tally of days scratched on the cuff.', 'Suit rack'),
    wheel: look(685, 'It does not open unless both sides agree. Like a good review.', 'Lock wheel'),
    boots: egg(686, 'Boots', 'One boot contains a granola bar. Emergency reserves come in many forms.') } },
  Power: { slug: 'power', blurb: 'Half of it goes away at night.', spots: {
    hamster: egg(691, 'Backup generator', 'A hamster named Null. Output: not zero, not undefined. Do not test it with ||.'),
    core: look(692, 'Humming. It would prefer you did not stare.', 'Reactor lamp'),
    cells: look(693, 'Three bars out of four. Enough for tonight, if the total is right.', 'Battery cells'),
    breaker: look(694, 'One breaker is labelled “decorative”. HAB guards it anyway.', 'Breakers'),
    board: look(695, 'A real number, with a unit. Cherish it.', 'Load board') } },
  Fabrication: { slug: 'fabrication', blurb: 'It will print anything. That is the problem.', spots: {
    print: face(701, 'Unclaimed print job', 'chef', 'Job #1 was a duck. Job #2 was a chef’s hat, still warm. Nobody is coming for it.'),
    rejects: egg(702, 'Rejected seals', 'Forty seals and one price of Infinity written on a sticky note.'),
    radio: egg(703, 'Radio', 'It only gets one station: the sound of the fabricator, recorded.'),
    spools: look(704, 'Five colours. The purple one is “for emergencies”, undefined.', 'Filament spools'),
    seals: look(705, 'Good seals. Somebody handled the empty queue.', 'Seals'),
    vise: look(706, 'Holding nothing, very firmly.', 'Vise'),
    tools: look(707, 'Every tool on its hook. Suspicious.', 'Tool wall') } },
  // Not part of the station: it arrives with Act 2.
  Ship: { slug: 'ship', act: 2, blurb: 'Pim’s. It hums, politely, in a key nobody has named.', spots: {
    album: item(1601, 'The family picture', 'Three relatives, or one relative three times. Pim says both are rude to ask about.'),
    window: look(1602, 'It shows where Pim is from. It is not a window. Pim knows, and likes it anyway.', 'The window'),
    nest: look(1603, 'Warm. There is a station blanket in it, and a note: “borrowed, with intention”.', 'The nest'),
    helm: look(1604, 'Three handprints. Nobody with two hands has ever taken off.', 'The helm'),
    jars: egg(1605, 'Specimens', 'Mars dust. A toast crumb. One of Marcus’s snack wrappers, labelled “rare”.'),
    stew: egg(1606, 'The pot', 'It was lunch once. It has since asked not to be disturbed.'),
    feelers: face(1607, 'Spare feelers', 'feelers', 'Pim says they suit you. Pim says that about the fire extinguisher too.') } },
  Logistics: { slug: 'rover-bay', blurb: 'The rover rests here between grudges.', spots: {
    rock: egg(711, 'Pet rock', 'Name: Regolith. Reviews: zero. Opinions: none. The perfect colleague.'),
    map: look(712, 'The route to the far dome. A note: “count the crates BEFORE leaving”.', 'Route map'),
    crates: look(713, 'Strapped down, every one of them on a trip.', 'Crates'),
    cab: look(714, 'A sticker on the dash: “My other car is also this car.”', 'Rover cab'),
    tyres: look(715, 'Spares. Mars is hard on rubber and harder on estimates.', 'Spare tyres'),
    kit: egg(716, 'First aid kit', 'Plasters, gauze, and one emergency crown from a party nobody will discuss.') } },
};
// Each of these objects has a question about its code, asked by whoever it belongs to (js/room-tasks.js).
for (const t of ROOM_TASKS) Object.values(AREAS).find(a => a.slug === t.room).spots[t.key] = { id: t.id, type: 'look', name: t.name, text: t.line, task: `room:${t.room}:${t.key}` };

// Portraits that can be had by a given act: none from a place that has not arrived yet.
export const facesIn = act => Object.entries(FACES).filter(([key]) =>
  !Object.values(AREAS).some(a => (a.act ?? 1) > act && Object.values(a.spots).some(s => s.face === key)));

// The areas there are by a given act.
export const areasIn = act => Object.entries(AREAS).filter(([, a]) => (a.act ?? 1) <= act);

// The crown is the reward for running every errand, so it has no spot of its own.
export const CROWN = 'crown';

export const FACES = { cat: 'Biscuit', toaster: 'The toaster', duck: 'Duck hat', leaf: 'Plant crown', orange: 'Orange suit',
  chef: 'Chef', snowman: 'Snowman', feelers: 'Honorary Martian', wick: 'Wick', crown: 'Station legend' };

// Things the crew send you to find. Asked once the ticket `after` is answered; worth a little trust.
export const ERRANDS = [
  // The first errand: asked from the very first shift (no `after`), and the walk that teaches the map.
  { id: 805, after: null, who: 'okafor', area: 'Kitchen', spot: 'plant', find: 605, tour: true,
    ask: 'Biscuits keep vanishing from the Kitchen and nobody here will admit to it. Meet me in the Kitchen and look at the plant.', thanks: 'Ah. So that is where the biscuits go. We never speak of this. Wick is on the crew now, and he would like to hear from you.' },
  { id: 801, after: 101, who: 'jo', area: 'Cold store', spot: 'butter', find: 672,
    ask: 'toast news. it is DRY. legend says there is one butter left on this planet. somewhere cold. please.', thanks: 'BUTTER. I am crying on the toast, which frankly improves it.' },
  { id: 802, after: 103, who: 'marcus', area: 'Water', spot: 'glove', find: 622,
    ask: 'have you seen my oven glove. the confidence one. I had it when I was last inside a machine.', thanks: 'there she is. do not tell okafor where she was.' },
  { id: 803, after: 115, who: 'hab', area: 'Habitat', spot: 'cat', find: 611,
    ask: 'Biscuit has not been weighed since the NaN incident. Please confirm that she still exists.', thanks: 'Existence confirmed. Weight withheld at her request.' },
  { id: 804, after: 121, who: 'okafor', area: 'Life support', spot: 'priyanote', find: 641,
    ask: 'Priya says she left a note for her replacement in Life support. Go and read it before lights out.', thanks: 'You read it. Good. She left me one too.' },
];
export const ERRAND_TRUST = 2;
