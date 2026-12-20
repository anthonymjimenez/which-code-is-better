// Wick is the one person in a room you can actually talk to. He listens to what you type, works out what you are after (people, rooms, food,
// the cat, code, the map, himself), and answers from what is true right now: who is in the room, what they are doing, the shift, what you have
// found, what is missing from the fridge. He remembers what he has already said and what you told him, so he does not repeat himself.
// Pure: `wickReply(input, ctx, mem)` returns a line; `ctx` is built by the caller. No network, no model.

const pick = (mem, key, list) => { const n = mem.used[key] = (mem.used[key] || 0) + 1; return list[(n - 1) % list.length]; };
const list = names => (names.length < 2 ? names[0] || '' : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);
const where = ctx => (ctx.room === 'Habitat' ? 'quarters' : ctx.room.toLowerCase());
const has = (s, re) => re.test(s);

const WHO = { okafor: /okafor|commander|boss/, marcus: /marcus|welder|engineer/, jo: /\bjo\b|botanist|toast/, priya: /priya|reviewer/, sana: /sana|doctor|medic/, pim: /\bpim\b/, hab: /\bhab\b|computer|the ai/, biscuit: /biscuit|\bcat\b|kitty/ };
const GOSSIP = {
  okafor: ['okafor reads every review twice. the second time is for the commas. she has never told anyone that. i heard it through a wall.', 'okafor writes down that everything is fine. she has a whole notebook of it. it is the least fine notebook on the station.', 'okafor knows i exist. she brings the biscuit crumbs to the grille on thursdays and pretends she is dusting.'],
  marcus: ['marcus can weld anything and read nothing. he hid a snack in a toolbox and then forgot which one. it is his life story.', 'marcus talks to valves. the valves are winning.', 'do not tell marcus about me. he would want to fix me, and i am not broken, i am just shaped like this.'],
  jo: ['jo names the machines. scrub was hers. she says she is not allowed to, so she does it quietly, which is worse.', 'jo has a notebook with a page one she hides. i have read it. it is mostly about toast. it is lovely.', 'jo is the only one who waves at the vent. i wave back. we have never discussed it.'],
  priya: ['priya said sorry to doors. she meant it every time. the doors had started to be nice back.', 'priya kept a page called inputs that scared me. it got long. i think she was the bravest one here, which she would deny. i hope the ship is warm.', 'priya wrote please above her code. nobody ever told her it did not help. it helped.'],
  sana: ['sana washes her hands the way other people pray. i find it restful.', 'sana counts vials and gets a different number every time. i think the vials are teasing her.'],
  pim: ['pim has three feet and asks what every button is for. so far the buttons have lost.', 'pim keeps specimens in jars. one of them is marcus\u2019s wrapper. it is the best specimen.'],
  hab: ['hab counts the doors every ninety seconds. i count hab counting. we are both thorough.', 'hab says nominal like a little prayer. i think it is scared and does not know it can be.', 'hab promised to log me. then it logged that it had not seen me. i think that is a kindness.'],
  biscuit: ['biscuit is the only one who has seen me properly. she looked straight at the vent and blinked. slowly. that means yes.', 'biscuit sits on the most important thing in any room. it is a talent. i respect it.']
};
const ROOMTALK = {
  Kitchen: 'the kitchen is where the station keeps its feelings. there is a fridge, a toaster that is a different toaster now, and a stool with opinions.',
  Habitat: 'the quarters are small, warm, and full of people pretending they do not read each other\u2019s notebooks.',
  Water: 'the water plant hums in a key i would sing in if i could sing. marcus argues with the valves in here.',
  Power: 'the power plant has a hamster in a wheel and the lights flicker in time with him. nobody has put it together. i have, and i keep it to myself.',
  Airlocks: 'the airlocks are where okafor goes to think. she looks out of the porthole and counts.',
  Oxygen: 'the oxygen room smells like a green idea. jo names the algae.',
  Logistics: 'logistics is crates, and the number of crates is never the number on the sheet.',
  Fabrication: 'the fabricator prints small hats when nobody asks. the toaster has one. it suits it.',
  'Life support': 'life support is where hab spends the quiet hours, rolling quietly towards problems.',
  Pressure: 'pressure is loud, honest and slightly rude. i like it.',
  Medical: 'the medical bay is quieter than people say. sana would say the opposite, so ask her.',
  'Cold store': 'the cold store is where the vaccines live. sana\u2019s count is wrong. the shelf is fine.',
  Ship: 'the ship hums three notes and then shows you somewhere green. do not stare at it for long.'
};
const TIPS = ['read the name first, then the body. if the name is lying, the body is where it hides.', 'run the awkward input before the happy one. the happy one always works. that is why it is happy.', 'a comment that explains what a line does is a bad sign. a comment that explains why is a good one.', 'two things with the same name in one place is a trap. somebody will pick the wrong one at three in the morning.', 'when you are not sure which is better, ask which is easier to change next week.', 'a loop that quietly eats its error is the worst kind of loop. it smiles while it does it.'];
const JOKES = ['why did the vent go to therapy. too many things were going through it. (i am told this is funny. i do not have a reference.)', 'knock knock. (that is the whole joke. i do it to the walls.)', 'i asked the toaster how it was. it said nothing and made toast. best conversation of my week.'];
const NAMEQ = ['i am wick. i live in the walls behind the kitchen. officially i do not exist, which is a relief, there is a lot of paperwork.', 'wick. a little purple something. i came with the station. nobody ordered me.'];

export function wickMem() { return { used: {}, said: [], name: '', topics: new Set(), last: '' }; }

// What he says when you first walk up to him: something true about right now.
export function wickOpen(ctx, mem) {
  const here = ctx.others.map(o => o.name);
  const bits = [];
  if (ctx.storm) bits.push('there is a storm outside and everybody is pretending the walls are not shaking.');
  else if (ctx.taken.length) bits.push(`somebody took ${list(ctx.taken)} from the fridge. i saw. i will say nothing. loudly.`);
  else if (here.length) bits.push(`${list(here)} ${here.length > 1 ? 'are' : 'is'} in the ${where(ctx)} with us. ${ctx.others[0].name} is ${ctx.others[0].doing}.`);
  else bits.push(`it is just us in the ${where(ctx)}. i like it when it is just us.`);
  mem.said.push('open');
  return `hi${ctx.name ? ', ' + ctx.name.toLowerCase() : ''}. ${bits[0]} what do you want to know?`;
}

// With no typing, the conversation is a menu: a few things worth asking right now, never the same ones twice in a row until they run out.
export function wickChips(ctx, mem) {
  const away = ctx.crew.filter(c => c.who !== 'wick' && !ctx.others.some(o => o.who === c.who));
  const pool = [ctx.others.length && 'who is in here?', 'tell me about this room', ctx.room === 'Kitchen' || ctx.fridge.length < 6 ? 'what is in the fridge?' : '', 'any gossip?', 'give me a code tip', ctx.storm ? '' : 'what is out on the map?',
    away[0] && `where is ${away[0].name.toLowerCase()}?`, ctx.others[0] && `what is ${ctx.others[0].name.toLowerCase()} like?`, 'who are you?', 'how are you?', 'tell me a joke', away[1] && `where is ${away[1].name.toLowerCase()}?`].filter(Boolean);
  mem.asked = mem.asked || new Set();
  let fresh = pool.filter(q => !mem.asked.has(q)); if (fresh.length < 3) { mem.asked.clear(); fresh = pool; }
  return fresh.slice(0, 3);
}

export function wickReply(raw, ctx, mem) {
  const s = ` ${String(raw).toLowerCase().replace(/[^a-z0-9' ?]/g, ' ')} `.replace(/\s+/g, ' ');
  mem.last = raw.trim().toLowerCase(); (mem.asked = mem.asked || new Set()).add(mem.last);
  const topic = t => { mem.topics.add(t); return t; };
  const nameM = s.match(/\b(?:i am|i'm|im|my name is|call me) ([a-z]{2,14})\b/);
  if (nameM && !/\b(tired|fine|good|ok|okay|bored|stuck|lost|sad|happy|here|back|sure|new|ready|hungry)\b/.test(nameM[1])) { mem.name = nameM[1]; return `${nameM[1]}. i will remember that. i remember everything that is said near a vent, which is more than you would think.`; }
  // people: where / gossip
  for (const [who, re] of Object.entries(WHO)) {
    if (!has(s, re)) continue;
    topic('p:' + who);
    const person = ctx.crew.find(c => c.who === who);
    if (has(s, /where|find|seen|\bis\b.*(here|around)/) && !has(s, /gossip|tell me about|what is .* like/)) {
      if (ctx.others.some(o => o.who === who)) return `${person.name} is right here. ${has(s, /doing/) ? '' : `${person.name} is ${person.doing}. `}you can look.`.replace('  ', ' ');
      if (person) return `${person.name} is in the ${person.area}, ${person.doing}. i can hear it from here. mostly.`;
      return `i have not heard ${who} in a while. off shift, or not on the station yet. the walls do not tell me everything.`;
    }
    const g = GOSSIP[who] || [`i do not know ${who} well enough to be rude about them.`];
    return pick(mem, 'g:' + who, g) + (person && ctx.others.every(o => o.who !== who) ? ` (${person.name} is in the ${person.area} at the moment, if you want to say hello.)` : '');
  }
  if (has(s, /who.*(here|in here|around|with us)|anyone (in|here)|who is there/)) {
    topic('here');
    if (!ctx.others.length) return 'nobody but you and me. and the toaster, but the toaster does not count, it is a listener.';
    return `${ctx.others.map(o => `${o.name} is ${o.doing}`).join('. ')}. i would keep my voice down. i never do.`;
  }
  if (has(s, /gossip|rumou?r|secret|news|what.?s (new|up)|tell me something/)) {
    topic('gossip');
    const pool = ctx.crew.filter(c => c.who !== 'wick' && GOSSIP[c.who]);
    const c = pool.length ? pool[(mem.used.gossip = (mem.used.gossip || 0) + 1) % pool.length] : null;
    return c ? pick(mem, 'g:' + c.who, GOSSIP[c.who]) : 'it is quiet. suspiciously quiet. i am keeping an ear on the ceiling.';
  }
  if (has(s, /fridge|food|eat|hungry|snack|milk|butter|pickle|tomato|leftover|coffee|toast/)) {
    topic('fridge');
    const left = ctx.fridge;
    if (ctx.room !== 'Kitchen' && !left.length) return 'the fridge lives in the kitchen. go there and open it. i will watch from the grille.';
    if (left.length && left.length < 6) return `somebody has been in there. ${left.length} things left: ${list(left.slice(0, 4))}. take the leftovers if you dare. they say marcus on the lid in capitals. that is not a label, it is a warning.`;
    return pick(mem, 'fridge', ['there is milk, a jar of something green, one pickle that has waited a long time, and the last tomato. the tomato is a luxury up here. be sensible.', 'the butter has a queue. i am in it. i have been in it since before there was a queue.', 'the coffee is the same bad idea every day. okafor drinks it and says she did not make it. both of those are true.']);
  }
  if (has(s, /room|here\b|this place|where am i|what.?s in/)) {
    topic('room');
    const r = ROOMTALK[ctx.room];
    return (r || `the ${where(ctx)} is a good room. i know it from the inside of the walls.`) + (ctx.hidden ? ` there is still something in here you have not found. i will not say what. i will say look low.` : '');
  }
  if (has(s, /tip|advice|review|code|bug|better|help|learn|stuck|hint/)) {
    topic('tip');
    return pick(mem, 'tip', TIPS) + (mem.used.tip === 1 ? ' i got that from priya. she said it as if it was nothing. it was not nothing.' : '');
  }
  if (has(s, /map|rover|mars|outside|out there|dust|world|explore/)) {
    topic('map');
    if (ctx.storm) return 'nobody goes out in a storm. the rover stays in the bay and the dust does what it likes. wait it out.';
    if (ctx.outside.length) return `${list(ctx.outside)} ${ctx.outside.length > 1 ? 'are' : 'is'} out on the map right now. people say things outside they never say on the feed. take the rover and watch the charge.`;
    return 'nobody is out on the map right now. when someone wanders off, i will know first. take the rover when you do. watch the battery.';
  }
  if (has(s, /who are you|what are you|your name|wick|alien|purple/)) { topic('self'); return pick(mem, 'self', [...NAMEQ, 'i am the thing in the walls. i am also a bit of a mystery to myself. do not tell the others.']); }
  if (has(s, /where.*(live|sleep|come from)|walls|vent|grille/)) { topic('home'); return 'behind the kitchen, mostly. there is a vent with a good view of the stools. the warm pipe is mine. i do not pay rent, which is a kind of rent.'; }
  if (has(s, /how are you|how.?s it going|you ok|you okay|doing well/)) { topic('feel'); return pick(mem, 'feel', [`good, now. it is ${ctx.shift}, which is my kind of time. ${ctx.others.length ? 'there are people about.' : 'it is quiet.'}`, 'i am a little purple and a little worried. both are normal.', 'better than yesterday. yesterday somebody sat on the vent.']); }
  if (has(s, /joke|funny|laugh/)) { topic('joke'); return pick(mem, 'joke', JOKES); }
  if (has(s, /thank|thanks|cheers/)) return 'you are welcome. nobody says that to me. i keep a list.';
  if (has(s, /\bhi\b|hello|hey|yo\b/)) return pick(mem, 'hi', [`hi${mem.name ? ', ' + mem.name : ''}.`, 'hello again. you keep coming back. i like that.', 'hey. still here. i do not go anywhere. it is the walls.']);
  if (has(s, /bye|goodbye|see you|later|leave/)) return 'go on. i will be here, behind something.';
  if (has(s, /\b(yes|yeah|yep|sure)\b/)) return 'good. i like a yes. it makes the conversation lean forward.';
  if (has(s, /\b(no|nope|nah)\b/)) return 'fair. i will leave that one in the wall.';
  if (has(s, /why|how come/)) return pick(mem, 'why', ['i do not know. i have only ever been told, and what i was told was a noise.', 'because somebody left it that way, and then it became the way. that is most of how stations work.']);
  // nothing matched: say something true about the moment, echo a word of theirs, and hand the conversation back
  const word = (s.match(/\b[a-z]{5,}\b/g) || []).find(w => !/(about|there|their|would|could|think|really|something|please|these|those)/.test(w));
  const obs = ctx.others.length ? `${ctx.others[0].name} is ${ctx.others[0].doing}, by the way.` : `it is quiet in the ${where(ctx)}.`;
  return pick(mem, 'miss', [word ? `${word}. i have been thinking about ${word} in the walls. i do not have an answer. ${obs}` : `hm. ${obs}`, `i did not catch all of that. try the people, the rooms, the fridge, or the map. ${obs}`, word ? `i do not know much about ${word}. ask me about somebody here. they are better gossip.` : `you can ask me about anyone. i know who sits where.`]);
}
