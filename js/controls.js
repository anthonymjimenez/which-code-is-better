// Station controls: each one is a few lines of real code that run a part of the station. Fix the line and the part works.
// A solved control is saved with your finds (ids 821-829, Act 2 from 1821), so it never collides with a ticket.
// Some open a door (GATES) and the first two unlock night vision on the cameras (NIGHT_AT).
export const CONTROLS = [
  { id: 821, name: 'Kitchen lamps', area: 'Kitchen', icon: 'lamp', topic: 'Comparing numbers',
    goal: 'Dim the lamps from 20:00 onward, 20:00 included.',
    code: ['const hour = clock.hour;', 'if (hour {{}} 20) {', '  lamps.dim();', '}'], options: ['>', '>=', '=', '<'], answer: '>=',
    wrong: { '>': 'At exactly 20:00 nothing happens. The lamps dim at 20:01. “>” means strictly more than, so 20 is left out.',
      '=': '“=” is not a question, it is an order: it sets hour to 20 every time it runs. The clock is now stuck at 20:00. To ask “is it equal?” you write ===.',
      '<': 'The lamps dim every morning and stay bright all night. Jo is delighted. Nobody else is.' },
    good: 'The lamps dim at 20:00 sharp.', learned: '>= means “greater than or equal to”. Whether the boundary itself counts is the classic off-by-one.' },
  { id: 822, name: 'Water pump cycle', area: 'Water', icon: 'drop', topic: 'Loops and the end of a list',
    goal: 'Run the pump once for each of the 4 tanks (indexes 0 to 3).',
    code: ['for (let i = 0; i {{}} tanks.length; i++) {', '  pump(tanks[i]);', '}'], options: ['<', '<=', '>', '!=='], answer: '<',
    wrong: { '<=': 'tanks.length is 4, but the last tank is tanks[3]. The loop also runs for tanks[4], which is undefined. The pump tries to fill a tank that does not exist.',
      '>': '0 > 4 is false straight away, so the loop never starts. The tanks stay empty.',
      '!==': 'It happens to work here, but if i ever skips past 4 the loop never stops. “<” cannot overshoot.' },
    good: 'All four tanks are filled, and nothing extra.', learned: 'A list of n items has indexes 0 to n−1, so the loop runs while i < length.' },
  { id: 823, name: 'Airlock door', area: 'Airlocks', icon: 'door', topic: 'And, or',
    goal: 'Open the door only when the suit is sealed AND there is enough oxygen.',
    code: ['if (suit.sealed {{}} oxygen > 50) {', '  door.open();', '}'], options: ['&&', '||', '&', '!'], answer: '&&',
    wrong: { '||': 'The door opens if the suit is sealed OR there is enough oxygen. So it opens for anyone with a sealed suit and no air at all. Marcus is very proud of it and very cold.',
      '&': 'A single & works on bits, not on true and false. It may look right, but it does not stop at the first false.',
      '!': '“!” flips one true or false. It cannot sit between two conditions: the line does not even run.' },
    good: 'The airlock opens only when both are true. The door to the Airlocks is open.', learned: '&& needs both sides to be true. || needs only one.', gate: true },
  { id: 824, name: 'Power budget', area: 'Power', icon: 'bolt', topic: 'Starting value of reduce',
    goal: 'Add up the loads [3, 5, 2] watts on the board.',
    code: ['const total = loads.reduce(', '  (sum, w) => sum + w,', '  {{}}', ');'], options: ['0', "''", 'null', '[]'], answer: '0',
    wrong: { "''": 'An empty string plus 3 is the text “3”. Then “35”, then “352”. The board reads three hundred and fifty-two watts, and the lights flicker.',
      'null': 'null + 3 is 3, so it works here, but it is an odd choice. An empty list of loads would give null, not zero.',
      '[]': 'A list plus a number turns into text. The total is “3” then “35” then “352”.' },
    good: 'The board reads 10 watts. An empty list would read 0.', learned: 'The second argument to reduce is where the total starts. Start from the thing the answer is made of: 0 for a sum.' },
  { id: 825, name: 'Rover crate scanner', area: 'Logistics', icon: 'box', topic: 'The last item',
    goal: 'Read the last crate in the list.',
    code: ['const crates = ["salt", "filters", "rope"];', 'const last = crates[{{}}];'], options: ['crates.length', 'crates.length - 1', '-1', 'crates.last'], answer: 'crates.length - 1',
    wrong: { 'crates.length': 'The length is 3, but the indexes are 0, 1, 2. crates[3] is undefined: the rover leaves with an empty slot and a very confident log.',
      '-1': 'Some languages count back from the end. Plain array brackets in JavaScript do not: crates[-1] is undefined.',
      'crates.last': 'Arrays have no property called last. You get undefined. (crates.at(-1) does exist, and works.)' },
    good: 'The scanner reads “rope”.', learned: 'The last index is length − 1. (Newer JavaScript also has .at(-1).)' },
  { id: 826, name: 'Fabricator price', area: 'Fabrication', icon: 'printer', topic: '?? versus ||',
    goal: 'Use 10 only when the quote has no price. A free sample (price 0) must stay free.',
    code: ['const price = quote.price {{}} 10;'], options: ['||', '??', '&&', '?'], answer: '??',
    wrong: { '||': 'A free sample is price 0, and 0 counts as false, so || swaps in 10. Jo is charged for her own free sample.',
      '&&': 'It keeps the 10 whenever there is a price, and gives up when there is not. It does the opposite of what you meant.',
      '?': 'A lone ? is the start of a different thing, the question mark and colon pair. The line does not run.' },
    good: 'Free samples stay free. A missing price becomes 10.', learned: '?? only steps in for null or undefined. || steps in for anything falsy: 0, the empty text, false.' },
  { id: 827, name: 'Rover steering', area: 'Logistics', icon: 'compass', topic: 'Wrapping round with %',
    goal: 'Turn the rover 45° each press, and wrap back to 0 after 359. A heading of 350 turned 45 must read 35.',
    code: ['heading = (heading + 45) {{}} 360;'], options: ['%', '/', '-', '*'], answer: '%',
    wrong: { '/': 'Dividing gives 1.097 at 395°. The rover turns a fraction of a turn and drives off in a direction nobody has a name for.',
      '-': 'Subtracting 360 every time works once, past 360. Before that it makes the heading negative: the rover spins the wrong way and the compass says “-315”.',
      '*': 'Multiplying makes the number bigger every press. By the fifth turn the rover is pointing at a number of degrees that would need a bigger planet.' },
    good: 'Heading 350 turned 45 reads 35. The rover goes round and round without ever getting lost.', learned: '% is the remainder after dividing. It is how anything that goes round (a heading, a clock, a track) wraps back to the start.' },
  { id: 828, name: 'Rover log', area: 'Logistics', icon: 'book', topic: 'find versus filter',
    goal: 'The rover log should hand back the first place that matches the id, or nothing at all if there is none.',
    code: ['const place = places.{{}}(p => p.id === id);', 'if (place) logArrival(place);'], options: ['find', 'filter', 'map', 'forEach'], answer: 'find',
    wrong: { 'filter': 'filter always returns a list, and even an empty list is truthy. “if (place)” is true for places that do not exist, and the log records an arrival at nowhere.',
      'map': 'map gives back a list of true and false, one per place. The first of those would be false, and nothing works the way it looks.',
      'forEach': 'forEach returns undefined, always. The log never records anything, and every drive is described as “uneventful”.' },
    good: 'The log records the arrival, or stays quiet if there is no such place. The Rover log now lists what you saw on the way.', learned: 'find gives back one item, or undefined. filter gives back a list, which is truthy even when it is empty.' },
  // Act 2: objects arrive.
  { id: 1821, act: 2, name: 'Ship hatch', area: 'Ship', icon: 'ship', topic: 'Copying before changing',
    goal: 'Build the hatch settings from the defaults and Pim’s changes, without touching the defaults.',
    code: ['const settings = Object.assign(', '  {{}}, defaults, changes', ');'], options: ['{}', 'defaults', 'changes', 'null'], answer: '{}',
    wrong: { 'defaults': 'Object.assign writes into its first argument. That is the shared defaults, so every hatch from now on inherits Pim’s changes.',
      'changes': 'It writes the defaults over Pim’s changes, so every setting Pim asked for is replaced by the default. Then it returns that.',
      'null': 'Object.assign cannot write into null. It stops with an error.' },
    good: 'The hatch uses a fresh object, and the defaults stay clean. The ship’s hatch is open.', learned: 'Object.assign changes its first argument, so pass an empty object and let it fill that.', gate: true },
  { id: 1822, act: 2, name: 'Storm shutters', area: 'Pressure', icon: 'tornado', topic: 'Default values run per call',
    goal: 'Every call that is not given a list should start with its own empty list.',
    code: ['function close(list = {{}}) {', '  list.push("shutter");', '  return list;', '}'], options: ['[]', 'shared', 'null', 'undefined'], answer: '[]',
    wrong: { 'shared': 'There is no such thing built in. If you meant a list made outside, every call would grow the same one.',
      'null': 'A default of null stays null. null.push throws, and the shutters stay open.',
      'undefined': 'That is what it already is when nothing is passed. undefined.push throws.' },
    good: 'Each call gets its own fresh list. The shutters close.', learned: 'A default value is worked out each time it is needed, so [] is a new list on every call.' },
];
export const controlById = new Map(CONTROLS.map(c => [c.id, c]));
export const controlsIn = act => CONTROLS.filter(c => (c.act ?? 1) <= act);

// Rooms whose door and camera stay dead until their control is fixed.
export const GATES = { Airlocks: 823, Ship: 1821 };
export const lockedBy = (found, area) => (GATES[area] && !found.has(GATES[area]) ? controlById.get(GATES[area]) : null);

// How many controls you need fixed for night vision.
export const NIGHT_AT = 2;
export const nightVision = found => CONTROLS.filter(c => found.has(c.id)).length >= NIGHT_AT;

// Things typed at the console that nobody told you about. Matched on the trimmed, lowercased line.
export const COMMANDS = [
  { id: 841, match: /^(cat )?biscuit$/, say: ['biscuit.weight: [withheld at her request]', 'biscuit.mood: orange'] },
  { id: 842, match: /^sudo make me a sandwich$/, say: ['HAB: permission denied.', 'HAB: also, no.'] },
  { id: 843, match: /^rm -rf \/?$/, say: ['HAB: I have locked all the doors. Including mine.', 'HAB: please do not do that again.'] },
  { id: 844, match: /^typeof null$/, say: ["'object'", 'HAB: this is a mistake from 1995 and I have never forgiven it.'] },
  { id: 845, match: /^(hello )?wick$/, say: ['The kitchen vent rattles twice.', '(something small is very pleased)'], needs: 805 },
  { id: 846, match: /^42$/, say: ['The answer. The question is still under review.'] },
  { id: 847, match: /^(up up down down|konami)$/, say: ['+30 lives.', 'There are no lives. HAB is pleased anyway.'] },
  { id: 848, match: /^(ls|dir)$/, say: ['crew/  doors/  biscuit  null  ???'] },
];
