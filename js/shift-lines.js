// Short callbacks between scenes. These change what people say, never what the save contains.
import { HELLO } from './arrival-data.js';
import { remembers } from './trust.js';

// Later conversations pick up details the player actually caused.
export function sceneFor(s,c) {
  if (c.id === 'locker') {
    if (remembers(s,'trip:pim')) return {...c,lead:'Pim framed your signature. Marcus brought pliers.',
      catch:'Your log proves he’s staff. Okafor will have to explain.',
      argument:[['marcus','Staff can’t run wires through walls.'],['pim','You said staff!']],
      hearings:{...c.hearings,pim:{...c.hearings.pim,says:'My name’s on the rover. Am I crew here?',leftOut:'The log proves it.'}}};
    if (s.visitedWithPim) return {...c,lead:'The log said “Automatic”. So does Pim’s breakfast order.'};
    if (remembers(s,'breakfast:marcus')) return {...c,lead:'Marcus traced the missing slice to a locker.'};
  }
  if (c.id === 'quiet' && remembers(s,'locker:log')) return {...c,
    argument:[c.argument[0],['wick','I just added Pim to the banner!']]};
  if (c.id === 'slot' && remembers(s,'quiet:both')) return {...c,
    argument:[['jo','First my kitchen. Now my socket?'],c.argument[1]]};
  if (c.id === 'letter') {
    const count = remembers(s,'locker:log') ? 'Earth wants to know who hired Pim.' :
      remembers(s,'locker:both') ? 'Our new apprentice isn’t on the payroll.' :
      remembers(s,'locker:pim') ? 'Pim gets meals but no wages.' : 'Someone stopped getting breakfast.';
    return {...c,hearings:{...c.hearings,hab:{...c.hearings.hab,says:count}},
      lead:remembers(s,'slot:split') ? 'Sana sent Earth her hours. Okafor’s rewriting page nine.' : c.lead};
  }
  return c;
}

export const savedSeatLine = s => remembers(s,'locker:misuse') ? 'I saved your seat. Pim would like his at the other end today.' :
  remembers(s,'locker:marcus') ? 'I saved you a seat. Share your toast? Pim’s order never came.' :
  remembers(s,'locker:log') ? 'I saved you a seat. Pim’s brought his own place card. It’s laminated.' :
  'Your seat. As promised. Pim’s fixed the wobble. You’re welcome.';

export function greetingFor(s,who) {
  if (who==='wick' && remembers(s,'banner')) return 'I kept the offcuts. Birthdays sneak up on you here.';
  if (who==='jo' && remembers(s,'herbs')) return 'That smell on your sleeve? That’s what summer used to smell like.';
  if (who==='marcus' && remembers(s,'tiny')) return 'I’m in Pim’s kitchen, holding a knife under the table. He works fast.';
  if (who==='pim' && remembers(s,'tiny')) return 'Next I’m making a little me making a little you.';
  if (who==='sana' && remembers(s,'quietHour')) return 'I slept through an entire breakfast. Best one I’ve had.';
  if (who==='hab' && remembers(s,'duck')) return 'The deputy has declined all meetings. By example.';
  if (who==='okafor' && remembers(s,'coffee')) return 'I was going to show you around. Then I remembered who showed me around.';

  if (who === 'pim' && remembers(s,'locker:log')) return 'Jo asked how I like my eggs. I didn’t know I got to pick.';
  if (who === 'pim' && remembers(s,'locker:both')) return 'Marcus gave me the tiny screwdriver. I’m the only one who can turn it.';
  if (who === 'jo' && remembers(s,'quiet:both')) return 'I’m still pulling glitter out of the butter.';
  if (who === 'sana' && remembers(s,'slot:split')) return 'Half five. I’d be angrier if I had the energy.';
  if (who === 'marcus' && remembers(s,'locker:both')) return 'Pim’s better at soldering than I am. Don’t tell him. Actually, tell him.';
  if (who === 'wick' && s.sat) return 'You can sit here tomorrow, too.';
  if (who === 'hab' && remembers(s,'letter:both')) return 'Would you like to hear the commander say “huh” again?';
  if (who === 'hab' && s.step === 'open') return 'The station is still here. I check often.';
  return HELLO[who];
}

export const leads = {
  locker:{'breakfast:jo':'Pim pocketed the spare slice. Follow him to his locker.','breakfast:marcus':'Marcus followed the wire. It ends at Pim’s locker.','breakfast:both':'A third signature. Pim wants to show you his locker.','breakfast:misuse':'Pim wants to show you something away from the table.'},
  quiet:{'locker:log':'Wick’s adding Pim to your welcome banner. Sana objects.','locker:both':'Jo’s new alarm woke Sana. She needs a quiet room.'},
  slot:{'quiet:both':'Jo’s sharing her kitchen. Now Marcus wants her socket.'},
  letter:{'slot:split':'Sana’s written to Earth about the hours. Okafor’s pacing.'},
};
