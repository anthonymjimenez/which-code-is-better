// Act 2: the station manual. Each section is one function HAB will run exactly as you approve it,
// with four slots: the code, what it returns for awkward inputs, the comment above it and the reason.
// What an edge case returns is never written down here: it is worked out by running the code.
import { run } from './act1.js';

const src = (...lines) => lines.join('\n');
const JO = "const jo = { name: 'Jo', home: { bunk: 3, deck: 'A' } };";
const ROSTER = 'const roster = { okafor: true, jo: false };';

export const SECTIONS = [
  { id: 1301, shift: 0, by: 'hab', sol: 'Sol 412', intro: "Every morning I serve breakfast by the record. A record is only as good as the line that reads it, and Marcus has strong feelings about breakfast.",
    margin: [["jo", "can we add “toast is not a portion” here"], ["okafor", "No."]], title: 'Ration portions', system: 'Kitchen',
    rule: 'How many portions a crew member gets. 0 means they are fasting and must stay 0. If nothing is set, they get 2.',
    code: [
      { who: 'marcus', src: src('function portionsFor(member) {', '  return member.rations || 2;', '}'), back: 'I fasted for one morning and HAB made me two breakfasts. 0 is falsy, apparently.' },
      { who: 'jo', src: src('function portionsFor(member) {', "  return 'rations' in member", '    ? member.rations : 2;', '}'), back: 'My new-arrival form has the key with nothing in it. It gave me undefined portions.' },
      { who: 'hab', src: src('function portionsFor(member) {', '  return member.rations ?? 2;', '}') },
    ], answer: 2,
    edges: [
      { label: 'Fasting', call: 'portionsFor({ rations: 0 })' },
      { label: 'No rations key at all', call: 'portionsFor({})' },
      { label: 'Key present, nothing in it', call: 'portionsFor({ rations: undefined })' },
      { label: 'Cleared by the form', call: 'portionsFor({ rations: null })' },
    ],
    comments: [
      { text: '// Portions as set, including 0. 2 when it is null or undefined.', right: true },
      { text: '// Portions as set, or 2 whenever it is not a positive number.', back: 'Then a fasting member would get 2. That is not what this code does.' },
      { text: '// Portions as set. 2 only when the rations key is missing.', back: 'A key holding undefined or null gets 2 as well. The comment promises less than the code does.' },
    ],
    reasons: [
      { text: '?? is the modern replacement for ||, so it is the safer one to use.', back: 'Newer is not a reason. Which input behaves differently?' },
      { text: '?? replaces only null and undefined, so a fasting member keeps 0 and an empty field still gets 2.', right: true },
      { text: '?? keeps 0 because it only falls back when the key does not exist.', back: 'It never looks at whether the key exists. It looks at the value.' },
    ] },

  { id: 1302, shift: 0, by: 'sana', sol: 'Sol 412', intro: "People move. When they do, we write a new record and keep the old one as it was, because the old one is what Earth audits.",
    margin: [["pim", "I have moved nineteen times within one wall. None were recorded."], ["sana", "They will be now."]], title: 'Moving someone to a new bunk', system: 'Habitat',
    rule: 'Return the crew record with the new bunk. The record passed in is the official one and must not change.',
    setup: JO,
    code: [
      { who: 'marcus', src: src('function moveBunk(member, bunk) {', '  const copy = member;', '  copy.home.bunk = bunk;', '  return copy;', '}'), back: 'const copy. I named it copy. It is not a copy.' },
      { who: 'jo', src: src('function moveBunk(member, bunk) {', '  const copy = { ...member };', '  copy.home.bunk = bunk;', '  return copy;', '}'), back: 'I spread it! The official record still says bunk 7. home was never copied.' },
      { who: 'hab', src: src('function moveBunk(member, bunk) {', '  return { ...member,', '    home: { ...member.home, bunk } };', '}') },
    ], answer: 2,
    edges: [
      { label: 'The official bunk afterwards', call: 'moveBunk(jo, 7);\njo.home.bunk' },
      { label: 'The new record’s bunk', call: 'moveBunk(jo, 7).home.bunk' },
      { label: 'Do they share one home object?', call: 'moveBunk(jo, 7).home === jo.home' },
      { label: 'The deck, which nobody mentioned', call: 'moveBunk(jo, 7).home.deck' },
    ],
    comments: [
      { text: '// Deep-copies the record, so nothing is shared with the original.', back: 'Only the record and its home are new. Anything else nested would still be shared.' },
      { text: '// Updates this member’s bunk and returns them.', back: 'That describes the bug. The record passed in is left alone.' },
      { text: '// Returns a new record with a new home. The one passed in is unchanged.', right: true },
    ],
    reasons: [
      { text: 'Spread copies one level. home is nested, so without its own spread the move also edits the official record.', right: true },
      { text: 'Spread copies the object, so changing the copy cannot touch the original.', back: 'It can. The copy holds the very same home object.' },
      { text: 'const stops the original from being changed, so only the returned record differs.', back: 'const stops the name being reassigned. The object can still be changed through it.' },
    ] },

  { id: 1303, shift: 1, by: 'okafor', sol: 'Sol 413', intro: "The airlock asks this before it lets anyone near the outer door. If it is ever wrong, it should be wrong in the direction of staying inside.",
    margin: [["marcus", "can the roster default to yes"], ["okafor", "Read the paragraph again."]], title: 'Who is on duty', system: 'Airlocks',
    rule: 'True only if the name is on the roster and marked true. Anyone not listed is off duty.',
    setup: ROSTER,
    code: [
      { who: 'marcus', src: src('function onDuty(roster, name) {', '  return name in roster;', '}'), back: 'Jo is listed as false and the airlock let them out anyway. Listed is not the same as on.' },
      { who: 'hab', src: src('function onDuty(roster, name) {', '  return Object.hasOwn(roster, name)', '    && roster[name] === true;', '}') },
      { who: 'jo', src: src('function onDuty(roster, name) {', '  return !!roster[name];', '}'), back: 'Someone signed in as “constructor” and the airlock opened.' },
    ], answer: 1,
    edges: [
      { label: 'Listed, on', call: "onDuty(roster, 'okafor')" },
      { label: 'Listed, off', call: "onDuty(roster, 'jo')" },
      { label: 'Not listed', call: "onDuty(roster, 'marcus')" },
      { label: 'A name every object already has', call: "onDuty(roster, 'constructor')" },
    ],
    comments: [
      { text: '// True for any name that appears on the roster.', back: 'Jo appears on it and is off duty.' },
      { text: '// True only for names the roster itself lists with the value true.', right: true },
      { text: '// True whenever looking the name up gives something truthy.', back: 'That is the version that let “constructor” out.' },
    ],
    reasons: [
      { text: 'Object.hasOwn is faster than reading the property.', back: 'Speed is not why it is there. Name the input it changes.' },
      { text: 'in already ignores inherited keys, so hasOwn is only a matter of style.', back: 'in includes inherited keys. “constructor” in {} is true.' },
      { text: 'A plain object inherits keys such as constructor, so reading the value alone can trust a name nobody listed.', right: true },
    ] },

  { id: 1304, shift: 1, by: 'sana', sol: 'Sol 413', intro: "Oxygen is budgeted by adding up what each resident needs. Some entries are blank until intake is done, and one intake form sends numbers as text.",
    margin: [["pim", "I need two units. Or “2”. I am flexible."], ["sana", "The code may not be."]], title: 'The air budget', system: 'Oxygen',
    rule: 'Add up what every resident needs. A blank entry counts as 0, and a number sent as text still counts as a number.',
    code: [
      { who: 'marcus', src: src('function airNeeded(budget) {', '  return Object.values(budget)', '    .reduce((total, n) => total + n);', '}'), back: 'An empty habitat crashed it. So nobody gets air, which is technically balanced.' },
      { who: 'jo', src: src('function airNeeded(budget) {', '  return Object.values(budget)', '    .reduce((total, n) => total + n, 0);', '}'), back: 'Pim’s form sent “2”. The station now needs 621 units of air.' },
      { who: 'hab', src: src('function airNeeded(budget) {', '  return Object.values(budget)', '    .reduce((total, n) => total + Number(n ?? 0), 0);', '}') },
    ], answer: 2,
    edges: [
      { label: 'Two residents', call: 'airNeeded({ jo: 6, pim: 2 })' },
      { label: 'Nobody on file', call: 'airNeeded({})' },
      { label: 'A blank entry', call: 'airNeeded({ jo: 6, pim: null })' },
      { label: 'A number sent as text', call: "airNeeded({ jo: 6, pim: '2' })" },
    ],
    comments: [
      { text: '// Total units needed. Blanks count as 0, and text is read as a number.', right: true },
      { text: '// Total units needed. Skips any entry that is not already a number.', back: 'Text is not skipped. It is converted and counted.' },
      { text: '// Total units needed. Throws when the budget is empty.', back: 'The 0 at the end is there so that it does not.' },
    ],
    reasons: [
      { text: 'Starting at 0 is enough, because + always adds numbers.', back: 'With a string on either side, + joins text instead.' },
      { text: '?? turns a blank into 0 and Number stops “2” being glued on as text. The starting 0 covers an empty habitat.', right: true },
      { text: 'Number(n) alone would handle every case, so the ?? and the 0 are only style.', back: 'The starting 0 is what stops an empty list throwing. That is not style.' },
    ] },

  { id: 1305, shift: 2, by: 'jo', sol: 'Sol 414', intro: "The doors load a fresh copy of your record every time you walk up. So “is this the same person?” is a real question with a real answer, and it is not the obvious one.",
    margin: [["priya", "From the ship: write down what identifies someone. It saves a week."]], title: 'Is it the same resident?', system: 'Airlocks',
    rule: 'True when two records describe the same resident, however they were loaded and whatever else has changed. The id is what identifies someone.',
    setup: "const pim = { id: 7, bunk: 2 };",
    code: [
      { who: 'marcus', src: src('function sameResident(a, b) {', '  return a === b;', '}'), back: 'The door loaded Pim fresh and said it had never met them.' },
      { who: 'hab', src: src('function sameResident(a, b) {', '  return a.id === b.id;', '}') },
      { who: 'jo', src: src('function sameResident(a, b) {', '  return JSON.stringify(a)', '    === JSON.stringify(b);', '}'), back: 'Pim moved bunk and became a different person. To the door. Emotionally they are fine.' },
    ], answer: 1,
    edges: [
      { label: 'The very same object', call: 'sameResident(pim, pim)' },
      { label: 'Loaded again, same contents', call: 'sameResident(pim, { id: 7, bunk: 2 })' },
      { label: 'Same contents, other order', call: 'sameResident(pim, { bunk: 2, id: 7 })' },
      { label: 'Same resident, new bunk', call: 'sameResident(pim, { id: 7, bunk: 9 })' },
    ],
    comments: [
      { text: '// True when both records hold exactly the same fields.', back: 'Only the id is compared. The bunk can differ.' },
      { text: '// True when both records carry the same id.', right: true },
      { text: '// True only when both names refer to one object.', back: 'That is the === version, and it has never met Pim.' },
    ],
    reasons: [
      { text: 'A reloaded record is a new object and its other fields change, so only the id says who it is.', right: true },
      { text: 'Comparing ids is quicker than turning both records into text.', back: 'It is quicker, and that is not why. Which input gets the wrong answer?' },
      { text: '=== compares the contents of objects, so the id check is just shorter.', back: '=== never compares contents. It asks whether they are one object.' },
    ] },

  { id: 1306, shift: 2, by: 'pim', sol: 'Sol 414', intro: "Hello. I am writing this one. A form sends only the boxes you touched. The boxes you did not touch should stay as they were. I learned this by losing my name.",
    margin: [["jo", "it was only for a morning"], ["pim", "It was a long morning."]], title: 'Updating a record', system: 'Habitat',
    rule: 'Return the record with the changes applied. A field sent as undefined was not touched; null means clear it. The record passed in must not change.',
    setup: "const pim = { name: 'Pim', bunk: 2 };",
    code: [
      { who: 'marcus', src: src('function update(record, changes) {', '  return Object.assign(record, changes);', '}'), back: 'It edited the official record. Again. I see it now.' },
      { who: 'jo', src: src('function update(record, changes) {', '  return { ...record, ...changes };', '}'), back: 'The form sent name: undefined and Pim spent the morning nameless.' },
      { who: 'hab', src: src('function update(record, changes) {', '  const sent = Object.entries(changes)', '    .filter(([, v]) => v !== undefined);', '  return { ...record, ...Object.fromEntries(sent) };', '}') },
    ], answer: 2,
    edges: [
      { label: 'The name, when it was not touched', call: 'update(pim, { name: undefined, bunk: 9 }).name' },
      { label: 'The name, when it was cleared', call: 'update(pim, { name: null }).name' },
      { label: 'The new bunk', call: 'update(pim, { bunk: 9 }).bunk' },
      { label: 'The official bunk afterwards', call: 'update(pim, { bunk: 9 });\npim.bunk' },
    ],
    comments: [
      { text: '// Merges the changes into the record.', back: 'Into a copy. “Into the record” is what Marcus’s did.' },
      { text: '// New record. Ignores anything empty in the changes.', back: 'null is applied, so not everything empty is ignored.' },
      { text: '// New record with the changes. undefined is ignored, null clears a field.', right: true },
    ],
    reasons: [
      { text: 'Spread skips undefined values, so filtering them is belt and braces.', back: 'Spread copies undefined like any other value, over the top of what was there.' },
      { text: 'Spread copies a key even when it holds undefined, so those are dropped first, and the spread keeps the original intact.', right: true },
      { text: 'Object.fromEntries is what stops the original changing.', back: 'The new object comes from the spread. fromEntries only rebuilds the changes.' },
    ] },
];

export const codeFor = (section, version = section.answer) => section.code[version].src;
const script = (section, edge) => (section.setup ? `${section.setup}\n${edge.call}` : edge.call);

// What a version really does with an edge case.
export const result = (section, edge, version = section.answer) => run(codeFor(section, version), script(section, edge));

// A section's slots, in the order they are filled.
export const slotsOf = s => ['code', ...s.edges.map((_, i) => `e${i}`), 'comment', 'reason'];

// Saved choices are a letter and what was picked: c2, e02 (edge 0, option 2), m1, r0.
export function judgeSlot(section, choice) {
  const kind = choice[0], picked = Number(choice.at(-1));
  if (kind === 'e') {
    const i = Number(choice.slice(1, -1));
    return section.edges[i] && { slot: `e${i}`, picked, right: picked === edgeOptions(section, i).answer };
  }
  if (kind === 'c') return { slot: 'code', picked, right: picked === section.answer };
  const list = kind === 'm' ? section.comments : kind === 'r' ? section.reasons : null;
  return list && { slot: kind === 'm' ? 'comment' : 'reason', picked, right: !!list[picked]?.right };
}

// The choices for one edge case: what each proposed version would give, plus the usual guesses.
const cache = new Map();
export function edgeOptions(section, i) {
  const key = `${section.id}.${i}`;
  if (!cache.has(key)) {
    const real = section.code.map((_, v) => result(section, section.edges[i], v));
    const right = real[section.answer];
    const guesses = right === 'true' || right === 'false' ? ['true', 'false'] : /^\d+$/.test(right) ? ['0', '2', '3', '7', 'undefined'] : ["'A'", 'undefined', 'null'];
    const others = [...new Set([...real, ...guesses])].filter(x => x !== right).slice(0, 2);
    const options = [right, ...others].sort();
    cache.set(key, { options, answer: options.indexOf(right) });
  }
  return cache.get(key);
}
