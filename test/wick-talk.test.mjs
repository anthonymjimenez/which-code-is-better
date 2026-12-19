import { test } from 'node:test';
import assert from 'node:assert/strict';
import { wickMem, wickOpen, wickChips, wickReply } from '../js/wick-talk.js';

const ctx = () => ({ name: 'Stacey', room: 'Kitchen', shift: 'midday', storm: false, found: 5, fridge: ['milk', 'a jar'], taken: [], outside: ['Jo'], hidden: false,
  crew: [{ who: 'marcus', name: 'Marcus', area: 'Water', doing: 'arguing with a valve' }, { who: 'jo', name: 'Jo', area: 'Kitchen', doing: 'making toast' }, { who: 'wick', name: 'Wick', area: 'Kitchen', doing: 'hiding' }],
  others: [{ who: 'jo', name: 'Jo', area: 'Kitchen', doing: 'making toast' }] });

test('Wick answers from what is true right now', () => {
  const m = wickMem(), c = ctx();
  assert.match(wickOpen(c, m), /Jo is making toast/);
  assert.match(wickReply('where is marcus?', c, m), /Marcus is in the Water, arguing with a valve/);
  assert.match(wickReply('who is in here', c, m), /Jo is making toast/);
  assert.match(wickReply('what is in the fridge', c, m), /milk, a jar|2 things left/);
  assert.match(wickReply('is anyone out on the map', c, m), /Jo is out on the map/);
});

test('Wick does not repeat himself and remembers your name', () => {
  const m = wickMem(), c = ctx();
  const a = wickReply('tell me about priya', c, m), b = wickReply('tell me about priya', c, m);
  assert.notEqual(a, b);
  assert.match(wickReply('my name is Zed', c, m), /zed/);
  const misses = new Set([wickReply('blorp flarn', c, m), wickReply('blorp flarn', c, m), wickReply('blorp flarn', c, m)]);
  assert.equal(misses.size, 3);
});

test('storms and chips', () => {
  const m = wickMem(), c = { ...ctx(), storm: true };
  assert.match(wickReply('what is out on mars', c, m), /storm/);
  assert.equal(wickChips(ctx(), wickMem()).length, 3);
});
