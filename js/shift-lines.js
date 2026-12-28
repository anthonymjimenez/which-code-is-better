// Short callbacks between scenes. These change what people say, never what the save contains.
import { t } from './script.js';
import { HELLO } from './arrival-data.js';
import { repairing } from './story-rules.js';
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
  if (who==='sana' && repairing(s)) return t('repair.busy');
  if (remembers(s,'company') && ['wick','jo','sana','okafor'].includes(who)) return t('callback.company.'+who);
  if (who==='okafor' && remembers(s,'news') && !remembers(s,'honest')) return t('callback.okafor.news');
  if (who==='wick' && remembers(s,'banner')) return t('callback.wick');
  if (who==='jo' && remembers(s,'herbs')) return t('callback.jo');
  if (who==='marcus' && remembers(s,'tiny')) return t('callback.marcus');
  if (who==='pim' && remembers(s,'tiny')) return t('callback.pim');
  if (who==='sana' && remembers(s,'quietHour')) return t('callback.sana');
  if (who==='hab' && remembers(s,'duck')) return t('callback.hab');
  if (who==='okafor' && remembers(s,'coffee')) return t('callback.okafor');

  if (who === 'pim' && remembers(s,'locker:log')) return 'Jo asked how I like my eggs. I didn’t know I got to pick.';
  if (who === 'pim' && remembers(s,'locker:both')) return 'Marcus gave me the tiny screwdriver. I’m the only one who can turn it.';
  if (who === 'jo' && remembers(s,'quiet:both')) return 'I’m still pulling glitter out of the butter.';
  if (who === 'sana' && remembers(s,'slot:split')) return t('callback.sana.split');
  if (who === 'marcus' && remembers(s,'locker:both')) return 'Pim’s better at soldering than I am. Don’t tell him. Actually, tell him.';
  if (who === 'wick' && s.sat) return t('callback.wick.sat');
  if (who === 'hab' && remembers(s,'letter:both')) return 'Would you like to hear the commander say “huh” again?';
  if (who === 'hab' && s.step === 'open') return t('callback.hab.open');
  return HELLO[who];
}

export const leads = {
  locker:{'breakfast:jo':'Pim pocketed the spare slice. Follow him to his locker.','breakfast:marcus':'Marcus followed the wire. It ends at Pim’s locker.','breakfast:both':'A third signature. Pim wants to show you his locker.','breakfast:misuse':'Pim wants to show you something away from the table.'},
  quiet:{'locker:log':'Wick’s adding Pim to your welcome banner. Sana objects.','locker:both':'Jo’s new alarm woke Sana. She needs a quiet room.'},
  slot:{'quiet:both':'Jo’s sharing her kitchen. Now Marcus wants her socket.'},
  letter:{'slot:split':'Sana’s written to Earth about the hours. Okafor’s pacing.'},
};
