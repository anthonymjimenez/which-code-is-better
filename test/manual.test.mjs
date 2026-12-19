import test from 'node:test';
import assert from 'node:assert/strict';
import { SECTIONS, result, edgeOptions } from '../js/act2.js';

for (const s of SECTIONS) {
  test(`${s.title}: only the right version survives the edge cases`, () => {
    const want = s.edges.map(e => result(s, e));
    assert.ok(want.every(x => !x.includes('crash')), want.join());
    s.code.forEach((_, v) => {
      if (v !== s.answer) assert.ok(s.edges.some((e, i) => result(s, e, v) !== want[i]), `version ${v} passes every edge case`);
    });
    s.edges.forEach((_, i) => {
      const { options, answer } = edgeOptions(s, i);
      assert.equal(options[answer], want[i]);
      assert.ok(options.length >= 2 && new Set(options).size === options.length);
    });
    assert.equal(s.comments.filter(c => c.right).length, 1);
    assert.equal(s.reasons.filter(c => c.right).length, 1);
  });
}

import { slipsIn, manualSlipsFor } from '../js/buddy-data.js';
test('manual slips are counted per section and found by kind of mistake', () => {
  const s = SECTIONS[0];
  const manual = new Map([[s.id, { tried: { code: [0, 1], e0: [1] }, done: new Set(['code']), merged: false }]]);
  assert.equal(slipsIn(manual.get(s.id), s), 2);          // code: 1 wrong + 1 right; e0: 1 wrong, not yet done
  assert.equal(slipsIn(undefined, s), 0);
  assert.deepEqual(manualSlipsFor(manual, SECTIONS, 'falsy-valid').map(([x, n]) => [x.id, n]), [[1301, 2]]);
  assert.deepEqual(manualSlipsFor(manual, SECTIONS, 'identity'), []);
});
