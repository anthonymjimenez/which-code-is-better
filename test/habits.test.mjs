import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { habitBook, retro, TRAIN } from '../js/habits.js';
import { storyState } from '../js/story.js';
import { isFindId } from '../js/ids.js';

const evals = JSON.parse(readFileSync(new URL('../data/evals.json', import.meta.url)));
const [a, b] = evals.filter(e => e.mistake === 'mutation');
const drill = (e, right, at) => ({ evalId: e.id, pick: right ? e.better : (e.better === 'A' ? 'B' : 'A'), correct: right, line: e.notes.find(n => n.snippet === e.better) && undefined, at });

test('a habit stays open after a slip until it is caught on other code', () => {
  const slipped = habitBook(evals, [], [drill(a, false, 1)])[0];
  assert.equal(slipped.cleared, false);
  assert.equal(slipped.slipped, 1);
  const nothing = habitBook(evals, [], []);
  assert.deepEqual(nothing, []);
});

test('training tokens use find ids, pay a token and no trust', () => {
  for (const shift of [0, 5]) assert.ok(isFindId(TRAIN + shift));
  const plain = storyState(evals, []);
  const paid = storyState(evals, [{ id: 'x', evalId: TRAIN, pick: 'R', choice: '1', correct: true, kind: 'st', at: 1 }]);
  assert.equal(paid.cells, plain.cells + 1);
  assert.equal(paid.trust, plain.trust);
});

test('the retro speaks about the last shift only', () => {
  const log = [{ shift: 0, quality: 'wrong', before: 50, after: 40, ticket: { title: 'Toaster', eval: a.id } }, { shift: 0, quality: 'full', before: 40, after: 46, ticket: { title: 'Other', eval: b.id } }];
  assert.deepEqual(retro(evals, log, 0), []);
  assert.deepEqual(retro(evals, log, 2), []);
  const said = retro(evals, log, 1).map(l => l.text).join(' ');
  assert.match(said, /2 calls, 1 clean/);
  assert.match(said, /Toaster/);
});
