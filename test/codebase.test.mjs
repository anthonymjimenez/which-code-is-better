// Codebase: the meeting room and the office.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { POSTS, OPENING, ROLE_LINES, project } from '../js/codebase-data.js';
import { ROOM_SPOTS } from '../js/room-spots.js';
import { STAGE_CREW } from '../js/stage/rooms.js';
import { PEOPLE } from '../js/story-data.js';
import { crewIn } from '../js/talks.js';

test('everyone with a post has a body, a place in the picture and something to say for themselves', () => {
  for (const [room, posts] of Object.entries(POSTS)) for (const [who, p] of Object.entries(posts)) {
    assert.ok(STAGE_CREW.includes(who), `${who} in ${room} has a 3D body`);
    assert.ok(ROLE_LINES[who], `${who} has a line`);
    const [x, y] = project([p.x, p.y, 1], room);
    assert.ok(x > 2 && x < 98 && y > 2 && y < 98, `${who} is in the ${room} picture (${x.toFixed(0)}, ${y.toFixed(0)})`);
  }
});

test('the whole Act 1 and Act 2 crew has a seat in the meeting and a desk', () => {
  for (const act of [1, 2]) for (const who of crewIn(act).filter(w => w !== 'priya')) {
    assert.ok(POSTS.meeting[who], `${who} at the table`);
    assert.ok(POSTS.office[who], `${who} in the office`);
  }
});

test('the first meeting is spoken by people who are there, or by Priya on the screen', () => {
  for (const s of OPENING) {
    assert.ok(PEOPLE[s.who] || s.who === 'wick', s.who);
    assert.ok(s.who === 'priya' || POSTS.meeting[s.who], `${s.who} is in the room`);
  }
});

test('the camera in the page agrees with the one that rendered the rooms', () => {
  // the wall screen sits at x 0, y 2.94, z 2.62 in render/rooms.py
  const [x, y] = project([0, 2.94, 2.62]), [sx, sy] = ROOM_SPOTS.meeting.screen;
  assert.ok(Math.abs(x - sx) < 1.5 && Math.abs(y - sy) < 1.5, `${x.toFixed(1)},${y.toFixed(1)} against ${sx},${sy}`);
});

test('the rooms have their pictures', () => {
  for (const room of ['meeting', 'office', 'lounge']) assert.ok(existsSync(`img/rooms/${room}.jpg`), room);
});

test('every room with a door leads somewhere that exists, and the station picture has every area', async () => {
  const { DOORS } = await import('../js/codebase-data.js');
  const { ROOM_SPOTS } = await import('../js/room-spots.js');
  const { INSIDE } = await import('../js/inside-spots.js');
  const { AREAS } = await import('../js/explore-data.js');
  for (const [room, doors] of Object.entries(DOORS)) for (const spot of Object.keys(doors)) assert.ok(ROOM_SPOTS[room][spot], `${room} has ${spot}`);
  for (const a of Object.values(AREAS)) assert.ok(INSIDE[a.slug], `${a.slug} is on the station picture`);
  for (const slug of ['meeting', 'office', 'lounge']) assert.ok(INSIDE[slug], slug);
});

test('each shift has one meeting, and each meeting one channel name', async () => {
  const { MEETINGS } = await import('../js/meetings.js');
  const { SHIFTS } = await import('../js/acts.js');
  assert.equal(MEETINGS.length, SHIFTS.length);
  assert.equal(new Set(MEETINGS.map(m => m.id)).size, MEETINGS.length);
});

test('every bone the stage bends by hand exists in the crew models', () => {
  const stage = readFileSync(new URL('../js/stage/stage.js', import.meta.url), 'utf8');
  const asked = new Set([...stage.matchAll(/'(head|neck|(?:eye|lid|brow|upper_?arm|forearm|hand)[LR])'/g)].map(m => m[1]));
  const glb = readFileSync(new URL('../img/crew3/okafor.glb', import.meta.url));
  const names = new Set(JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString()).nodes.map(n => n.name.replace(/[.\s]/g, '')));
  assert.deepEqual([...asked].filter(n => !names.has(n)), []);
});

test('every clip the stage plays by name is in the people models', () => {
  const src = readFileSync(new URL('../js/stage/stage.js', import.meta.url), 'utf8');
  const played = ['idle', 'walk', 'talk', 'wave', 'startle', 'point', 'sit', 'sit_talk', 'sit_type', 'sit_wave', 'sit_sip', 'sit_startle', 'sip'];
  assert.ok(src.includes("'sit_sip'") && src.includes("'sit_type'"));
  for (const who of ['okafor', 'marcus', 'jo', 'priya', 'sana', 'wick', 'pim', 'hab']) {
    const glb = readFileSync(new URL(`../img/crew3/${who}.glb`, import.meta.url)), json = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)));
    const have = new Set(json.animations.map(a => a.name));
    for (const clip of played) assert.ok(have.has(clip), `${who} has no ${clip} clip`);
  }
});

test('the small map and the arrows agree with the station picture', async () => {
  const { PLAN, neighbour } = await import('../js/codebase-data.js');
  const { INSIDE } = await import('../js/inside-spots.js');
  assert.deepEqual(Object.keys(PLAN).sort(), Object.keys(INSIDE).sort());
  const py = readFileSync(new URL('../render/inside.py', import.meta.url), 'utf8');
  for (const [slug, [c, r]] of Object.entries(PLAN)) assert.ok(py.includes(`'${slug}': (${c}, ${r})`), slug);
  for (const [a, [c, r]] of Object.entries(PLAN)) for (const [b, [c2, r2]] of Object.entries(PLAN)) {
    if (r === r2 && c < c2) assert.ok(INSIDE[a].box[0] < INSIDE[b].box[0], `${a} is left of ${b}`);
    if (c === c2 && r < r2) assert.ok(INSIDE[a].box[1] < INSIDE[b].box[1], `${a} is above ${b}`);
  }
  assert.equal(neighbour('office', [-1, 0], () => true), 'meeting');
  assert.equal(neighbour('office', [1, 0], s => s !== 'lounge'), 'power');
  assert.equal(neighbour('office', [0, -1], () => true), 'pressure');
  assert.equal(neighbour('pressure', [0, -1], () => true), 'ship');
  assert.equal(neighbour('airlock', [-1, 0], () => true), null);
});
