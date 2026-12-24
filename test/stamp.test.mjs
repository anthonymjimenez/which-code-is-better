import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stamped, stampedBench } from '../tools/stamp.mjs';

test('index.html carries the current fingerprints (run: node tools/stamp.mjs)', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.equal(html, stamped(html));
});

test('the listening bench and the game share the same mixer revision', () => {
  const html = readFileSync(new URL('../sound/index.html', import.meta.url), 'utf8');
  assert.equal(html,stampedBench(html));
  assert.match(html,/bench\.js\?v=[a-f0-9]{8}/);
});
