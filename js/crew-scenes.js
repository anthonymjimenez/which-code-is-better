// Short, interruptible exchanges. A cue name, rather than a line number or a
// callback, is the save point. Private asides and overheard lines share the cast.
import { person, remembers, candid, readyToSpeak } from './relationships.js';
import { reached, atBriefing } from './shift.js';
import { chatter } from './shift-room.js';

export const sideScenes={initials:'marcus',apologise:'marcus',heel:'jo',vent:'wick',audit:'hab',priya:'okafor',pencil:'pim',privacy:'sana',tin:'jo'};
export function aside(s,who) {
  const has = id => remembers(s,id);
  if (s.step === 'clear') {
    if (who==='marcus' && has('quote') && !has('apology')) return 'apologise';
    return 'after_'+who;
  }
  if (atBriefing(s)) return 'waiting_'+who;
  if (who==='wick' && !has('vent')) return 'vent';
  if (who==='hab' && !has('audit')) return 'audit';
  if (who==='okafor' && !has('priya')) return 'priya';
  if (who==='pim' && !has('pencil') && reached(s,'offer')) return 'pencil';
  if (who==='marcus' && has('quote') && !has('apology')) return 'apologise';
  if (!s.cover && who==='jo' && !has('listenJo')) return 'heel';
  if (!s.cover && who==='marcus' && !has('listenMarcus') && !has('quote')) return 'initials';
  if (who==='sana' && !has('privacy')) return 'privacy';
  return 'idle_'+who;
}

export function cue(s,key) {
  const has = id => remembers(s,id);
  const turn = (who,line,options=[],mood,react) => ({who,line,options,mood:mood || person(s,who).mood,react});
  // An option is [words, next cue, memory, optional story action].
  const more = (label,next) => [[label,next]];
  const end = (label,action) => [[label,null,null,action]];
  const backToWork=s.step==='huddle' ? end('I’ll get that order slip.','checkIn') :
    s.step==='safety' ? more('Back to breakfast','options') : [];
  const breakfast = s.cover === 'manual';
  const m = person(s,'marcus');
  const resent = has('quote') && !has('apology');
  const shy = !readyToSpeak(s);
  switch (key) {
    case 'welcome': return turn('okafor','Two sugars, no m— Oh. He gave you the badge. Sorry, '+s.name+'. Force of habit.',
      [['What do you need?','recordBook','direct'],['I’ll put it on your desk, boss.','recordBook','joke']],'surprised');
    case 'recordBook': return turn('okafor',(has('joke')?'Walked into that. ':'')+'See the zero on that board? I’m due to tell Earth we’ve had 183 nights without an incident.',
      end('But I filed one last Tuesday.','accept'),'thinking');
    case 'recruit': return turn('okafor','You did? Bring it up at briefing. Hold on, that’s the kitchen calling. Again.',
      more('Answer the call','dispatch'),'worried');
    case 'dispatch': return turn('sana','Commander? Jo wants the bolt cutters. Marcus locked the bread. Could you bring whoever’s in charge now?', [
      ['Find the crew',null,null,'bring'], ...(!has('priya')?[['What would Priya do?','stampBefore','priya']]:[])],'worried');
    case 'stampBefore': return turn('okafor','Read every report. She had a stamp. “Seen by a human.” You could hear it through the wall. Silly thing. I still keep it in my pocket.',end('Find the crew','bring'),'sad');
    case 'argument': return turn('jo','Twelve hours on nights, Marcus. And you locked the bread.',[
      ['Jo, who’s still waiting?', 'hungry','foodFirst'],
      ['Marcus, show me the order.', 'objection','logFirst']],'angry',{marcus:'angry',sana:'tired',wick:'worried'});
    case 'hungry': return turn('jo','All of night shift. Sana’s fallen asleep twice. And we’ve got an extra order at 03:08. Every night.',
      more('What can I do?', 'coffee'),'worried',{sana:'tired',marcus:'angry'});
    case 'objection': return turn('marcus','03:08. Every night. An extra order with nobody’s name on it. Now the slip’s jammed. I won’t sign for it.',
      more('Get their attention','coffee'),'angry',{jo:'angry',sana:'tired'});
    case 'coffee': return turn('jo',s.name+'! Six coffees, please. And one for the intern. That’s you.',
      more('About that…','title'),'happy',{okafor:'worried',marcus:'thinking'});
    case 'title': return turn('okafor','That’s your new Acting Operations Lead. Same '+s.name+'. Different badge. Breakfast is your call.',
      end('Check the buzz in my pocket','introduce'),'happy',{jo:'surprised',marcus:'surprised',wick:'happy'});
    case 'vent': return turn('wick','You can hear the whole station from inside the vents.',[
      ['Is it nice up there?','homeAside','vent'],['I’ll let you get back to it.']]);
    case 'homeAside': return turn('wick','Jo left me a doormat. A little tea bag. It says “Sleepy Time”.',[],'happy');
    case 'audit': return turn('hab','All incidents resolved. Average resolution time, zero seconds.',[
      ['How do you close one that fast?','bin','audit'],['Very efficient.']],'happy');
    case 'bin': return turn('hab','The night inbox and the closed folder are the same folder. I reported this. At night.',[],'sad');
    case 'priya': return turn('okafor','Priya used to do all this before I’d even put the kettle on.',[
      ['What do you miss most?','stamp','priya'],['I’ll let you work.']]);
    case 'stamp': return turn('okafor','She had a stamp. “Seen by a human.” Silly thing. You could hear it through the wall. I still keep it in my pocket.',[],'sad');
    case 'heel': return turn('jo',has('foodFirst')?'You asked who’s waiting. There’s one more. Just between us?':'You’ve brought me coffee for six months. Can I trust you with something?',[
      ['Step aside and listen','secret','listenJo'],['We can talk later.']],'thinking');
    case 'secret': return turn('jo','I save the heel for night shift. Someone left me a tiny screw instead. In the butter tin. I think it’s a tip.',backToWork,'worried');
    case 'tin': return turn('jo','See the little bow on it? Someone spent a long time tying that. I don’t know what I’m supposed to do with a screw.',[
      ['Put a thank-you note in the tin.','receiptNote','screw'],['Leave it alone.']],'thinking');
    case 'receiptNote': return turn('jo','“Thank you for the tip. Same again tomorrow?” That’ll do. I’ll leave the lid off.',[],'happy');
    case 'plate': return turn('pim',
      has('savePlate') ? 'I sent half my toast to Sana. She saved me half. That’s how it works, isn’t it?' :
      has('serveAll') ? 'Jo said you promised me breakfast. Nobody’s ever promised me anything before. Can I keep the plate?' :
      'Jo put a chair here for me. I’ve eaten under this table for six months. It’s lovely up here.',
      more('Make room for Sana','doorway'),'happy',{jo:'happy'});
    case 'doorway': return turn('sana',has('savePlate')?'Thanks for the toast, Pim. Boss, can I borrow you? It’s about night shift. Somewhere the whole kitchen can’t hear me.':'Sorry to interrupt. Can I borrow you for a minute? It’s about night shift. Somewhere the whole kitchen can’t hear me.',
      end('Let’s step into Medical.','serve'),'worried',{pim:'thinking'});
    case 'toastGift': return turn('jo','Pim? Before you go. The heel’s yours. I got your tip.',more('Watch Pim','tip'),'happy',{pim:'surprised'});
    case 'tip': return turn('pim','You found it? It’s the screw for the wobbly leg on your table. I didn’t know how to say thank you either.',more('Did you find the note?','note'),'happy');
    case 'note': return turn('pim','I’ve kept it. “Same again tomorrow.” That means I can come back.',more('Make room for Sana','doorway'),'happy',{jo:'happy'});
    case 'initials': return turn('marcus',(has('logFirst')?'Thanks for looking at the order. ':'')+'I need a second signature. Last time I was the only name they printed.',[
      ['What happened last time?','blame','listenMarcus'],
      ...(s.seenDM ? [['Quote his private message to Jo','leak','quote']]:[]),
      ['I’ll give you a minute.']],'worried');
    case 'blame': return turn('marcus','We took a shortcut to feed night shift. Earth docked me three days of rations. Jo split hers with me. Please leave her out of it.',backToWork,'sad');
    case 'leak': return turn('marcus','“'+m.messages.find(x=>x.id==='first').line+'” Wait. Jo showed you that?',more('Jo…','denial'),'surprised',{jo:'surprised'});
    case 'denial': return turn('jo','I didn’t. Marcus, look at me. I didn’t.',backToWork,'angry',{marcus:'sad'});
    case 'apologise': return turn('marcus','I’m only taking questions in writing.',[
      ['Jo didn’t tell me. I read your DM. I’m sorry.','sorry','apology'],['I’ll give you space.']],'angry');
    case 'sorry': return turn('marcus','Right. I owe Jo an apology. And you owe me a conversation about that phone. Later.',[],'worried');
    case 'pencil': return turn('pim','It says “Station property” on this pencil. Does that mean I have to give it back every night?',[
      ['Keep it. First piece of kit.','mine','pencil'],['Let’s ask Wick later.']],'worried');
    case 'mine': return turn('pim','Can I write “Pim property” on it? Oh. I need another pencil.',[],'happy');
    case 'privacy': return turn('sana','If anybody asks, I just need ten minutes with a door.',[['No names on the booking.','thanks','privacy'],['I’ll come back.']],'tired');
    case 'thanks': return turn('sana','Good. A person ought to be able to cry on Mars without it appearing on Earth’s calendar.',[],'happy');
    case 'paper': return turn('wick','There’s an order slip stuck in the toaster. You lift the lever, I’ll pull. If anyone asks, we took the safety course.',
      end('Lift it together','release'),'worried',{jo:'thinking',marcus:'thinking'});
    case 'receipt': return turn('wick','“Locker eight. Same as yesterday.” We have seven lockers.',more('Who can cover breakfast?','options'),'surprised',{jo:'worried',marcus:'thinking'});
    case 'options': return turn('jo','Cereal now, or wait for Marcus to trace it? He’ll miss his filter test.',[
      ...(has('listenJo') && has('listenMarcus') ? [['Jo counts. Marcus checks. I’ll co-sign.','truce','bridge']]:[]),
      ...(!has('listenJo') ? [['Jo, who are you saving a slice for?', 'secret','listenJo']] : []),
      ...(!has('listenMarcus') && !has('quote') ? [['Marcus, what happened last time?', 'blame','listenMarcus']] : []),
      ['I’ve heard enough. My badge, my call.','silence','order'],
      ['Let’s make a call.',null,null,'hear']],'thinking');
    case 'truce': return turn('marcus','You’ll put your name next to mine?',more('Right next to it.','partners'),'surprised',{jo:'happy'});
    case 'partners': return turn('jo','You heard the boss. You and me again, partner. We’ll handle the cleanup together. Who’s taking the first serve?',end('Split the work','hear'),'happy',{marcus:'happy'});
    case 'silence': return turn('marcus','Understood. Tag eight will be on the hook before you reach quarters.',end('Assign the work','hear'),'sad',{jo:'worried'});
    case 'bowl': return turn('sana',(has('foodFirst')?'You asked who was still waiting. It’s me. ':'I’m last in line. ')+'Jo says someone else works nights. Do we save them some?',[
      ['Split it. Leave half for eight.',null,null,'savePlate'],
      ['Eat up. I’ll cover their breakfast.',null,null,'serveAll']],'tired',{jo:'thinking'});
    case 'trace': return turn('marcus',(has('bridge')?'I’ve put both our names down. ':'')+'The trace ends here. Earth will ask who authorised it.',[
      [has('bridge')?'Sign beside Marcus, as promised.':'I’ll sign with you.',null,null,'back'],
      ...(!has('bridge') ? [['File it under Engineering.',null,null,'solo']] : [])],'worried');
    case 'crewHelp': return turn('jo',breakfast?'I’ve got the bowls. Marcus volunteered to hunt down the spoons.':'Marcus has one test left. I’m moving his kit to the workshop.',more('You two all right?','crewHelped'),'happy',{marcus:'happy'});
    case 'crewHelped': return turn('marcus','We’re fine. She’s ahead eleven to ten. No way I’m letting that stand. The break room’s yours if you want it.',end('I’ll check the board.','book'),'happy',{jo:'happy'});
    case 'quiet': return turn('sana',breakfast?(has('savePlate')?'He got his half? Good. ':'Thanks for feeding us. ')+'I need ten minutes with night shift before bed.':'Someone fell asleep waiting for toast. I need ten minutes with night shift behind a closed door.',[
      ['I’ll leave the names off the board.','quietRoom','privacy'],['Would the break room work?','quietRoom']],'tired');
    case 'quietRoom': return turn('sana',(has('privacy')?'Thank you. ':'')+(breakfast?'Jo’s still clearing the break room. Ask her when she’ll be done.':'Marcus has a fan test in the break room. You can hear it in Medical. Ask him how long he needs.'),end('I’ll find a room.','ask'),'worried');
    case 'circle': return turn('okafor',(s.space==='move'?'No screen. I’ll use the back of this sandwich bag. ':'Everyone in? Good. ')+
      (has('priya')?'I’ve got Priya’s stamp. ':'')+'Any corrections to our 183 incident-free nights?',more('Pim’s report closed the minute he filed it.','silenceOrSpeak'),'thinking',{marcus:candid(s)?'thinking':'worried',pim:'worried',sana:'tired'});
    case 'silenceOrSpeak': return candid(s)
      ? turn('marcus',(has('bridge')?'Jo and I checked. ':s.partner==='delegate'?'My apprentice showed me something. ':'')+'Every night report closes itself. Even the one about the broken latch.',more('What about the originals?','witness'),'thinking',{jo:'happy'})
      : turn('jo',resent?'Marcus won’t even look at me. You two need to sort that out.':has('order')?'Marcus? … Right. You said it was your call.':'He’s folded his notes up. He does that when he thinks he’ll get the blame.',more('Wait a moment','witness'),'worried',{marcus:'sad'});
    case 'witness': return turn('pim',shy?'I have copies. Could someone read them with me?':'I kept a copy every night. I could read one. If that’s what you do at a briefing.',[
      [shy?'Read one together.':'Give Pim the floor.',null,null,'floor'],
      ['Keep the source private.',null,null,'shield']],shy?'worried':'happy',{wick:'happy'});
    case 'minutes': return has('floor')
      ? turn('pim',(shy?'Together, then. ':has('pencil')?'Written with my own pencil. ':'')+'“Night one. The latch is broken.” Night two says the same thing, but I made the letters bigger. Night three…',more('HAB, where did they go?','record'),'thinking',{wick:'happy',okafor:'worried'})
      : turn('sana',has('privacy')?'You kept our names off the board. Let’s do the same here. HAB can give us the count.':'Our witness has stepped out. We can check the count without a name.',more('HAB, check the inbox.','record'),'thinking');
    case 'record': return turn('hab',(has('audit')?'As we discussed privately, ':'')+'the night inbox points to “Closed”. All 183 reports were resolved before anyone read them. A personal best.',more('Somebody has to read them.','verdict'),'happy',{okafor:'surprised',jo:'angry'});
    case 'verdict': return turn('okafor','My name is on the monthly report. Reopen the lot and Earth gets a correction now. Or give me till lunch. We’ll read them together.',[
      ['Reopen all 183. I’ll sign too.',null,null,'publish'],
      [has('priya')?'You and me at lunch. Bring the stamp.':'We’ll read them together at lunch.',null,null,'review']],'worried',{sana:'thinking'});
  }
  const [kind,who] = key.split('_');
  if (kind==='waiting') return turn(who,({
    jo:has('bridge')?'We’ve agreed not to fight until after the first slide.':'I’ve got an extra chair. Someone’s been standing for six months.',
    marcus:candid(s)?'If he asks, I’ll tell him. Stay where I can see you.':'I had something. It can wait.',
    sana:has('privacy')?'You kept your word about the door. I’ll remember.':'Everyone’s asleep. I’m counting that as an achievement.',
    pim:shy?'Is it all right if I just listen?':'I practised my first sentence with Wick. He applauded halfway through.',
    wick:'I put Pim on the seating plan in ink.', hab:'I have prepared one slide. It is very long.',
  })[who]);
  if (kind==='after') return turn(who,({
    okafor:has('publish')?'Earth has asked if the last six months were a typo. I’m composing something honest.':has('review')?'I booked lunch. I’m bringing the stamp. You’re bringing the sandwich.':chatter(s,who),
    jo:resent?'I miss my doubles partner.':has('bridge')?'We’re playing doubles again. Marcus wants you to referee.':breakfast?'Pim wants to know when second breakfast is. I like him.':'I’m still cross about the wait. But I made the new kid a sandwich.',
    marcus:has('apology')?'Jo’s speaking to me again. I wanted you to know.':has('order')?'Here are my notes. It was easier to write them down.':candid(s)?'I’ve never corrected Okafor in front of everyone before. My knees are still going.':'Maybe next time I’ll say it out loud.',
    wick:has('vent')?'There’s a second tea bag by my door. Visitors welcome.':'I’ve given Pim his own hole punch. Try to look surprised.',
    sana:has('privacy')?'I’m off shift. If you need a quiet room yourself, I know a place.':'I put my phone in a drawer. It can be tired for a while.',
    hab:has('publish')?'Open incidents, 183. This is the most accurate I have ever felt.':'I have scheduled lunch. Estimated duration, four days.',
    pim:has('floor')?'I spoke at a meeting. Did you hear? Oh. You were the meeting.':'Wick said you kept my name out of it. Can I still have a copy?',
  })[who]);
  const familiar = person(s,who).familiarity>=3;
  const line = ({
    jo:has('listenJo') && !s.cover?'If you find whoever left that screw, tell them the heel’s theirs.':null,
    marcus:has('listenMarcus') && !s.cover?'Thanks for keeping it between us. Jo’s a good partner.':null,
    wick:familiar?'Welcome back, '+s.name+'. That one was for me. I like saying it.':null,
    okafor:has('priya')?'“Seen by a human.” Still makes me laugh.':null,
    hab:has('audit')?'I’m keeping a copy this time.':null,
  })[who];
  return turn(who,line || chatter(s,who));
}

// These are audible-in-the-room snippets, never required to advance a job.
function breakfastPair(s) {
  return s.cover==='manual' ? [['marcus','I’ll get the chairs.']] : [['jo','I’ve got the table.']];
}
export function overheard(s) {
  if (s.step==='brief' && s.room==='office') return [['okafor','Morning, '+(s.name.length<13 ? s.name : 'intern')+'!']];
  if (s.step==='gather' && s.room==='kitchen') return [['jo','Give. Me. The key.'],['marcus','You bent the last one.']];
  if (s.step==='breakfast' && s.room==='kitchen' && s.called!=='breakfast') return [['wick','A little help?']];
  if (s.step==='handoff' && s.cover==='trace' && s.room==='quarters') return [['marcus',remembers(s,'bridge')?'Saved you a line.':'I need a signature.']];
  if (s.step==='quiet' && s.room==='medical') return [['sana','Just us?']];
  if (s.step==='listen' && s.room==='lounge' && !remembers(s,'bridge')) return s.cover==='manual' ? [['jo','Seventeen spoons…']] : [['marcus','Mind the fan!']];
  if (s.step==='huddle' && s.room==='kitchen') return [['sana','Is there even a line?'],['wick','You’re standing in it.'],['marcus','I need a ruling.']];
  if (s.step==='handoff' && s.room==='lounge' && s.cover==='manual') return [['sana','Last bowl?']];
  if (s.room==='quarters' && s.step==='count') return [['okafor','Listen. Behind the locker.']];
  if (s.room==='quarters' && s.step==='report') return [['pim','Will it come back this time?']];
  if (s.room==='quarters' && s.step==='round' && s.partner==='mentor') return [['pim','Listen for the second click.']];
  if (s.room==='kitchen' && remembers(s,'listenJo') && !remembers(s,'screw') && !s.cover) return [['jo','The tip’s in the butter tin.'],['marcus','We get tips?']];
  if (s.room==='kitchen' && !s.cover && reached(s,'breakfast')) return remembers(s,'quote') && !remembers(s,'apology')
    ? [['jo','I didn’t show anybody.'],['marcus','…']]
    : [['marcus','I saved your place in line.'],['jo','I am the line, Marcus.']];
  if (s.step==='photo' && s.room==='office' && !remembers(s,'pencil')) return [['pim','Can I keep this?']];
  if (s.room==='office' && ['photo','hire'].includes(s.step)) return [['wick','Chin up.'],['pim','Which one?']];
  if (s.room==='quarters' && s.step==='round' && s.partner==='delegate') return [['marcus','That’s a good little wrench.'],['pim','I made it.']];
  if (s.room==='lounge' && s.step==='listen' && remembers(s,'bridge')) return breakfastPair(s);
  if (s.room==='kitchen' && s.step==='toast') return [['jo','Saved you a seat.']];
  if (atBriefing(s) && s.room===(s.space==='move'?'office':'meeting')) return [['wick','You can have my chair.'],['sana','Wick, that’s a bin.']];
  return [];
}

// Only the person with business in this room gets to start a conversation.
// The invitation belongs to the current story step. A dismissed invitation
// never reopens itself, even after leaving the room or restoring a save.
export function invitation(s) {
  if (s.called === s.step || Object.keys(s.cursors || {}).some(k=>k.startsWith(s.step+'-'))) return;
  const call = (room,who,delay,scene) => s.room===room ? {who,delay,scene} : undefined;
  switch (s.step) {
    case 'brief': return call('office','okafor',1850);
    case 'gather': return call('kitchen','jo',3450);
    case 'breakfast': return call('kitchen','wick',2350,'paper');
    case 'handoff': return s.cover==='manual' ? call('lounge','sana',2250) : call('quarters','marcus',2350);
    case 'photo': if (!remembers(s,'pencil')) return call('office','pim',3000,'pencil'); break;
    case 'toast': return call('kitchen',remembers(s,'screw')?'jo':'pim',2450);
    case 'quiet': return call('medical','sana',1950);
    case 'listen': return call('lounge',remembers(s,'bridge') || s.cover==='manual'?'jo':'marcus',2400);
  }
}
