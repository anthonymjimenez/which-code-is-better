import test from 'node:test';
import assert from 'node:assert/strict';
import { PROBES } from '../js/probes.js';
import { PLACES, SIGHTS } from '../js/world.js';

test('every field note belongs to a real sight or place and is well formed', () => {
  const spots = new Set(SIGHTS.map(q => `sight:${q.i}`));
  const places = new Set(PLACES.map(p => `place:${p.id}`));
  for (const [key, p] of Object.entries(PROBES).filter(([k]) => !k.startsWith('room:'))) {
    assert.ok(spots.has(key) || places.has(key), `${key} matches nothing`);
    assert.equal(p.key, key);
    assert.ok(p.code.length >= 1 && p.options.length >= 2 && p.why.length > 20, key);
    assert.ok(Number.isInteger(p.right) && p.right >= 0 && p.right < p.options.length, `${key} answer`);
    assert.ok(!p.options.some((o, i) => p.options.indexOf(o) !== i), `${key} has duplicate options`);
  }
});

test('every sight and every place has a field note, and room ones are keyed apart', () => {
  for (const q of SIGHTS) assert.ok(PROBES[`sight:${q.i}`], `sight ${q.i} has none`);
  assert.ok(Object.keys(PROBES).every(k => /^(sight|place|room):/.test(k)));
  for (const p of PLACES) assert.ok(PROBES[`place:${p.id}`], `place ${p.id} has none`);
});

test('the claimed answers are what the code really does', () => {
  assert.deepEqual([10, 9, 100, 1].sort(), [1, 10, 100, 9]);
  assert.equal(Math.max(...[]), -Infinity);
  assert.deepEqual(['440', '880'].map(parseInt), [440, NaN]);
  assert.equal(0.1 + 0.2 === 0.3, false);
  assert.equal(typeof null, 'object');
  const rows = Array(2).fill([]); rows[0].push('stone'); assert.equal(rows[1].length, 1);
  assert.equal(0 == '', true);
  assert.equal(typeof JSON.parse(JSON.stringify({ d: new Date() })).d, 'string');
  const a = [1, 2]; let b = a; b = [...b, 3]; assert.equal(a.length, 2);
  const t = [1, 2, 3, 4]; assert.deepEqual(t.splice(1, 2), [2, 3]); assert.deepEqual(t, [1, 4]);
  assert.equal(['bay'].map(s => { s.toUpperCase(); })[0], undefined);
  assert.equal([14.7, 14.6, 14.9][3 / 2], undefined);
  assert.equal(350 + 20 % 360, 370);
  let sol = '1'; sol += 1; assert.equal(sol, '11');
  assert.equal(Object.freeze({ h: 9 }).h, 9);
  assert.equal(0 / 0 === NaN, false);
  assert.equal([].every(c => c.full), true);
  assert.equal('270' + 90, '27090');
  assert.equal(Math.round(-2.5), -2); assert.equal(Math.round(2.5), 3);
  assert.ok((async () => 12)() instanceof Promise);
  const rungs = [1, 2, 3]; assert.equal(rungs[rungs.length], undefined);
  const spiral = { stones: { count: 40 } }; const cp = { ...spiral }; cp.stones.count = 41; assert.equal(spiral.stones.count, 41);
});
