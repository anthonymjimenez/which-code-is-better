// What Perfect AI can offer before you decide: what the symbols mean, and something that already
// happened to somebody else. Never the answer to the thing in front of you.

// [how to spot it, what it is called here, what it does in plain words]
const WORDS = [
  [/\?\?/, '??', 'Use the left side, unless it is null or undefined. Then use the right side.'],
  [/\|\|/, '||', '“Or”. Hands back the left side if it counts as true, otherwise the right side. 0, "" and NaN count as false.'],
  [/&&/, '&&', '“And”. Only looks at the right side if the left side counts as true.'],
  [/\?\./, '?.', 'Carry on only if the thing to the left is not null or undefined. Otherwise the answer is undefined.'],
  [/\.\.\./, '...', 'Spread: pour the contents of this list or object into a new one, one level deep.'],
  [/=>/, '=>', 'A short function. Inputs on the left, what it gives back on the right.'],
  [/===/, '===', 'Are these exactly equal? No converting. For objects: are they the very same object?'],
  [/!= null/, '!= null', 'True for anything except null and undefined.'],
  [/Object\.keys/, 'Object.keys', 'A list of an object’s own key names.'],
  [/Object\.values/, 'Object.values', 'A list of an object’s own values.'],
  [/Object\.entries/, 'Object.entries', 'A list of [key, value] pairs.'],
  [/Object\.fromEntries/, 'Object.fromEntries', 'Builds an object back out of [key, value] pairs.'],
  [/Object\.assign/, 'Object.assign', 'Copies properties into the first object you give it, changing that object.'],
  [/Object\.freeze/, 'Object.freeze', 'Locks an object’s own properties against change.'],
  [/Object\.hasOwn/, 'Object.hasOwn', 'Does the object itself have this key, not counting inherited ones?'],
  [/structuredClone/, 'structuredClone', 'A full copy, all the way down.'],
  [/JSON\.stringify/, 'JSON.stringify', 'Turns a value into text for saving.'],
  [/JSON\.parse/, 'JSON.parse', 'Turns saved text back into a value.'],
  [/\.reduce\(/, '.reduce', 'Walks a list carrying a running result from one item to the next.'],
  [/\.map\(/, '.map', 'A new list: each item run through a function.'],
  [/\.filter\(/, '.filter', 'A new list of only the items the function says yes to.'],
  [/\.some\(/, '.some', 'Is the answer yes for at least one item?'],
  [/\.find\(/, '.find', 'The first item the function says yes to, or undefined.'],
  [/\.includes\(/, '.includes', 'Is this value in the list?'],
  [/\.indexOf\(/, '.indexOf', 'The position of the first match, counting from 0.'],
  [/\.slice\(/, '.slice', 'A copy of part of a list. The original is left alone.'],
  [/\.splice\(/, '.splice', 'Removes or inserts items in the list itself.'],
  [/\.push\(/, '.push', 'Adds to the end of the list itself.'],
  [/\.pop\(/, '.pop', 'Takes the last item off the list itself and hands it to you.'],
  [/\.sort\(/, '.sort', 'Reorders the list itself.'],
  [/localeCompare/, 'localeCompare', 'Says which of two pieces of text comes first: negative, zero or positive.'],
  [/Math\.min/, 'Math.min', 'The smallest of the numbers you give it.'],
  [/Math\.(floor|ceil|round)/, 'Math rounding', 'floor rounds down, ceil rounds up, round goes to the nearest.'],
  [/Number\.isNaN/, 'Number.isNaN', 'Is this the value NaN, “not a number”?'],
  [/Number\(/, 'Number( )', 'Turns something, such as text, into a number.'],
  [/new Map/, 'Map', 'A lookup table that keeps the order you added things and accepts any key.'],
  [/\bdelete /, 'delete', 'Removes a property from that object.'],
  [/\.bind\(/, '.bind', 'Makes a version of a function with “this” fixed.'],
  [/\bthis\b/, 'this', 'The object a function was called on. It depends on how the call is written.'],
  [/\bconst\b/, 'const', 'A name that cannot be pointed at something else. What it points at can still change.'],
];
export const wordsIn = source => WORDS.filter(([spot]) => spot.test(source)).map(([, word, meaning]) => [word, meaning]);

// One thing that already happened, for each kind of slip. The puzzle after it is the habit's quick check.
export const ARCHIVE = {
  'empty-input': 'Sol 31. The greenhouse asked for the hottest reading of the morning before there were any readings. It got an answer. Nobody enjoyed the answer.',
  'falsy-valid': 'Sol 57. Marcus set the night volume to 0. The station read that as “no preference” and woke everyone at five, at volume seven.',
  'builtin-collections': 'Sol 12. Someone asked a list where an item was and treated the reply as a yes or no. The first item on the list has never recovered.',
  mutation: 'Sol 88. Jo “tried something” on a second name for the duty rota. It was not a second rota.',
  identity: 'Sol 40. Two identical mugs. HAB declared they were not the same mug. HAB was, unfortunately, correct.',
  boundary: 'Sol 9. I asked for the last few of something and received a different few. Ends of lists are where I keep my regrets.',
  'builtin-values': 'Sol 73. A sensor returned “not a number”. The dashboard filed it under numbers, and there it remains.',
  precision: 'Sol 66. The water accounts were out by 0.00000000000000004 litres. Okafor made us look for it.',
  coercion: 'Sol 104. A form sent numbers as text. The station then believed 9 was larger than 10, and ordered accordingly.',
  'builtin-language': 'Sol 51. I assumed a rule covered “nothing”. It covered one kind of nothing. There are two.',
  'shared-state': 'Sol 29. We photocopied a form that had a paperclip on it. Every copy shared the one paperclip. Do not think about this too hard. Think about the list.',
  'this-binding': 'Sol 93. I lent HAB’s greeting to the door. The door did not know who it was supposed to be.',
};

// Which kind of slip each manual section guards against.
export const SECTION_SLIP = { 1301: 'falsy-valid', 1302: 'mutation', 1303: 'builtin-language', 1304: 'coercion', 1305: 'identity', 1306: 'builtin-language' };

// Wrong picks in the manual, by section: every try in a slot that was not the one that finally went in.
export const slipsIn = (mine, section) => Object.entries(mine?.tried ?? {}).reduce((n, [slot, picks]) => n + picks.length - (mine.done.has(slot) ? 1 : 0), 0);
// The manual sections where the player slipped on this kind of mistake, worst first.
export const manualSlipsFor = (manual, sections, tag) => sections
  .filter(s => SECTION_SLIP[s.id] === tag).map(s => [s, slipsIn(manual.get(s.id), s)]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);

export const PRAISE = [
  'Correct. I would like the record to show I agreed, afterwards.',
  'Right, and early. I do not know how you people do that.',
  'You got there before me. Everyone does. This one still stings, pleasantly.',
  'No mistake detected. I have nothing to feed on and I am very proud of you.',
];
