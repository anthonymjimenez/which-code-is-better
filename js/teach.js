// What Perfect AI teaches after a mistake. All of it is written here: openers for each kind of slip,
// a replay and walk-through for each ticket, and a habit and quick check for each kind of bug.
// The tests run every replay and quick check against the real code, so the outputs shown are true.

// `name` is the function in the eval; `probe` calls it as f, and is shown with the story's name.
const t = (name, probe, bad, good, steps, extra = {}) => ({ name, probe, bad, good, steps, ...extra });

export const TICKET_LESSONS = {
  101: t('sum', 'return f([]);', 'TypeError: it crashes', '0', [
    'reduce walks the list carrying a running total. With no starting value, it borrows the first item as the total and begins at the second.',
    'An empty list has no first item to borrow. There is nothing sensible to return, so reduce throws.',
    'With 0 as the starting value there is always something to hand back. An empty list adds up to 0.',
    'It hides well: every list with something in it gives the right answer. Only the empty one finds it.']),
  102: t('pageSize', 'return f({ cycles: 0 });', '10', '0', [
    '|| means “use the left side unless it is falsy”. It does not ask whether a value was provided.',
    '0 is falsy. So a deliberate 0 is thrown away and 10 takes its place.',
    '?? only falls back for null or undefined, which is what “nobody said” actually looks like.',
    'Anywhere 0, an empty string or false is a real setting, || is a trap with a very patient fuse.'], {
    picked: { 0: '“0, the pump stops” is what the person writing the setting meant. || never got that memo.', 2: 'Nothing errors. That is the nasty part: it quietly carries on with 10.' } }),
  103: t('hasRole', "return f(['medic', 'cook'], 'medic');", 'false', 'true', [
    'indexOf does not answer yes or no. It answers “where”, with a position counting from 0.',
    'The first role sits at position 0, and !!0 is false. The first-listed medic is locked out.',
    'A role that is missing gives -1, and !!-1 is true. Anyone at all gets in.',
    'includes answers the question actually being asked: is it in there?']),
  104: t('ranked', 'const bunks = [2, 9, 5];\nf(bunks);\nreturn bunks;', '[9,5,2]', '[2,9,5]', [
    'sort does not hand you a sorted copy. It rearranges the very list you gave it, then returns that same list.',
    'Whoever passed it in is still holding it. Their “bunk order” is now “water order”.',
    '[...litres] makes a new list with the same items, and only that new one gets shuffled.',
    'The output looked perfect, which is why you have to check what happened to the input too.']),
  105: t('lowest', 'return f([]);', 'Infinity', 'null', [
    'Math.min starts from “bigger than everything” and works downwards as it sees numbers.',
    'Give it no numbers and it never moves. You get Infinity, which is a real number as far as your code cares.',
    'Checking the length first lets you say “there is no price” out loud, with null.',
    'A review comment should hand over that exact input and result, so the author can try it in ten seconds.'], {
    picked: { 0: '“Could cause problems with some inputs” names no input. Nobody can act on it, and Marcus did not.', 2: 'Math.min does handle it, in the sense that it returns Infinity without complaining. That is the bug.' } }),
  106: t('addTag', "f('lab leak');\nreturn f('greenhouse');", '["lab leak","greenhouse"]', '["greenhouse"]', [
    'NO_TAGS is made once, when the file loads. It is a single array, whatever its name promises.',
    'Every call without a list is given that same array, and push writes into it.',
    'So the second alert opens its “new” list and finds the first alert already sitting there.',
    'Writing = [] as the default builds a fresh array on each call. Same look, completely different lifetime.']),
  111: t('present', 'return f([21, 0, null]);', '1', '2', [
    'There are three readings here: a normal one, an empty canister reporting 0, and a dead sensor reporting null.',
    'filter(Boolean) throws away anything falsy, and 0 is falsy. The empty canister vanishes from the count.',
    'r != null removes only null and undefined, so a zero stays counted.',
    'Jo wrote the careful one. The lesson is to know what the careless one looks like, so you can tell them apart.'], { shown: 'good' }),
  112: t('chunk', 'return f([1, 2, 3, 4, 5], 2);', '[[1,2],[3,4]]', '[[1,2],[3,4],[5]]', [
    'Five crates, two per trip. That is two full trips and one crate left standing there.',
    'Math.floor(5 / 2) is 2, so the loop runs twice and never looks at the fifth.',
    'Math.ceil rounds up to 3 trips, so the leftover crate gets one.',
    'With four crates both versions agree, which is why “I tried it” proves so little.']),
  113: t('completeAll', 'const week = [{ done: false }];\nf(week);\nreturn week;', '[{"done":true}]', '[{"done":false}]', [
    '[...tasks] copies the list, but the list only holds references. Both lists point at the same task objects.',
    'Setting t.done = true writes on the object itself, so the original week changes too.',
    '{ ...t, done: true } builds a new object for each task and leaves the old one alone.',
    'Copy as deep as you write. One level of spread buys exactly one level of safety.']),
  114: t('tail', "return f(['a', 'b', 'c'], 0);", '["a","b","c"]', '[]', [
    'slice(-2) means “the last two”. It is natural to assume slice(-0) means “the last none”.',
    'But -0 is just 0 to slice, and slice(0) means “from the beginning”. You get everything.',
    'Handling n = 0 on its own returns the empty list that was asked for.',
    'Whenever a number can be zero, try zero. It is rarely as boring as it looks.']),
  115: t('failed', 'return f(NaN);', 'false', 'true', [
    'NaN is the one value in JavaScript that is not equal to anything, itself included.',
    'So x === NaN is false for every x. This check has never once detected a failure.',
    'Number.isNaN asks the question directly, and answers true for NaN only.',
    'A check that cannot fail is worse than no check, because everyone stops looking.'], {
    picked: { 0: 'That is what it was meant to say. === refuses to match NaN, even against NaN.', 2: 'It never throws. It calmly reports that everything is fine.' } }),
  116: t('merge', 'const defaults = { heat: true };\nf(defaults, { heat: false });\nreturn defaults;', '{"heat":false}', '{"heat":true}', [
    'Object.assign copies properties into its first argument. The first argument is the destination, not a spare.',
    'Here the destination is defaults, so tonight’s override is written into the permanent settings.',
    'Object.assign({}, defaults, override) pours both into a brand new object.',
    'The returned value was correct both times. The damage is in the object you were not looking at.']),
  121: t('average', 'return f([-5, 5]);', 'null', '0', [
    'The readings average to exactly 0 degrees, which for a cold store is an ordinary morning.',
    '0 || null gives null, because 0 is falsy. A real temperature is reported as no data.',
    'Checking the length asks what was meant: were there any readings at all?',
    'Test the thing you care about. “The result is falsy” and “there was nothing to average” are different sentences.']),
  122: t('without', "return f(['pump', 'seal'], 'gasket');", '["pump"]', '["pump","seal"]', [
    'indexOf returns -1 when something is not there. It is a signal, not a position.',
    'splice reads -1 as “start at the last item”, so it cheerfully removes whatever is at the end.',
    'Checking i !== -1 first means nothing is removed when nothing matched.',
    'A test that only removes things that exist never visits this line’s bad day.'], {
    picked: { 1: 'Removing the first part works in both versions, since its position is 0 or more.', 2: 'Both versions remove the first copy and keep the other, so that test passes them both.' } }),
  123: t('last', 'const log = [101, 102, 103];\nf(log);\nreturn log;', '[101,102]', '[101,102,103]', [
    'pop returns the last item by taking it off the list. Reading it is also deleting it.',
    'The screen shows the right number, so it looks fine, and every refresh eats one record.',
    'items[items.length - 1] looks without touching.',
    'When something is meant to read, check that the list is the same length afterwards.']),
  124: t('sortNums', 'return f([100, 9, 21]);', '[100,21,9]', '[9,21,100]', [
    'With no comparator, sort turns everything into text and orders it like a dictionary.',
    '“100” comes before “21”, which comes before “9”, because it compares the first characters.',
    '(a, b) => a - b tells sort to compare them as quantities.',
    'Single digits sort correctly by accident, so test with numbers of different lengths.']),
  125: t('total', 'return f([{ watts: 2 }, { watts: 3 }, { watts: 4 }]);', 'NaN', '9', [
    'With no starting value, the running total begins as the first item itself, a whole object.',
    'The first step adds sum.watts + l.watts and returns a number. So far it looks right.',
    'On the second step, sum is that number. A number has no .watts, so you add undefined and get NaN.',
    'Start with 0, so the total is a number from the first step to the last. With one or two lines this bug stays hidden.']),
  126: t('split', 'return f(100, 3).reduce((a, b) => a + b, 0);', '99', '100', [
    '100 litres between 3 is 33.33 each, and rounding gives everyone 33.',
    'Three shares of 33 is 99. A litre has ceased to exist, and it will again tomorrow.',
    'Give everyone the whole part, then hand the leftovers out one at a time.',
    'Whenever you split something, add the pieces back up and compare.']),
};

// Act 2
const L = (id, name, probe, bad, good, steps, extra) => { TICKET_LESSONS[id] = t(name, probe, bad, good, steps, extra); };

L(1101, 'headCount', "return f({ jo: 'A', pim: 'B' });", '0', '2', [
  'The crew record is a plain object: one key per resident.',
  'Arrays have a length. Plain objects do not, so crew.length is undefined.',
  '|| 0 then turns that undefined into a confident, tidy zero.',
  'Object.keys(crew) makes a real array of the names, and that has a length.']);
L(1102, 'onFile', 'return f([{ id: 7 }], { id: 7 });', 'false', 'true', [
  'includes compares with ===, and for objects === means “the very same object”.',
  'The scanner builds a new object each time, so it is never the one in the file.',
  'some lets you say what “the same visitor” means: the same id.',
  'It works in a test where you pass the same object twice, which is why it ships.'], {
  picked: { 0: 'Same contents, yes. === never opens them to look.', 2: 'Nothing throws. It just answers no, politely, forever.' } });
L(1103, 'allergicTo', "return f({ allergies: null }, 'kelp');", 'TypeError: it crashes', 'false', [
  '{ allergies = [] } looks like “use an empty list if there is nothing”.',
  'The default only applies to undefined. null is a value, so it is used as it is.',
  'null.includes throws. ?? [] covers both kinds of nothing.',
  'Forms, databases and JSON are very fond of null. Try it.']);
L(1104, 'queueOrder', "return f([{ bunk: 9, name: 'Jo' }, { bunk: 2, name: 'Pim' }]);", '["Pim","Jo"]', '["Jo","Pim"]', [
  'The tempting version files people in a plain object under their bunk number.',
  'An object lists number-like keys in number order, so bunk 2 would jump bunk 9.',
  'A Map gives back its keys in the order they went in.',
  'Marcus wrote the careful one. Knowing why it is careful is the point.'], { shown: 'good' });
L(1105, 'lockerCount', 'return f({ locker: {} });', 'TypeError: it crashes', '0', [
  '?. asks one question: is the thing to my left null or undefined?',
  'member.locker?. guards the locker. Here there is a locker, so it carries on.',
  'items is undefined, and .length on undefined throws before ?? gets a turn.',
  'Guard every link that can be missing: locker?.items?.length.'], {
  picked: { 0: 'It guards the link it is written on, not the rest of the road.', 2: '|| would not help: the crash happens before either one is reached.' } });
L(1106, 'newLocker', "const a = f('Pim');\nconst b = f('Jo');\na.items.push('bulb');\nreturn b.items;", '["bulb"]', '[]', [
  '{ ...BLANK } makes a new object with the same values in it.',
  'For items, the value is a reference to one array. The copy gets the same reference.',
  'Push into any locker’s list and every locker’s list changes, the template included.',
  'Writing items: [] after the spread builds a new array per locker.']);
L(1111, 'draftManifest', "const real = { crates: ['soup'] };\nf(real);\nreturn real;", '{"crates":["soup","census forms"]}', '{"crates":["soup"]}', [
  'A spread copies one level. The manifest’s crates array is one level down.',
  'So draft.crates and the real crates are the same list.',
  'structuredClone copies the whole tree, and pushing into the draft touches nothing else.',
  'Jo wrote the careful one. Knowing why it is careful is the point.'], { shown: 'good' });
L(1112, 'bunkSettings', "return f({ light: 'on' }, { light: 'off' });", '{"light":"on"}', '{"light":"off"}', [
  'A spread writes keys into the new object one after another.',
  'When two sources have the same key, the later one replaces the earlier.',
  'Defaults last means defaults always win, and nobody’s choice does anything.',
  'General first, specific last.']);
L(1113, 'doorButton', "return f({ name: 'Pim', greet() { return 'Welcome ' + this.name; } });", 'TypeError: it crashes', 'Welcome Pim', [
  'resident.greet is just a function. Taking it does not take the resident along.',
  'Called as announce(), there is nothing before the dot, so this is not the resident.',
  'bind makes a version of the function with this already filled in.',
  'Anywhere a method is passed around, ask who will call it, and on what.']);
L(1114, 'countKinds', "return f([{ kind: 'martian' }]).martian;", 'NaN', '1', [
  'The counts object starts empty, so counts.martian is undefined.',
  'undefined + 1 is NaN, and NaN + 1 is still NaN for every later resident.',
  '(counts[kind] ?? 0) + 1 starts each new kind at zero.',
  'Any running total needs a starting value. You have seen this in reduce.']);
L(1115, 'reload', "return f({ name: 'Pim', bunk: undefined });", '["name"]', '["name","bunk"]', [
  'JSON has strings, numbers, booleans, null, lists and objects. It has no undefined.',
  'A key holding undefined is left out of the text altogether.',
  'Loaded again, the field does not exist, so code that lists the fields skips it.',
  'Use null for “empty but real” in anything you save.'], {
  picked: { 0: 'Both names were in the object. Only one made it into the text.', 2: 'It does not throw. It quietly leaves the key out, which is worse.' } });
L(1116, 'sealRules', 'const r = f({ air: { min: 19 } });\nr.air.min = 0;\nreturn r.air.min;', '0', 'TypeError: it crashes', [
  'Object.freeze stops the object’s own keys being added, removed or reassigned.',
  'r.air is a key whose value is another object. That object was never frozen.',
  'So r.air.min can still be set to anything at all.',
  'Freeze the inner objects too. Then a write is refused out loud, which is the crash you want.']);
L(1121, 'findById', "return f([{ id: 7, name: 'Pim' }], '7');", 'unknown', 'Pim', [
  'Anything typed into a box arrives as a string.',
  '=== never converts, so 7 === "7" is false.',
  'find returns nothing, and the fallback says “unknown” as if that were a fact.',
  'Convert at the door: Number(typed).']);
L(1122, 'publicRecord', "const r = { name: 'Sana', note: 'x' };\nf(r);\nreturn r;", '{"name":"Sana"}', '{"name":"Sana","note":"x"}', [
  'record is not a copy. It is the object the caller is still holding.',
  'delete removes the key from that object.',
  'const { note, ...open } = record builds a new object out of everything else.',
  'A test that only reads the return value cannot see any of this.'], {
  picked: { 1: 'The length of the note changes nothing. It is deleted either way.', 2: 'An empty object has no note to lose, so both versions pass.' } });
L(1123, 'mayPass', "return f({ level: '10' });", 'false', 'true', [
  'Badge levels arrive as text.',
  'Compared as text, "10" comes before "2", because "1" comes before "2".',
  'Number() turns the level into a quantity before comparing.',
  'Jo’s check is right. Trying level 10 is how you know.'], { shown: 'good' });
L(1124, 'rollCall', "return f([{ name: 'Pim' }, { name: 'Jo' }]);", '["Pim","Jo"]', '["Jo","Pim"]', [
  'sort asks your function about two items and reads the number it returns.',
  'Negative means a first, positive means b first, zero means leave them.',
  'true becomes 1 and false becomes 0, so it can never say “a first”.',
  'localeCompare gives all three answers.']);
L(1125, 'addOnce', 'const list = [{ id: 7 }];\nf(list, { id: 7 });\nreturn list.length;', '2', '1', [
  'Every reload of the records builds brand new objects.',
  'includes looks for that exact object, which the list has never seen.',
  'So the same resident is added again, each time.',
  'Decide what makes two records the same person, and compare that.']);
L(1126, 'handOut', 'return f([{ id: 1 }, { id: 2 }]);', '1', '2', [
  'Object keys are strings. Anything else is turned into one first.',
  'Every plain object turns into the same text: “[object Object]”.',
  'So once one resident is marked served, they all are.',
  'Key by something unique, such as the id, or use a Map.']);


// The habit behind each kind of bug, and one question to try it on. `run` gives the true answer.
export const HABITS = {
  'empty-input': { name: 'the empty case', ask: 'What does this do with nothing in it?', check: 'Math.max()', options: ['0', '-Infinity', 'It throws'], run: () => Math.max() },
  'falsy-valid': { name: 'zero that means zero', ask: 'Is 0, an empty string or false a real value here?', check: "0 ?? 5", options: ['0', '5', 'undefined'], run: () => 0 ?? 5 },
  'builtin-collections': { name: 'what the array method really returns', ask: 'Do I know exactly what this method hands back?', check: "['a', 'b'].indexOf('a')", options: ['true', '0', '1'], run: () => ['a', 'b'].indexOf('a') },
  mutation: { name: 'changing someone else’s data', ask: 'After this runs, what has happened to the input?', check: 'const a = [1, 2];\nconst b = a;\nb.push(3);\na.length', options: ['2', '3', 'It throws'], run: () => { const a = [1, 2], b = a; b.push(3); return a.length; } },
  identity: { name: 'one object wearing two names', ask: 'Is this a new one each time, or the same one again?', check: '[] === []', options: ['true', 'false', 'It throws'], run: () => { const a = [], b = []; return a === b; } },
  coercion: { name: 'what JavaScript turns things into', ask: 'What type is this really, and what will it be converted to?', check: "'10' < '9'", options: ['true', 'false', 'It throws'], run: () => '10' < '9' },
  'builtin-language': { name: 'what the syntax actually does', ask: 'Do I know the exact rule, or only the usual case?', check: 'const { a = 1 } = { a: null };\na', options: ['1', 'null', 'undefined'], run: () => { const { a = 1 } = { a: null }; return a; } },
  'shared-state': { name: 'one thing shared by many', ask: 'Who else is holding this?', check: 'const a = { list: [] };\nconst b = { ...a };\nb.list.push(1);\na.list.length', options: ['0', '1', 'It throws'], run: () => { const a = { list: [] }; const b = { ...a }; b.list.push(1); return a.list.length; } },
  'this-binding': { name: 'who “this” is', ask: 'Who is calling this function, and on what?', check: "const o = { n: 1, f() { return this?.n; } };\nconst g = o.f;\ng()", options: ['1', 'undefined', 'It throws'], run: () => { const o = { n: 1, f() { return this?.n; } }; const g = o.f; return g(); } },
  boundary: { name: 'the edges', ask: 'What happens at zero, at one, and with one left over?', check: '[1, 2, 3].slice(-1)', options: ['[3]', '[1,2]', '[1,2,3]'], run: () => [1, 2, 3].slice(-1) },
  'builtin-values': { name: 'JavaScript’s stranger values', ask: 'What if this value is NaN, null or undefined?', check: 'typeof NaN', options: ["'NaN'", "'number'", "'undefined'"], run: () => `'${typeof NaN}'` },
  precision: { name: 'numbers that do not quite add up', ask: 'If I add the pieces back together, do I get what I started with?', check: '0.1 + 0.2 === 0.3', options: ['true', 'false', 'It throws'], run: () => 0.1 + 0.2 === 0.3 },
};

// Personable ways in, by what you did. {who} is whoever wrote the code you were judging.
const OPENERS = {
  merge: [
    'Oh, reviewer. You went with {who}’s. Come, I will walk you to the exact moment it fell over.',
    'Merging {who}’s! Such confidence. Here is what it was confidently doing.',
    'I love that you trusted {who}. Now let me ruin it, gently.',
    'So. {who}’s fix. It passed the case you were picturing, and only that one.',
  ],
  shipped: [
    '“Approved. Ship it.” Stirring words. Here is what you shipped.',
    'You gave {who} a thumbs up. {who} will remember that. Here is what was under it.',
    'It looked tidy, did it not? Tidy code is my favourite kind of wrong. Watch.',
    'Friend. Colleague. That one had a hole in it. Let me put your finger in it.',
  ],
  sentBack: [
    'You sent back code that was fine. {who} has been rereading it for an hour. Here is why it holds.',
    'Suspicious! I respect it. Misplaced, this time. Let me show you what {who} got right.',
    'Not every change is hiding something. This one was innocent, and here is the alibi.',
  ],
  partial: [
    'So close I could nearly have predicted it. Right call, wrong line. This is the line that did it.',
    'Your instinct was excellent and your finger was slightly off. Come two lines this way.',
    'You smelled the smoke and pointed at the wrong toaster. Here is the right one.',
  ],
  unsure: [
    '“I don’t know” is a very respectable thing to say to a machine that only knows afterwards. Let us find out together.',
    'No shame. You did not ship a guess. Now here is what you would have found.',
    'Excellent honesty. Truly. Now watch closely, because this one has a shape you will see again.',
  ],
  hunt: [
    'Not that line. It is a lovely line. It was simply elsewhere when it happened.',
    'You arrested an innocent line. Let me introduce you to the culprit.',
    'Good effort, wrong suspect. Here is what was actually going on.',
  ],
  choice: [
    'Ooh, a tempting answer. I would have picked it too, beforehand, if I did beforehand.',
    'Here is the thing about that answer: it describes what the author meant, not what the code does.',
    'I see exactly how you got there. Let us get you somewhere else.',
  ],
};

// How a value reads on screen.
export const shown = value => (typeof value === 'string' ? value : value === undefined ? 'undefined' : typeof value === 'number' ? String(value) : JSON.stringify(value));

export function opener(kind, index, who) {
  const set = OPENERS[kind];
  return set[index % set.length].replaceAll('{who}', who);
}
