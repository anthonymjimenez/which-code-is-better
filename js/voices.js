// How each of them says the things the game needs said. Their characters are in js/profiles.js: keep to them.
// Okafor reads everything twice. Marcus is breezy and a little exposed. Jo types in lowercase and shouts in capitals.
// HAB reports. Sana counts and keeps paper. Wick is lowercase and mildly alarmed. Pim takes Earth literally.
const V = {
  okafor: { met: 'there you are', hello: ['morning.', 'walk safe.', 'eyes open.'],
    broke: t => `“${t}” was signed off, and it is failing. Sit down and find out why.`,
    still: t => `“${t}” is still open. Read it twice.`,
    dm: 'I have sent you a message. Read it sitting down.',
    come: (thing, room) => `When you pass the ${room}: ${thing}. I have a question, and I would like it answered before it asks itself.` },
  marcus: { met: 'oh good, you', hello: ['all good. mostly.', 'don’t look behind that panel', 'hey, boss'],
    broke: t => `So. “${t}”. It broke. In my defence, it looked great on my bench.`,
    still: t => `“${t}” is still yours. Be gentle with it.`,
    dm: 'Sent you something. Maybe don’t read it in front of the others.',
    come: (thing, room) => `Swing by the ${room}? Got a question about ${thing}. Not broken. Probably not broken.` },
  jo: { met: 'YOU’RE HERE', hello: ['hi!!', 'oh!! hi', 'toast later?'],
    broke: t => `um. “${t}”. it broke. i wrote down the input. i wrote it down TWICE`,
    still: t => `the “${t}” one is still waiting!! no pressure. some pressure`,
    dm: 'i sent you a thing. please read it before i delete it',
    come: (thing, room) => `can you come to the ${room}?? it’s about ${thing}. i have a page about it in my notebook now` },
  hab: { met: 'Reviewer located.', hello: ['Reviewer detected.', 'Systems nominal.', 'Good cycle.'],
    broke: t => `“${t}”: failing. I have announced it quietly.`,
    still: t => `“${t}”: pending. This is not a complaint.`,
    dm: 'One unread message. I have counted it twice.',
    come: (thing, room) => `There is an open question in the ${room}, concerning ${thing}. I report it calmly.` },
  sana: { met: 'good. sit a moment', hello: ['washed your hands?', 'hello.', 'drink some water.'],
    broke: t => `“${t}” is failing. I have it on paper.`,
    still: t => `“${t}” is still open on my list.`,
    dm: 'I sent you a note. A paper copy exists.',
    come: (thing, room) => `Come to the ${room} when you can. There is something about ${thing} I want checked, and then checked again.` },
  wick: { met: 'oh!! you came', hello: ['psst. hi.', 'you can see me?', 'mind the wall'],
    broke: t => `“${t}” broke. i heard it through the wall.`,
    still: t => `“${t}” is still there. i checked. from inside.`,
    dm: 'i left you a message. it is on your computer. also faintly in the wall.',
    come: (thing, room) => `psst. ${room}. ${thing}. i have been looking at its code all night and i have a question` },
  pim: { met: 'you have arrived. correct', hello: ['Greetings. Is this small talk?', 'I am waving.', 'Hello, Earth person.'],
    broke: t => `“${t}” has become broken. I believe this is the bad kind.`,
    still: t => `“${t}” is still in your queue. I admire queues.`,
    dm: 'I have sent your computer some words.',
    come: (thing, room) => `Please attend the ${room}. I have a question about ${thing}. I am told asking is free.` },
};
export const voice = who => V[who] ?? V.hab;
export const greeting = (who, n) => voice(who).hello[n % voice(who).hello.length];
export const lower = name => name.replace(/^The /, 'the ').replace(/^A /, 'a ');

// What the writer of a ticket says to your face: the line they sent with it, or else how they described it.
// 101 is Okafor's, and the line sent with it is the crew begging for toast, so they get their own here.
const SPOKEN = { 101: 'No toast until the lockers add up. The ration report fell over on an empty locker and the station is taking it personally. There are two fixes. Read both twice.' };
export const spoken = t => SPOKEN[t.id] ?? t.ping ?? t.brief;
