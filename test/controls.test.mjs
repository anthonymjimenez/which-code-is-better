import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONTROLS, COMMANDS, GATES, lockedBy, nightVision } from '../js/controls.js';
import { SIGHTINGS, crewAt } from '../js/activity.js';
import { MISSIONS } from '../js/secrets.js';
import { AREAS } from '../js/explore-data.js';
import { ERRANDS } from '../js/acts.js';
import { groups, titles } from '../js/eggs.js';
import { isFindId } from '../js/ids.js';
import { storyState } from '../js/story.js';

test('every secret has its own saved id, in the range that saves with finds', () => {
  const ids = [...CONTROLS, ...SIGHTINGS, ...COMMANDS, ...MISSIONS, ...ERRANDS, ...Object.values(AREAS).flatMap(a => Object.values(a.spots))].map(x => x.id)
    .concat(MISSIONS.map(m => m.met));
  assert.equal(new Set(ids).size, ids.length, 'an id is used twice');
  for (const id of ids) assert.ok(isFindId(id), `${id} would not be saved`);
});

test('controls are solvable, and every wrong choice has something to teach', () => {
  for (const c of CONTROLS) {
    assert.ok(c.options.includes(c.answer), c.name);
    assert.ok(c.code.some(l => l.includes('{{}}')), `${c.name} has no gap`);
    for (const o of c.options.filter(o => o !== c.answer)) assert.ok(c.wrong[o], `${c.name}: nothing said about ${o}`);
    assert.ok(AREAS[c.area], c.area);
  }
  for (const [area, id] of Object.entries(GATES)) { assert.ok(AREAS[area]); assert.ok(CONTROLS.find(c => c.id === id && c.gate)); }
});

test('gates and night vision follow what is fixed', () => {
  assert.ok(lockedBy(new Set(), 'Airlocks'));
  assert.equal(lockedBy(new Set([823]), 'Airlocks'), null);
  assert.equal(lockedBy(new Set(), 'Kitchen'), null);
  assert.ok(!nightVision(new Set([821])) && nightVision(new Set([821, 822])));
});

test('who is where is the same for the same moment, and every sighting is in a real room', () => {
  const state = storyState([], []);
  assert.deepEqual(crewAt(state, 1000), crewAt(state, 1000));
  assert.ok(crewAt(state, 1000).every(p => AREAS[p.area]));
  assert.ok(!crewAt(state, 1000).some(p => p.who === 'priya'));
  for (const s of SIGHTINGS) assert.ok(AREAS[s.area]);
});

test('the collection counts everything and titles can be worked out on a fresh save', () => {
  const state = storyState([], []);
  const all = groups(state).flatMap(g => g.items);
  assert.ok(all.length > 40 && all.every(i => !i.found));
  assert.ok(titles(state).every(t => !t.earned));
});
