// Act 1's own code: longer, station-flavoured versions of each ticket's snippets, one line that says
// what the code must do, and inputs the player can run it on. The drills keep data/evals.json as it is.
//   bad / good   the two versions            flaw / fix   the guilty line(s) in each
//   runs         [label, script]; the last line of the script is the result shown

const src = (...lines) => lines.join('\n');

export const CODE = {
  101: {
    goal: 'Report the total packs on the station, whatever is in the lockers.',
    bad: src('function totalRations(lockers) {', '  const counts = lockers', '    .filter(l => l.packs > 0)', '    .map(l => l.packs);', '  return counts.reduce((total, n) => total + n);', '}'),
    good: src('function totalRations(lockers) {', '  const counts = lockers', '    .map(l => l.packs)', '    .filter(packs => packs > 0);', '  return counts.reduce((total, n) => total + n, 0);', '}'),
    flaw: [5], fix: [5],
    why: ['With no starting value, reduce throws when the filter leaves nothing.', 'The 0 is what an all-empty station adds up to.'],
    runs: [['Three stocked lockers', 'totalRations([{packs: 12}, {packs: 8}, {packs: 5}])'], ['One empty, two stocked', 'totalRations([{packs: 0}, {packs: 8}, {packs: 5}])'],
      ['One stocked locker', 'totalRations([{packs: 7}])'], ['Every locker empty', 'totalRations([{packs: 0}, {packs: 0}])']],
  },
  102: {
    goal: 'Use 10 cycles only if none were given. 0 means stop.',
    bad: src('function pumpCycles(opts) {', '  const DEFAULT = 10;', '  const MAX = 40;', '  const wanted = opts.cycles || DEFAULT;', '  return Math.min(wanted, MAX);', '}'),
    good: src('function pumpCycles(opts) {', '  const DEFAULT = 10;', '  const MAX = 40;', '  const wanted = opts.cycles ?? DEFAULT;', '  return Math.min(wanted, MAX);', '}'),
    flaw: [4], fix: [4],
    why: ['|| treats 0 as missing and puts 10 in its place.', '?? only steps in for null or undefined.'],
  },
  103: {
    goal: 'Open for medics. Stay shut for everyone else.',
    bad: src('function hasRole(roles, role) {', '  if (roles.length === 0) {', '    return false;', '  }', '  const spot = roles.indexOf(role);', '  return Boolean(spot);', '}'),
    good: src('function hasRole(roles, role) {', '  if (roles.length === 0) {', '    return false;', '  }', '  return roles.includes(role);', '}'),
    flaw: [5, 6], fix: [5],
    why: ['indexOf says where, not whether: 0 reads as no, and -1 reads as yes.', 'includes answers yes or no.'],
    runs: [['A cook who is also a medic', "hasRole(['cook', 'medic'], 'medic')"], ['Someone with no roles', "hasRole([], 'medic')"],
      ['A medic and nothing else', "hasRole(['medic'], 'medic')"], ['A cook only', "hasRole(['cook'], 'medic')"]],
  },
  104: {
    goal: 'List biggest users first. Bunk order must survive.',
    bad: src('function byWaterUse(litres) {', '  if (litres.length === 0) {', '    return [];', '  }', '  const ranked = litres.sort((a, b) => b - a);', '  return ranked.slice(0, 10);', '}'),
    good: src('function byWaterUse(litres) {', '  if (litres.length === 0) {', '    return [];', '  }', '  const ranked = [...litres].sort((a, b) => b - a);', '  return ranked.slice(0, 10);', '}'),
    flaw: [5], fix: [5],
    why: ['sort rearranges the list it was given.', 'Copying first leaves the bunk list alone.'],
    runs: [['The list it returns', 'byWaterUse([20, 90, 50])'], ['Bunk list afterwards', 'const bunks = [20, 90, 50];\nbyWaterUse(bunks);\nbunks'],
      ['Already biggest first', 'const bunks = [90, 50, 20];\nbyWaterUse(bunks);\nbunks'], ['No bunks', 'byWaterUse([])']],
  },
  105: {
    goal: 'Cheapest seal price, or null when the queue is empty.',
    bad: src('function cheapestSeal(queue) {', '  const prices = queue', '    .filter(job => job.part === "seal")', '    .map(job => job.price);', '  return Math.min(...prices);', '}'),
    good: src('function cheapestSeal(queue) {', '  const prices = queue', '    .filter(job => job.part === "seal")', '    .map(job => job.price);', '  return prices.length ? Math.min(...prices) : null;', '}'),
    flaw: [5], fix: [5],
    why: ['With no prices, Math.min returns Infinity.', 'The length check says “no price” out loud.'],
  },
  106: {
    goal: 'Each new alert starts with its own empty tag list.',
    bad: src('const NO_TAGS = [];', '', 'function tagAlert(tag, list = NO_TAGS) {', '  const clean = tag.trim();', '  if (!list.includes(clean)) {', '    list.push(clean);', '  }', '  return list;', '}'),
    good: src('function tagAlert(tag, list = []) {', '  const clean = tag.trim();', '  if (!list.includes(clean)) {', '    list.push(clean);', '  }', '  return list;', '}'),
    flaw: [1, 3], fix: [1],
    why: ['NO_TAGS is one array, shared by every alert that uses it.', 'A [] default is made fresh on each call.'],
    runs: [['One alert', "tagAlert('lab leak')"], ['Two alerts in a row', "tagAlert('lab leak');\ntagAlert('greenhouse')"],
      ['Add to a list you pass in', "tagAlert('fire', ['deck 2'])"], ['Same tag, own list', "tagAlert('fire', ['fire'])"]],
  },
  111: {
    goal: 'Count every canister whose sensor reported.',
    bad: src('function countCanisters(readings) {', '  const seen = readings.filter(Boolean);', '  return seen.length;', '}'),
    good: src('function countCanisters(readings) {', '  const seen = readings.filter(r => r != null);', '  return seen.length;', '}'),
    flaw: [2], fix: [2],
    why: ['filter(Boolean) throws away a real 0.', 'r != null drops only null and undefined.'],
    runs: [['All full', 'countCanisters([21, 19, 20])'], ['One empty (0)', 'countCanisters([21, 0, 20])'],
      ['One dead sensor', 'countCanisters([21, undefined, 20])'], ['No canisters', 'countCanisters([])']],
  },
  112: {
    goal: 'Every crate gets a trip. The last may be part full.',
    bad: src('function roverTrips(crates, size) {', '  const trips = [];', '  const count = Math.floor(crates.length / size);', '  for (let t = 0; t < count; t++) {', '    const start = t * size;', '    trips.push(crates.slice(start, start + size));', '  }', '  return trips;', '}'),
    good: src('function roverTrips(crates, size) {', '  const trips = [];', '  const count = Math.ceil(crates.length / size);', '  for (let t = 0; t < count; t++) {', '    const start = t * size;', '    trips.push(crates.slice(start, start + size));', '  }', '  return trips;', '}'),
    flaw: [3], fix: [3],
    why: ['floor throws away the part-full last trip.', 'Rounding up keeps a trip for the leftovers.'],
    runs: [['4 crates, 2 a trip', 'roverTrips([1, 2, 3, 4], 2)'], ['5 crates, 2 a trip', 'roverTrips([1, 2, 3, 4, 5], 2)'],
      ['6 crates, 3 a trip', 'roverTrips([1, 2, 3, 4, 5, 6], 3)'], ['No crates', 'roverTrips([], 4)']],
  },
  113: {
    goal: 'Preview next week. The real plan must not change.',
    bad: src('function previewWeek(tasks) {', '  const draft = [...tasks];', '  return draft.map(task => {', '    task.done = true;', '    return task;', '  });', '}'),
    good: src('function previewWeek(tasks) {', '  const draft = [...tasks];', '  return draft.map(task => {', '    const copy = { ...task, done: true };', '    return copy;', '  });', '}'),
    flaw: [4], fix: [4],
    why: ['The list was copied; the tasks inside it were not.', 'Each task is copied before it is changed.'],
    runs: [['What the preview shows', "previewWeek([{ done: false }])"], ['Real plan afterwards', 'const plan = [{ done: false }];\npreviewWeek(plan);\nplan'],
      ['Real plan, already done', 'const plan = [{ done: true }];\npreviewWeek(plan);\nplan'], ['Empty plan', 'previewWeek([])']],
  },
  114: {
    goal: 'Read out the last n events, and no more than n.',
    bad: src('function recentEvents(log, n) {', '  if (log.length === 0) {', '    return [];', '  }', '  return log.slice(-n);', '}'),
    good: src('function recentEvents(log, n) {', '  if (log.length === 0 || n === 0) {', '    return [];', '  }', '  return log.slice(-n);', '}'),
    flaw: [2, 5], fix: [2],
    why: ['-0 is 0, and slice(0) returns the whole log.', 'Zero is handled before slice sees it.'],
    runs: [['Last 2', "recentEvents(['in', 'out', 'snack'], 2)"], ['Last 0', "recentEvents(['in', 'out', 'snack'], 0)"],
      ['More than there are', "recentEvents(['in', 'out'], 9)"], ['Empty log', 'recentEvents([], 0)']],
  },
  115: {
    goal: 'Say true when a reading failed (NaN).',
    bad: src('function readingFailed(x) {', '  // The scale sends NaN', '  // when it cannot read.', '  const broken = x === NaN;', '  return broken;', '}'),
    good: src('function readingFailed(x) {', '  // The scale sends NaN', '  // when it cannot read.', '  const broken = Number.isNaN(x);', '  return broken;', '}'),
    flaw: [4], fix: [4],
    why: ['NaN never equals anything, itself included.', 'Number.isNaN asks the question directly.'],
  },
  116: {
    goal: 'Apply tonight’s override. Defaults stay as they are.',
    bad: src('function withOverride(defaults, override) {', '  if (!override) {', '    return { ...defaults };', '  }', '  const tonight = Object.assign(defaults, override);', '  return tonight;', '}'),
    good: src('function withOverride(defaults, override) {', '  if (!override) {', '    return { ...defaults };', '  }', '  const tonight = Object.assign({}, defaults, override);', '  return tonight;', '}'),
    flaw: [5], fix: [5],
    why: ['Object.assign writes into its first argument: the defaults.', 'An empty object takes the writing instead.'],
    runs: [['Tonight’s settings', 'withOverride({ heat: true }, { heat: false })'], ['Defaults afterwards', 'const d = { heat: true };\nwithOverride(d, { heat: false });\nd'],
      ['No override, defaults after', 'const d = { heat: true };\nwithOverride(d, null);\nd'], ['Empty override, defaults after', 'const d = { heat: true };\nwithOverride(d, {});\nd']],
  },
  121: {
    goal: 'Average the temperatures. null only if there are none.',
    bad: src('function coldStoreAverage(readings) {', '  let total = 0;', '  for (const r of readings) {', '    total += r;', '  }', '  const average = total / readings.length;', '  return average || null;', '}'),
    good: src('function coldStoreAverage(readings) {', '  let total = 0;', '  for (const r of readings) {', '    total += r;', '  }', '  const average = total / readings.length;', '  return readings.length ? average : null;', '}'),
    flaw: [7], fix: [7],
    why: ['0 || null turns a real 0° into “no data”.', 'It asks whether there were readings, not whether the answer is falsy.'],
    runs: [['A cold night', 'coldStoreAverage([-4, -6])'], ['Averages exactly zero', 'coldStoreAverage([-5, 5])'],
      ['No readings', 'coldStoreAverage([])'], ['Contains one zero', 'coldStoreAverage([0, 6])']],
  },
  122: {
    goal: 'Remove that spare once. If it is not listed, change nothing.',
    bad: src('function removeSpare(list, x) {', '  const copy = [...list];', '  const at = copy.indexOf(x);', '  copy.splice(at, 1);', '  return copy;', '}'),
    good: src('function removeSpare(list, x) {', '  const copy = [...list];', '  const at = copy.indexOf(x);', '  if (at !== -1) copy.splice(at, 1);', '  return copy;', '}'),
    flaw: [4], fix: [4],
    why: ['A missing item gives -1, and splice removes the last one.', 'Nothing is removed when nothing matched.'],
  },
  123: {
    goal: 'Show the latest value. The log is a safety record.',
    bad: src('function latestPressure(log) {', '  if (log.length === 0) {', '    return null;', '  }', '  const newest = log.pop();', '  return newest;', '}'),
    good: src('function latestPressure(log) {', '  if (log.length === 0) {', '    return null;', '  }', '  const newest = log[log.length - 1];', '  return newest;', '}'),
    flaw: [5], fix: [5],
    why: ['pop takes the reading off the log.', 'Reading by index leaves it there.'],
    runs: [['Value on screen', 'latestPressure([101, 102, 103])'], ['Log afterwards', 'const log = [101, 102, 103];\nlatestPressure(log);\nlog'],
      ['Empty log afterwards', 'const log = [];\nlatestPressure(log);\nlog'], ['One reading, on screen', 'latestPressure([101])']],
  },
  124: {
    goal: 'Order by days left, smallest number first.',
    bad: src('function oldestFirst(daysLeft) {', '  const packs = [...daysLeft];', '  packs.sort();', '  return packs;', '}'),
    good: src('function oldestFirst(daysLeft) {', '  const packs = [...daysLeft];', '  packs.sort((a, b) => a - b);', '  return packs;', '}'),
    flaw: [3], fix: [3],
    why: ['With no comparator, sort compares the numbers as text.', '(a, b) => a - b compares quantities.'],
    runs: [['Single digits', 'oldestFirst([3, 1, 2])'], ['All three digits', 'oldestFirst([300, 120, 210])'],
      ['Mixed sizes', 'oldestFirst([100, 9, 21])'], ['One pack', 'oldestFirst([5])']],
  },
  125: {
    goal: 'Add up the watts on every line. No lines means 0.',
    bad: src('function totalDraw(lines) {', '  if (lines.length === 0) {', '    return 0;', '  }', '  return lines.reduce(', '    (sum, l) => sum.watts + l.watts', '  );', '}'),
    good: src('function totalDraw(lines) {', '  if (lines.length === 0) {', '    return 0;', '  }', '  return lines.reduce(', '    (sum, l) => sum + l.watts, 0', '  );', '}'),
    flaw: [5, 6, 7], fix: [6],
    why: ['After the first step, sum is a number and has no .watts.', 'Starting at 0 keeps sum a number throughout.'],
    runs: [['No lines', 'totalDraw([])'], ['One line', 'totalDraw([{watts: 40}])'],
      ['Two lines', 'totalDraw([{watts: 40}, {watts: 60}])'], ['Three lines', 'totalDraw([{watts: 40}, {watts: 60}, {watts: 5}])']],
  },
  126: {
    goal: 'Shares are whole litres and add up to the tank.',
    bad: src('function shareWater(litres, n) {', '  const each = Math.round(litres / n);', '  const shares = [];', '  for (let i = 0; i < n; i++) {', '    shares.push(each);', '  }', '  return shares;', '}'),
    good: src('function shareWater(litres, n) {', '  const each = Math.floor(litres / n);', '  const shares = [];', '  for (let i = 0; i < n; i++) {', '    shares.push(i < litres % n ? each + 1 : each);', '  }', '  return shares;', '}'),
    flaw: [2, 5], fix: [2, 5],
    why: ['Rounding every share the same way loses or invents litres.', 'Leftover litres are handed out one at a time.'],
    runs: [['100 litres, 4 crew', 'shareWater(100, 4)'], ['10 litres, 4 crew', 'shareWater(10, 4)'],
      ['100 litres, 3 crew', 'shareWater(100, 3)'], ['90 litres, 3 crew', 'shareWater(90, 3)']],
  },
};

// How a result reads on the bench. JSON alone would show NaN and undefined as null.
export function show(v) {
  if (Array.isArray(v)) return `[${v.map(show).join(', ')}]`;
  if (v && typeof v === 'object') return `{ ${Object.entries(v).map(([k, x]) => `${k}: ${show(x)}`).join(', ')} }`;
  return typeof v === 'string' ? `'${v}'` : String(v);
}

// Runs one of the scripts above against one version. Only code written in this file is ever run.
export function run(source, script) {
  const lines = script.split('\n'), last = lines.pop();
  try { return show(new Function(`'use strict';\n${source}\n${lines.join('\n')}\nreturn (${last});`)()); }
  catch (err) { return `💥 crash: ${err.name}`; }
}
