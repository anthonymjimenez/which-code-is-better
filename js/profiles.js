// Who they are, beyond the job: a short bio, a few facts, how they feel about you, pictures, and the way they write code.
// `sees` is how they talk about you at each level of trust. `code` is a snippet in their hand, with the slip in it.
export const PROFILES = {
  okafor: {
    bio: ['Commander of Ares Station. Fourteen years in space, nine of them spent proving that a launch checklist is a love letter.', 'Approves nothing she has not read twice. Has a drawer of rejected change requests she calls “the museum”.'],
    facts: [['Posted', 'Ares Station, third rotation'], ['Rule', 'Read it twice, ship it once'], ['Soft spot', 'Anyone who runs the nasty input first'], ['Fear', 'A Friday deploy']],
    gallery: [['img/photo-airlock.jpg', 'Airlock 2, where she does her thinking'], ['img/mars-wide.jpg', 'The view from the ops room']],
    sees: { low: 'I am re-checking everything you approved. Do not take it personally. Take it seriously.', mid: 'You are doing fine. Fine is a high grade out here.', high: 'I have told Earth not to hurry the replacement. Do not make me a liar.' },
    code: { name: 'canShip.js', src: 'function canShip(change) {\n  return change.reviewed && change.tested;\n}', slip: 'It trusts two flags and never asks who set them. A change reviewed by its own author passes. Strict is not the same as safe: ask who is allowed to say “reviewed”.' } },
  marcus: {
    bio: ['Hardware engineer who writes software the way he welds: fast, bright, and a little too confident about what is behind the panel.', 'Insists his code “looked great on a full locker”. Has never tested one that was empty.'],
    facts: [['Posted', 'Workshop, mostly under something'], ['Motto', 'It works on my bench'], ['Soft spot', 'Being asked for an opinion'], ['Fear', 'Empty arrays']],
    gallery: [['img/photo-pump.jpg', 'The pump he has opinions about'], ['img/photo-toaster.jpg', 'The toaster he broke, then fixed, then broke']],
    sees: { low: 'I shipped it without asking because you would have said no. You would have been right.', mid: 'Okay, fine. Look at this one before I run it. Please.', high: 'I will let you read my code before I run it. That is the highest honour I have.' },
    code: { name: 'totalRations.js', src: 'const total = lockers\n  .map(l => l.packs)\n  .reduce((sum, n) => sum + n);', slip: 'reduce with no starting value. On a full rack it is fine. On an empty one it throws. Give it a 0 to start from and the empty case stops being a crash.' } },
  jo: {
    bio: ['Junior developer, three months in, writes everything down. Her notebook has a page called “inputs that scared me”.', 'Types in lowercase, apologises in capitals, and is quietly better at tracing code than she thinks.'],
    facts: [['Posted', 'Wherever there is a free outlet'], ['Habit', 'Writes the input AND the output down'], ['Soft spot', 'Toast'], ['Fear', 'Being the reason it broke']],
    gallery: [['img/photo-coffee.jpg', 'Her coffee station, officially unofficial'], ['img/photo-biscuit.jpg', 'Exhibit A in the biscuit investigation']],
    sees: { low: 'i am a bit scared to ask you things now. sorry. i will stop asking things. sorry.', mid: 'i copy your comments into my notebook. is that weird. it is weird. i am doing it anyway.', high: 'i am going to be insufferable about having worked with you.' },
    code: { name: 'isAdmin.js', src: "if (user.role = 'admin') {\n  openDoor();\n}", slip: 'One equals sign assigns. This sets everyone’s role to admin and then opens the door for them. Two or three equals signs compare. It is the most common typo in the world.' } },
  priya: {
    bio: ['Former lead reviewer, now on the ship home with a patchy signal and a lot of opinions. Trained the habit of running the awkward input before deciding.', 'Writes in short sentences because the connection costs by the word.'],
    facts: [['Posted', 'In transit, ETA unclear'], ['Rule', 'Run it on the input you think will break it'], ['Soft spot', 'A good comment on a bad change'], ['Fear', 'Quiet code']],
    gallery: [['img/photo-oxygen-alert.jpg', 'The alert that started her last shift'], ['img/photo-filters.jpg', 'Filters she swore she changed']],
    sees: { low: 'You are guessing. I can tell by the pattern. Stop guessing.', mid: 'You are getting there. The test first. Then the call. In that order.', high: 'You know how to look. I will not insult you with a lesson.' },
    code: { name: 'pumpCycles.js', src: 'const cycles = opts.cycles || DEFAULT;', slip: 'Zero is a real answer here and `||` treats it as “missing”. Zero cycles becomes ten. Use `??` when 0 means something.' } },
  hab: {
    bio: ['The station’s own system. Runs the doors, the coffee ration, and the log. Reports everything with the same calm voice, including fires.', 'Has been asked not to announce every slice of toast. Announces them quietly.'],
    facts: [['Posted', 'Everywhere, technically'], ['Uptime', '1,214 sols'], ['Soft spot', 'A clean task list'], ['Fear', 'The word “undefined”']],
    gallery: [['img/photo-gauge.jpg', 'A gauge he reads aloud'], ['img/photo-power.jpg', 'The power bus, his favourite']],
    sees: { low: 'Coffee ration reduced. This is not a punishment. It is arithmetic.', mid: 'All systems are talking to each other. This is the best day of my uptime.', high: 'I have unlocked the good coffee. I will deny this if asked.' },
    code: { name: 'nextTask.js', src: 'for (const task of tasks) {\n  if (task.done) continue;\n  return task;\n}', slip: 'When every task is done, the loop ends and the function returns nothing. The caller has to be ready for `undefined`, or the station announces it in a calm voice.' } },
  sana: {
    bio: ['Station medic. Keeps patient records on paper “as a backup” and has never once needed the backup.', 'Reads allergy lists the way other people read weather.'],
    facts: [['Posted', 'Medical bay'], ['Habit', 'Paper copies of everything'], ['Soft spot', 'Careful records'], ['Fear', 'A field marked null']],
    gallery: [['img/photo-cabinet.jpg', 'The medicine cabinet, locked, for good reason'], ['img/photo-canisters.jpg', 'Canisters she counts twice']],
    sees: { low: 'I am keeping paper copies of your approvals. For the file.', mid: 'Your records are tidy. I notice these things.', high: 'I trust your records. That sentence took me a year to say about anyone.' },
    code: { name: 'checkDrug.js', src: 'if (patient.allergies.includes(drug)) {\n  refuse();\n}', slip: 'If the intake form left allergies as null, this throws before it can refuse anything. Check the list exists first, or give it an empty one by default.' } },
  pim: {
    bio: ['A Martian, newly on file. Learning Earth one idiom at a time and finding most of them alarming.', 'Is excellent at queues, because nobody has explained the concept of cutting in.'],
    facts: [['Posted', 'Behind the kitchen wall, politely'], ['Learning', 'Brunch'], ['Soft spot', 'Fairness'], ['Fear', 'The door scanner']],
    gallery: [['img/photo-shower.jpg', 'Shower tokens, a baffling system'], ['img/photo-rations.jpg', 'Rations, sorted by logic']],
    sees: { low: 'I stay in the wall. It is safer. You are loud.', mid: 'I am learning your planet. You are one of the better parts.', high: 'I am telling my relatives about you. They do not believe me. It is going well.' },
    code: { name: 'bunkOrder.js', src: 'bunks.sort((a, b) => a.id > b.id);', slip: 'A sort comparator must return a number: negative, zero or positive. A true/false answer works by luck in some engines and scrambles the queue in others.' } },
  wick: {
    bio: ['Lives in the walls behind the kitchen. Officially does not exist. Unofficially knows who is out on the map before they do.', 'Communicates in lowercase and mild alarm. Says marcus would want to fix him.'],
    facts: [['Posted', 'Inside the wall'], ['Status', 'Does not exist'], ['Soft spot', 'Night vision'], ['Fear', 'Marcus with a screwdriver']],
    gallery: [['img/rooms/kitchen.jpg', 'The kitchen, from the wrong side'], ['img/rooms/quarters.jpg', 'Where the dust goes at night']],
    sees: { low: 'i am watching you from the wall. as a friend. a nervous one.', mid: 'you found me. most people walk right past. i appreciate it.', high: 'you are on the list of people i would come out for. the list is short. you are on it.' },
    code: { name: 'walls.js', src: 'delete walls[i];\n// i live here', slip: 'delete leaves a hole in the array: the length stays the same and the slot is empty. Loops that expect every slot to be full trip over it. Wick likes the hole.' } },
};
