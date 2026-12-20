import { ROOM_TASKS } from './room-tasks.js';
// Field notes: a small piece of code that belongs to a thing, a room or a place, with one question about it.
// The object is the joke; the code underneath is real, and the mistake in it is one the tickets teach.
// Keys: `sight:<index>` for what you drive past, `place:<id>` for Mars places. They live on the map only. Answers are kept in the browser (wcib.probes).
// Getting one right is what lifts the rover's charge limit by PROBE_BOOST: exploring is paid for in spotting mistakes.
export const PROBE_BOOST = 4;

const P = (key, tag, code, ask, options, right, why) => [key, { key, tag, code, ask, options, right, why }];

export const PROBES = Object.fromEntries([
  // ---- on the road: one for each thing you drive past (SIGHTS in js/world.js, same order)
  P('sight:0', 'Default sort', ['const stones = [10, 9, 100, 1];', 'stones.sort();', 'console.log(stones);'],
    'Someone numbered the stones and stacked them in order. What order does this give?',
    ['[1, 9, 10, 100]', '[1, 10, 100, 9]', '[100, 10, 9, 1]'], 1,
    'sort() with no function compares the numbers as text, so “10” and “100” come before “9”. Numbers need sort((a, b) => a - b).'),
  P('sight:1', 'Hidden dependency', ['const wind = env.WIND;', 'if (wind.speed > 3) flag.raise();'],
    'The flag only rises where env.WIND exists. What happens where it does not?',
    ['The flag stays down.', 'It crashes: wind is undefined, and undefined has no speed.', 'The flag rises anyway.'], 1,
    'The line works only where the setting happens to exist. Anywhere else wind is undefined and .speed throws.'),
  P('sight:2', 'Empty input', ['const readings = [];', 'const peak = Math.max(...readings);'],
    'The note in the box says “test with empty??”. What is peak?', ['0', 'undefined', '-Infinity'], 2,
    'Math.max with nothing to compare returns -Infinity. An empty list is the input people forget to try.'),
  P('sight:3', 'Boundaries', ['const label = volts > 12 ? "high" : volts > 6 ? "mid" : "low";', '// volts is exactly 12'],
    'What does the panel report at exactly 12 volts?', ['high', 'mid', 'low'], 1,
    '> 12 is false at 12, so it falls to the next test. Whether the boundary counts is decided by > versus >=.'),
  P('sight:4', 'NaN', ['const signal = 0 / 0;', 'if (signal === NaN) alarm();'], 'The beacon blinks. Does the alarm ever run?',
    ['Yes, every time.', 'No. NaN is never equal to anything, itself included.', 'Only once.'], 1,
    'NaN !== NaN. To ask whether something is NaN, use Number.isNaN(signal).'),
  P('sight:5', 'Off by one', ['for (let i = 0; i <= depths.length; i++) {', '  drill(depths[i]);', '}'], 'The last pass of the loop does what?',
    ['Drills the last depth again.', 'Calls drill(undefined), one past the end.', 'Nothing. The loop stops first.'], 1,
    'A list of n items has places 0 to n−1. <= length runs one time too many, with undefined. Someone walked away from this one.'),
  P('sight:6', 'Shallow copy', ['const spiral = { turns: 3, stones: { count: 40 } };', 'const copy = { ...spiral };', 'copy.stones.count = 41;', 'console.log(spiral.stones.count);'],
    'What does it print?', ['40', '41', 'undefined'], 1,
    'The spread copies the top level only. stones is still the same object in both, so a nested change reaches the original.'),
  P('sight:7', 'Swallowed error', ['try { hatch.open(); } catch (e) {}', 'console.log("opened");'], 'The hatch is welded shut and open() throws. What prints?',
    ['Nothing.', '“opened”', 'The error.'], 1,
    'An empty catch hides the failure, and the next line runs as if it worked. A catch should handle the error, or let it through.'),
  P('sight:8', 'Text plus number', ['const bearing = "270";', 'const turned = bearing + 90;'], 'The antenna should point 90 degrees round. What is turned?',
    ['360', '"27090"', 'NaN'], 1,
    'When one side is text, + glues rather than adds. Convert with Number(bearing) first.'),
  P('sight:9', 'Empty list is truthy', ['const live = strands.filter(s => s.live);', 'if (live) energise();'], 'Every strand is dead. Does energise() run?',
    ['No, live is empty.', 'Yes. An empty list is still truthy.', 'It throws.'], 1,
    'Any list, even an empty one, counts as true in an if. Test live.length > 0 instead.'),
  P('sight:10', 'Type mismatch', ['const sealed = crates.filter(c => c.sealed === "true");', '// every crate has sealed: true (a real boolean)'], 'How many crates are in sealed?',
    ['All of them.', 'None.', 'It throws.'], 1,
    'sealed holds a real true, not the text "true", and === does not convert. Nothing matches, and the new tarp covers it up.'),
  P('sight:11', 'Not awaited', ['async function readWind() { return 12; }', 'const reading = readWind();', 'console.log(reading);'], 'What does it print?',
    ['12', 'A Promise, not 12', 'undefined'], 1,
    'An async function always returns a promise. Without await, reading is the promise itself. The log stops mid-sentence because it is waiting.'),
  P('sight:12', 'A default that hides a gap', ['const level = drone.battery ?? 100;'], 'The drone’s light is on but it has no battery reading. What is level?',
    ['undefined', '100, which looks like a real reading', 'It throws.'], 1,
    'A fallback that looks like real data hides that nothing was measured. “No reading” should look different from full.'),
  P('sight:13', 'Missing return', ['const poles = ["a", "b", "c"];', 'const packed = poles.map(p => { p.toUpperCase(); });'], 'What is packed?',
    ['["A", "B", "C"]', '[undefined, undefined, undefined]', '["a", "b", "c"]'], 1,
    'Curly braces make the arrow function a block, and a block returns nothing unless it says return.'),
  P('sight:14', 'Empty means yes', ['const cylinders = [];', 'const allFull = cylinders.every(c => c.full);'], 'There are no cylinders in the rack. What is allFull?',
    ['false', 'true', 'undefined'], 1,
    'every is true when nothing fails, and an empty list has nothing to fail. “All of them are full” is a claim about an empty rack.'),
  P('sight:15', 'Sharing, not copying', ['const wheels = ["front", "rear"];', 'const spare = wheels;', 'spare.push("buried");', 'console.log(wheels.length);'], 'How many wheels?',
    ['2', '3', 'It depends.'], 1,
    'spare and wheels are two names for the same list. Assigning does not copy, so changing one changes both.'),
  P('sight:16', 'Off by one', ['const rungs = [1, 2, 3];', 'const top = rungs[rungs.length];'], 'What is top?', ['3', 'undefined', '1'], 1,
    'The last place is length − 1. rungs[3] is one past the end. A ladder that goes up to nothing at all.'),
  P('sight:17', 'Built-in rounding', ['const a = Math.round(2.5);', 'const b = Math.round(-2.5);'], 'What are a and b?',
    ['3 and -3', '3 and -2', '2 and -2'], 1,
    'Math.round rounds halves toward positive infinity, so −2.5 becomes −2. It is not “away from zero”. Check any rounding you rely on at exactly .5.'),

  // ---- Mars
  P('place:881', 'Text plus number', ['let sol = "1";', 'sol += 1;'], 'The lander’s counter ticks over. What is sol?', ['2', '"11"', 'NaN'], 1,
    'When one side is text, + glues rather than adds. Keep numbers as numbers until the moment you print them.'),
  P('place:884', 'Operator order', ['function turn(deg) {', '  heading = heading + deg % 360;', '}', '// heading is 350, turn(20)'],
    'Pim wants 10 degrees. What does heading become?', ['10', '370', '20'], 1,
    '% binds tighter than +, so it is 350 + (20 % 360) = 370. Brackets say what you meant: (heading + deg) % 360.'),
  P('place:886', 'Callbacks get extra arguments', ['const hz = ["440", "880"];', 'const pitch = hz.map(parseInt);'], 'What is pitch?',
    ['[440, 880]', '[440, NaN]', 'It throws.'], 1,
    'map passes the index as a second argument, and parseInt reads it as the base. parseInt("880", 1) is NaN. Write hz.map(Number).'),
  P('place:887', 'Floating point', ['const drawn = 0.1 + 0.2;', 'if (drawn === 0.3) lights.on();'], 'Do the lights come on?',
    ['Yes.', 'No. 0.1 + 0.2 is 0.30000000000000004.', 'Only on Tuesdays.'], 1,
    'Decimals are stored in binary, so they carry tiny errors. Compare with a tolerance, or work in whole units (milliwatts).'),
  P('place:889', 'null is an object', ['const core = null;', 'console.log(typeof core);'], 'What does it print?', ['"null"', '"undefined"', '"object"'], 2,
    'An old quirk that never got fixed. To check for null, compare with === null instead of using typeof.'),
  P('place:890', 'Shared fill', ['const rows = Array(2).fill([]);', 'rows[0].push("stone");', 'console.log(rows[1].length);'], 'What does it print?',
    ['0', '1', 'undefined'], 1,
    'fill puts the same list in every slot. Both rows are one list. Use Array.from({ length: 2 }, () => []).'),
  P('place:882', 'Missing break', ['switch (depth) {', '  case 1: log("ice");', '  case 2: log("rock");', '}', '// depth is 1'], 'What is logged?',
    ['ice', 'ice and rock', 'rock'], 1,
    'Without break, a switch keeps running into the next case. It is the classic way to log two things when you meant one.'),
  P('place:885', 'Negative index', ['const log = ["ok", "ok", "low battery"];', 'const first = log[-1];'], 'What is first?',
    ['"low battery"', 'undefined', 'It throws.'], 1,
    'log[-1] looks up a property called "-1", and there is not one. log.at(-1) is the way to count from the end.'),
  P('place:896', 'Not yet', ['let angle = 0;', 'setInterval(() => { angle += 10; }, 1000);', 'console.log(angle);'], 'What does it print, right away?',
    ['10', '0', '360'], 1,
    'The timer runs later. The log line runs now, before the first tick. Code after an async call does not wait for it.'),
  P('place:895', 'splice returns what it removed', ['const trench = [1, 2, 3, 4];', 'const out = trench.splice(1, 2);'], 'What are out and trench?',
    ['out [1, 4], trench [2, 3]', 'out [2, 3], trench [1, 4]', 'out [2, 3], trench [1, 2, 3, 4]'], 1,
    'splice changes the list in place and returns the pieces it took out. slice would leave the list alone.'),
  P('place:883', 'Loose equality', ['const heard = 0;', 'if (heard == "") log("silence");'], 'Does it log?',
    ['No, 0 is not text.', 'Yes. == turns both sides into the same type first.', 'It throws.'], 1,
    'With ==, 0 and "" both become 0, so they match. === says exactly what you mean and skips the conversion.'),
  P('place:898', 'Silent failure', ['const slab = Object.freeze({ h: 9 });', 'slab.h = 10;', 'console.log(slab.h);'], 'What does it print?',
    ['10', '9', 'It throws.'], 1,
    'A frozen object ignores the change without a word (outside strict mode). The code looks like it worked and it did not.'),
  P('place:1881', 'Copy by JSON', ['const patch = { born: new Date(), leaves: 3 };', 'const copy = JSON.parse(JSON.stringify(patch));', 'console.log(typeof copy.born);'], 'What does it print?',
    ['"object"', '"string"', '"number"'], 1,
    'JSON has no dates, so the date becomes text. It is a quick deep copy that quietly changes what is in the copy.'),
  P('place:1885', 'Rebinding vs changing', ['let a = [1, 2];', 'let b = a;', 'b = [...b, 3];', 'console.log(a.length);'], 'What does it print?',
    ['2', '3', 'undefined'], 0,
    'b = [...] makes a new list and points b at it. a still points at the old one. Only push or splice would have changed both.'),
  P('place:1883', 'Async in a loop', ['doors.forEach(async d => { await lock(d); });', 'log("all locked");'], 'When does “all locked” log?',
    ['After every door is locked.', 'Straight away, before any door is locked.', 'Never.'], 1,
    'forEach does not wait for async callbacks. For one at a time use a for…of loop with await, or Promise.all to wait for all of them.'),
]);

const KEY = 'wcib.probes';
const mem = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const put = m => { try { localStorage.setItem(KEY, JSON.stringify(m)); } catch { /* private mode */ } };

export const probeFor = key => PROBES[key] ?? null;
export const sightKey = i => `sight:${i}`;
export const placeKey = id => `place:${id}`;
// the ones on things in station rooms, each from a person
for (const t of ROOM_TASKS) PROBES[`room:${t.room}:${t.key}`] = { key: `room:${t.room}:${t.key}`, tag: t.tag, code: t.code, ask: t.ask, options: t.options, right: t.right, why: t.why, who: t.who, thanks: t.thanks, nudge: t.nudge };

// People don't all ask at once: one thing per room to begin with, and one more each shift.
export const askedYet = (key, shift) => { const t = ROOM_TASKS.find(t => `room:${t.room}:${t.key}` === key); return !t || (t.id % 1000 - 720) % 5 <= shift; };

export const probeState = key => mem()[key] ?? { tries: 0, right: false };
export const solvedCount = () => Object.values(mem()).filter(x => x.right).length;
export const unsolved = () => Object.keys(PROBES).filter(k => !k.startsWith('room:') && !mem()[k]?.right);    // the ones out on Mars

// Returns true when the pick is the right one. A right answer is kept for good; a wrong one just counts.
export function answerProbe(key, pick) {
  const p = PROBES[key], m = mem(), now = m[key] ?? { tries: 0, right: false };
  if (!p || now.right) return !!now.right;
  const right = pick === p.right;
  m[key] = { tries: now.tries + 1, right }; put(m);
  return right;
}
