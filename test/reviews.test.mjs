import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { reviewById, sourceOf, correctSource, outcome, parseArgs, tryInput, tryExpected } from '../js/reviews.js';
import * as S from '../js/story.js';
import { storyEvals } from '../js/acts.js';
import { show } from '../js/act1.js';
import { written } from './write.mjs';

const evals = JSON.parse(fs.readFileSync(new URL('../data/evals.json', import.meta.url)));

test('every review can be written, and every wrong fix shows itself', () => {
  for (const r of reviewById.values()) {
    const good = r.probes.find(p => tryInput(r, p).ok);
    assert.ok(good, `${r.id}: no input works`);
    for (const k of (r.fixes ?? []).keys()) {
      if (k === r.fix) continue;
      assert.ok(r.probes.some(p => outcome(r, sourceOf(r, k), parseArgs(p)).watched !== outcome(r, correctSource(r), parseArgs(p)).watched), `${r.id}: wrong fix ${k} passes everything`);
    }
  }
});

test('typed values are read, never run', () => {
  assert.deepEqual(parseArgs('[{ packs: 0 }], 2'), [[{ packs: 0 }], 2]);
  for (const bad of ['process.exit()', '(()=>1)()', '{ __proto__: 1 }', '[1,', '']) assert.throws(() => parseArgs(bad), bad);
});

test('a friendly input proves nothing, and the expected value has to be right', () => {
  const r = reviewById.get(401);
  assert.equal(tryInput(r, '[{ portions: 2 }]').ok, false);
  const found = tryInput(r, '[{ portions: 0 }]');
  assert.ok(found.ok);
  assert.ok(tryExpected(r, found.args, '0').ok);
  assert.equal(tryExpected(r, found.args, show(1)).ok, false);
});

// Right calls until the shift's last job is all that is left.
function upToReview(start) {
  const answers = [];
  let at = start;
  const push = (evalId, choice) => answers.push({ id: `a${String(at).padStart(16, '0')}`, evalId, choice, kind: 'st', at: at++ });
  for (let i = 0; i < 20; i++) {
    const s = S.storyState(evals, answers);
    if (!s.next) break;
    const { ticket: t } = s.next, e = storyEvals(evals).find(x => x.id === t.eval);
    const lines = ['a', 'b'].flatMap(side => Array.from({ length: 19 }, (_, n) => side + (n + 1)));
    const options = S.isChoice(t.kind) ? ['0', '1', '2'] : t.kind === 'hunt' ? lines : t.kind === 'approve' ? ['ok', ...lines.map(l => `no${l}`)] : lines.flatMap(l => [`a${l}`, `b${l}`]);
    push(t.id, options.find(c => S.judge(t, e, c) === 'full'));
  }
  return { answers, push, state: () => S.storyState(evals, answers) };
}

test('nobody is asked to write a review in the first two shifts, and only three are ever asked', async () => {
  const { shiftReview } = S;
  assert.deepEqual(shiftReview.map(r => r?.id ?? null), [null, null, 401, null, 1402, 1403]);
});

test('the last job of a shift waits for the written review', () => {
  const { push, state } = upToReview(1);
  assert.equal(state().next, null);
  assert.equal(state().writing.id, 401);
  assert.equal(state().shift, 2);
  push(401, 'v0');                                        // approving broken code is a slip, not an end
  assert.equal(state().written.get(401).merged, false);
  for (const choice of written(reviewById.get(401))) push(401, choice);
  assert.ok(state().written.get(401).merged);
  assert.ok(state().next);
});

test('a shift already under way before reviews existed is not held up', () => {
  const { state } = upToReview(S.REBALANCED - 1000);
  assert.ok(state().shift > 2, 'it went on into Act 2');
});

test('an idea that caught you comes back once, after Act 1', () => {
  const answers = [];
  let at = 1;
  const push = (evalId, choice) => answers.push({ id: `a${String(at).padStart(16, '0')}`, evalId, choice, kind: 'st', at: at++ });
  const state = () => S.storyState(evals, answers);
  const lines = ['a', 'b'].flatMap(side => Array.from({ length: 19 }, (_, n) => side + (n + 1)));
  const call = right => {
    const { ticket: t, incident } = state().next, e = storyEvals(evals).find(x => x.id === t.eval);
    const options = S.isChoice(t.kind) && !incident ? ['0', '1', '2'] : incident || t.kind === 'hunt' ? lines : t.kind === 'approve' ? ['ok', ...lines.map(l => `no${l}`)] : lines.flatMap(l => [`a${l}`, `b${l}`]);
    push(incident ? t.id + 100 : t.id, options.find(c => S.judge(t, e, c, incident) === (right ? 'full' : 'wrong')));
  };
  call(false);
  const again = () => state().reviews.filter(x => x.after);
  assert.equal(again().length, 0, 'not in the shift it happened');
  while (state().shift < 3) {
    assert.equal(again().length, 0, 'not while Act 1 is still on');
    if (state().next) call(true);
    else for (const choice of written(state().writing)) push(state().writing.id, choice);
  }
  assert.equal(again().length, 1);
  const [{ review }] = again();
  for (const choice of written(review)) push(review.id, choice);
  assert.equal(again().length, 0);
});
