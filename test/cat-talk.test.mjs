import { test } from 'node:test';
import assert from 'node:assert/strict';
import { catMem, catOpen, catChips, catAct } from '../js/cat-talk.js';
import { BOTS } from '../js/living.js';

const ctx = { others: [{ name: 'Jo' }], storm: false };
test('Biscuit warms up the more you earn her', () => {
  const m = catMem();
  assert.match(catOpen(ctx, m), /Jo/);
  assert.equal(catAct('pet her', ctx, m).settle, false);
  catAct('pet her', ctx, m); const third = catAct('pet her', ctx, m);
  assert.equal(third.settle, true);
  assert.equal(m.bond, 3);
  assert.equal(catChips(m).length, 3);
  assert.equal(catAct('pick her up', ctx, m).hearts, false);
});

test('roamers only live where it makes sense', () => {
  const homes = Object.fromEntries(BOTS.map(([id, , h]) => [id, h]));
  assert.deepEqual(homes.null, ['Power']);
  assert.deepEqual(homes.snowman, ['Cold store']);
  assert.ok(!homes.scrub.includes('Power') && !homes.scrub.includes('Cold store'));
});
