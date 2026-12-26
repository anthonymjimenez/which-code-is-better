import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { delivery } from '../js/sfx.js';
import { cadence } from '../js/bubble.js';
import { voiceMouth, mouthAt } from '../js/stage/speech.js';
import { actingPose, performanceFor, eased } from '../js/stage/performance.js';

test('mouth opens only on the vowels that sound, including across a pause', () => {
  for (const who of ['wick','pim','hab','okafor','jo','marcus','sana']) {
    const beats = cadence('You… saved me a seat?', who, 'quiet');
    const track = voiceMouth(beats);
    assert.ok(track.cues.length > 2);
    assert.deepEqual(track.cues.map(c => c.at), beats.filter(b => b.vowel).map(b => b.at / 1000));
    for (const cue of track.cues) {
      assert.ok(mouthAt(track, (cue.at + cue.until) / 2)[cue.shape] > 0);
    }
    const pause = beats.find(b => b.char === '…').at / 1000;
    assert.deepEqual(mouthAt(track, pause + .2), {open:0, oh:0, wide:0});
  }
});

test('Wick rises to greet and leans in for a confidence, Pim takes more steps than Okafor', () => {
  const wick = mood => actingPose('wick', .3, 0, .3, mood, 1, 1);
  assert.ok(wick('happy').lift > 0 && wick('quiet').lift < 0);
  assert.ok(wick('quiet').bend > wick('happy').bend);
  assert.ok(performanceFor('pim').stride < performanceFor('okafor').stride);
  assert.ok(Math.abs(1 - eased(1/30, 8) - (1 - eased(1/60, 8)) ** 2) < 1e-9);
});

test('launcher, browser and social card use the game title', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const title = 'The Last Crew on Mars';
  assert.ok(page.includes(`<title>${title}</title>`));
  for (const key of ['og:title', 'application-name', 'apple-mobile-web-app-title']) {
    assert.ok(page.includes(`"${key}" content="${title}"`));
  }
});

test('question lifts on the final sounded vowel, a statement settles and HAB stays level', () => {
  function tail(who,line) {
    const beats=cadence(line,who,'neutral');
    return delivery(who,beats.filter(b=>b.vowel).at(-1),'neutral');
  }
  assert.ok(tail('pim','A light?').bend > 1);
  assert.ok(tail('pim','A light.').bend < 1);
  assert.equal(tail('hab','A light?').bend,1);
});

test('Wick softens his attack and range for a confidence, with repeatable phrasing', () => {
  const line='Nobody came to my first day.';
  const beats=cadence(line,'wick','quiet');
  assert.deepEqual(beats,cadence(line,'wick','quiet'));
  const first=beats.find(b=>b.vowel);
  const soft=delivery('wick',first,'quiet'), bright=delivery('wick',first,'happy');
  assert.ok(soft.gain<bright.gain && soft.attack>bright.attack);
  assert.ok(soft.duration>bright.duration);
  assert.ok(Math.abs(soft.bend-1)<Math.abs(bright.bend-1));
});
