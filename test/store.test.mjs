import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../js/store.js';
import { isAttempt } from '../js/stats.js';

const memory = (initial = {}) => ({ data: { ...initial }, getItem(k) { return this.data[k] ?? null; }, setItem(k, v) { this.data[k] = v; } });

test('old story answers are kept but not replayed', () => {
  const old = { id: 'old', evalId: 101, pick: 'R', choice: 'aa3', correct: true, kind: 'st', at: 1 };
  const storage = memory({ 'wcib.v1': JSON.stringify({ version: 1, attempts: [old] }) });
  const store = createStore({ storage });
  assert.equal(store.storyAttempts().length, 0);
  assert.ok(store.hasRetiredStory());

  store.recordStory(101, 'ab2', true);
  assert.deepEqual(store.storyAttempts().map(a => a.evalId), [101]);
  const saved = JSON.parse(storage.data['wcib.v1']).attempts;
  assert.equal(saved.length, 2);
  assert.ok(saved.every(isAttempt));
});
