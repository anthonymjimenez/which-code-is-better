// The simulation only saves decisions. Dialogue, acting and Perfect AI read the same
// memories. No chat service, random rolls or background accumulation of points.
const clamp = n => Math.max(0,Math.min(100,n));
const portraits = {
  you1:[9,-8,'Looks like a walking jar of mustard. I love mustard.','That yellow is the exact colour of a caution sticker. I’m already tense.'],
  you2:[-7,10,'Six months in that blue suit. Still counts croutons.','Those round glasses have the good screws. Finally, someone who plans ahead.'],
  you3:[-9,8,'A red shirt in my kitchen? I spent two years getting ketchup off the walls.','Red. I can find our intern in a dust storm. We’re off to a good start.'],
  you4:[7,-9,'A headset! I could call in an order from bed. I like this one.','Still wearing that headset in the ID photo. We’re going to have meetings about meetings.'],
};

export const priorities = {
  jo:'An empty place at breakfast means someone went to bed hungry. She counts plates, even on her day off.',
  marcus:'He signs the safety log. He wants his objection on record, even if you overrule him.',
  wick:'He wants one employee to remember who did the welcoming.',
  okafor:'He promised Earth the crew could run this station without Priya. He hates surprises in public.',
  sana:'She wants the night crew to have a life nobody else gets to read about.',
  hab:'It wants a human to read what it files. It has very few hobbies.',
  pim:'He wants his work to come back with a name on it. Preferably his.',
};
function impressions(s) {
  const [j,m,jo,marcus] = portraits[s.who];
  return {
    jo:[50+j,'marcus',jo,j>0?'Already saving you a seat. Your uniform did most of the work.':'Your uniform has reopened an old catering wound.'],
    marcus:[48+m,'jo',marcus,m>0?'He likes your eye for equipment. This conclusion is based on one photo.':'He has reviewed your photo and found a potential workplace hazard.'],
    okafor:[46,'sana','I asked for a replacement for Priya. Earth promoted the intern. I taught that kid how to laminate.','He misses Priya. You have inherited her desk and a very unfair comparison.'],
    wick:[64,'okafor','I practised saying “Good morning, Lead '+s.name+'” into a mug. Good acoustics. I hope we’re still friends.','He rehearsed your promotion. He’s hoping you’ll still eat lunch together.'],
    sana:[42,'jo','I like our intern. Put a lead badge on someone and suddenly “why tired” goes on a public calendar.','Your title got here before you did. She’s wary of it.'],
    hab:[52,'wick','Badge '+s.name+' fits on one line. I feel cautiously optimistic.','Excellent use of the available label width.'],
    pim:[45,'wick','Is the person who knocked allowed to sign things? I have some things.','He’s waiting for proof you’ll follow through.'],
  };
}

// A recollection belongs to its speaker. Each entry contains the DM, its recipient,
// the AI's interpretation and the change in trust, respect, strain and familiarity.
const dm = (to,line,read,trust,respect=0,strain=0,familiarity=1) => ({to,line,read,trust,respect,strain,familiarity});
const moments = {
  human:{wick:dm('sana','Asked if I was human. I got to do the “resource” bit!','You let him land a joke he’s been saving for months.',5,0,-1,2)},
  late:{wick:dm('sana','First words were “Am I late?” I may have found my people.','He took your panic as a shared interest in punctuality.',4,1,-1,2)},
  direct:{okafor:dm('wick','Straight to the problem. I was halfway through my welcome speech. A relief to us both.','He likes that you got down to business.',4,2)},
  joke:{okafor:dm('sana','Made a joke about the missing breakfast. I laughed. Don’t put that in the log.','You got past his prepared remarks.',6,0,-1,2)},
  foodFirst:{jo:dm('sana','First question was who hadn’t eaten. Our intern remembered what nights are like.','You started by asking who was still waiting.',4,1,-1),
    marcus:dm('jo','Can I finish a single sentence before the milk comes out?','His safety concern had to wait.',-2,0,1)},
  logFirst:{marcus:dm('jo','They asked to see the order. I usually get as far as “I can explain”.','You let him put the evidence on the table.',4,1,-1),
    jo:dm('sana','We’re reading receipts now. Eat the emergency crackers.','People are still waiting in her line.',-2,0,1)},
  vent:{wick:dm('jo','They asked about my room. Nobody asks about the vent unless it smells.','You were interested in his life outside HR.',7,1,-1,3)},
  audit:{hab:dm('wick','Someone has asked what “closed” means. Running the query again for pleasure.','You noticed a discrepancy it has been trying to flag.',9,3,0,2)},
  priya:{okafor:dm('sana','I told the new lead about the stamp. Please don’t tell Priya I still use it.','He’s admitting how hard it is to replace Priya.',8,1,-1,2)},
  listenJo:{jo:dm('sana','I told them about the heel. They waited until I finished. Even with Marcus tapping his watch.','She trusted you with a small secret about night shift.',9,1,-2,3)},
  screw:{jo:dm('sana','The boss left a thank-you note in the butter tin. This is how we run a kitchen now.','You took her mystery customer seriously.',4,0,-1,2)},
  returnNote:{pim:dm('jo','I liked the note. I have fixed the table. Same again tomorrow please.','You turned a meal into a standing invitation.',6,1,-2,2),
    jo:dm('sana','The table stopped wobbling. I’ve got a regular.','You gave her a face to put to the missing breakfast.',5,1,-1)},
  listenMarcus:{marcus:dm('jo','They asked about my signature before asking for it. I had to sit down.','You asked who took the blame last time. He’ll speak more freely.',10,2,-2,3)},
  quote:{marcus:dm('jo','How did they know what I wrote to you? I’m going back to paper.','You quoted his private message. He’s choosing his words very carefully now.',-16,-2,3,2),
    jo:dm('sana','Marcus thinks I showed the boss his DM. I didn’t.','You put a friendship under strain.',-7,-1,2)},
  apology:{marcus:dm('jo','It was the phone. I owe you an apology. The boss just gave me one.','You owned up. He’s talking to Jo again, a little less to you.',9,3,-2,2),
    jo:dm('sana','He sent me an apology in writing. On a napkin.','You cleared her name.',6,1,-1)},
  bridge:{marcus:dm('jo','Your count, my initials. That works. Breakfast truce?','You found a way for both of them to sign off.',7,3,-2),
    jo:dm('marcus','Truce. I kept the end piece for you too.','She noticed you used what both of them told you.',7,3,-2)},
  order:{marcus:dm('jo','“My badge, my call.” Fine. I can be very quiet.','You shut him down in front of Jo. Expect a very short briefing.',-12,-2,3),
    okafor:dm('wick','At least someone’s willing to make a call in that kitchen.','He respects a quick decision. He didn’t hear the room go quiet.',3,2)},
  manual:{jo:dm('sana','Bowls out. The line’s moving. I like the new boss.','You put her crew first.',8,2,-2),
    marcus:dm('jo','Cereal buys time. I still need a name on that eighth tag.','His safety question is still open.',-3,0,1)},
  trace:{marcus:dm('jo','They gave me time to run the trace. I’ll make it quick.','You backed his judgment despite the queue.',9,2,-2),
    jo:dm('sana','They’re making us wait. I’ve got six people buttering absolutely nothing.','You kept the line waiting. She’s taking the heat.',-9,1,3)},
  savePlate:{sana:dm('jo','Half for me, half for whoever’s up at three. I like the way our intern thinks.','You treated a stranger like crew.',7,2,-1),
    jo:dm('sana','I was about to throw the spare spoon back in the drawer. Glad I didn’t.','She’s keeping an eye out for the eighth customer.',3,1)},
  serveAll:{sana:dm('jo','I got a whole bowl. I’m so tired I could cry into it.','You noticed how long she’d waited.',9,1,-2),
    jo:dm('sana','I hope the night visitor wasn’t counting on us.','She still worries about the one person missing.',-3,1,1)},
  back:{marcus:dm('jo','Two names on this one. Mine and the boss’s. I checked twice.','You put your name where the risk was.',7,3,-2)},
  solo:{marcus:dm('jo','Solo sign-off. Saves time if you don’t count the part where I lie awake thinking about it.','He’ll move faster. He won’t forget whose name went on it.',-5,1,2)},
  knock:{okafor:dm('wick','They knocked. Something knocked back. I’m going to need another form.','You found something six inventory checks missed.',4,2)},
  pencil:{pim:dm('wick','They brought up my pencil. They said I could keep it. I’m using it to write this down first.','You made his first possession official.',10,1,-2,3)},
  invite:{pim:dm('wick','They said paid. Do I get paid for the bit where I stand very still for the picture?','Offering him a wage made a bigger impression than the badge.',9,2,-1),
    wick:dm('okafor','Two first days in one day. I may have to sit in the supply cupboard for a minute.','You gave him a second welcome to organise.',5,2)},
  mentor:{pim:dm('wick','The boss came with me. I’m showing them the spring trick.','He’s proud that you let him teach you something.',11,2,-2,3)},
  delegate:{marcus:dm('jo','I’ve got an apprentice. He brought a pencil shorter than my thumbnail.','You trusted him with a person as well as a machine.',7,3,-1,2),
    pim:dm('wick','Marcus made me a little tray for screws. Exactly the right size.','He’s found a teacher he can sit next to.',6,2,-2,2)},
  sign:{pim:dm('wick','IT CAME BACK. Signed. Sorry about the big letters.','You returned his first report. He kept the envelope.',9,3,-2,2),
    marcus:dm('jo','Seven food, one tool. Signed and dated. I can sleep.','You followed through on the missing tag.',5,2,-2)},
  mug:{jo:dm('marcus','Your mug’s back. The boss did it. You can stop drinking out of the gravy boat.','You took the trouble to return something small.',5,1,-1,2),
    marcus:dm('jo','My mug! I was about to ask for the gravy boat permanently.','You remembered one small thing that belonged to him.',6,0,-1,2)},
  privacy:{sana:dm('jo','They didn’t even ask who needed the room. Just where.','You made room without prying.',9,1,-2,2)},
  move:{okafor:dm('wick','Briefing at the desks. If I stand on a chair will it look intentional?','He’ll improvise. It’s his least favourite thing.',-4,0,2)},
  shared:{jo:dm('sana','Marcus came back to help. I didn’t even have to ask.','She’s got her partner back.',4,1,-2),
    marcus:dm('jo','Same time tomorrow? Bring your paddle.','He’s making plans with Jo again.',4,1,-2)},
  stayJo:{jo:dm('sana','Boss is on spoon duty. I may cry.','You shared the work your decision created.',6,2,-2)},
  stayMarcus:{marcus:dm('jo','Fan test. Take three. Does the new lead know how long this takes?','The repeat test cost him the last of his break.',-6,-1,2)},
  finish:{sana:dm('jo','The board just says “Reserved”. I checked twice. Tell the new one thank you.','You kept a confidence. She’s prepared to return the favour.',10,3,-2,2)},
  floor:{pim:dm('wick','They put my name on the agenda. I thought it was the menu.','You gave him the floor in front of the crew.',6,2,1,2)},
  shield:{sana:dm('wick','They kept the name off the report. Good. It’s hard enough being new.','You protected a source in public.',6,2,-1)},
  publish:{okafor:dm('sana','There goes my perfect record. At least I won’t have to explain it tomorrow.','He respects the correction. He wishes he’d had warning.',-6,4,2),
    hab:dm('wick','My open queue now contains work. I have never been happier.','You made its records useful again.',12,4,-2),
    pim:dm('wick','My old reports all turned orange. Orange means someone has to read them.','You gave six months of his work a second chance.',9,3,-2)},
  review:{okafor:dm('sana','We have until lunch to read these together. I can do lunch.','You gave him time to fix the record himself.',9,2,-2),
    hab:dm('wick','I have scheduled a reminder. And a reminder for that reminder.','It’s concerned you’ll let the record stand.',-6,0,2),
    pim:dm('wick','They say they’ll read all of them by lunch. Should I wait by the door?','He’s heard promises before.',-4,0,1)},
  goggles:{wick:dm('okafor','Found my goggles. On a related note I have cancelled the search for my forehead.','You spared HR another eyewear incident.',5,1,-1)},
};
const exclusive = [['human','late'],['direct','joke'],['foodFirst','logFirst'],['listenMarcus','quote'],['bridge','order'],['manual','trace'],['savePlate','serveAll','back','solo'],['mentor','delegate'],['move','stayJo','stayMarcus','shared'],['floor','shield'],['publish','review']];
export const remembers = (s,id) => s.memories?.includes(id) === true;
export function remember(s,id) {
  if (!Object.hasOwn(moments,id) || remembers(s,id) ||
      exclusive.some(group => group.includes(id) && group.some(key => remembers(s,key)))) return s;
  return {...s,memories:[...(s.memories || []),id]};
}
export function validMemories(s) {
  const a = s.memories ?? [];
  return Array.isArray(a) && a.every(k => typeof k === 'string' && Object.hasOwn(moments,k)) &&
    new Set(a).size === a.length && exclusive.every(g => g.filter(id => a.includes(id)).length <= 1);
}
// Recover things we can infer from saves made before the crew remembered.
export function recall(s) {
  if (s.memories) return s;
  const facts = [s.cover,s.partner,s.mug === 'returned' && 'mug', ['toast','quiet','listen','plan','prepare','check','clear'].includes(s.step) && 'sign',
    s.space === 'move' ? 'move' : s.space && (s.cover === 'manual' ? 'stayJo' : 'stayMarcus'),
    s.step === 'clear' && 'finish',s.lost === 'returned' && 'goggles'];
  return facts.reduce(remember,{...s,memories:[]});
}
export function person(s,who) {
  const [base,to,line,read] = impressions(s)[who];
  const messages = [{to,line,read,trust:0,id:'first',who}];
  let trust=base, respect=0, strain=['jo','marcus','sana'].includes(who)?2:0, familiarity=0;
  for (const id of s.memories || []) {
    const d = moments[id][who];
    if (!d) continue;
    trust=clamp(trust+d.trust); respect+=d.respect; strain=Math.max(0,strain+d.strain); familiarity+=d.familiarity;
    messages.unshift({...d,who,id});
  }
  const wary = trust < 44 || strain >= 5;
  return {who,base,trust,respect,strain,familiarity,wary,messages,priority:priorities[who],
    stance:wary ? 'Guarded' : trust>=70 ? 'In your corner' : trust>=56 ? 'Warming up' : 'Taking stock',
    mood:wary ? 'worried' : strain>=3 ? 'tired' : trust>=56 ? 'happy' : 'thinking'};
}
export function ties(s) {
  const has = id => remembers(s,id);
  const close = has('bridge') || has('apology');
  return [
    ['jo','marcus',has('quote') && !has('apology') ? 'Barely speaking. He thinks Jo shared his message.' :
      close ? 'Back on speaking terms. Jo saved him the end piece.' : 'Table tennis partners. Not currently agreeing about breakfast.'],
    ['okafor','sana',has('finish') ? 'Sana has the room. He’s keeping the crew out.' : 'She knows when he’s bluffing. He asks her to check on everyone else.'],
    ['wick','hab',has('audit') ? 'HAB has finally found Wick a second reader.' : 'Wick says goodnight to the station. It waits up.'],
    ...(has('returnNote') ? [['pim','jo','She sets out the heel for him. He fixes the furniture.']] : []),
    ...(has('invite') ? [[has('delegate')?'marcus':'wick','pim',has('delegate')?'Sharing a workbench. Marcus made space.':'Wick is saving every outtake from the badge camera.']] : []),
  ];
}
export function crewRead(s,ids) {
  const people=ids.map(who => person(s,who));
  const mean = key => Math.round(people.reduce((n,p) => n+p[key],0)/people.length);
  const sequence = ['first',...(s.memories || [])];
  const messages = people.flatMap(p=>p.messages).sort((a,b)=>sequence.indexOf(b.id)-sequence.indexOf(a.id));
  return {people,trust:mean('trust'),base:mean('base'),messages,ties:ties(s)};
}
export const readyToSpeak = s => person(s,'pim').familiarity >= 6;
export function candid(s) {
  const m = person(s,'marcus');
  return !m.wary && (m.trust>=55 || m.respect>=4) && !remembers(s,'order') &&
    (!remembers(s,'quote') || remembers(s,'apology'));
}
