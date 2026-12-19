// The side channels. All hands is for what you need to know; these are for what you might enjoy, and they move with the story:
//   #galley       the station's mood, a little behind the day. Posts arrive with their shift (`at`) and, where it matters, after a job (`after`).
//   #code-corner  one small piece of code per job. Each is about the slip in a ticket you have just decided, so the lesson comes first and the practice second.
//   #spotted      photos, built from your own finds on the map and the pictures of your calls (see js/spotted.js).
//   #off-shift    what the crew said after each call you made (see pages/channel.js).
// `at` is a SHIFTS index. `after` is a ticket id you must have decided first.
export const CHANNELS = {
  galley: { name: 'galley', topic: 'Food, toast, and the biscuit situation', posts: [
    { at: 0, who: 'jo', line: 'does anyone know why the toaster has a status light that says READY in a threatening way' },
    { at: 0, who: 'marcus', line: 'it says ready because it is ready. the menace is a feature' },
    { at: 0, who: 'hab', line: 'Toast count this sol: 0. I will update when that changes.' },
    { at: 0, after: 101, who: 'hab', line: 'Toast count this sol: 40. I have been asked not to announce each one. I am announcing it quietly.' },
    { at: 0, after: 103, who: 'sana', line: 'the medicine cabinet is locked to medics again. the sweets in the jar are not medicine. please stop checking.', needs: 'sana' },
    { at: 1, who: 'jo', line: 'rover snacks!! i packed 11 biscuits. do not count them. marcus will count them' },
    { at: 1, who: 'marcus', line: '11. you packed 11. there were 12.' },
    { at: 1, who: 'okafor', line: 'The biscuit situation is closed. It is not closed.' },
    { at: 1, after: 112, who: 'jo', line: 'rover is loaded!! every crate on a trip. i am bringing the good biscuit' },
    { at: 2, who: 'priya', line: 'sending my toast regards from the ship. it is not toast. it is a cracker with ambition.' },
    { at: 3, who: 'sana', line: 'reminder: the galley is not a pharmacy. please stop storing aspirin next to the salt.' },
    { at: 3, who: 'pim', line: 'I made the toast. I do not understand why you are all clapping.' },
    { at: 4, who: 'pim', line: 'what is “brunch”' },
    { at: 4, who: 'jo', line: 'pim. buckle up' },
    { at: 5, who: 'hab', line: 'Dust storm menu: whatever is left. The ration committee voted. The committee was me.' },
    { found: 889, who: 'jo', line: 'the LAKE. it is ice. an entire lake of ice. i licked nothing. i want that on the record' },
    { found: 889, who: 'marcus', line: 'she licked nothing. i watched her not lick it. it took a lot of willpower' },
    { found: 887, who: 'marcus', line: 'three turbines in the north-west, three watts. somebody built a wind farm and then forgot it. i would like to meet that somebody' },
    { found: 896, who: 'okafor', line: 'There is a lighthouse. I have been here two years. Nobody told me about the lighthouse.' },
    { found: 896, who: 'hab', line: 'I mentioned the lighthouse in the maintenance log. Page 400. Under “misc”.' },
    { found: 883, who: 'priya', line: 'the dish is pointed at the one patch of sky with nothing in it. that is how you know it is pointed at something' },
    { found: 1881, who: 'sana', line: 'something is GROWING out there. green. please nobody eat it. i am saying this to marcus specifically', needs: 'sana' },
    { sight: 10, who: 'okafor', line: 'The tarp on those crates is new. Somebody has been out there this week. I would like to know who.' },
    { sight: 4, who: 'marcus', line: 'i timed the survey beacon. 17 minutes a blink. it is on nobody’s schedule. i have a stopwatch and no friends' },
    { sight: 7, who: 'hab', line: 'Hatch logged. I would like it noted that I did not weld it, and that I would have done a neater job.' },
    { sight: 0, who: 'jo', line: 'someone made a little tower of rocks out there and i feel like i have been judged by a pile of rocks' },
    { sight: 14, who: 'hab', line: 'Oxygen cylinders found, all full. This is the first good news I have had from a field in weeks.' },
    { at: 5, who: 'okafor', line: 'Everyone eats in the galley tonight. Lights low. Nobody touches the air budget.' },
  ] },
  'code-corner': { name: 'code-corner', topic: 'One small piece of code per job, about the slip you just decided. Guess first, then reveal', posts: [
    { after: 101, who: 'marcus', line: 'since you were just in my locker code. what does this do?', code: 'console.log([].reduce((sum, n) => sum + n))', answer: 'It throws a TypeError. reduce with no starting value has nothing to start from on an empty list. Add `, 0`.' },
    { after: 102, who: 'priya', line: 'the pump one. what does this print?', code: 'console.log(0 || 10)', answer: '10. `||` treats 0 as “missing”. If 0 is a real answer, use `??` instead.' },
    { after: 103, who: 'jo', line: 'the cabinet one made me look this up. is -1 true or false?', code: 'console.log(Boolean(-1))', answer: 'true! Any non-zero number is truthy, and indexOf returns -1 for “not found”. So “not found” counted as found.' },
    { after: 104, who: 'priya', line: 'in what order?', code: 'console.log([10, 9, 1].sort())', answer: '[1, 10, 9]. With no comparator, sort puts things in text order. Give it `(a, b) => a - b`.' },
    { after: 105, who: 'hab', line: 'for the fabricator', code: 'console.log(1 / 0)', answer: 'Infinity. No error, no warning. A price of Infinity is a valid number to a printer.' },
    { after: 115, who: 'jo', line: 'the cat scale. i got this wrong three times', code: "console.log(Number('abc'))", answer: 'NaN. A failed reading becomes a number that is not a number, and it quietly poisons every sum it touches.' },
    { found: 827, who: 'priya', line: 'rover steering. what does this give?', code: 'console.log((350 + 45) % 360)', answer: '35. % is the remainder. 395 goes into 360 once, with 35 left over, which is exactly where a heading wraps round.' },
    { found: 828, who: 'marcus', line: 'the rover log one. what prints?', code: "console.log([1, 2, 3].filter(n => n > 5) ? 'found' : 'nothing')", answer: '“found”. filter returns [], and an empty list is truthy. If you wanted one item or nothing, that is find.' },
    { after: 1103, who: 'sana', line: 'the intake form. what happens?', code: 'const record = { allergies: null };\nconsole.log(record.allergies.includes("kelp"))', answer: 'TypeError. null has nothing to look in. Check it exists first, or default it to an empty list.' },
    { after: 1104, who: 'pim', line: 'I do not understand why the queue was wrong', code: 'console.log([2, 1, 3].sort((a, b) => a > b))', answer: 'The comparator returns true/false, not a number. Some engines treat false as 0 and leave things where they are. Return `a - b`.' },
    { after: 1126, who: 'hab', line: 'one for the storm', code: "console.log('b' + 'a' + +'a' + 'a')", answer: '"baNaNa". +"a" is NaN, and it joined the word. Yes, really.' },
  ] },
};
export const SIDE_CHANNELS = [['galley', 'galley'], ['code-corner', 'code-corner'], ['spotted', 'spotted'], ['off-shift', 'off-shift']];
