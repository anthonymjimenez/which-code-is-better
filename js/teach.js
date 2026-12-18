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
  102: t('pageSize', 'return f({ size: 0 });', '10', '0', [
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
    '[...scores] makes a new list with the same items, and only that new one gets shuffled.',
    'The output looked perfect, which is why you have to check what happened to the input too.']),
  105: t('lowest', 'return f([]);', 'Infinity', 'null', [
    'Math.min starts from “bigger than everything” and works downwards as it sees numbers.',
    'Give it no numbers and it never moves. You get Infinity, which is a real number as far as your code cares.',
    'Checking the length first lets you say “there is no price” out loud, with null.',
    'A review comment should hand over that exact input and result, so the author can try it in ten seconds.'], {
    picked: { 0: '“Could cause problems with some inputs” names no input. Nobody can act on it, and Marcus did not.', 2: 'Math.min does handle it, in the sense that it returns Infinity without complaining. That is the bug.' } }),
  106: t('addTag', "f('lab leak');\nreturn f('greenhouse');", '["lab leak","greenhouse"]', '["greenhouse"]', [
    'EMPTY is made once, when the file loads. It is a single array, however empty its name sounds.',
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
    'Looping while i is less than the length keeps going as long as anything is left.',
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
    '{ ...defaults, ...options } pours both into a brand new object.',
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
  125: t('total', 'return f([{ price: 2 }, { price: 3 }, { price: 4 }]);', 'NaN', '9', [
    'With no starting value, the running total begins as the first item itself, a whole object.',
    'The first step adds sum.price + l.price and returns a number. So far it looks right.',
    'On the second step, sum is that number. A number has no .price, so you add undefined and get NaN.',
    'Start with 0, so the total is a number from the first step to the last. With one or two lines this bug stays hidden.']),
  126: t('split', 'return f(100, 3).reduce((a, b) => a + b, 0);', '99', '100', [
    '100 litres between 3 is 33.33 each, and rounding gives everyone 33.',
    'Three shares of 33 is 99. A litre has ceased to exist, and it will again tomorrow.',
    'Give everyone the whole part, then hand the leftovers out one at a time.',
    'Whenever you split something, add the pieces back up and compare.']),
};

// The habit behind each kind of bug, and one question to try it on. `run` gives the true answer.
export const HABITS = {
  'empty-input': { name: 'the empty case', ask: 'What does this do with nothing in it?', check: 'Math.max()', options: ['0', '-Infinity', 'It throws'], run: () => Math.max() },
  'falsy-valid': { name: 'zero that means zero', ask: 'Is 0, an empty string or false a real value here?', check: "0 ?? 5", options: ['0', '5', 'undefined'], run: () => 0 ?? 5 },
  'builtin-collections': { name: 'what the array method really returns', ask: 'Do I know exactly what this method hands back?', check: "['a', 'b'].indexOf('a')", options: ['true', '0', '1'], run: () => ['a', 'b'].indexOf('a') },
  mutation: { name: 'changing someone else’s data', ask: 'After this runs, what has happened to the input?', check: 'const a = [1, 2];\nconst b = a;\nb.push(3);\na.length', options: ['2', '3', 'It throws'], run: () => { const a = [1, 2], b = a; b.push(3); return a.length; } },
  identity: { name: 'one object wearing two names', ask: 'Is this a new one each time, or the same one again?', check: '[] === []', options: ['true', 'false', 'It throws'], run: () => { const a = [], b = []; return a === b; } },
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
