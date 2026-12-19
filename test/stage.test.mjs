// Run with: node --test
// The Stage (design/STAGE-PLAN.md): pure pieces, the vendored library, and every asset a listed room or person needs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { makeNav, pathLength } from '../js/stage/nav.js';
import { visemes, mouthAt, faceFor, FACES } from '../js/stage/speech.js';
import { MOTIONS, motionAt } from '../js/stage/motions.js';
import { STAGE_ROOMS, STAGE_CREW } from '../js/stage/rooms.js';

test('vendored three.js is the audited file', () => {
  const h = crypto.createHash('sha256').update(fs.readFileSync('js/vendor/three.js')).digest('hex');
  assert.equal(h, 'dbd7764f3fff0b56b58b1392026d219c8afb085682e4c6bbf07c81f4190aa10b');
  assert.ok(fs.existsSync('js/vendor/three.LICENSE'));
});

test('nav routes around a wall and unblocks a taken prop', () => {
  const nav = makeNav({ floor: { x: [-5, 5], y: [-2, 3] }, foot: [{ prop: 'crate', rect: [-.3, .3, -2, 2] }] });
  const around = nav.find([-3, 0], [3, 0]);
  assert.ok(around.length > 2, 'bends around the crate');
  assert.ok(pathLength(around) > 6);
  nav.setOpen('crate', true);
  assert.ok(pathLength(nav.find([-3, 0], [3, 0])) < pathLength(around) + 1e-9);
});

test('speech: a line makes cues, silence at the end, faces exist', () => {
  const t = visemes('Hello there. Is it fixed?');
  assert.ok(t.cues.length > 10 && t.length > 1);
  const m = mouthAt(t, t.cues[0].at + (t.cues[0].until - t.cues[0].at) / 2);
  assert.ok(Object.values(m).some(v => v > 0));
  assert.deepEqual(mouthAt(t, t.length + 5), { open: 0, oh: 0, wide: 0 });
  for (const f of ['neutral', 'happy', 'worried', 'surprised', 'angry', 'sad', 'tired', 'thinking']) assert.ok(FACES[f]);
  assert.equal(faceFor('nonsense'), FACES.neutral);
});

test('motions end and stay finite', () => {
  for (const [k, s] of Object.entries(MOTIONS)) {
    assert.equal(motionAt(s, s.d + 1), null, k);
    for (let ms = 0; ms < s.d; ms += 37) for (const v of Object.values(motionAt(s, ms))) assert.ok(Number.isFinite(v), k);
  }
});

test('every staged room has its passes, LUT and camera', () => {
  for (const r of STAGE_ROOMS) {
    const d = JSON.parse(fs.readFileSync(`img/rooms/${r}/stage/stage.json`, 'utf8'));
    assert.ok(d.groups.length >= 4 && d.lut && d.cam && d.floor, r);
    assert.ok(d.fitError < .03, `${r} tone fit ${d.fitError}`);
    for (const g of d.groups) assert.ok(fs.existsSync(`img/rooms/${r}/stage/pass-${g}.webp`), `${r} ${g}`);
    assert.ok(fs.existsSync(`img/rooms/${r}/stage/proxy.glb`), r);
  }
});

test('every staged person has a model with the shared clips', () => {
  for (const w of STAGE_CREW) {
    const buf = fs.readFileSync(`img/crew3/${w}.glb`), len = buf.readUInt32LE(12), j = JSON.parse(buf.slice(20, 20 + len).toString());
    const names = (j.animations || []).map(a => a.name);
    for (const c of ['idle', 'walk', 'talk', 'wave', 'sit', 'startle']) assert.ok(names.includes(c), `${w} lacks ${c}`);
  }
});

test('director: same person, same habits', async () => {
  const { Director } = await import('../js/stage/director.js');
  const mk = () => { const d = new Director({ slug: 'water', actors: new Map(), pointerWorld: null }); d.setMood('storm', false); return d.mood; };
  assert.equal(mk(), 'worried'); assert.equal(mk(), mk());
});

test('station controls really run what is typed', async () => {
  const { runControl } = await import('../js/control-run.js'), { CONTROLS } = await import('../js/controls.js');
  for (const c of CONTROLS) {
    assert.ok(runControl(c, c.answer).ok, `${c.name}: the answer must pass`);
    for (const o of c.options.filter(o => o !== c.answer)) { const r = runControl(c, o); if (r.ok) assert.ok(c.wrong[o], `${c.name}: ${o} passes and says nothing`); }
    assert.ok(!runControl(c, '').ok && !runControl(c, 'process.exit()').ok);
  }
  assert.ok(!runControl(CONTROLS.find(c => c.id === 822), 'true').ok, 'a runaway loop is capped, not hung');
});
