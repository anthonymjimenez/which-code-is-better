import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { storyState, shiftTickets, judge } from '../js/story.js';
import { TICKETS, SHIFTS, CODE, ERRANDS, HANDOFFS, talkById, storyEvals } from '../js/acts.js';
import { MISSIONS, visitorsNow } from '../js/secrets.js';
import { rightChoice } from '../js/cheats.js';
import { clockOf } from '../js/pages/hud.js';

const evals = JSON.parse(readFileSync(new URL('../data/evals.json', import.meta.url)));
const evalOf = new Map(storyEvals(evals).map(e => [e.id, e]));

// Answer whatever comes next, correctly unless `wrong` names the ticket. Talks are answered when `talk` says so.
function play({ wrong = [], last = [] } = {}) {
  const attempts = [], seen = new Set();
  let at = 2e12, state = storyState(evals, attempts);
  const add = (evalId, choice) => { attempts.push({ id: String(at), evalId, choice, at: at++, kind: 'st' }); state = storyState(evals, attempts); };
  for (let i = 0; i < 400 && !state.cleared; i++) {
    const open = [...state.tickets, ...state.asks];
    const t = state.due[0] ?? open.find(t => !last.includes(t.id)) ?? open[0];
    if (state.waitingOn && !open.some(x => !last.includes(x.id))) { add(state.waitingOn.id, String(state.waitingOn.answer)); continue; }
    if (t) {
      seen.add(t.id);
      const incident = state.due.includes(t), e = evalOf.get(t.eval);
      const bad = !incident && wrong.includes(t.id);
      add(incident ? t.id + 2000 : t.id, bad ? 'u' : rightChoice(t, e, incident));
    } else if (state.writing) return { state, seen, stuck: 'review' };
    else break;
  }
  return { state, seen };
}

test('the first shift’s fourth job follows the urgent one, so all three can happen', () => {
  assert.deepEqual(storyState(evals, []).tickets.map(t => t.id).filter(id => [104, 105, 106].includes(id)), []);
  assert.deepEqual(shiftTickets(0, 50, new Set(), 'low'), [101, 102, 103, 104]);
  assert.deepEqual(shiftTickets(0, 50, new Set(), 'high'), [101, 102, 103, 106]);
  // An old save that already answered 105 keeps it.
  assert.deepEqual(shiftTickets(0, 50, new Set([105]), 'high'), [101, 102, 103, 105]);
});

test('the shift cannot close before the handover chat has been offered', () => {
  SHIFTS.forEach((shift, i) => {
    const key = talkById.get(HANDOFFS[i]?.talk);
    if (key) assert.ok(shift.core.includes(key.after), `shift ${i}: the handover chat opens after a core job`);
  });
});

test('the corrected answers behave as their tickets say', () => {
  const run = (code, call) => new Function(`${code}; return ${call};`)();
  assert.equal(run(CODE[1121].good, "findById([{ id: 0, name: 'HAB' }], '')"), 'unknown');
  assert.equal(run(CODE[1121].good, "findById([{ id: 7, name: 'Pim' }], '7')"), 'Pim');
  assert.deepEqual(run("console.log", '[2, 1, 3].sort((a, b) => a > b)'), [2, 1, 3]);
});

test('every secret mission can reach a player who makes no mistakes', () => {
  const tour = ERRANDS.find(e => e.after == null).id, met = new Set();
  for (const shift of [0, 1, 2, 3, 4]) for (let done = 0; done < 4; done++) {
    const state = { cleared: false, shift, act: { id: shift < 3 ? 1 : 2 }, found: new Set([tour, 823, 1821, ...met]), log: Array(done).fill({ shift }) };
    for (const v of visitorsNow(state)) met.add(v.mission.met);
  }
  assert.deepEqual(MISSIONS.filter(m => !met.has(m.met)).map(m => m.id), []);
});

test('the clock still reads after the last shift', () => {
  assert.equal(clockOf({ cleared: true }), '22:00');
});
