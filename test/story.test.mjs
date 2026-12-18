// Run with: node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as A from '../js/acts.js';
import { written } from './write.mjs';
import { idProblems, isIncidentId, isFindId } from '../js/ids.js';
import { acceptedLines } from '../js/path.js';

// A stand-in second act, added before the story loads, to prove that acts chain and numbers stay apart.
const extra = { id: 3, name: 'Test act' };
const copy = t => ({ ...t, id: t.id + 2000 });
extra.shifts = [{ name: 'Test', time: 6, urgent: 2101, core: [2101], extra: { low: 2102, mid: 2102, high: 2102 }, intro: [], done: [] }];
const extraTickets = A.TICKETS.slice(0, 2).map(copy);

const evals = JSON.parse(fs.readFileSync(new URL('../data/evals.json', import.meta.url)));
const actOneShifts = A.SHIFTS.length;
A.TICKETS.push(...extraTickets);
A.SHIFTS.push({ ...extra.shifts[0], act: extra, index: 0 });
const S = await import('../js/story.js');

const answers = [];
let at = 0;
const push = (evalId, choice) => answers.push({ id: `a${at}`, evalId, choice: String(choice), kind: 'st', at: ++at });
const state = () => S.storyState(evals, answers);

function play(right) {
  if (!state().next) { const r = state().writing; for (const choice of written(r)) push(r.id, choice); }
  const { ticket: t, incident } = state().next;
  const e = A.storyEvals(evals).find(x => x.id === t.eval);
  const line = side => [...acceptedLines(e)].find(l => l[0] === side).toLowerCase();
  const good = S.goodSide(e), bad = S.badSide(e);
  let choice;
  if (incident || t.kind === 'hunt') choice = right ? line(bad) : `${bad}1`.toLowerCase();
  else if (S.isChoice(t.kind)) choice = right ? t.answer : (t.answer + 1) % 3;
  else if (t.kind === 'approve') choice = t.show === 'good' ? (right ? 'ok' : `no${good}1`.toLowerCase()) : right ? `no${line(bad)}` : 'ok';
  else choice = right ? good.toLowerCase() + line(good) : bad.toLowerCase() + `${bad}1`.toLowerCase();
  push(incident ? t.id + 100 : t.id, choice);
}

test('the real acts have no clashing ids', () => assert.deepEqual(idProblems(A.ACTS), []));

test('ids say what they are, in any act', () => {
  assert.ok(isIncidentId(201) && isIncidentId(1201));
  assert.ok(!isIncidentId(101) && !isIncidentId(1101) && !isIncidentId(501));
  assert.ok(isFindId(601) && isFindId(1801) && !isFindId(1501));
  assert.match(idProblems([{ id: 2, tickets: [{ id: 201 }] }])[0], /outside 1101-1199/);
});

test('winning Act 1 carries into the next act, and finishing that clears the story', () => {
  answers.length = 0;
  while (state().shift < actOneShifts) play(true);
  assert.equal(state().act, extra);
  assert.equal(state().cleared, false);
  const trust = state().trust;
  play(true);
  while (!state().cleared) play(true);
  assert.ok(state().trust >= trust);
});

test('enough wrong calls restore the checkpoint', () => {
  answers.length = 0;
  for (let i = 0; i < 12 && !state().restores; i++) play(false);
  assert.equal(state().restores, 1);
});

test('an errand earns a spare cell and a good reply earns a favour', () => {
  answers.length = 0;
  play(true);
  assert.equal(state().cells, 0);
  const errand = state().errands[0];
  push(errand.find, 1); push(errand.id, 1);
  assert.equal(state().cells, 1);
  const talk = A.TALKS.find(t => !t.after);
  push(talk.id, talk.answer);
  assert.ok(state().helpers.has(talk.who));
});

test('the manual merges a section once every slot is right, and slips cost a little', async () => {
  const { slotsOf, edgeOptions } = await import('../js/act2.js');
  const section = A.SECTIONS[0];
  answers.length = 0;
  push(section.id, `c${(section.answer + 1) % 3}`);
  assert.ok(state().trust < 50);
  push(section.id, `c${section.answer}`);
  section.edges.forEach((_, i) => push(section.id, `e${i}${edgeOptions(section, i).answer}`));
  push(section.id, `m${section.comments.findIndex(c => c.right)}`);
  assert.equal(state().manual.get(section.id).merged, false);
  push(section.id, `r${section.reasons.findIndex(c => c.right)}`);
  assert.equal(state().manual.get(section.id).merged, true);
  assert.equal(state().manual.get(section.id).done.size, slotsOf(section).length);
  assert.equal(state().storyTrust, 50);
});
