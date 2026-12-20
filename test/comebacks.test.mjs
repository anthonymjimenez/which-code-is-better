import test from 'node:test';
import assert from 'node:assert/strict';
import { COMEBACKS, reviewById, comebackId, sourceOf, correctSource, outcome, parseArgs, tryInput, tryExpected, judgeStep, stepsOf } from '../js/reviews.js';
import { written } from './write.mjs';

const habits = ['falsy-valid', 'empty-input', 'mutation', 'identity', 'boundary', 'builtin-collections',
  'builtin-values', 'precision', 'builtin-language', 'shared-state', 'this-binding', 'coercion'];

// For each second look: an input that shows the bug, what the bug gives, what the rule asks, and one the bug gets right.
const CASES = {
  volume: ['0', '5', '0', '7'],
  hottest: ['[]', 'crash: TypeError', 'null', null],
  withGuest: ['["Jo"], "Pim"', '["Jo","Pim"]', '["Jo"]', null],
  samePlace: ['{ deck: "A", bunk: 3 }, { deck: "A", bunk: 3 }', 'false', 'true', '{ deck: "A", bunk: 3 }, { deck: "B", bunk: 3 }'],
  lastEntries: ['["in", "out"], 0', '["in","out"]', '[]', '["in", "out"], 1'],
  isListed: ['{ jo: true }, "toString"', 'true', 'false', '{ jo: true }, "jo"'],
  shownReading: ['NaN', 'NaN', '"no signal"', '101'],
  doseComplete: ['0.1, 0.2, 0.3', 'false', 'true', '2, 2, 3'],
  bunkSign: ['"Pim", null', '"Pim, bunk null"', '"Pim, bunk unassigned"', '"Pim", 0'],
  shelve: ['2, ["kelp", "rope"]', '[["kelp","rope"],["kelp","rope"]]', '[["kelp"],["rope"]]', '1, ["kelp"]'],
  announceAll: ['["Pim"]', 'crash: TypeError', '["Pim at Airlock 2"]', '[]'],
  totalCrates: ['"4", 3', '"43"', '7', '4, 3'],
};

test('every habit has a second look of its own, with ids that clash with nothing', () => {
  for (const habit of habits) assert.equal(COMEBACKS.find(c => c.tags.includes(habit))?.tag, habit, habit);
  assert.deepEqual(COMEBACKS.map(c => c.key), COMEBACKS.map((_, i) => i + 1));
  const ids = [1, 2].flatMap(act => COMEBACKS.map(c => comebackId(act, c.key)));
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.ok(reviewById.get(id).comeback && id % 1000 >= 451 && id % 1000 <= 499, `${id}`);
});

test('each planted bug shows, its fix works and the other fixes do not', () => {
  assert.deepEqual(Object.keys(CASES).sort(), COMEBACKS.map(c => c.fn).sort());
  for (const c of COMEBACKS) {
    const r = reviewById.get(comebackId(2, c.key));
    const [input, wrong, right, friendly] = CASES[c.fn];
    const found = tryInput(r, input);
    assert.ok(found.ok, `${r.fn}: ${found.why}`);
    // Compare values, not spellings. A crash or NaN is not something that can be typed back as itself.
    const same = text => (text.startsWith('crash') || text === 'NaN' ? text : JSON.stringify(parseArgs(text)[0]));
    assert.equal(same(found.got.watched), same(wrong), `${r.fn}: bug`);
    assert.equal(same(found.want.watched), same(right), `${r.fn}: rule`);
    assert.ok(tryExpected(r, found.args, right).ok, `${r.fn}: expected`);
    if (!wrong.startsWith('crash')) assert.equal(tryExpected(r, found.args, wrong).ok, false, `${r.fn}: wrong expected`);
    if (friendly) assert.equal(tryInput(r, friendly).ok, false, `${r.fn}: friendly`);

    for (const p of r.probes) {
      const fixed = outcome(r, correctSource(r), parseArgs(p));
      assert.ok(!fixed.returned.startsWith('crash'), `${r.fn}: fix crashes on ${p}`);
    }
    for (const k of r.fixes.keys()) {
      const differs = r.probes.some(p => outcome(r, sourceOf(r, k), parseArgs(p)).watched !== outcome(r, correctSource(r), parseArgs(p)).watched);
      assert.equal(differs, k !== r.fix, `${r.fn}: fix ${k}`);
      assert.equal(judgeStep(r, `f${k}`).right, k === r.fix);
    }
    assert.ok(written(r).every(choice => judgeStep(r, choice).right), r.fn);
    assert.equal(written(r).length, stepsOf(r).length);
    assert.equal(judgeStep(r, 'v0').right, false);
    assert.equal(judgeStep(r, `l${r.line + 1}`).right, false);
  }
});
