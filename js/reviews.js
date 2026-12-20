// Written reviews: longer changes where you write the review yourself. You give a verdict, point at the
// line that should block the merge, type an input that shows why, say what it ought to give, and choose
// the fix. Nothing about an input or an answer is written down here: it is worked out by running the code.
import { show } from './act1.js';

const src = (...lines) => lines;
const list = x => Array.isArray(x);
const obj = x => !!x && typeof x === 'object' && !list(x);
const num = x => typeof x === 'number' && Number.isFinite(x);

// Used sparingly, and not until the player has found their feet: one at the end of Act 1 and two in Act 2.
// The shift's last job stays locked until it is written. `shift: null` is one no longer asked, kept so
// that saved answers to it still count.
export const REVIEWS = [
  { id: 401, shift: 2, from: 'marcus', system: 'Kitchen', tag: 'falsy-valid', fn: 'breakfastOrder', title: 'The new breakfast order',
    ask: 'rewrote the breakfast order so the galley knows how much to cook. it is longer than usual. that means it is good',
    rule: 'Return the number of portions to cook. Each person gets their own number, or 1 if none is set. Anyone fasting, or set to 0, gets nothing.',
    takes: 'a list of people like { name: "Jo", portions: 2, fasting: false }',
    lines: src('function breakfastOrder(crew) {', '  // One plate each for whoever is eating.', '  const plates = [];', '  let total = 0;', '  for (const person of crew) {', '    if (!person.fasting) {',
      '      const n = person.portions || 1;', '      plates.push(person.name);', '      total = total + n;', '    }', '  }', '  const average = total / crew.length;', '  return total;', '}'),
    verdict: 'changes', line: 7,
    nits: { 2: 'The comment is out of date, and worth a note. It would not feed anyone the wrong amount.', 3: 'Nobody reads that list. Tidy it later: it changes no portion.', 12: 'Unused, yes. Dividing by nothing here harms nobody, because nothing reads it.' },
    valid: ([crew]) => list(crew) && crew.every(p => obj(p) && (p.portions === undefined || p.portions === null || (num(p.portions) && p.portions >= 0))),
    probes: ['[{ portions: 0 }]', '[{}]', '[{ portions: 2 }, { portions: 3, fasting: true }]'],
    fixes: ['      const n = person.portions ?? 1;', '      const n = person.portions;', '      const n = person.portions || 0;'], fix: 0,
    takeaway: '|| replaces every falsy value. ?? replaces only null and undefined.', thanks: 'you typed an actual locker at me. i cannot argue with a locker. fixing it' },

  { id: 402, shift: null, from: 'jo', system: 'Logistics', tag: 'boundary', fn: 'loadRover', title: 'Loading the rover by weight',
    ask: 'ok this one I REALLY tested. I think. please try to break it before you say yes',
    rule: 'Load the heaviest crates first, skipping any that would go over the limit. The manifest passed in must not change. A limit of 0 carries nothing.',
    takes: 'a list of crate weights, then the weight limit',
    lines: src('function loadRover(crates, limit) {', '  if (limit <= 0) {', '    return [];', '  }', '  const sorted = [...crates].sort((a, b) => b - a);', '  const loaded = [];', '  let w = 0;',
      '  for (const c of sorted) {', '    if (w + c <= limit) {', '      loaded.push(c);', '      w += c;', '    }', '  }', '  return loaded;', '}'),
    verdict: 'approve',
    nits: {},
    valid: ([crates, limit]) => list(crates) && crates.every(c => num(c) && c > 0) && num(limit) && limit >= 0,
    edge: ([crates, limit]) => !crates.length || limit === 0 || crates.some(c => c >= limit) || crates.reduce((a, b) => a + b, 0) === limit,
    probes: ['[5, 3], 8', '[], 10', '[9], 5'],
    takeaway: 'Approving is a claim too. Say which hard input you tried and what came back.', thanks: 'you tried to break it and SAID how. that is the nicest yes I have ever had' },

  { id: 403, shift: null, from: 'marcus', system: 'Power', tag: 'boundary', fn: 'lightsToCut', title: 'Which lights go out tonight',
    ask: 'night cycle plan. switches off the hungriest rooms until we fit the budget. vital rooms stay on',
    rule: 'Return the names of rooms to switch off, biggest draw first, until the total is at or under the budget. Never a vital room. Cut nothing you do not need to.',
    takes: 'a list of rooms like { name: "Gym", watts: 30, vital: false }, then the budget',
    lines: src('function lightsToCut(rooms, budget) {', '  let draw = 0;', '  for (const room of rooms) {', '    draw += room.watts;', '  }', '  const off = [];', '  const order = [...rooms].sort((a, b) => b.watts - a.watts);',
      '  for (const r of order) {', '    if (draw < budget) break;', '    if (!r.vital) {', '      off.push(r.name);', '      draw -= r.watts;', '    }', '  }', '  return off;', '}'),
    verdict: 'changes', line: 9,
    nits: { 7: 'It copies before sorting, which is right. Leave that one alone.', 8: '“r” is a lazy name. Say so kindly, and do not block on it.' },
    valid: ([rooms, budget]) => list(rooms) && rooms.every(r => obj(r) && num(r.watts) && r.watts >= 0) && num(budget) && budget >= 0,
    probes: ['[{ name: "Gym", watts: 30 }], 30', '[{ name: "Gym", watts: 30 }], 10', '[{ name: "A", watts: 20 }, { name: "B", watts: 10 }], 10'],
    fixes: ['    if (draw <= budget) break;', '    if (draw < budget - 1) break;', '    if (!draw) break;'], fix: 0,
    takeaway: 'At a limit, ask what happens when the number is exactly on it.', thanks: 'exactly on budget and i was about to black out the gym. changing it' },

  { id: 1401, shift: null, from: 'jo', system: 'Habitat', tag: 'shared-state', fn: 'register', title: 'Registering new residents',
    ask: 'intake for Pim and whoever else is in the walls. makes a record for each newcomer from a template',
    rule: 'Return one record per newcomer. Each has their name and only their own allergies.',
    look: records => records.map(x => x.allergies), asked: 'the allergies on each record, as a list of lists',
    takes: 'a list of newcomers like { name: "Pim", allergy: "kelp" }',
    lines: src('const TEMPLATE = { bunk: null, allergies: [], visits: 0 };', '', 'function register(newcomers) {', '  const records = [];', '  for (const n of newcomers) {', '    const record = { ...TEMPLATE, name: n.name };',
      '    if (n.allergy) {', '      record.allergies.push(n.allergy);', '    }', '    records.push(record);', '  }', '  return records;', '}'),
    verdict: 'changes', line: 6,
    nits: { 1: 'The template is where the shared list lives, but a template may hold a list. Look at how it is copied.', 7: 'An empty-string allergy is skipped, which is what you want.' },
    valid: ([people]) => list(people) && people.every(p => obj(p) && typeof p.name === 'string'),
    probes: ['[{ name: "Pim", allergy: "kelp" }, { name: "Jo" }]', '[{ name: "Jo" }]'],
    fixes: ['    const record = { ...TEMPLATE, allergies: [], name: n.name };', '    const record = Object.assign({}, TEMPLATE, { name: n.name });', '    const record = { name: n.name, ...TEMPLATE };'], fix: 0,
    takeaway: 'Spread copies one level. A list inside a template is shared unless you make a new one.', thanks: 'two people, one allergy list. I would never have tried TWO. fixing' },

  { id: 1402, shift: 1, from: 'sana', system: 'Medical', tag: 'builtin-collections', fn: 'census', title: 'Counting residents by kind',
    ask: 'Census count by kind, for Earth. I have been careful. Check me anyway; that is what you are for.',
    rule: 'Count residents by kind. A resident whose kind is missing or null counts as "unknown".',
    takes: 'a list of residents like { name: "Pim", kind: "martian" }',
    lines: src('function census(residents) {', '  const counts = new Map();', '  for (const r of residents) {', "    const kind = r.kind ?? 'unknown';", '    const before = counts.get(kind) ?? 0;',
      '    counts.set(kind, before + 1);', '  }', '  return Object.fromEntries(counts);', '}'),
    verdict: 'approve',
    nits: {},
    valid: ([people]) => list(people) && people.every(p => obj(p) && (p.kind === undefined || p.kind === null || typeof p.kind === 'string')),
    edge: ([people]) => !people.length || people.some(p => p.kind === undefined || p.kind === null || p.kind === '' || p.kind in {}),
    probes: ['[]', '[{ name: "A" }, { kind: null }]', '[{ kind: "constructor" }]'],
    takeaway: 'A Map counts any key safely, including ones a plain object already has.', thanks: 'You threw something awkward at it and told me what came back. Filing it.' },

  { id: 1403, shift: 2, from: 'okafor', system: 'Airlocks', tag: 'coercion', fn: 'missingFrom', title: 'Storm shelter roll call',
    ask: 'Marcus wrote the shelter roll call. The storm is coming and I will be acting on this list. Read it properly.',
    rule: 'Return the names of everyone on the roster who has not arrived, in alphabetical order. The keypad reports arrivals as numbers.',
    takes: 'the roster like { 7: "Pim" }, then the list of ids that arrived',
    lines: src('function missingFrom(roster, arrived) {', '  const missing = [];', '  for (const id in roster) {', '    if (!arrived.includes(id)) {', '      missing.push(roster[id]);', '    }', '  }', '  missing.sort();', '  return missing;', '}'),
    verdict: 'changes', line: 4,
    nits: { 3: 'for…in is fine on a plain record. The trouble is what it hands you on the next line.', 8: 'No comparator, and here that is right: these are names, and text order is what you want.' },
    valid: ([roster, arrived]) => obj(roster) && Object.entries(roster).every(([id, name]) => /^\d+$/.test(id) && typeof name === 'string') && list(arrived) && arrived.every(num),
    probes: ['{ 7: "Pim" }, [7]', '{ 7: "Pim", 2: "Jo" }, [2]', '{ 2: "Jo" }, []'],
    fixes: ['    if (!arrived.includes(Number(id))) {', '    if (!arrived.includes(roster[id])) {', '    if (!arrived[id]) {'], fix: 0,
    takeaway: 'Object keys are always text. Convert before comparing them with numbers.', thanks: 'I would have gone out into a storm looking for people standing next to me. Fixed.' },
];

// A second look: the idea that caught you comes back later, in different code. Never required.
const again = (key, tags, from, o) => ({ key, tags, from, verdict: 'changes', nits: {}, ...o });
export const COMEBACKS = [
  again(1, ['falsy-valid'], 'hab', { system: 'Habitat', fn: 'volume', title: 'Night volume', rule: 'Use the chosen volume. 0 means silent. Use 5 only when none was chosen.', takes: 'the chosen volume', tag: 'falsy-valid',
    lines: src('function volume(setting) {', '  const wanted = setting || 5;', '  return Math.min(wanted, 10);', '}'), line: 2, valid: ([s]) => s === undefined || s === null || (num(s) && s >= 0), probes: ['0', 'undefined', '7'],
    fixes: ['  const wanted = setting ?? 5;', '  const wanted = setting;', '  const wanted = setting || 0;'], fix: 0, takeaway: 'Is 0 a real value here? Then || is the wrong tool.' }),
  again(2, ['empty-input'], 'hab', { system: 'Pressure', fn: 'hottest', title: 'Hottest reading', rule: 'Return the highest reading, or null when there are none.', takes: 'a list of temperatures', tag: 'empty-input',
    lines: src('function hottest(readings) {', '  return readings.reduce((top, r) => Math.max(top, r));', '}'), line: 2, valid: ([r]) => list(r) && r.every(num), probes: ['[]', '[3, 9]', '[-5]'],
    fixes: ['  return readings.length ? Math.max(...readings) : null;', '  return readings.reduce((top, r) => Math.max(top, r), 0);', '  return Math.max(...readings);'], fix: 0, takeaway: 'Run it with nothing in it.' }),
  again(3, ['mutation'], 'jo', { system: 'Habitat', fn: 'withGuest', title: 'Adding a guest', rule: 'Return the list with the guest on the end. The list passed in must not change.', takes: 'a list of names, then the guest’s name', tag: 'mutation', watch: 'first',
    lines: src('function withGuest(names, guest) {', '  const next = names;', '  next.push(guest);', '  return next;', '}'), line: 2, valid: ([n, g]) => list(n) && typeof g === 'string', probes: ['["Jo"], "Pim"', '[], "Pim"'],
    fixes: ['  const next = [...names];', '  const next = Object.assign(names);', '  let next = names;'], fix: 0, takeaway: 'A new name for a list is not a new list.' }),
  again(4, ['identity'], 'sana', { system: 'Airlocks', fn: 'samePlace', title: 'Are they in the same bunk?', rule: 'Say whether two places are the same deck and bunk.', takes: 'two places like { deck: "A", bunk: 3 }', tag: 'identity',
    lines: src('function samePlace(a, b) {', '  return a === b;', '}'), line: 2, valid: ([a, b]) => obj(a) && obj(b), probes: ['{ deck: "A", bunk: 3 }, { deck: "A", bunk: 3 }', '{ deck: "A", bunk: 3 }, { deck: "B", bunk: 3 }'],
    fixes: ['  return a.deck === b.deck && a.bunk === b.bunk;', '  return a == b;', '  return a.bunk === b.bunk;'], fix: 0, takeaway: 'Two objects with the same contents are still two objects.' }),
  again(5, ['boundary', 'ordering'], 'marcus', { system: 'Airlocks', fn: 'lastEntries', title: 'Reading back the door log', rule: 'Return the last n entries. Asking for 0 returns nothing.', takes: 'a list of entries, then how many', tag: 'boundary',
    lines: src('function lastEntries(log, n) {', '  return log.slice(-n);', '}'), line: 2, valid: ([log, n]) => list(log) && num(n) && n >= 0, probes: ['["in", "out"], 0', '["in", "out"], 1'],
    fixes: ['  return n ? log.slice(-n) : [];', '  return log.slice(log.length - n - 1);', '  return log.slice(n);'], fix: 0, takeaway: '-0 is 0. Try the number at the very edge.' }),
  again(6, ['builtin-collections', 'builtin-text', 'builtin-async'], 'hab', { system: 'Medical', fn: 'isListed', title: 'Is this name on the list?', rule: 'Say whether the name is one that was put on the list.', takes: 'the list like { jo: true }, then a name', tag: 'builtin-collections',
    lines: src('function isListed(register, name) {', '  return name in register;', '}'), line: 2, valid: ([r, n]) => obj(r) && typeof n === 'string', probes: ['{ jo: true }, "toString"', '{ jo: true }, "jo"', '{ jo: false }, "jo"'],
    fixes: ['  return Object.hasOwn(register, name);', '  return !!register[name];', '  return register[name] !== undefined;'], fix: 0, takeaway: '“in” also finds what every object inherits.' }),
  again(7, ['builtin-values'], 'hab', { system: 'Pressure', fn: 'shownReading', title: 'What the gauge shows', rule: 'Show the reading when it is a finite number, and "no signal" otherwise. 0 is a reading.', takes: 'one reading from the sensor, which may be NaN, null or missing', tag: 'builtin-values',
    lines: src('function shownReading(reading) {', "  return typeof reading === 'number' ? reading : 'no signal';", '}'), line: 2, valid: ([r]) => r === undefined || r === null || typeof r === 'number', probes: ['NaN', '0', '101'],
    fixes: ["  return Number.isFinite(reading) ? reading : 'no signal';", "  return reading ? reading : 'no signal';", "  return reading !== NaN ? reading : 'no signal';"], fix: 0, takeaway: 'typeof NaN is “number”. Ask Number.isFinite when you mean a real one.' }),
  again(8, ['precision'], 'sana', { system: 'Medical', fn: 'doseComplete', title: 'Has the full dose been given?', rule: 'Say whether the two measures add up to exactly the dose. All three are given to one decimal place.', takes: 'the first measure, the second, then the dose', tag: 'precision',
    lines: src('function doseComplete(first, second, dose) {', '  return first + second === dose;', '}'), line: 2, valid: args => args.length === 3 && args.every(x => num(x) && x >= 0 && Math.abs(x * 10 - Math.round(x * 10)) < 1e-9), probes: ['0.1, 0.2, 0.3', '2, 2, 3', '0.1, 0.2, 0.4'],
    fixes: ['  return Math.round(first * 10) + Math.round(second * 10) === Math.round(dose * 10);', '  return first + second >= dose;', '  return Math.round(first + second) === Math.round(dose);'], fix: 0, takeaway: '0.1 + 0.2 is not quite 0.3. Count in whole tenths.' }),
  again(9, ['builtin-language'], 'marcus', { system: 'Habitat', fn: 'bunkSign', title: 'Printing the bunk signs', rule: 'Show the name and the bunk. A bunk that is missing or null shows as "unassigned". Bunk 0 is a real bunk.', takes: 'a name, then a bunk number, null or nothing', tag: 'builtin-language',
    lines: src("function bunkSign(name, bunk = 'unassigned') {", "  return name + ', bunk ' + bunk;", '}'), line: 2, nits: { 1: 'That default does fill in when no bunk is passed. Which line prints whatever did arrive?' },
    valid: ([n, b]) => typeof n === 'string' && (b === undefined || b === null || (num(b) && b >= 0)), probes: ['"Pim", null', '"Pim", 0', '"Pim"'],
    fixes: ["  return name + ', bunk ' + (bunk ?? 'unassigned');", "  return name + ', bunk ' + (bunk || 'unassigned');", "  return name + ', bunk ' + (bunk === undefined ? 'unassigned' : bunk);"], fix: 0, takeaway: 'A default parameter fills in for undefined only. null walks straight past it.' }),
  again(10, ['shared-state'], 'jo', { system: 'Logistics', fn: 'shelve', title: 'Sharing crates between shelves', rule: 'Deal the crates onto the shelves in turn. Each shelf holds only its own crates.', takes: 'how many shelves (1 to 20), then a list of crate names', tag: 'shared-state',
    lines: src('function shelve(count, crates) {', '  const shelves = new Array(count).fill([]);', '  crates.forEach((crate, i) => {', '    shelves[i % count].push(crate);', '  });', '  return shelves;', '}'),
    line: 2, nits: { 4: 'The turn-taking is right: i % count walks the shelves in order. Look at what the shelves are.' },
    valid: ([n, c]) => Number.isInteger(n) && n >= 1 && n <= 20 && list(c) && c.every(x => typeof x === 'string'), probes: ['2, ["kelp", "rope"]', '1, ["kelp"]', '3, []'],
    fixes: ['  const shelves = Array.from({ length: count }, () => []);', '  const shelves = Array(count).fill([]);', '  const shelves = Array.from({ length: count });'], fix: 0, takeaway: 'fill puts the same list in every slot. Make a new one for each.' }),
  again(11, ['this-binding'], 'okafor', { system: 'Airlocks', fn: 'announceAll', title: 'Announcing arrivals', rule: 'Return one announcement for each name, such as "Pim at Airlock 2".', takes: 'a list of names', tag: 'this-binding',
    lines: src("const door = { place: 'Airlock 2', announce(name) { return name + ' at ' + this.place; } };", '', 'function announceAll(names) {', '  return names.map(door.announce);', '}'),
    line: 4, nits: { 1: 'The method is fine when the door is the one calling it. Find where it is called without the door.' },
    valid: ([n]) => list(n) && n.every(x => typeof x === 'string'), probes: ['["Pim"]', '["Jo", "Pim"]', '[]'],
    fixes: ['  return names.map(name => door.announce(name));', '  return names.map(door.announce, names);', "  return names.map(door['announce']);"], fix: 0, takeaway: 'Hand over a method on its own and it forgets whose it was.' }),
  again(12, ['coercion'], 'marcus', { system: 'Logistics', fn: 'totalCrates', title: 'Adding up the delivery', rule: 'Return the total number of crates. A count typed on the keypad arrives as text, and one from the scanner as a number.', takes: 'two counts, each a whole number or digits as text', tag: 'coercion',
    lines: src('function totalCrates(first, second) {', '  return first + second;', '}'), line: 2, valid: args => args.length === 2 && args.every(x => (Number.isInteger(x) && x >= 0) || (typeof x === 'string' && /^\d+$/.test(x))), probes: ['"4", 3', '4, "3"', '4, 3'],
    fixes: ['  return Number(first) + Number(second);', '  return Number(first + second);', '  return Number(first) + second;'], fix: 0, takeaway: 'If either side of + is text, it glues. Convert each one first.' }),
];

export const COMEBACK_FROM = 451;
export const comebackId = (act, key) => (act - 1) * 1000 + COMEBACK_FROM + key - 1;
export const reviewById = new Map([...REVIEWS,
  ...[1, 2].flatMap(act => COMEBACKS.map(c => ({ ...c, id: comebackId(act, c.key), comeback: true, ask: 'A second look, different code. Same kind of thing caught you earlier.', thanks: 'That one did not get past you this time.' })))]
  .map(r => [r.id, r]));

export const stepsOf = r => (r.verdict === 'approve' ? ['verdict', 'input', 'expected'] : ['verdict', 'line', 'input', 'expected', 'fix']);

export const sourceOf = (r, fix = null) => r.lines.map((line, i) => (fix !== null && i === r.line - 1 ? r.fixes[fix] : line)).join('\n');
export const correctSource = r => sourceOf(r, r.verdict === 'approve' ? null : r.fix);

// Typed values are read by this, never evaluated: numbers, text, lists, records and the empty words.
export function parseArgs(input) {
  let at = 0;
  const s = String(input);
  const fail = () => { throw new Error('I cannot read that. Write it as you would in code, such as [1, 2] or { deck: "A" }.'); };
  const skip = () => { while (/\s/.test(s[at] ?? '')) at++; };
  const take = re => { re.lastIndex = at; const m = re.exec(s); if (m) at = re.lastIndex; return m?.[0]; };
  const WORDS = { true: true, false: false, null: null, undefined: undefined, NaN, Infinity };
  const items = (close, each) => { at++; skip(); while (s[at] !== close) { each(); skip(); if (s[at] === ',') { at++; skip(); } else if (s[at] !== close) fail(); } at++; };
  const text = () => { const quote = s[at]; const end = s.indexOf(quote, at + 1); if (end < 0) fail(); const out = s.slice(at + 1, end); at = end + 1; return out; };
  const value = (depth = 0) => {
    skip();
    if (depth > 6) fail();
    const c = s[at];
    if (c === '[') { const out = []; items(']', () => out.push(value(depth + 1))); return out; }
    if (c === '{') {
      const out = {};
      items('}', () => {
        const key = s[at] === '"' || s[at] === "'" ? text() : take(/[A-Za-z_$][\w$]*|\d+/y);
        if (key === undefined || key === '__proto__') fail();
        skip(); if (s[at++] !== ':') fail();
        out[key] = value(depth + 1);
      });
      return out;
    }
    if (c === '"' || c === "'") return text();
    const number = take(/-?(\d+(\.\d+)?|Infinity)/y);
    if (number !== undefined) return Number(number);
    const word = take(/[A-Za-z]+/y);
    if (!Object.hasOwn(WORDS, word ?? '')) fail();
    return WORDS[word];
  };
  if (s.length > 400) fail();
  const out = [];
  skip();
  while (at < s.length) { out.push(value()); skip(); if (s[at] === ',') { at++; skip(); } else if (at < s.length) fail(); }
  if (!out.length) fail();
  return out;
}

const copy = v => (list(v) ? v.map(copy) : obj(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, copy(x)])) : v);

// Records compare by what is in them, whatever order their keys were written in.
const canon = v => show(sorted(v));
const sorted = v => (list(v) ? v.map(sorted) : obj(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b)).map(([k, x]) => [k, sorted(x)])) : v);

// What one version does with the input. `watched` is what the rule is about: what comes back, or what
// happened to the first thing passed in. Only code written in this file is ever run.
export function outcome(r, source, args) {
  const mine = copy(args);
  let result, crash = null;
  try { result = new Function(`'use strict';\n${source}\nreturn ${r.fn};`)()(...mine); }
  catch (err) { crash = `crash: ${err.name}`; }
  const returned = crash ?? show(result), after = show(mine);
  return { returned, after, watched: crash ?? canon(r.watch === 'first' ? mine[0] : r.look ? r.look(result) : result) };
}

// Judges a typed input. An accepted one shows the problem, or for sound code is one worth having tried.
export function tryInput(r, typed) {
  let args;
  try { args = parseArgs(typed); } catch (err) { return { ok: false, why: err.message }; }
  let valid = false;
  try { valid = !!r.valid(args); } catch {}
  if (!valid) return { ok: false, why: `HAB would never send that. It takes ${r.takes}.` };
  const got = outcome(r, sourceOf(r), args);
  if (r.verdict === 'approve') {
    return r.edge(args) ? { ok: true, args, got } : { ok: false, got, why: `It gives ${got.watched}, which is right. That was a friendly input. Try an awkward one: nothing, zero, exactly at the limit, or something missing.` };
  }
  const want = outcome(r, correctSource(r), args);
  return got.watched !== want.watched || got.after !== want.after ? { ok: true, args, got, want }
    : { ok: false, got, why: `With that it gives ${got.watched}, which is what the rule asks. Find one where it does not.` };
}

export function tryExpected(r, args, typed) {
  let value;
  try { [value] = parseArgs(typed); } catch (err) { return { ok: false, why: err.message }; }
  return { ok: canon(value) === outcome(r, correctSource(r), args).watched };
}

// Saved steps: v0 approve, v1 request changes; l7 line 7; i1 an input that did it; e1 or e0 what it
// should give; f0 the fix chosen.
export function judgeStep(r, choice) {
  const kind = choice[0], n = Number(choice.slice(1));
  if (kind === 'v') return { step: 'verdict', picked: n, right: n === (r.verdict === 'approve' ? 0 : 1) };
  if (kind === 'l') return r.verdict === 'changes' ? { step: 'line', picked: n, right: n === r.line } : null;
  if (kind === 'i') return { step: 'input', picked: n, right: n === 1 };
  if (kind === 'e') return { step: 'expected', picked: n, right: n === 1 };
  if (kind === 'f') return r.verdict === 'changes' ? { step: 'fix', picked: n, right: n === r.fix } : null;
  return null;
}
