// What Perfect AI says about the place you are in and the way you have been reading code.
// Voice: a hindsight model. It cannot predict, so it tells you what it has watched happen, in the place where it happened.
// Every line points at something you can do the next time you read code. Nothing here marks an answer early.

// ---- the habits, as advice. `n` is how many times you have slipped on it (tickets, drills and the manual together).
export const TAG_ADVICE = {
  'empty-input': [
    'Before you decide, feed it nothing: an empty list, an empty string, zero items. That is where this kind of code gives up.',
    n => `You have been caught by the empty case ${n} times. I would call it a pattern, but patterns are for people who plan ahead. Try it first: what does this do with nothing in it?`],
  'falsy-valid': [
    'Zero, an empty string and false are values too. Ask whether the code treats “nothing” and “zero” as the same thing.',
    n => `Zero has beaten you ${n} times. It is a number. It is allowed to be the answer. Check whether || is throwing it away and ?? would keep it.`],
  'builtin-collections': [
    'Before you trust a method name, ask what it hands back: one item, a list, a position, or nothing.',
    n => `You have been fooled by what a list method returns ${n} times. find gives one item, filter gives a list, indexOf gives a position. Say it out loud before you read the line.`],
  mutation: [
    'Ask of every line: does this change the thing I was given, or make a new one?',
    n => `${n} slips on changing the original. When a function is handed a list or an object, look for push, splice, sort and assignment. They all change it in place.`],
  identity: [
    'Two objects that look the same are not the same object. === on objects asks “same one”, not “same contents”.',
    n => `You have mixed up “equal” and “the same one” ${n} times. For objects and lists, compare what is inside, or compare a single field such as the id.`],
  coercion: [
    'When two types meet in one operator, one of them gets converted. Work out which, before you read on.',
    n => `Types have caught you ${n} times. “1” + 1 is “11”, and “1” - 1 is 0. Ask what each side is before you ask what the operator does.`],
  'builtin-language': [
    'Some behaviour is just the language’s own rules. If you are not sure what a built-in does, that is the line to test.',
    n => `You have trusted a built-in to do something it does not ${n} times. When in doubt, run the one line in isolation. It is the cheapest test you will ever write.`],
  'shared-state': [
    'Ask who else can see this value. A variable outside the function is a conversation with everyone who calls it.',
    n => `Shared state has caught you ${n} times. If the function reads or writes something it was not given, call it twice and see whether the second call is the same as the first.`],
  'this-binding': [
    'If a method is passed around without its object, it forgets what this was. Check how it is called, not just how it is written.',
    n => `${n} slips on this. A function pulled off an object loses its owner. Look for .bind, an arrow function, or a call made with the object in front of it.`],
  boundary: [
    'The edge is where the bug lives: first item, last item, exactly the limit. Check < against <= with the value that sits right on it.',
    n => `You have been caught on a boundary ${n} times. Put the exact limit value in and follow it through. If the answer changes with < and <=, that is the line the ticket is about.`],
  'builtin-values': [
    'A few built-in values behave oddly: NaN is not equal to itself, typeof null is “object”. If you see one, slow down.',
    n => `Odd built-in values have caught you ${n} times. NaN !== NaN, and the way to ask is Number.isNaN. The special values are worth a list in your head.`],
  precision: [
    'Decimals are stored in binary and drift: 0.1 + 0.2 is not 0.3. Money and measurements need whole units or a tolerance.',
    n => `Rounding has caught you ${n} times. If a check compares decimals with ===, it is probably the bug. Work in whole units, or compare with a small tolerance.`],
};

// ---- rooms: what to look for in the code that runs each one. `tag` is the habit that room tends to test.
export const ROOM_LINES = {
  kitchen: { tag: 'boundary', lines: [
    'The kitchen runs on the clock. Clocks are all edges: 20:00 is both the end of one thing and the start of another. Decide which.',
    'Kitchen code is small and loud. If a lamp does the wrong thing at one exact minute, the bug is a < or a <= and nothing else.',
    'The toaster has opinions. Opinions are how you can tell something is state: it remembers what you did to it last time.'] },
  quarters: { tag: 'shared-state', lines: [
    'Everyone sleeps in the same bunk list. That is the whole lesson: if two things share one list, a change to one changes both.',
    'The token trunk is sorted by bunk, not by number. When you sort, ask what it sorts by. Default is text, which puts 10 before 9.',
    'Lockers hold what people leave in them. A function that keeps its own copy is a locker. A function that points at yours is a shared shelf.'] },
  water: { tag: 'boundary', lines: [
    'Water code loops over tanks. A list of four has places 0 to 3, so the loop runs while i < length. Anything else visits a tank that is not there.',
    'A valve is on or off, and the bug is always a valve that thinks it is the other. Track the state through two turns, not one.',
    'The duck floats, therefore the water is fine. If a check cannot fail, it is not a check. Ask what would make it say no.'] },
  medical: { tag: 'falsy-valid', lines: [
    'Medical code has real zeros in it: zero heartbeats is an answer, and so is zero dose. Ask whether the code can tell “no reading” from 0.',
    'A default value that looks like data is the quietest bug there is. 72 beats a minute with nobody plugged in is a default doing its job too well.',
    'If something says it is fine, ask what it measured. Nothing measured is not the same as nothing wrong.'] },
  'life-support': { tag: 'shared-state', lines: [
    'This room’s code runs all the time, so it runs twice sooner or later. What happens if the same line runs again? That is the test.',
    'Filters, fans, tanks: each one has a count, and a count that is changed from two places drifts. Look for who else writes it.',
    'If this room is boring, the code is doing well. Read it for what it silently assumes, not for what it does.'] },
  oxygen: { tag: 'builtin-collections', lines: [
    'Oxygen code picks canisters from a list. find gives one, filter gives many, and neither is allowed to be assumed to have found something.',
    'The odd canister is always the thing a loop skips. Ask what the code does with exactly one item, and with none.',
    'Algae grow, so the count changes. If a number is changed in more than one place, check whether they can disagree.'] },
  pressure: { tag: 'boundary', lines: [
    'Pressure code compares to limits. Take the limit itself as the input: what does 14.7 do against 14.7?',
    'A gauge in the middle is a position question: the middle of three is place 1, the middle of four is between two. Check by hand.',
    'Safety records are lists of events. A list that is empty is a record too. Check what the code says about it.'] },
  'cold-store': { tag: 'empty-input', lines: [
    'The cold store stores things that spoil, so its code is mostly about “what is the worst reading”. The worst of an empty list is -Infinity.',
    'Temperature can be below zero, and below zero is still a number. Watch for any check that treats negative or zero as “missing”.',
    'The vaccine shelf has an exact limit. Put the exact limit in. If the answer feels wrong, that is the ticket.'] },
  airlock: { tag: 'mutation', lines: [
    'An airlock log is a list that grows. A function that “just reads” it and also pushes something is changing the one the rest of the station sees.',
    'The lock opens when two things are true. && needs both, || needs one. Say the sentence out loud: and, or, and which.',
    'Suits are checked off a rack. If you copy the rack with =, you have two names for one rack.'] },
  power: { tag: 'builtin-collections', lines: [
    'Power budgets add things up, so look at reduce: what does it start from? An empty list with no start value throws, and a text start glues.',
    'Breakers are filtered, and filter always gives a list. An empty list is still truthy, so if (list) is true even with nothing in it.',
    'The load board is only as true as its slowest reading. Ask whether the numbers were all taken at the same moment.'] },
  fabrication: { tag: 'coercion', lines: [
    'Fabrication reads sizes from forms, and forms give text. “10” is not 10. Check where the conversion happens and what it does with junk.',
    'A rejected seal is one that failed a check. Read the check: === “false” is not the same as === false.',
    'Printers make things from numbers. A number that is a hair off by 0.1 is a seal that does not seal.'] },
  ship: { tag: 'identity', lines: [
    'Pim’s ship is a bag of objects. Copying a bag copies the top level only: the things inside are still the same things.',
    'Two specimens that look the same are two jars. If code compares them, ask whether it should compare the jar or what is inside.',
    'The family picture is a shared object. Change it in one place and it changes everywhere it hangs.'] },
  'rover-bay': { tag: 'builtin-collections', lines: [
    'The route map is a list of stops. map gives a new list and only when the function returns something. Curly braces without return give you undefined.',
    'A rover’s battery is a number that goes down. Look for anything that can take it below zero, or forget to stop at zero.',
    'The first-aid kit is checked off by count. Check the one case you do not want to meet: the count is already zero.'] },
};

// ---- what to say on the map and on Mars, by what the player has done there.
export const WORLD_LINES = {
  map: [
    'The map is the station seen from above. From here, every building is a piece of code that is running right now. Pick the one you trust least.',
    'A pin with a question mark is a ticket or an errand. A green tick is one that has already gone as well as it will.',
    'Field notes live out on Mars now, at the places and the things you pass. Go and read them: each is a few lines of code that belongs to what you found.'],
  world: [
    'Every place out there has code. Drive to one, then answer its field note and the rover can go further next time.',
    'The rover’s charge limit comes from what you have shipped: tickets decided, reviews merged, field notes read. It is a very honest battery.',
    'A scan costs 3% and shows what is near. Spend it when you are lost, not when you are curious. Curious is what the rover is for.',
    'Supply caches top the rover up, but never beyond the charge limit. The limit is not the battery; it is the work behind the battery.'],
  worldLow: 'The green ring is how far you can drive and still get home. If the ring is small, drive home. I am not saying this afterwards. I am saying this now, which is new.',
  worldFresh: 'You have not read a single field note. The rover goes further for each one you read, and each is a few lines of code you can argue with.',
  worldMany: n => `You have read ${n} field notes. The rover has noticed. So have I, and I did it at the time.`,
};

// ---- more to say on every other page, in the same voice.
export const PAGE_MORE = {
  home: [
    'The station at a glance. HAB tells you what is next. I tell you what you did last time. Between us, one complete adviser.',
    'Trust goes up when you decide well and down when you do not. It never takes the station down on its own, but it does decide who hands you the harder code.',
    'If the desk is empty, the best use of your time is a field note on the map. It is a small piece of code with a real mistake in it.'],
  cameras: [
    'A camera shows what a room is doing. A broken feed is a control with a bug in it. The fix is code, and the code is short.',
    'Night vision is two controls away. I have a theory about why they are the first ones. The theory is that it is more fun.'],
  controls: [
    'Each control is a few lines of real code. Read the goal, then read the options, then say what each one would do. Only then pick.',
    'A control fails the same way tickets do: at a boundary, with an empty input, or with the wrong kind of equal. If you can name which, you can fix it.',
    'You are allowed to be wrong in here. Nothing breaks except the thing that was already broken.'],
  secrets: [
    'The Secrets page is the list of everything you have found. I knew about all of it. I knew about all of it afterwards.',
    'Hidden things are where the station’s history is. Most of the people who left things here were reviewing something at the time.'],
  manual: [
    'The manual is what the crew wrote down after the last time. Each section asks for the code, the edge cases, a comment and a reason.',
    'A good reason names the input that behaves differently. “It is cleaner” names nothing. “It handles an empty list” names exactly one thing.',
    'The comment must promise only what the code does. If it promises more, someone will rely on it.'],
  me: [
    'This is you. It is a record of what you got right and what you were told afterwards. I find the second half more informative.',
    'Your profile picture is a thing you found. I would recommend the toaster. Nobody has ever regretted the toaster.'],
  log: [
    'The log is every shift, with what was asked and how it went. Read the slips. They are the part that teaches.',
    'If the same kind of slip appears more than once, it is not bad luck. It is a habit, and habits have a fix: one question, asked first.'],
  messages: [
    'All hands is where the work arrives. Answer the one that is asking you something, and skim the rest. You do not have to read it all to run the station.',
    'A message from someone who needs an answer is a ticket in disguise. A message from someone who is chatting is not. Learn which is which.'],
  channel: [
    'Channels are the crew talking. Most of it is flavour, and some of it is a hint wearing a joke.',
    '#code-corner is the one with code in it. If you want a free question, start there.'],
  crew: [
    'Direct messages are where people tell you how they actually think. Read what they say about their own code before you review it.'],
  desk: [
    'The desk is your queue. Pick the most urgent, read the “Must” line, and then pick the most awkward input you can think of.'],
  handbook: [
    'The handbook is the part of me that was written in advance. It is the only part. Use it.'],
};

// ---- the crew, as people whose code you will end up reading.
export const CREW_LINES = {
  okafor: 'Okafor writes careful code and comments it. Trust the comment less than the code, and the code less than a test.',
  marcus: 'Marcus writes fast. Fast code is good code with a missing edge. Ask him what happens with nothing, with one, and with a lot.',
  jo: 'Jo writes code that works on the first run and on no other. Ask what happens the second time.',
  priya: 'Priya asks “which input?” before anything else. Steal the question. It is the best habit on the station.',
  sana: 'Sana reads code the way she reads a chart: for what is missing. She will notice an unchecked case before you do. Let her.',
  pim: 'Pim has never seen a rule written down. Code for Pim has to say what it does, because he will do exactly that.',
  wick: 'Wick hides things, which makes him a good reviewer in reverse: he knows where nobody looks.',
  hab: 'HAB is the hub. He tells you what is next. I tell you why it went wrong. We work in shifts.',
  biscuit: 'Biscuit does not write code. Biscuit sits on it, which is also a kind of testing.',
};

// ---- what to suggest next, by what you have actually not done yet. Kept as a function so it uses real state.
export function nextStep({ state, notesLeft, notesDone }) {
  if (state.waitingOn) return { text: 'Someone is waiting on a reply.', href: '#/', go: 'Open All hands' };
  if (state.tickets.length || state.due.length) return { text: 'There is work on your desk.', href: '#/desk', go: 'Open the desk' };
  if (notesLeft > 0) return { text: notesDone ? `${notesDone} field notes read, ${notesLeft} to go.` : 'The desk is clear. A field note out on Mars is next.', href: '#/station/world', go: 'Take the rover' };
  return { text: 'Everything is done for now.', href: '#/handbook', go: 'Read the handbook' };
}

// Which tags the player slipped on, most first: from tickets and the manual (story) and from practice.
export function tagCounts(corrections, habitList) {
  const counts = new Map();
  for (const c of corrections) if (c.answered && !c.sealed && c.eval?.mistake) counts.set(c.eval.mistake, (counts.get(c.eval.mistake) ?? 0) + 1);
  for (const h of habitList) counts.set(h.key, (counts.get(h.key) ?? 0) + h.missed);
  return [...counts].sort((a, b) => b[1] - a[1]);
}

export const adviceFor = (tag, n) => {
  const a = TAG_ADVICE[tag];
  if (!a) return null;
  return n > 1 ? a[1](n) : a[0];
};

// A nudge for a wrong pick on a field note: what to check next, never the answer. Keyed by the note's tag.
export const TAG_NUDGE = {
  'Default sort': 'Not that one. Ask what sort() compares when you give it no function. Numbers, or something else?',
  'Hidden dependency': 'Think about a machine where that setting was never made. What is the variable then?',
  'Empty input': 'Try it with nothing in it. What does the built-in hand back when it has nothing to compare?',
  Boundaries: 'Put the exact boundary value in. Is it > or >=? Follow that one number through.',
  NaN: 'Ask what NaN is equal to. Anything? Itself?',
  'Off by one': 'Count the places in the list. The last one is length minus one. What does the loop reach?',
  'Shallow copy': 'The spread copies one level. What is inside that level: a value, or the same object?',
  'Swallowed error': 'What does an empty catch do with the error? And what runs next?',
  'Text plus number': 'One side is text. What does + do then: add, or glue?',
  'Empty list is truthy': 'Is an empty list true or false inside an if? Try it in your head.',
  'Type mismatch': 'Is the stored value the real thing or the text of it? Does === convert?',
  'Not awaited': 'What does an async function give back before you await it?',
  'A default that hides a gap': 'If there is no reading, which value does ?? hand you? Does it look real?',
  'Missing return': 'Curly braces on an arrow function: does it return anything on its own?',
  'Empty means yes': 'What is “every” when there is nothing that could fail?',
  'Sharing, not copying': 'Does = make a copy of a list, or a second name for it?',
  'Built-in rounding': 'How does Math.round treat exactly .5? Does it differ below zero?',
  'Compare numbers': 'Slow down and check the type on each side first.',
  'Text compare': 'Check what the operator does with these two types.',
  'Operator order': 'Which binds tighter here, + or %? Put brackets round it in your head.',
  'Callbacks get extra arguments': 'What does map hand your function besides the item?',
  'Floating point': 'Is 0.1 + 0.2 exactly 0.3 once it is stored in binary?',
  'null is an object': 'An old quirk. What does typeof say about null?',
  'Shared fill': 'Does fill put one list in every slot, or a fresh one in each?',
  'Missing break': 'Without break, what happens after a case matches?',
  'Negative index': 'Is there a property called -1 on a list?',
  'Not yet': 'When does a timer callback run, compared with the next line?',
  'splice returns what it removed': 'Which does splice give back: what it took out, or what is left?',
  'Loose equality': 'What does == do to two different types before comparing?',
  'Silent failure': 'What does writing to a frozen object do outside strict mode: throw, or nothing?',
  'Copy by JSON': 'What does JSON do with a date?',
  'Rebinding vs changing': 'Did b = [...] change the list, or point b somewhere new?',
  'Async in a loop': 'Does forEach wait for an async callback to finish?',
};
