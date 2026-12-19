import test from 'node:test';
import assert from 'node:assert/strict';
import { SHIFTS } from '../js/acts.js';
import { allowance, RUNS } from '../js/bench.js';

test('only the dust storm is a storm, and it leaves one testing token a ticket', () => {
  assert.deepEqual(SHIFTS.map(s => !!s.storm), [false, false, false, false, false, true]);
  const storm = SHIFTS.findIndex(s => s.storm);
  assert.equal(allowance(`1121.${storm}.0`), 1);
  assert.equal(allowance(`1111.${storm - 1}.0`), RUNS);
  assert.equal(allowance('101.0.0'), RUNS);
});

import fs from 'node:fs';
import { moodOf } from '../js/pages/home.js';
test('every shift has a backdrop picture, and so does a finished day', () => {
  const moods = new Set([...SHIFTS.map((_, i) => moodOf({ cleared: false, shift: i })), moodOf({ cleared: true, shift: 0 })]);
  assert.deepEqual([...moods].sort(), ['dawn', 'day', 'dusk', 'storm']);
  for (const m of moods) assert.ok(fs.existsSync(new URL(`../img/home-${m}.jpg`, import.meta.url)), `img/home-${m}.jpg`);
});
