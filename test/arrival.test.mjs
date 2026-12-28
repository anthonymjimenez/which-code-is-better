import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { beats } from '../js/arrival-data.js';
import { AVATARS } from '../js/avatar.js';
import { makeNav } from '../js/stage/nav.js';
import { FACES } from '../js/stage/speech.js';

test('every Wick conversation reaches free exploration with exactly one badge', () => {
  const visited = new Set();
  function follow(key, prior) {
    if (key === 'free') {
      assert.equal(prior.filter(id => id === 'badge').length, 1);
      return;
    }
    assert(!prior.includes(key), 'dialogue loop at ' + key);
    const beat = beats[key];
    assert(beat && typeof beat.line === 'string' && beat.replies.length && FACES[beat.mood], key);
    visited.add(key);
    for (const [label, to] of beat.replies) {
      assert(label.trim());
      follow(to, [...prior, key]);
    }
  }
  follow('wake', []);
  assert.deepEqual([...visited].sort(), Object.keys(beats).sort());
});

test('every registration photo has a walking body and a fallback', () => {
  for (const id of AVATARS) {
    assert(existsSync('img/crew3/' + id + '.glb'));
    assert(existsSync('img/avatar/' + id + '.png'));
  }
  assert(existsSync('img/rooms/bunker.jpg'));
  assert(existsSync('img/crew/wick-idle.png'));
});

test('the player can walk from the bunk to the Codebase door', () => {
  const nav = makeNav(JSON.parse(readFileSync('img/rooms/bunker/stage/stage.json')));
  const route = nav.find([-1.8, .15], [3.42, 2.43]);
  assert(route.length > 1);
  assert(Math.abs(route.at(-1)[0] - 3.42) < .35);
});
