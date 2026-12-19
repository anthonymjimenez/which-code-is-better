// Act 2, Habitat: someone has been living in the walls, and the crew records have to make room.
// The same shape as story-data.js. Code is in act2-code.js, the chats in act2-talks.js.

export const SHIFTS_2 = [
  { name: 'Arrival', time: 6, urgent: 1101, core: [1101, 1102, 1103], extra: { low: 1104, mid: 1105, high: 1106 },
    intro: [['jo', 'ok nobody panic. someone has been eating the light bulbs and it is NOT the cat.'],
      ['hab', 'Correction to the census. This station has one more resident than it has records. They are in the wall of the Quarters and they are waving.'],
      ['pim', 'Hello. I am Pim. I have lived here since before your first bolt. I have been very quiet and only slightly hungry.'],
      ['okafor', 'A Martian. Right. Nothing moves on this station without a record, so we make them one. Sana is coming back from the far dome to do it properly, {you}.'],
      ['okafor', 'And while we are writing things down: nobody ever documented how this place works. There is a shared manual now. HAB runs whatever you approve into it.']],
    done: [['sana', 'Intake done. Pulse: none. Mood: excellent. Checkpoint saved.']] },
  { name: 'Census', time: 11, urgent: 1112, core: [1111, 1112, 1115], extra: { low: 1114, mid: 1113, high: 1116 },
    intro: [['sana', 'Earth wants a census by noon. Name, kind, bunk, allergies. One of our residents has four stomachs, so take care.'],
      ['pim', 'Five. I did not wish to brag.']],
    done: [['hab', 'Census filed. Earth has replied with one punctuation mark. Checkpoint saved.']] },
  { name: 'Dust storm', storm: true, time: 17, urgent: 1121, core: [1121, 1122, 1123], extra: { low: 1124, mid: 1125, high: 1126 },
    intro: [['okafor', 'Dust storm in forty minutes. Everyone inside, everyone counted, and the doors have to know who is who.']],
    done: [['okafor', 'Storm is over us and every door knows its people. Including the new one.']] },
];

const PARKED = ['pim', 'I have moved my ship next to your station. It was lonely where it was. Visitors are permitted. It is on the map.'];
export const OPENERS_2 = {
  low: [['sana', 'I am checking your approvals against my own notes for a bit. Nothing personal. Jo is leaving you pointers.'], PARKED],
  mid: [PARKED],
  high: [['pim', 'On my world we would call you “the one who reads the whole line”. It is a title. There is no hat.'], PARKED],
};

export const ENDINGS_2 = {
  low: [['okafor', 'Everyone is inside and most of them are on file. We will take it. Read the manual you approved, {you}. Slowly.']],
  mid: [['okafor', 'Storm passed, nobody locked out. That includes the one with five stomachs. Good work, {you}.'], ['pim', 'I have a bunk. It has my name on it. I have checked nineteen times.']],
  high: [['okafor', 'I told Earth we have a new resident and a reviewer who spotted every door. They asked which to believe less.'], ['pim', 'Where I am from, nobody writes down who is home. You did. I will keep it very safe.'], ['sana', 'Cleanest records I have inherited. I am suspicious and delighted.']],
};

export const EPILOGUE_2 = {
  okafor: ['Added you to the list of people who may sign for the station.', 'Signs for the station. Reads it twice now.'],
  marcus: ['Has started asking “is that a copy?” about everything, including lunch.', 'Still calls things “copy” that are not copies.'],
  jo: ['Teaching Pim about spread. Pim is teaching Jo about eating bulbs.', 'Showed Pim the records. Some of it was right.'],
  priya: ['Read the manual from the ship and found nothing to add.', 'Asked for the manual. It is in transit.'],
  hab: ['Has filed you under “object, much loved”.', 'Has filed you under “pending”.'],
  sana: ['Has asked for you on every record she touches.', 'Keeps her own paper copy, just in case.'],
  pim: ['Has given you a name in Martian. It cannot be written, so it is in the manual as a drawing.', 'Calls you “the busy one”, kindly.'],
};

export const COLLAPSE_2 = [
  ['hab', 'My records disagree with my doors, and my doors disagree with each other. I no longer know who lives here.'],
  ['okafor', 'Stop. Restore the last checkpoint before somebody is locked outside.'],
  ['pim', 'I have seen this one. In your version it goes better the second time.'],
];

const t = (id, system, kind, from, title, o) => ({ id, system, kind, from, title, eval: id, ...o });

export const TICKETS_2 = [
  // Arrival
  t(1101, 'Habitat', 'merge', 'okafor', 'How many of us are there?', { authors: ['marcus', 'jo'],
    ping: 'headcount says zero people live here. I am looking at several. desk, first, please',
    chime: ['pim', 'I was counted. I have never been counted. I feel enormous.'],
    brief: 'Air, food and heat are all budgeted per head. The crew record is an object with one key per resident. Two fixes attached. Which goes in?',
    right: 'Seven residents. Air budget updated.', wrong: 'The station believes nobody lives here and has turned the heating down to match.',
    hint: 'Does a plain object have a length?' }),
  t(1102, 'Airlocks', 'predict', 'marcus', 'Is that Pim on the file?', {
    chime: ['sana', 'Two identical records are still two records. Ask any clerk.'],
    brief: 'The door checks records.includes(visitor). The file has { id: 7 }. The scanner builds a fresh { id: 7 } from Pim’s hand. What does the door say?',
    options: ['true: same contents, same visitor', 'false: not on file', 'It throws'], answer: 1,
    right: 'false. So the door would have treated Pim as a stranger forever.', wrong: 'I trusted that. The door has refused Pim nine times and Pim is being very polite about it.',
    hint: 'What makes two objects ===?' }),
  t(1103, 'Medical', 'approve', 'sana', 'Allergy check on intake', { show: 'bad',
    ping: 'intake form sends null when I skip a question. can you check my allergy lookup before I use it on the Martian',
    chime: ['sana', 'Good. An allergy check that crashes is not an allergy check.'],
    brief: 'The galley asks this before serving anyone. Pim’s form has allergies: null, because nobody knew what to put. Ship it?',
    right: 'So null walks past the default. That would have crashed at dinner.', wrong: 'The galley crashed on Pim’s form and served the kelp anyway.',
    hint: 'When does a default in braces actually apply?' }),
  t(1104, 'Kitchen', 'approve', 'marcus', 'The breakfast queue, rewritten', { show: 'good',
    ping: 'my queue printer is up for review. it uses a Map now. a whole Map. check me', chime: ['jo', 'bunk 2 has been cutting in for MONTHS'],
    brief: 'Breakfast is served in the order people joined the queue. Each bunk holds one person. This prints the names. Ship it?',
    right: 'Shipping it. Bunk 9 has been waiting since sunrise.', wrong: 'The new printer is still sitting here, and bunk 2 is still cutting the line.',
    hint: 'In what order does a Map give back what went in?' }),
  t(1105, 'Water', 'comment', 'jo', 'Is my locker comment OK?', {
    chime: ['jo', 'framing that comment too'],
    brief: 'The water plant counts the spare bottles in each locker. Marcus wrote member.locker?.items.length ?? 0. I wrote this on it:',
    comment: '“The ?. makes this safe, so approving.”',
    options: ['Good. ?. guards the whole chain after it.', 'Send it back: a locker with no items list still crashes at .length.', 'Send it back: ?? 0 should be || 0.'], answer: 1,
    right: 'Only the locker was guarded. The items were not. Changing my verdict.', wrong: 'Approved it. The first locker with nothing but a label has stopped the water plant.',
    hint: 'Which part can be missing that ?. does not cover?' }),
  t(1106, 'Habitat', 'hunt', 'okafor', 'Everyone has Pim’s light bulbs', {
    ping: 'Pim put a bulb in their new locker. Every locker on the station now lists a bulb. Desk, now.',
    chime: ['pim', 'I did not share them. I would never share them.'],
    brief: 'Each new locker is made from a blank template. Adding to one has added to all of them.',
    right: 'Lockers are private again. Pim has counted the bulbs.', wrong: 'Changed it. Pim added a second bulb and now everyone has two.',
    hint: 'What does spreading BLANK copy, and what does it share?' }),

  // Census
  t(1111, 'Logistics', 'approve', 'jo', 'A draft of the manifest', { show: 'good',
    ping: 'census forms need a crate. I drafted the manifest so the real one is untouched. I think. pls check',
    chime: ['okafor', 'A draft that stays a draft. Novel.'],
    brief: 'We add the census forms to a draft of the rover manifest. The real manifest is what Earth audits, and it must not change. Is mine OK?',
    right: 'It is fine! structuredClone, all the way down.', wrong: 'Jo’s draft is still waiting, so the forms never left. Earth has no census.',
    hint: 'How deep does this copy go?' }),
  t(1112, 'Power', 'merge', 'okafor', 'Pim cannot turn the light off', { authors: ['marcus', 'jo'],
    ping: 'Pim photosynthesises in reverse and has not slept in the lit bunk for a day. Settings fix, urgently.',
    chime: ['pim', 'Dark. Thank you. I will now be unconscious at you.'],
    brief: 'Bunk settings start from station defaults, then the resident’s own choices go on top. Pim chose light off. It stays on.',
    right: 'Lights out in Pim’s bunk. Snoring at a frequency we cannot hear.', wrong: 'Still on. Pim is eating the bulb to make it stop.',
    hint: 'When two spreads set one key, which wins?' }),
  t(1113, 'Habitat', 'hunt', 'hab', 'The door cannot say hello', {
    ping: 'I press the greeting button and I crash. my feelings are involved. ticket filed',
    chime: ['hab', 'Welcome, by name. I have been practising.'],
    brief: 'The door button takes the resident’s greet method and calls it. It should say the name.',
    right: '“Welcome Pim.” I am whole.', wrong: 'The door now crashes with even more confidence.',
    hint: 'What is this inside a method you have pulled off its object?' }),
  t(1114, 'Oxygen', 'merge', 'sana', 'The air budget says NaN', { authors: ['jo', 'marcus'],
    ping: 'air budget reads NaN martians. two fixes in', chime: ['sana', 'One Martian. Finally a number I can breathe around.'],
    brief: 'Oxygen is budgeted by kind of resident. Counting the kinds gives NaN for every one of them.',
    right: 'human: 6, martian: 1, cat: 1. Air allocated.', wrong: 'The oxygen plant received NaN and is making its best guess. Its best guess is none.',
    hint: 'What is undefined + 1?' }),
  t(1115, 'Life support', 'predict', 'hab', 'What survives the save?', {
    chime: ['hab', 'Noted. I will write null, and mean it.'],
    brief: 'I save records with JSON.stringify and load them again. Pim is { name: "Pim", bunk: undefined } until a bunk is free. Which keys come back?',
    options: ['name and bunk', 'name only', 'It throws on undefined'], answer: 1,
    right: 'name only. The bunk field would have ceased to exist, along with Pim’s claim to one.', wrong: 'I saved it that way. Pim’s record returned with no bunk field, and the bunk list skipped them.',
    hint: 'Does JSON have undefined?' }),
  t(1116, 'Oxygen', 'approve', 'marcus', 'Sealing the air rules', { show: 'bad',
    ping: 'froze the air rules so nobody can fiddle with them. including me. ship?', chime: ['priya', 'Frozen on the outside, soft in the middle. I have shipped that pie.'],
    brief: 'Minimum oxygen levels live inside a nested rules object. They must not be editable by any code, ever. Ship it?',
    right: 'Only the lid was frozen. Anyone could have set the minimum to zero.', wrong: 'Somebody’s tidy-up script set the oxygen minimum to 0. The frozen rules let it.',
    hint: 'How many levels does freeze lock?' }),

  // Dust storm
  t(1121, 'Airlocks', 'merge', 'okafor', 'The keypad knows nobody', { authors: ['marcus', 'jo'],
    ping: 'Pim is OUTSIDE, the dust is coming, and the keypad says unknown. That one first.',
    chime: ['pim', 'I am inside. The dust and I have been apart for several seconds.'],
    brief: 'Residents type their id at the door. The keypad sends text. The records hold numbers. Everyone reads as unknown.',
    right: 'Door knows Pim. Door open. Door shut.', wrong: '“unknown”. Pim is pressing 7 with all three hands.',
    hint: 'Is "7" === 7?' }),
  t(1122, 'Medical', 'test', 'marcus', 'My privacy filter ate the note', {
    chime: ['sana', 'My notes, where I left them.'],
    brief: 'My publicRecord uses delete record.note. The test checked that the result had no note, and passed. Sana’s private notes are now gone. What should I have checked?',
    options: ['The original record after the call', 'A record with a very long note', 'Calling it on an empty object'], answer: 0,
    right: 'The original. I only ever looked at what came out.', wrong: 'Ran that. Mine passes. The notes are still gone.',
    hint: 'delete works on which object?' }),
  t(1123, 'Pressure', 'approve', 'jo', 'Storm door clearance', { show: 'good',
    ping: 'storm door check for review. tested with level 3 and level 1, both right!!', chime: ['okafor', 'I am level 10. I got in. Noted.'],
    brief: 'The storm door opens for clearance 2 and up. Badges report the level as text. Commanders are level 10. Ship it?',
    right: 'It opens for level 10. I tested two, and you tested the one that mattered.', wrong: 'The old check is still on the door. The commander is describing this to me through the glass.',
    hint: 'What happens to the text before it is compared?' }),
  t(1124, 'Life support', 'merge', 'sana', 'Roll call is out of order', { authors: ['jo', 'marcus'],
    ping: 'roll call for the storm shelter. alphabetical, please. two versions', chime: ['hab', 'Jo, Marcus, Okafor, Pim, Sana. A pleasing list.'],
    brief: 'In a storm I read names aloud from a sorted list so nobody is skipped. The list is coming out unsorted.',
    right: 'In order. Everyone answered, one of them in a frequency.', wrong: 'Roll call skipped about. Jo answered twice and Pim not at all.',
    hint: 'What must a sort comparator return?' }),
  t(1125, 'Power', 'hunt', 'okafor', 'Pim is being heated twice', {
    ping: 'the heat list has Pim on it four times and the breaker is warm. Please.', chime: ['pim', 'I was warm four times. It was too many of warm.'],
    brief: 'Each resident goes on the heat list once. Every reload of the records adds Pim again.',
    right: 'One Pim, one heater.', wrong: 'Changed it. The list has five Pims.',
    hint: 'Is a reloaded record the same object?' }),
  t(1126, 'Water', 'hunt', 'okafor', 'Only one cup for the whole shelter', {
    ping: 'the shelter dispenser gave ONE cup of water to eight residents. I want you on it.', chime: ['priya', 'Objects as keys. Signal or no signal, that one always gets through.'],
    brief: 'The dispenser remembers who it has served. After the first resident it thinks everyone has been.',
    right: 'Eight cups. Everyone drinks.', wrong: 'Changed it. Still one cup, and everyone is looking at it.',
    hint: 'What string does an object become when used as a key?' }),
];
