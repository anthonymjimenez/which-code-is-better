import test from 'node:test';
import assert from 'node:assert/strict';
import { PLACES, STATION, W, H } from '../js/world.js';
import { SITES } from '../js/sites.js';
import { SITE_SPOTS } from '../js/site-spots.js';
import { CONTROLS, COMMANDS } from '../js/controls.js';
import { SIGHTINGS } from '../js/activity.js';
import { MISSIONS } from '../js/secrets.js';
import { ERRANDS } from '../js/acts.js';
import { AREAS } from '../js/explore-data.js';
import { isFindId } from '../js/ids.js';

test('every place out on Mars has its own saved id and sits inside the world', () => {
  const others = [...CONTROLS, ...SIGHTINGS, ...COMMANDS, ...MISSIONS, ...ERRANDS, ...Object.values(AREAS).flatMap(a => Object.values(a.spots))].map(x => x.id).concat(MISSIONS.map(m => m.met));
  const ids = PLACES.map(p => p.id);
  assert.equal(new Set([...ids, ...others]).size, ids.length + others.length, 'an id is used twice');
  for (const p of PLACES) {
    assert.ok(isFindId(p.id), `${p.id} would not be saved`);
    assert.ok(p.x > 80 && p.x < W - 80 && p.y > 120 && p.y < H - 60, `${p.name} is off the map`);
    assert.ok(Math.hypot(p.x - (STATION.x + 500), p.y - (STATION.y + 310)) > 900, `${p.name} is on top of the station`);
    if (p.visit) assert.ok(SITES[p.id], `${p.name} has nowhere to go inside`);
  }
});

test('every place you can get out at has all its spots on the picture', () => {
  for (const [id, site] of Object.entries(SITES)) {
    assert.ok(PLACES.some(p => p.id === Number(id) && p.visit === site.slug), `${id} is not a place`);
    for (const key of Object.keys(site.spots)) assert.ok(SITE_SPOTS[site.slug]?.[key], `${site.slug}.${key} has no position`);
  }
});

test('sights match the ones baked into the render', async () => {
  const { SIGHTS, W, H, STATION } = await import('../js/world.js');
  const { readFileSync } = await import('node:fs');
  const py = readFileSync(new URL('../render/world_poi.py', import.meta.url), 'utf8');
  assert.ok(SIGHTS.length >= 12);
  for (const s of SIGHTS) {
    assert.ok(s.x > 100 && s.x < W - 100 && s.y > 100 && s.y < H - 100, s.name);
    assert.ok(py.includes(`(${s.x}, ${s.y},`.replace('(', '(')) || py.includes(`(${s.x},  ${s.y},`) || py.includes(`(${s.x}, ${s.y} `) || new RegExp(`\\(${s.x},\\s+${s.y},`).test(py), `${s.name} is not in world_poi.py`);
    assert.ok(!(s.x > STATION.x - 100 && s.x < STATION.x + 1100 && s.y > STATION.y - 100 && s.y < STATION.y + 720), `${s.name} sits on the station`);
  }
});

test('Perfect AI answers about the map from what you have found', async () => {
  const { reply } = await import('../js/perfect.js');
  const w = { places: ['The frozen lake'], sights: 3, has: n => n === 'The frozen lake' };
  assert.match(reply('what about the lake?', null, 0, w), /ice/);
  assert.match(reply('how is the rover', null, 0, { places: [], sights: 0, has: () => false }), /not taken the rover|never been anywhere/);
  assert.match(reply('did you see anything odd', null, 0, w), /3 small things/);
  assert.match(reply('will it fail next', null, 0, w), /before/);
});

test('every place and sight has a photo for #spotted', async () => {
  const { existsSync } = await import('node:fs');
  const { SIGHTS, PLACES } = await import('../js/world.js');
  for (const p of PLACES) assert.ok(existsSync(new URL(`../img/spotted/world-${p.id}.jpg`, import.meta.url)), String(p.id));
  for (const s of SIGHTS) assert.ok(existsSync(new URL(`../img/spotted/sight-${s.i}.jpg`, import.meta.url)), s.name);
});
