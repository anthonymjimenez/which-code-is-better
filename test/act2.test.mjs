// Run with: node --test
// Act 2 is played by its code, so check the code says what the story says it does.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CODE_2 } from '../js/act2-code.js';
import { TICKETS_2 } from '../js/act2-story.js';
import { TALKS_2 } from '../js/act2-talks.js';
import { run } from '../js/act1.js';
import { written } from './write.mjs';
import { TICKET_LESSONS, HABITS, shown } from '../js/teach.js';
import { storyEvals } from '../js/acts.js';
import * as S from '../js/story.js';
import { acceptedLines } from '../js/path.js';

const evals = JSON.parse(fs.readFileSync(new URL('../data/evals.json', import.meta.url)));
const all = storyEvals(evals);

test('every ticket has code, a lesson, pictures and an eval of its own', () => {
  for (const t of TICKETS_2) {
    const c = CODE_2[t.id], e = all.find(x => x.id === t.eval);
    assert.ok(c && e && TICKET_LESSONS[t.id] && HABITS[c.mistake], String(t.id));
    for (const [code, lines] of [[c.bad, c.flaw], [c.good, c.fix]]) for (const n of lines) assert.ok(code.split('\n')[n - 1]?.trim(), `${t.id} line ${n}`);
    for (const state of ['wait', 'good', 'bad']) assert.ok(fs.existsSync(new URL(`../img/scenes/${t.id}-${state}.jpg`, import.meta.url)), `${t.id}-${state}.jpg`);
  }
});

test('the two versions really differ on at least one bench input', () => {
  for (const [id, c] of Object.entries(CODE_2)) if (c.runs) assert.ok(c.runs.some(([, script]) => run(c.good, script) !== run(c.bad, script)), id);
});

test('each lesson shows what the code really does', () => {
  for (const t of TICKETS_2) {
    const c = CODE_2[t.id], l = TICKET_LESSONS[t.id];
    for (const [source, expected] of [[c.bad, l.bad], [c.good, l.good]]) {
      let got;
      try { got = shown(new Function(`'use strict';\n${source}\n${l.probe.replace(/\bf\(/g, `${l.name}(`)}`)()); }
      catch (err) { got = `${err.name}: it crashes`; }
      assert.equal(got, expected, `${t.id} ${l.probe}`);
    }
  }
});

test('each quick check has its answer among the options', () => {
  for (const [name, h] of Object.entries(HABITS)) assert.ok(h.options.includes(shown(h.run())), `${name}: ${shown(h.run())}`);
});

test('winning every call finishes both acts, and the choices are in range', () => {
  for (const t of [...TICKETS_2.filter(x => x.options), ...TALKS_2]) assert.ok(t.answer >= 0 && t.answer < t.options.length, String(t.id));
  const answers = [];
  for (let at = 1; at < 100; at++) {
    const state = S.storyState(evals, answers);
    if (state.cleared) break;
    if (!state.next) { for (const [i, choice] of written(state.writing).entries()) answers.push({ id: `a${at}.${i}`, evalId: state.writing.id, choice, kind: 'st', at }); continue; }
    const { ticket: t, incident } = state.next;
    const e = all.find(x => x.id === t.eval);
    const line = side => [...acceptedLines(e)].find(l => l[0] === side).toLowerCase();
    const good = S.goodSide(e), bad = S.badSide(e);
    const choice = incident || t.kind === 'hunt' ? line(bad) : S.isChoice(t.kind) ? String(t.answer)
      : t.kind === 'approve' ? (t.show === 'good' ? 'ok' : `no${line(bad)}`) : good.toLowerCase() + line(good);
    answers.push({ id: `a${at}`, evalId: incident ? t.id + 100 : t.id, choice, kind: 'st', at });
  }
  const end = S.storyState(evals, answers);
  assert.ok(end.cleared);
  assert.equal(end.act.id, 2);
  assert.equal(end.slipped.size, 0);
});
