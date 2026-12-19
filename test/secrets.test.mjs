import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MISSIONS, TOUR, visitorsNow, activeMissions } from '../js/secrets.js';
import { ERRANDS } from '../js/acts.js';
import { AREAS } from '../js/explore-data.js';
import { ROOM_SPOTS } from '../js/room-spots.js';
import { PEOPLE } from '../js/story-data.js';
import { storyState } from '../js/story.js';
import { existsSync } from 'node:fs';

test('the first errand is open from the start and points at a real spot', () => {
  const e = ERRANDS.find(x => x.id === TOUR);
  assert.equal(e.after, null);
  assert.ok(AREAS[e.area].spots[e.spot]);
  assert.ok(ROOM_SPOTS[AREAS[e.area].slug][e.spot], 'the spot has a place on the picture');
  assert.ok(PEOPLE.wick && existsSync(new URL('../img/crew-wick.jpg', import.meta.url)));
});

test('secret missions point at real spots and never reuse an id', () => {
  const used = new Set([...ERRANDS.map(e => e.id)]);
  for (const m of MISSIONS) {
    for (const id of [m.id, m.met]) { assert.ok(!used.has(id), `id ${id} reused`); used.add(id); assert.ok(id % 1000 >= 860 && id % 1000 < 900); }
    const spot = AREAS[m.area].spots[m.spot];
    assert.equal(spot.id, m.find);
    assert.ok(PEOPLE[m.who]);
  }
});

test('nobody is out before the tour, and a reload never shuffles who is out', () => {
  const state = { started: true, cleared: false, shift: 1, act: { id: 1 }, found: new Set(), log: [] };
  assert.deepEqual(visitorsNow(state), []);
  state.found.add(TOUR);
  const a = visitorsNow(state), b = visitorsNow(state);
  assert.deepEqual(a, b);
  for (const v of a) assert.notEqual(v.area, v.mission.area);
  state.found.add(MISSIONS[0].met);
  assert.ok(!visitorsNow(state).some(v => v.who === MISSIONS[0].who));
  assert.equal(activeMissions(state).length, 1);
});

test('a fresh save has the tour errand waiting', () => {
  const state = storyState([], []);
  assert.ok(state.errands.some(e => e.id === TOUR));
});
