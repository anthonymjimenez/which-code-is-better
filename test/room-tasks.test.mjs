// Every room task claims what JavaScript does. Each proof below runs the task's own snippet (with stand-ins for
// what it calls) and returns the text the right option must have. Judgement questions demonstrate the failure.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { ROOM_TASKS } from '../js/room-tasks.js';

const ROOMS = {
  kitchen: 'kettle scales recipebook calendar bins', quarters: 'alarmclock chorechart headphones laundry mirror',
  water: 'flowmeter hose testkit tanklabel bucket', medical: 'thermometer scales drawers eyechart centrifuge',
  'life-support': 'co2meter extinguisher intercom switches reel', oxygen: 'regulator masks growlamp timer jug',
  pressure: 'barometer sealchart bell redvalve calculator', 'cold-store': 'thermostat inventory trolley labeler chest',
  airlock: 'helmet checklist tank keypad tether', power: 'meter fuses capacitors solarlog torch',
  fabrication: 'calipers orders iron partsbin goggles', 'rover-bay': 'charger mileage jack cart cbradio',
  ship: 'lantern starchart seeds chime journal',
};
const SPOTS = Object.entries(ROOMS).flatMap(([room, keys]) => keys.split(' ').map(key => `${room}/${key}`));
const HABITS = ['empty-input', 'falsy-valid', 'builtin-collections', 'mutation', 'identity', 'coercion',
  'builtin-language', 'shared-state', 'this-binding', 'boundary', 'builtin-values', 'precision'];
const id = t => `${t.room}/${t.key}`;

test('65 tasks, exactly the contract’s objects, in order, with their ids', () => {
  assert.equal(ROOM_TASKS.length, 65);
  assert.deepEqual(ROOM_TASKS.map(id), SPOTS);
  assert.deepEqual(ROOM_TASKS.map(t => t.id),
    [...Array.from({ length: 60 }, (_, i) => 720 + i), 1720, 1721, 1722, 1723, 1724]);
});

test('every task is complete and belongs to a person', () => {
  const people = ['okafor', 'marcus', 'jo', 'priya', 'sana', 'hab', 'wick', 'pim'];
  for (const t of ROOM_TASKS) {
    for (const f of ['name', 'line', 'ask', 'why', 'thanks', 'nudge']) assert.ok(typeof t[f] === 'string' && t[f].length > 3, `${id(t)} ${f}`);
    assert.ok(people.includes(t.who), `${id(t)} who`);
    assert.ok(HABITS.includes(t.tag), `${id(t)} tag`);
    assert.ok(t.code.length >= 2 && t.code.length <= 8, `${id(t)} code length`);
    for (const l of t.code) assert.ok(l.length <= 62, `${id(t)} long line: ${l}`);
    assert.equal(t.options.length, 3, id(t));
    assert.equal(new Set(t.options).size, 3, `${id(t)} duplicate options`);
    assert.ok([0, 1, 2].includes(t.right), `${id(t)} right`);
    assert.ok(!t.nudge.includes(t.options[t.right]) || t.options[t.right].length < 5, `${id(t)} nudge gives it away`);
  }
  assert.deepEqual([...new Set(ROOM_TASKS.map(t => t.who))].sort(), people.sort());
});

test('the right answer cannot be guessed from its place or its length', () => {
  const at = [0, 1, 2].map(i => ROOM_TASKS.filter(t => t.right === i).length);
  assert.ok(at.every(n => n >= 21 && n <= 22), `positions ${at}`);
  const longest = ROOM_TASKS.filter(t => t.options.every((o, i) => i === t.right || o.length < t.options[t.right].length));
  assert.ok(longest.length <= 22, `right is strictly longest ${longest.length} times`);
});

// ---- running the snippets
const AsyncFunction = (async () => {}).constructor;
const src = t => t.code.join('\n');
// Runs the snippet in strict mode with the given names in scope; returns what it logged.
async function run(code, env = {}) {
  const out = [];
  const console_ = { log: (...a) => out.push(a.map(x => (typeof x === 'object' && x !== null ? JSON.stringify(x) : String(x))).join(' ')) };
  await new AsyncFunction('console', ...Object.keys(env), `'use strict';\n${code}`)(console_, ...Object.values(env));
  return out;
}
// The value of a name or expression once the snippet has run.
const get = (code, expr, env = {}) => new Function(...Object.keys(env), `'use strict';\n${code}\nreturn (${expr});`)(...Object.values(env));
const one = async (t, env) => (await run(src(t), env))[0];
const later = () => new Promise(r => setImmediate(r));
const quoted = list => `[${list.map(x => `'${x}'`).join(', ')}]`;

const PROOFS = {
  'kitchen/kettle': async t => { assert.equal(await one(t), 'pour'); return 'It pours cold water'; },
  'kitchen/scales': async t => {
    let logged = 0; await run(src(t), { logRation: () => logged++ }); assert.equal(logged, 0);
    const total = 0.1 + 0.2; assert.notEqual(total, 0.3); assert.ok(Math.abs(total - 0.3) < 1e-9);
    assert.equal(Math.floor(0.99) === Math.floor(0.3), true);
    return 'Check Math.abs(total - 0.3) < 1e-9';
  },
  'kitchen/recipebook': async t => {
    const good = [];
    for (const o of t.options) {
      const steps = get(src(t).replace('???', o), '(myVersion(toast), toast.steps.length)');
      if (steps === 2) good.push(o);
    }
    assert.equal(good.length, 1);
    return good[0];
  },
  'kitchen/calendar': async t => one(t),
  'kitchen/bins': async t => (await run(src(t))).join(', then '),
  'quarters/alarmclock': async t => one(t),
  'quarters/chorechart': async t => {
    const sorted = cmp => get(src(t).replace('(a, b) => a.turns > b.turns', cmp), 'crew.map(c => c.turns).join()');
    assert.equal(sorted('(a, b) => a.turns > b.turns'), '3,1,2');
    const good = t.options.filter(o => sorted(o) === '1,2,3');
    assert.equal(good.length, 1);
    return good[0];
  },
  'quarters/headphones': async t => {
    const bad = t.options.filter(o => { try { get(src(t), `count(${o})`); return false; } catch { return true; } });
    assert.equal(bad.length, 1);
    return bad[0];
  },
  'quarters/laundry': async t => quoted(JSON.parse(await one(t))),
  'quarters/mirror': async t => one(t),
  'water/flowmeter': async t => {
    const read = n => (n === 2 ? Promise.reject(new Error('dud')) : Promise.resolve(n));
    await assert.rejects(run(src(t), { read }));
    const settled = await Promise.allSettled([read(1), read(2), read(3)]);
    assert.deepEqual(settled.filter(s => s.status === 'fulfilled').map(s => s.value), [1, 3]);
    return 'Promise.allSettled';
  },
  'water/hose': async t => {
    await assert.rejects(get(src(t), 'fill()', { pump: () => Promise.reject(new Error('dry')) }));
    return 'A rejected promise; the catch never runs';
  },
  'water/testkit': async t => {
    const isSafe = get(t.code[0], 'isSafe');
    assert.equal(isSafe(6.5), true); assert.equal(typeof isSafe(7), 'boolean'); assert.equal(isSafe(12), true);
    return 'isSafe(12) should be false';
  },
  'water/tanklabel': async t => one(t),
  'water/bucket': async t => {
    const trips = get(src(t), 'trips');
    const bad = t.options.filter(o => trips(+o) !== Math.ceil(+o / 10));
    assert.equal(bad.length, 1);
    return bad[0];
  },
  'medical/thermometer': async t => one(t),
  'medical/scales': async () => {
    assert.equal(parseFloat('72,5'), 72); assert.equal(parseFloat('72.5'), 72.5); assert.ok(Number.isNaN(parseFloat('about 70')));
    return "'72,5'";
  },
  'medical/drawers': async t => {
    const records = { jo: 'jo’s chart', marcus: 'marcus’s chart' };
    assert.equal(get(src(t), "getRecord({ user: 'marcus' }, 'jo')", { records }), 'jo’s chart');
    return 'May this user see this patient?';
  },
  'medical/eyechart': async t => {
    const isRow = get(src(t), 'isRow');
    const bad = t.options.filter(o => isRow(o.slice(1, -1)));
    assert.equal(bad.length, 1);
    return bad[0];
  },
  'medical/centrifuge': async t => one(t, { rotor: later }),
  'life-support/co2meter': async t => one(t),
  'life-support/extinguisher': async t => String(get(src(t), 'allInDate([{ expired: true }])')),
  'life-support/intercom': async t => {
    const board = {};
    get(src(t), "post('<img src=x onerror=steal()>')", { board });
    assert.ok(board.innerHTML.includes('<img'), 'the tag reaches the page as markup');
    assert.ok('<img onerror=x>'.replaceAll('<script>', '').includes('<img'));
    assert.ok(encodeURI('a b') !== 'a b', 'encodeURI mangles ordinary words');
    return 'Make a p and set its textContent';
  },
  'life-support/switches': async t => {
    const bad = t.options.filter(o => {
      let sent; get(src(t), `set(${o})`, { relay: v => { sent = v; } }); return sent !== undefined;
    });
    assert.equal(bad.length, 1);
    return bad[0];
  },
  'life-support/reel': async t => one(t, { reel: new EventTarget() }),
  'oxygen/regulator': async t => one(t),
  'oxygen/masks': async t => one(t),
  'oxygen/growlamp': async t => one(t),
  'oxygen/timer': async t => {
    const timers = new Map(); let next = 0, beeps = 0;
    await run(src(t), { beep: () => beeps++, setTimeout: fn => (timers.set(++next, fn), next), clearTimeout: i => timers.delete(i) });
    timers.forEach(fn => fn());
    return ['None', 'One', 'Two'][beeps];
  },
  'oxygen/jug': async t => one(t),
  'pressure/barometer': async t => one(t),
  'pressure/sealchart': async t => quoted(JSON.parse(await one(t))),
  'pressure/bell': async t => {
    const rings = async code => {
      let n = 0;
      await get(code, 'Promise.all([alarm(), alarm()])', { writeLog: later, ring: () => n++ });
      return n;
    };
    assert.equal(await rings(src(t)), 2);
    const claim = src(t).replace('  await writeLog();\n  rung = true;', '  rung = true;\n  await writeLog();');
    assert.equal(await rings(claim), 1);
    const after = src(t).replace('  rung = true;\n  ring();', '  ring();\n  rung = true;');
    assert.equal(await rings(after), 2);
    assert.equal(await rings(src(t).replace('  if (rung) return;', '  if (rung) return;\n  if (rung) return;')), 2);
    return 'Set rung = true before the await';
  },
  'pressure/redvalve': async t => {
    const code = t.code.filter(l => !l.startsWith('test(')).join('\n');
    const valve = {};
    assert.equal(get(code, 'vent(10, valve)', { MAX: 50, warn() {}, valve }), true);
    get(code, 'vent(99, valve)', { MAX: 50, warn() {}, valve });
    assert.equal(valve.open, true, 'opens above MAX and the given test never looks');
    return 'That the valve stays shut above MAX';
  },
  'pressure/calculator': async t => {
    const zero = t.options.filter(o => {
      let used; get(src(t), '0', { typed: get('', o), askAgain() {}, use: v => { used = v; } }); return used === 0;
    });
    assert.equal(zero.length, 1);
    return zero[0];
  },
  'cold-store/thermostat': async t => one(t),
  'cold-store/inventory': async t => { await assert.rejects(run(src(t)), TypeError); return 'Nothing: it throws a TypeError'; },
  'cold-store/trolley': async t => one(t),
  'cold-store/labeler': async t => execFileSync(process.execPath, ['-e', src(t)], { env: { ...process.env, TZ: 'Etc/GMT+7' } }).toString().trim(),
  'cold-store/chest': async t => { await assert.rejects(run(src(t)), TypeError); return 'It throws a TypeError'; },
  'airlock/helmet': async t => one(t),
  'airlock/checklist': async t => {
    const some = get(src(t), 'ready'), every = items => items.every(i => i.done);
    const yes = { done: true }, no = { done: false };
    assert.notEqual(some([yes, no]), every([yes, no]));
    assert.equal(some([yes, yes]), every([yes, yes]));
    assert.equal(some([no, no]), every([no, no]));
    return 'One ticked and one not gives false';
  },
  'airlock/tank': async t => one(t),
  'airlock/keypad': async t => {
    const opens = get(src(t), 'opens');
    const bad = t.options.filter(o => opens(o.slice(1, -1)));
    assert.equal(bad.length, 1);
    return bad[0];
  },
  'airlock/tether': async t => {
    const order = async middle => {
      const seen = [];
      const env = {
        inspect: async () => { await later(); seen.push('inspect'); },
        clipOn: async () => { seen.push('start'); await later(); await later(); seen.push('clipped'); },
        openDoor: () => seen.push('door'),
      };
      const code = src(t).replace(/\.then\(\(\) => \{ clipOn\(\); \}\).*\n/, `${middle}\n`);
      const chain = new Function(...Object.keys(env), `return ${code}`);
      await chain(...Object.values(env));
      for (let i = 0; i < 4; i++) await later();
      return seen.join();
    };
    assert.equal(await order('.then(() => { clipOn(); })'), 'inspect,start,door,clipped');
    const good = [];
    for (const o of t.options) if (await order(o) === 'inspect,start,clipped,door') good.push(o);
    assert.equal(good.length, 1);
    return good[0];
  },
  'power/meter': async t => one(t),
  'power/fuses': async t => one(t),
  'power/capacitors': async t => one(t),
  'power/solarlog': async t => {
    const bad = t.options.filter(o => { try { get(src(t), `add(${o}, 5)`); return false; } catch { return true; } });
    assert.equal(bad.length, 1);
    return bad[0];
  },
  'power/torch': async t => one(t),
  'fabrication/calipers': async t => {
    let cuts = 0;
    await assert.rejects(run(src(t), { cut: () => { if (++cuts > 1000) throw new Error('still going'); } }), /still going/);
    return 'It never stops';
  },
  'fabrication/orders': async t => one(t),
  'fabrication/iron': async t => {
    const leftOn = async code => {
      let on = false;
      const iron = { on: () => { on = true; }, off: () => { on = false; } };
      await assert.rejects(get(code, 'solder(1)', { iron, join: async () => { throw new Error('cold joint'); } }));
      return on;
    };
    const body = b => `async function solder(part) {\n${b}\n}`;
    assert.equal(await leftOn(src(t)), true);
    assert.equal(await leftOn(body('iron.on(); iron.off(); await join(part); iron.off();')), false, 'off before the work: it never solders hot');
    assert.equal(await leftOn(body('iron.on(); try { await join(part); } catch (e) { throw e; } iron.off();')), true);
    assert.equal(await leftOn(body('iron.on(); try { await join(part); } finally { iron.off(); }')), false);
    return 'try { await join } finally { iron.off() }';
  },
  'fabrication/partsbin': async t => one(t),
  'fabrication/goggles': async t => {
    let fired = 0, handler;
    const cutButton = {}, user = { certified: false };
    await run(src(t), { cutButton, user, app: { post: (_, fn) => { handler = fn; } }, laser: { run: () => fired++ } });
    assert.equal(cutButton.hidden, true);
    handler({ body: {} });
    assert.equal(fired, 1, 'the request works without the button');
    return 'Does the server check who is asking?';
  },
  'rover-bay/charger': async t => one(t),
  'rover-bay/mileage': async t => one(t),
  'rover-bay/jack': async t => {
    const next = get(src(t), 'next'), fifo = q => q.shift();
    assert.equal(next([]), fifo([]));
    assert.equal(next(['a']), fifo(['a']));
    assert.notEqual(next(['a', 'b']), fifo(['a', 'b']));
    return 'two jobs: the older one comes out';
  },
  'rover-bay/cart': async t => one(t),
  'rover-bay/cbradio': async t => {
    const out = [];
    await new Function('send', 'console', `return ${src(t)}`)(() => Promise.reject(new Error('gone')), { log: x => out.push(x) });
    assert.deepEqual(out, ['static', 'sent']);
    return "'static', then 'sent'";
  },
  'ship/lantern': async t => one(t),
  'ship/starchart': async t => one(t),
  'ship/seeds': async t => one(t),
  'ship/chime': async t => {
    const heard = [];
    await run(src(t), { ring: n => heard.push(n) });
    await new Promise(r => setTimeout(r, 20));
    return heard.join(', ');
  },
  'ship/journal': async t => one(t),
};

test('every task has a proof', () => assert.deepEqual(Object.keys(PROOFS).sort(), ROOM_TASKS.map(id).sort()));

for (const t of ROOM_TASKS) test(`${id(t)}: the claimed answer is what JavaScript does`, async () => {
  assert.equal(await PROOFS[id(t)](t), t.options[t.right]);
});
