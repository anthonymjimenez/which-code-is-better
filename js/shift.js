import { remember, remembers, validMemories } from './relationships.js';
// One source of truth for the doors, staff rota, work surfaces and room interactions.
// A step ends with an action in the room. Reading the phone never finishes a job.
import { PLAN } from './codebase-data.js';
import { AVATARS } from './avatar.js';

export const briefingTime = '06:28';
export const rooms = {
  office:'Codebase', meeting:'Meeting room', lounge:'Break room', kitchen:'Kitchen',
  quarters:'Crew quarters', medical:'Medical', 'cold-store':'Cold store', water:'Water',
  power:'Power', fabrication:'Workshop', 'life-support':'Life support', pressure:'Pressure',
  oxygen:'Oxygen', 'rover-bay':'Rover bay', airlock:'Airlock', ship:'Ship',
};
export const crew = {
  okafor:['Okafor','Commander'], jo:['Jo','Kitchen & supplies'], marcus:['Marcus','Engineering'],
  wick:['Wick','Human resources'], sana:['Sana','Medical'], hab:['HAB','Station systems'],
  pim:['Pim','Maintenance'],
};

// The badge updates when a person vouches for you. Only the first newly available
// destination is highlighted. Neighbour walking and direct travel use the same gate.
export const passes = [
  ['New arrival', ['office'], 'Meet Okafor in Codebase.'],
  ['Day crew', ['kitchen','lounge','meeting'], 'Join Okafor for breakfast.'],
  ['Locker inspection', ['quarters'], 'Get clearance for the locker count in the kitchen.'],
  ['Shift lead', ['medical','cold-store','water','fabrication'], 'Sign off the morning inventory.'],
  ['Station operations', ['power','pressure','oxygen','life-support'], 'Finish your first crew briefing.'],
  ['Flight deck', ['rover-bay','airlock','ship'], 'Return the flight crew’s lost property.'],
];
const level = Object.fromEntries(passes.flatMap(([,list],n) => list.map(id => [id,n])));
export const allowed = (s, room) => Object.hasOwn(PLAN, room) && level[room] <= access(s);
export const locked = room => passes[level[room]][2];

const jobs = {
  brief:     ['office','okafor','Meet Okafor','okafor','Just us. The others are already at breakfast.'],
  recruit:   ['office','okafor','Go with Okafor','okafor','Time to introduce you. Let’s go to breakfast.'],
  gather:    ['kitchen','okafor','Join the breakfast crowd','okafor','Come stand by me. They still think you’re on coffee duty.'],
  huddle:    ['kitchen','jo','Hear Jo or Marcus out','wick','Tap either of them in the kitchen. Your phone just got manager access.'],
  breakfast: ['kitchen','toaster','Free the slip with Wick','wick','I’ve got the paper. Lift the lever. If you want a second opinion, now’s the time.'],
  safety:    ['kitchen','wick','Settle the breakfast dispute','jo','The lever works. Now we need to agree on what to do about the extra order.'],
  decide:    ['kitchen','jo','Decide how to cover breakfast','jo','We can serve cereal now, or wait for Marcus to trace the fault. Your call.'],
  handoff:   ['lounge','partner','Check in','partner',''],
  count:     ['quarters','locker','Inspect Priya’s locker','okafor','The ration tags hang inside Priya’s locker. We issued seven. The reader says eight.'],
  knock:     ['quarters','locker','Knock on the back panel','okafor','Something on the other end just pulled back. Try knocking.'],
  meet:      ['quarters','pim','Talk to the stranger','okafor','I’ll give you two a minute. Find out who’s been doing our night inspections.'],
  offer:     ['quarters','okafor','Speak to Okafor about Pim','okafor','That latch has been broken for months. I have an idea.'],
  invite:    ['quarters','pim','Offer Pim a paid shift','wick','Ask first. I once hired a coat on a hook. Excellent attendance.'],
  photo:     ['office','mine','Take Pim’s badge photo','wick','Your desk in Codebase has a camera. Please get all of Pim in the picture.'],
  hire:      ['office','mine','Assign Pim a partner','wick','Pick someone for Pim’s first round. Your badge authorises the shift.'],
  round:     ['quarters','trunk','Check the ration trunk','pim','One latch clicks twice. I’ll show you how to tell.'],
  report:    ['office','mine','Sign the count at your desk','pim','Seven food lockers. One tool locker. I left a space for you to sign.'],
  toast:     ['kitchen','pim','Join Pim for breakfast','jo','The light’s green. I’ve saved the first plate for Pim. Come sit with us.'],
  quiet:     ['medical','sana','Check in with Sana','sana','Do you have a minute? It’s about the night crew. Please come alone.'],
  listen:    ['lounge','partner','Hear the other side','partner','We’ve got the break room booked. Come see what we’re up against.'],
  plan:      ['meeting','board','Reserve a quiet room','sana','The meeting room board has both bookings. I need somewhere quiet before handover.'],
  prepare:   ['lounge','table','Set up the room','partner','I can get the others out. Can you handle the room?'],
  check:     ['meeting','sana','Check on Sana','sana','Come by when you’re ready. Knock softly.'],
  circle:    ['meeting','okafor','Join the crew briefing','okafor','Everyone’s here. We have one item on the agenda. Apparently it has 183 attachments.'],
  minutes:   ['meeting','okafor','Decide what goes on record','okafor','You have the floor. What are we sending to Earth?'],
  clear:     [null,null,'Morning handover complete','okafor','The station’s yours to explore. Wick keeps track of lost property.'],
};
const route = {
  brief:{accept:'recruit'}, recruit:{bring:'gather'}, gather:{introduce:'huddle'}, huddle:{checkIn:'breakfast'}, breakfast:{release:'safety'}, safety:{hear:'decide'},
  decide:{manual:'handoff',trace:'handoff'}, handoff:{savePlate:'count',serveAll:'count',back:'count',solo:'count'}, count:{pull:'knock'}, knock:{knock:'meet'},
  meet:{listen:'offer'}, offer:{trial:'invite'}, invite:{invite:'photo'}, photo:{snap:'hire'},
  hire:{mentor:'round',delegate:'report'}, round:{repair:'report'}, report:{sign:'toast'},
  toast:{serve:'quiet'}, quiet:{ask:'listen'}, listen:{book:'plan'},
  plan:{move:'check',stay:'prepare'}, prepare:{ready:'check'}, check:{finish:'circle'},
  circle:{floor:'minutes',shield:'minutes'}, minutes:{publish:'clear',review:'clear'}, clear:{},
};
const order = Object.keys(jobs);
export const reached = (s, step) => order.indexOf(s.step) >= order.indexOf(step);
export const access = s => s.step === 'clear' ? (s.lost === 'returned' ? 5 : 4)
  : reached(s,'toast') ? 3 : reached(s,'handoff') ? 2 : reached(s,'gather') ? 1 : 0;
export const colleague = s => s.cover === 'manual' ? 'jo' : 'marcus';
export const hired = s => reached(s,'round');
export function task(s) {
  let [room,target,title,from,message] = jobs[s.step];
  const other = colleague(s);
  if (from === 'partner') from = other;
  if (target === 'partner') { target = other; title = 'Meet ' + crew[other][0] + ' in the break room'; }
  if (s.step==='handoff') {
    const serving = other==='jo';
    room = serving ? 'lounge':'quarters';
    title = serving ? 'Check the last bowl with Jo' : 'Check the trace with Marcus';
    message = serving ? 'We’re one bowl short in the break room. Come see who’s waiting.' :
      'The trace stops at Priya’s locker. I could use your signature in quarters.';
  }
  if (s.step === 'report' && s.partner === 'mentor') {
    room = 'quarters'; target = 'pim'; title = 'Sign Pim’s count';
    message = 'One click. Both sides. Can you sign right here?';
  }
  // Older saves can still be halfway through a delegated round or a room move.
  if (s.step === 'prepare' && s.space === 'move') {
    room = 'meeting'; target = 'puck'; title = 'Silence the meeting room';
    message = 'We’ll brief the crew in Codebase. Mute the conference speaker before Sana arrives.';
  }
  if (atBriefing(s) && s.space === 'move') room='office';
  if (s.step === 'listen' && remembers(s,'bridge')) {
    title = 'Catch up with Jo and Marcus';
    message = 'We’re in the break room. We’ve worked something out.';
  }
  if (s.step === 'check' && s.space === 'stay') room = 'lounge';
  if (s.step === 'round' && s.partner === 'delegate') message = 'Marcus showed me how to log a fault. Will you check my first repair at the trunk?';
  if (s.step === 'clear' && s.lost !== 'returned') {
    room = s.lost === 'found' ? 'office' : 'fabrication';
    target = s.lost === 'found' ? 'wick' : 'goggles';
    title = s.lost === 'found' ? 'Return the goggles to Wick' : 'Find the pilot’s goggles';
    from = 'wick'; message = s.lost === 'found' ? 'That’s them. Bring them back to my desk for your flight pass.' : 'Our pilot left her goggles in the workshop. Return them to me and I’ll put you on the flight deck list.';
  }
  const optional = s.step==='clear' && !s.lost;
  const goal = s.step === 'handoff' ? 'Follow up with '+crew[other][0] : s.step === 'brief' ? 'Meet Okafor in Codebase' : !reached(s,'count') ? 'Get the night crew fed' :
    !reached(s,'offer') ? 'Find the eighth customer' : !reached(s,'toast') ? 'Give Pim a first day' :
    !reached(s,'quiet') ? 'Feed the eighth customer' : !reached(s,'circle') ? 'Give Sana ten minutes of quiet' :
    atBriefing(s) ? 'Lead your first briefing' : title;
  return {room,target,title,from,message,goal,optional};
}
export const inQueue = s => ['gather','huddle','breakfast','safety','decide'].includes(s.step);
export const atBriefing = s => ['circle','minutes'].includes(s.step);
export function roster(s) {
  const on = {okafor:['office','Morning briefing'], wick:['office','Issuing badges'], hab:['office','Monitoring the station'],
    jo:['kitchen','Breakfast service'], marcus:['kitchen','Checking the ration reader'], sana:['medical','Night handover']};
  if (!reached(s,'handoff')) {
    for (const id of ['wick','hab','sana']) on[id]=['kitchen','In the breakfast queue'];
    on.okafor = [inQueue(s) ? 'kitchen':'office','Waiting for you'];
  }
  if (s.step === 'breakfast') on.wick = [s.room,'Accompanying you'];
  if (['safety','decide'].includes(s.step)) on.wick = ['kitchen','Checking the receipt'];
  if (reached(s,'count') && !reached(s,'photo')) on.okafor = ['quarters','Locker inspection'];
  if (s.step==='handoff') {
    on.okafor=['quarters','Checking the lockers'];
    on.sana=[s.cover==='manual'?'lounge':'kitchen','Last in line'];
    on.wick=['kitchen','Standing by the toaster'];
  }
  if (reached(s,'handoff') && !reached(s,'toast')) {
    if (s.cover === 'manual') { on.jo = ['lounge','Serving cereal']; on.marcus = ['life-support','Changing filters']; }
    else { on.marcus = ['quarters','Tracing the reader']; on.jo = ['kitchen','Holding breakfast']; }
  }
  if (reached(s,'meet')) on.pim = reached(s,'photo') && !hired(s) ? ['office','First day photo'] :
    ['quarters',hired(s) ? 'Inspecting latches' : 'Waiting by the lockers'];
  if (reached(s,'photo') && !reached(s,'toast')) on.marcus = ['life-support','Changing filters'];
  if (s.step === 'round' && s.partner === 'delegate') on.marcus = ['quarters','Training Pim'];
  if (s.step === 'report') {
    on.pim = ['quarters','Waiting for a signature'];
    if (s.partner === 'delegate') on.marcus = ['quarters','Filing the repair with Pim'];
  }
  if (reached(s,'toast')) { on.marcus = ['office','Maintenance log']; on.pim = ['kitchen','First breakfast']; }
  if (s.step==='toast') on.sana=['kitchen','Looking for you'];
  if (reached(s,'quiet')) {
    on.pim = ['quarters','Morning inspections'];
    on[colleague(s)] = ['lounge',s.cover === 'manual' ? 'Clearing breakfast' : 'Testing a noisy fan'];
  }
  if (remembers(s,'bridge') && ['quiet','listen','plan','prepare'].includes(s.step)) {
    on.jo=['lounge','Clearing the table together'];
    on.marcus=['lounge','Helping Jo'];
  }
  if (reached(s,'prepare')) on.okafor = [s.space === 'move' ? 'office' : 'meeting','Crew briefing'];
  if (reached(s,'check')) {
    on.sana = [s.space === 'move' ? 'meeting' : 'lounge','Night crew debrief'];
    on[colleague(s)] = [s.space === 'move' ? 'lounge' : 'meeting',s.space === 'move' ? 'Finishing up' : 'Crew briefing'];
  }
  if (atBriefing(s)) {
    for (const id of Object.keys(on)) on[id] = [s.space === 'move' ? 'office':'meeting','Crew briefing'];
    if (s.step === 'minutes' && remembers(s,'shield')) on.pim = ['quarters','Keeping the name off the record'];
  }
  if (s.step === 'clear') {
    on.marcus = ['power','Back on maintenance']; on.jo = ['kitchen','Lunch prep'];
    on.sana = ['medical','Off the night shift']; on.okafor = ['office','Day watch'];
  }
  return on;
}

export const newShift = ({name,who,greeting}) => remember({name,who,step:'brief',room:'office',lost:null,memories:[]},['human','late'].includes(greeting) ? greeting : null);
export function validShift(s) {
  return AVATARS.includes(s?.who) && typeof s.name === 'string' && !!s.name.trim() &&
    Object.hasOwn(jobs,s.step) && allowed(s,s.room) && validMemories(s) &&
    (s.step !== 'minutes' || remembers(s,'floor') || remembers(s,'shield')) &&
    (!reached(s,'handoff') || ['manual','trace'].includes(s.cover)) &&
    (!hired(s) || ['mentor','delegate'].includes(s.partner)) &&
    (!reached(s,'prepare') || ['move','stay'].includes(s.space));
}
export function advance(s, action) {
  const job = task(s);
  if (s.room !== job.room) return s;
  if (s.step === 'clear') {
    if (action === 'collect' && !s.lost) return {...s,lost:'found'};
    if (action === 'return' && s.lost === 'found') return remember({...s,lost:'returned'},'goggles');
    return s;
  }
  if (s.step==='huddle' && !['listenJo','listenMarcus','quote'].some(k=>remembers(s,k))) return s;
  if (s.step==='handoff' && (s.cover==='manual') !== ['savePlate','serveAll'].includes(action)) return s;
  if (action==='solo' && remembers(s,'bridge')) return s;
  if (!Object.hasOwn(route[s.step],action)) return s;
  const choice = {decide:'cover',hire:'partner',plan:'space'}[s.step];
  const memory = action === 'stay' ? (s.cover === 'manual' ? 'stayJo':'stayMarcus') : action;
  // Partners who volunteered to clear up free the room while you book it.
  const shared = action==='stay' && remembers(s,'bridge');
  const effect = shared ? 'shared' : action==='serve' && remembers(s,'screw') ? 'returnNote' : memory;
  return remember({...s,cursors:{},step:shared ? 'check' : route[s.step][action],...(choice ? {[choice]:action} : {})},effect);
}
export function travel(s,room) {
  return allowed(s,room) ? {...s,room} : s;
}
export function logbook(s) {
  return [
    reached(s,'safety') && 'Wick freed the lever. One order came from an unlisted locker.',
    s.mug === 'returned' && 'Returned Marcus’s mug to the break room. Jo saved you a coffee.',
    remembers(s,'savePlate') && 'Sana split breakfast with the unknown night worker.',
    remembers(s,'serveAll') && 'The night crew got the last bowl. You owe locker eight a plate.',
    remembers(s,'back') && 'You signed the trace with Marcus.',
    remembers(s,'solo') && 'Marcus filed the trace under Engineering.',
    s.cover && (s.cover === 'manual' ? 'Jo served cereal in the break room. Marcus kept his filter round.' : 'Marcus traced the reader. Filter work ran late and breakfast waited.'),
    hired(s) && ('Pim · Paid trial shift with ' + (s.partner === 'mentor' ? s.name : 'Marcus') + '.'),
    reached(s,'toast') && 'Seven food lockers, one tool locker. Last night’s report opened and closed at 03:08.',
    reached(s,'quiet') && 'Pim joined the crew for breakfast.',
    remembers(s,'shared') && 'Jo and Marcus cleared the room together.',
    s.space && (s.space === 'move' ? 'Briefing moved to Codebase. Meeting room reserved for Sana.' : 'Briefing kept in place. Break room reserved for Sana.'),
    reached(s,'circle') && 'Night handover completed in private.',
    remembers(s,'publish') && 'Briefing · 183 night reports reopened. Earth notified.',
    remembers(s,'review') && 'Briefing · Private review with Okafor before lunch.',
    s.lost === 'returned' && 'Flight goggles returned. Flight deck access granted.',
  ].filter(Boolean);
}

// Optional favours live beside, and never advance or gate, the current assignment.
export function favour(s,action) {
  if (action === 'pickUpMug' && s.room === 'kitchen' && !s.mug) return {...s,mug:'carrying'};
  if (action === 'shelveMug' && s.room === 'lounge' && s.mug === 'carrying') return remember({...s,mug:'returned'},'mug');
  return s;
}
