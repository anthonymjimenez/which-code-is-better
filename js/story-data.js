// Act 1, on a planet where everything is software. Each ticket points at a tested question in
// data/evals.json and adds the job around it. Ids stay below 200 and must not be reused:
// saved answers refer to them. Incidents are stored as id + 100. `rename` only changes what the
// code is called on screen, so it reads like station code.
export const PEOPLE = {
  okafor: ['Okafor', 'Commander', '#a4481f'],
  marcus: ['Marcus', 'Hardware engineer', '#0d7a7a'],
  jo: ['Jo', 'Junior developer', '#b8417a'],
  priya: ['Priya', 'Former lead, on the ship home', '#6c47ff'],
  hab: ['HAB', 'Station system', '#2b6cb0'],
};

export const ACTS = [
  ['First day', 'Keep everyone fed and breathing', 'Arrays and basics'],
  ['Habitat', 'Crew records and power', 'Objects'],
  ['Greenhouse', 'Sensors and controllers', 'Closures and state'],
  ['The relay', 'Talking to Earth on a delay', 'Async and promises'],
  ['Airlocks and rovers', 'Many things at once', 'Concurrency'],
  ['Life support', 'No room for error', 'Security and performance'],
];

// Three jobs everyone gets, plus one that depends on how much the crew trusts you when the shift
// starts. Code to ship or fix is a ticket on the desk; a question or a comment to judge is a message.
// The `urgent` ticket should be done first. A checkpoint is saved after each shift.
export const SHIFTS = [
  { name: 'Morning', time: 6, urgent: 101, core: [101, 102, 103], extra: { low: 104, mid: 105, high: 106 },
    intro: [['okafor', 'Morning, {you}. The senior team left on the return ship and the next one is 26 months out. Everything on this planet runs on code: air, water, doors, the toaster. Only you can approve a change.'],
      ['priya', '{you}, it’s Priya, on the ship. Nobody expects you to know it all. Ask what input breaks it, then find the line. If it all goes wrong, restore the last checkpoint.'],
      ['jo', 'Hi!! tickets go on your desk, I’ll ping you here. Also, the toaster is involved.'],
      ['priya', 'One more thing. Your login now has Perfect AI, senior reviewers only. It is powered by Hindsight, so it will be brilliant the moment it no longer helps.'],
      ['okafor', 'And talk to your people when you can, under Messages. The more they understand, the less they panic when you get one wrong.']],
    done: [['okafor', 'Morning shift closed. Checkpoint saved.']] },
  { name: 'Midday', time: 11, urgent: 112, core: [111, 112, 115], extra: { low: 114, mid: 113, high: 116 },
    intro: [['marcus', 'Rover run leaves at two and the air audit is due. I may have written some of what you are about to read.']],
    done: [['jo', 'Rover is loaded, air is counted. Checkpoint saved!']] },
  { name: 'Night cycle', time: 17, urgent: 121, core: [121, 122, 123], extra: { low: 124, mid: 125, high: 126 },
    intro: [['okafor', 'Night cycle. Power drops to half in an hour and whatever is wrong then stays wrong until morning.']],
    done: [['okafor', 'Night cycle closed. The station is still here.']] },
];

// What changes with trust: how they open a shift, what their status says, and how the day ends.
export const OPENERS = {
  low: [['okafor', 'I am going to read everything you sign off for a while. Marcus is leaving notes on your tickets. Take them.']],
  mid: [],
  high: [['okafor', 'People are starting to ask for you by name. I am putting one on your desk I would not give anyone else.'],
    ['jo', 'Can you teach me how you read these? Seriously.']],
};
export const STATUS = {
  okafor: { low: 'Re-checking your approvals', mid: 'In the ops room', high: 'Telling Earth about you' },
  marcus: { low: 'Shipping without asking', mid: 'Writing code, bravely', high: 'Waiting for your opinion' },
  jo: { low: 'Worried', mid: 'Taking notes', high: 'Copying your comments' },
  hab: { low: 'Coffee ration reduced', mid: 'All systems talking', high: 'Has unlocked the good coffee' },
};
export const ENDINGS = {
  low: [['okafor', 'You got us to lights out. It was closer than I liked. Read the handbook before tomorrow. Yes, the AI one.']],
  mid: [['okafor', 'Good first day, {you}. Same time tomorrow.'], ['jo', 'I write down the input AND what comes out now. Nobody has asked me “which inputs?” since.']],
  high: [['okafor', 'I have sent Earth one line: “Do not hurry the replacement.” Get some sleep.'], ['jo', 'I am going to be insufferable about having worked with you.'], ['marcus', 'I will let you read my code before I run it. That is the highest honour I have.']],
};

export const COLLAPSE = [
  ['hab', 'Too many things are failing for me to carry on being a station. Doors locked. Water off. The kettle has declared independence.'],
  ['okafor', 'We cannot hold this. Restore the last checkpoint.'],
  ['jo', 'Weird question. Have we had this shift before?'],
];

export const TICKETS = [
  // Morning
  { id: 101, photo: 'toaster', system: 'Kitchen', ping: 'no toast. NO TOAST. ticket’s on your desk, please do that one first, I am begging on behalf of everyone', chime: ['marcus', 'for the record my fix looked great on a full locker'], rename: { sum: 'totalRations', nums: 'lockers' }, eval: 1, kind: 'merge', from: 'okafor', authors: ['marcus', 'jo'], title: 'No toast until the lockers add up',
    brief: 'Breakfast waits on the ration report, which adds up every locker. (Yes, the toaster checks.) Locker 9 was emptied last night and the report crashed. Two fixes attached. Which goes in?',
    right: 'Report ran. Locker 9 shows zero. Toast is authorised.', wrong: 'The report died at locker 9 again. The toaster has entered safe mode and is refusing bread.',
    hint: 'Run both with a locker list that has nothing in it.' },
  { id: 102, photo: 'pump', system: 'Water', chime: ['jo', 'marcus please stop asking questions with your arm already inside the machine'], rename: { pageSize: 'pumpCycles', size: 'cycles' }, eval: 18, kind: 'predict', from: 'marcus', title: 'Stopping the water pump',
    brief: 'The recycler reads its cycle count from settings. I need it stopped for a filter change, so I am about to send cycles: 0. What does this give the pump?',
    options: ['0, so the pump stops as asked', '10, the pump keeps running', 'undefined, so the pump errors out'], answer: 1,
    right: 'Ten. So zero counts as “not set”. I would have had my arm in a running pump.', wrong: 'I trusted that and opened the housing. The pump was running ten cycles. Everyone still has all their fingers, barely.',
    hint: 'Which values does || treat as missing?' },
  { id: 103, photo: 'cabinet', system: 'Medical', ping: 'cabinet lock check is up for review. it worked when I tried it, so this should be quick 🙂', chime: ['okafor', 'Marcus. “It worked when I tried it” is not a test.'], eval: 106, kind: 'approve', show: 'bad', from: 'marcus', title: 'Medicine cabinet access check',
    brief: 'The cabinet calls this to decide if you are a medic. I tried it with a medic and it worked. OK to ship?',
    right: 'So everyone without the role would have got in. Thank you.', wrong: 'The cabinet just opened for someone with no roles at all. The first-listed medic is locked out.',
    hint: 'What does indexOf return when the role is first? When it is missing?' },
  { id: 104, photo: 'shower', system: 'Water', ping: 'audit wants the heavy water users listed. I wrote it myself!! can you look before I ship', chime: ['hab', 'Shower tokens remain correctly distributed. I have nothing to announce, which is unusual for me.'], rename: { ranked: 'byWaterUse', scores: 'litres' }, eval: 3, kind: 'approve', show: 'bad', from: 'jo', title: 'Sorting the water use list',
    brief: 'Biggest water users first, for the audit. The same list is used afterwards to hand out shower tokens in bunk order. Can I ship this?',
    right: 'Oh. It reorders the original. Bunk 1 would have got bunk 6’s tokens.', wrong: 'The bunk list is now sorted by water use. The longest showerer is collecting everyone’s tokens.',
    hint: 'After this runs, what order is the original list in?' },
  { id: 105, photo: 'fabricator', system: 'Fabrication', chime: ['marcus', 'that comment was rude in a very precise way. I respect it'], rename: { lowest: 'cheapestSeal' }, eval: 102, kind: 'comment', from: 'jo', title: 'Is my review comment OK?',
    brief: 'The fabricator should pick the cheapest print for a spare seal, or nothing when the queue is empty. Marcus’s version is just Math.min(...prices). I wrote this on it:',
    comment: '“This is not very robust and could cause problems with some inputs. I would use the other one.”',
    options: ['Good. Send it as it is: it flags the risk politely and points to the better version.', 'Name the case: an empty list returns Infinity.', 'Drop it. Math.min handles an empty list fine.'], answer: 1,
    right: 'Infinity. Got it: the input, and what comes out. Marcus actually understood that one.', wrong: 'Marcus asked “which inputs?” and merged it anyway. The fabricator is printing a job priced at Infinity and will not stop.',
    hint: 'What should a review comment let the author check for themselves?' },
  { id: 106, photo: 'oxygen-alert', system: 'Oxygen', ping: 'Med bay is kitting up for a lab leak that was cleaned up a week ago. Something is wrong with the alerts. Desk. Now, please.', chime: ['priya', 'Shared defaults. That one took me two days the first time.'], rename: { addTag: 'tagAlert' }, eval: 33, kind: 'hunt', from: 'okafor', title: 'Oxygen alerts are following people around',
    brief: 'Each new alert should start with an empty tag list. This morning’s greenhouse alert is also tagged with last week’s lab leak, and med bay is preparing for both.',
    right: 'Each alert has its own tags again. Med bay has stood down.', wrong: 'Changed it. The next alert still arrived wearing all the old tags.',
    hint: 'How many lists get created across many calls?' },

  // Midday
  { id: 111, photo: 'canisters', system: 'Oxygen', ping: 'canister count for the air audit is on your desk. I have rewritten it four times, be gentle', chime: ['okafor', 'Audit matches the rack. Good work, both of you.'], rename: { present: 'countCanisters' }, eval: 114, kind: 'approve', show: 'good', from: 'jo', title: 'Counting oxygen canisters',
    brief: 'For the air audit. Dead sensors send nothing. An empty canister sends 0 and must still be counted. Is mine OK?',
    right: 'It is fine?! I rewrote it four times. Shipping it.', wrong: 'The audit is late because the fix is still sitting here. HAB is sounding the missing-canister alarm.',
    hint: 'Is 0 a reading? Check how this treats it.' },
  { id: 112, photo: 'rover', system: 'Logistics', ping: 'Rover leaves at 14:00. I need the trip split reviewed before anything else.', chime: ['hab', 'All crates assigned. The rover reports feeling complete.'], rename: { chunk: 'roverTrips', items: 'crates' }, eval: 14, kind: 'merge', from: 'okafor', authors: ['marcus', 'jo'], title: 'Splitting supplies into rover loads',
    brief: 'The rover carries a fixed number of crates per trip. This splits the manifest into trips. There are never exactly the right number of crates.',
    right: 'Five trips, the last one half empty. That is what it should look like.', wrong: 'The rover is back. The last few crates were never assigned a trip, and one of them was the insulin.',
    hint: 'Try 10 crates with room for 4.' },
  { id: 113, photo: 'filters', system: 'Life support', ping: 'The plan says the air filters are done. I am looking at the air filters. They are not done.', chime: ['jo', 'the filters were SO grey'], rename: { completeAll: 'previewWeek' }, eval: 17, kind: 'hunt', from: 'okafor', title: 'Maintenance plan says it is all done',
    brief: 'We preview next week by marking a copy of the plan complete. Now the real plan shows everything done, including the air filters nobody has touched.',
    right: 'Real plan is back. Filters are being changed now.', wrong: 'The real plan is still being overwritten. The filters are still dirty.',
    hint: 'What is copied here, and what is still shared?' },
  { id: 114, photo: 'airlock', system: 'Airlocks', ping: 'the airlock is supposed to be quiet at zero. I have two fixes in. one is mine so obviously pick mine', chime: ['jo', 'I did not need to know about the 3 a.m. noodles'], rename: { tail: 'recentEvents' }, eval: 104, kind: 'merge', from: 'okafor', authors: ['marcus', 'jo'], title: 'The airlock will not stop talking',
    brief: 'The airlock panel reads out recent events. Set it to 0 and it should say nothing. It is a very small room.',
    right: 'Silence at zero. Marcus’s late snack runs remain private.', wrong: 'Set to zero, the airlock is reading four months of history aloud, including every one of Marcus’s 3 a.m. snack runs.',
    hint: 'What is -0 to slice?' },
  { id: 115, photo: 'biscuit', system: 'Habitat', chime: ['marcus', 'Biscuit has been informed that she exists again'], rename: { failed: 'readingFailed' }, eval: 136, kind: 'predict', from: 'hab', title: 'Does Biscuit exist?',
    brief: 'The cat flap scale has returned NaN. This check should catch a failed reading. What will it say about NaN?',
    options: ['true: it is flagged as failed', 'false: it looks fine', 'It throws before it can say'], answer: 1,
    right: 'Correct. I will use a check that works, and resume believing in the cat.', wrong: 'I accepted the reading. Records now show a cat weighing NaN kilos, and the feeder is improvising.',
    hint: 'Is NaN equal to anything?' },
  { id: 116, photo: 'power', system: 'Power', ping: 'override for tonight’s power cut is ready. tiny change, ship it?', chime: ['okafor', 'Defaults stay defaults. Thank you.'], rename: { merge: 'withOverride', options: 'override' }, eval: 30, kind: 'approve', show: 'bad', from: 'marcus', title: 'Emergency power settings',
    brief: 'Applies a temporary override on top of the default power settings. The defaults get reused every night. Ship it?',
    right: 'It writes into the defaults. So tonight’s emergency would have become every night.', wrong: 'The emergency override is now the default. The greenhouse heaters are off, permanently.',
    hint: 'Which object is being written to?' },

  // Night cycle
  { id: 121, photo: 'coldstore', system: 'Cold store', ping: 'Cold store is locked and dinner and the vaccines are in it. That one first. Two fixes waiting.', chime: ['hab', 'Cold store open. I will be serving 0° soup.'], rename: { average: 'coldStoreAverage', nums: 'readings' }, eval: 13, kind: 'merge', from: 'okafor', authors: ['jo', 'marcus'], title: 'Cold store average reads “no data”',
    brief: 'The cold store unlocks on its average temperature. No readings should say no data. Zero degrees is a reading, and it happens.',
    right: 'Cold store reads 0°. Dinner is released.', wrong: 'Panel says “no data” at exactly zero. Dinner and the vaccines are sealed inside.',
    hint: 'What is 0 || null?' },
  { id: 122, photo: 'coffee', system: 'Logistics', chime: ['jo', 'we are printing a new pump. marcus is not allowed to watch'], rename: { without: 'removeSpare' }, eval: 105, kind: 'test', from: 'marcus', title: 'My code ate the coffee pump',
    brief: 'My “remove from the spares list” passed its test and then deleted our only spare coffee pump. All I tested was removing a part that was in the list. What should I have tried?',
    options: ['Removing a part that is not in the list', 'Removing the first part in the list', 'Removing a part that appears twice in the spares list'], answer: 0,
    right: 'Not in the list. So it gets -1 and cuts off the last item. That was the pump.', wrong: 'Ran that one. Mine passes it. Still no pump, still no coffee.',
    hint: 'What does indexOf give for something that is not there?' },
  { id: 123, photo: 'gauge', system: 'Pressure', ping: 'night display change for review. it only reads the latest value, what could go wrong', chime: ['okafor', 'That log is the thing we show Earth when something goes wrong. Good catch.'], rename: { last: 'latestPressure', items: 'log' }, eval: 9, kind: 'approve', show: 'bad', from: 'jo', title: 'Reading the latest pressure value',
    brief: 'The night display shows the latest pressure reading from the log. The log is also the safety record. OK to ship?',
    right: 'It removes it! Every refresh would have eaten one reading.', wrong: 'The pressure log is shrinking every time the screen refreshes. An hour of safety records is gone.',
    hint: 'Does reading this change the log?' },
  { id: 124, photo: 'rations', system: 'Kitchen', ping: 'packs need ordering oldest first. two of us had a go', chime: ['marcus', 'turns out 100 is not smaller than 9. who knew'], rename: { sortNums: 'oldestFirst', nums: 'daysLeft' }, eval: 2, kind: 'merge', from: 'okafor', authors: ['jo', 'marcus'], title: 'Eat the oldest food first',
    brief: 'The kitchen unlocks packs in the order this returns. Days left range from 2 to 900. Smallest first.',
    right: 'The kitchen is offering things in the right order.', wrong: 'The kitchen served 100-day packs and let a 9-day crate turn.',
    hint: 'How does sort() order numbers with no comparator?' },
  { id: 125, photo: 'power', system: 'Power', ping: 'HAB needs tonight’s total draw before the cut. two versions on your desk', chime: ['hab', 'Switching off the decorative lights only. You will barely miss them.'], rename: { total: 'totalDraw', price: 'watts' }, eval: 115, kind: 'merge', from: 'okafor', authors: ['marcus', 'jo'], title: 'Total power draw for tonight',
    brief: 'HAB adds up the draw from every line to decide what to switch off at half power. We need a number, including when there are no lines.',
    right: 'Total is sensible. HAB switched off the right things.', wrong: 'HAB received nonsense for a total and switched off the medical freezer.',
    hint: 'What is sum on the second step?' },
  { id: 126, photo: 'tank', system: 'Water', ping: 'The tank is short and the arithmetic says it should not be. I want you on this one.', chime: ['priya', 'Remainders. Always count them back.'], rename: { split: 'shareWater', cents: 'litres' }, eval: 280, kind: 'hunt', from: 'okafor', title: 'The water ration does not add up',
    brief: 'We split the night’s water between crew. The shares add to more than what is in the tank, and the last person finds it dry.',
    right: 'Shares now add to exactly what we have. Nobody goes without.', wrong: 'Changed it. The shares still do not match the tank.',
    hint: 'Add the shares back up for 10 split 4 ways.' },
];
