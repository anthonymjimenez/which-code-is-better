// Codebase: who sits where in the meeting room and the open office, and what is said at the first meeting.
// Positions are in the units render/rooms.py builds in (x across the picture, y into it), so they match meeting() and office() there.

export const SEAT_LIFT = .24;          // how far the sit clip is raised so people rest on the chair seats (SEAT in rooms.py)
const UP = .66;                        // a desk's chair is this far behind the middle of the desk

// face: 0 toward the camera, 1 toward +x, -1 toward -x. `sit: false` stands.
const chairAt = (x, y, face = 0) => ({ x, y, face, sit: true, stand: face ? [x - face * .7, y - .1] : [x + .55, y + .42] });
const deskAt = (x, y, side, more = {}) => ({ x, y: y + UP, face: 0, sit: true, stand: [x - side * .92, y + UP + .15], visit: [x, y - .72], work: true, roam: true, ...more });

export const POSTS = {
  meeting: {
    marcus: chairAt(-1.65, 1.28), okafor: chairAt(-.55, 1.28), jo: chairAt(.55, 1.28), wick: chairAt(1.65, 1.28),
    hab: { x: -3.75, y: 1.75, face: .6, sit: false }, sana: chairAt(-2.62, .45, 1), pim: chairAt(2.62, .45, -1),
    biscuit: { x: 3.55, y: -.35, lift: 0, loaf: true },
  },
  office: {
    okafor: deskAt(-1.4, 1.45, -1), marcus: deskAt(1.4, 1.45, 1), jo: deskAt(-4.05, .7, -1), wick: deskAt(4.05, .7, 1),
    sana: deskAt(-4.6, -1.0, -1), pim: deskAt(4.6, -1.0, 1),
    hab: { x: 2.75, y: 2.0, face: -.2, sit: false },
    biscuit: { x: -2.1, y: -1.15, lift: 0, loaf: true },
  },
  // whoever is taking a break sits on the sofa; anyone can be that person, so everybody has the same place
  lounge: {
    okafor: chairAt(-1.2, 1.75), marcus: chairAt(-2.05, 1.75), jo: chairAt(-.35, 1.75), wick: chairAt(-1.2, 1.75), sana: chairAt(-.35, 1.75), pim: chairAt(-2.05, 1.75),
    biscuit: { x: .25, y: -1.15, lift: 0, loaf: true },   // on the rug: the beanbags swallow a cat
  },
};
export const COFFEE = { office: [-5.3, .5] };
// the doors drawn in each room, and where they lead (keys are spot names from render/rooms.py)
export const DOORS = {
  meeting: { 'door-office': '#/office' },
  office: { 'door-meeting': '#/meeting', 'door-break-room': '#/lounge' },
  lounge: { 'door-office': '#/office' },
};

// The same cameras as render/rooms.py, so a page without the 3D stage can still put a face in the right chair.
const CAM = { pos: [0, -8.6, 3.5], aim: [0, .6, 1.45], fov: 33.2 };
const CAMS = { office: { pos: [0, -10, 4.2], aim: [0, .5, 1.35], fov: 37.3 } };
export function project([x, y, z], room) {
  const cam = CAMS[room] ?? CAM;
  const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
  const unit = a => a.map(v => v / Math.hypot(...a));
  const f = unit(sub(cam.aim, cam.pos)), r = unit([f[1], -f[0], 0]), u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const d = sub([x, y, z], cam.pos), t = Math.tan(cam.fov * Math.PI / 360), k = dot(d, f) * t;
  return [50 + 50 * dot(d, r) / (k * 16 / 9), 50 - 50 * dot(d, u) / k];
}

// What each person says they are for, shown on their card in the office.
export const ROLE_LINES = {
  okafor: 'Operations. If something is about to hurt someone, I am the one asking why.',
  marcus: 'Systems: pipes, power, pumps. Some of the code is mine. Please be gentle.',
  jo: 'Kitchen and supplies. The toaster is a colleague.',
  hab: 'I monitor the station. I report most of it.',
  wick: 'I know who is where. Ask me.',
  sana: 'Medical. I count things twice.',
  pim: 'Hello. I am learning your buttons.',
  biscuit: 'Mrrp.',
};

// The first morning. `screen` changes what the wall screen shows; `wave` greets; {you} is the player's name.
export const OPENING = [
  { who: 'okafor', text: 'Sit down, sit down. Morning, {you}. Yesterday you were an intern. Today you are the only person here who can approve a change.', screen: 'title', wave: true },
  { who: 'okafor', text: 'I’m Okafor. I run operations. If something is about to hurt someone, I am the one asking why.' },
  { who: 'marcus', text: 'Marcus. Systems: pipes, power, pumps. Some of the code you’ll read is mine. Please be gentle.', wave: true },
  { who: 'jo', text: 'Jo!! Kitchen and supplies. If it’s about food it’s about me. The toaster is also about me.', wave: true },
  { who: 'hab', text: 'I am HAB, the station kernel. I monitor everything. I report most of it.' },
  { who: 'wick', text: 'Wick. I’m new as well, sort of. Click me any time and I’ll tell you who is where.', wave: true },
  { who: 'okafor', text: 'One more. She is already a long way out, so talk fast.' },
  { who: 'priya', text: 'Hi. I’d have handed over properly, but the ship left early. Read the change. Run it on the input you think will break it. Then decide.', screen: 'priya' },
  { who: 'priya', text: 'Perfect Testing gives you two tokens a ticket. Spend them on the ugly inputs, not the nice ones. You’ll be fine. Mostly.', screen: 'priya' },
  { who: 'jo', text: 'Um. Sorry. There’s no toast. The ration report crashed last night and the toaster checks it before it will do anything.', screen: 'ticket' },
  { who: 'marcus', text: 'There are two fixes on the ticket. One is mine. I’m not saying which, I want a fair hearing.', screen: 'ticket' },
  { who: 'okafor', text: 'Here is a day. Somebody wants a word: walk over, or check your phone. Read it. Run it. Decide. Then go and look at what it did, because I will.', screen: 'title' },
  { who: 'okafor', text: 'That one is urgent. Your desk is next door. Go.', screen: 'ticket' },
];

// Where each room stands on the station, as [column, row] with row 0 at the back. The same as PLACES in render/inside.py
// (a test checks), so the arrow keys and the small map agree with the picture.
export const PLAN = {
  ship: [2, 0],
  airlock: [0, 1], 'rover-bay': [1, 1], pressure: [2, 1], 'life-support': [3, 1], oxygen: [4, 1],
  water: [0, 2], meeting: [1, 2], office: [2, 2], lounge: [3, 2], power: [4, 2],
  quarters: [0, 3], kitchen: [1, 3], medical: [2, 3], 'cold-store': [3, 3], fabrication: [4, 3],
};
// The next room over in a direction: straight along the corridor, past anything you can't walk into. The ship hangs
// over the middle of the back row, so "down" from it and "up" to it work from there.
export function neighbour(slug, [dx, dy], open) {
  if (!PLAN[slug]) return null;
  let [c, r] = PLAN[slug];
  for (;;) {
    c += dx; r += dy;
    if (c < 0 || c > 4 || r < 0 || r > 3) return null;
    const found = Object.keys(PLAN).find(k => PLAN[k][0] === c && PLAN[k][1] === r);
    if (found && open(found)) return found;
  }
}
