// One lead for the room, map and phone. Nothing advances just because a hint was read.
import { t } from './script.js';
import { briefing, repairing } from './story.js';
import { table } from './breakfast.js';
import { person, remembers } from './trust.js';
import { visited } from './mornings.js';

const lead = (id,action,room=null,extra={}) => ({
  id,action,room,onMap:action==='bay' || action==='quarters',line:t('guide.'+id),label:action && t('guide.do.'+action),...extra,
});
const intercept = (s,who,id) => person(s,who).messages.find(m=>m.id===id);
export const introduction = () => lead('welcome','meet');

export function atHome(s) {
  if (s.pimWaiting || s.inHand) return null; // The knock and the pin tray have their own cues.
  if (!s.sat) return lead('first','enter');
  const brief = briefing(s);
  if (brief) return lead(brief,'enter');
  const phase = table(s);
  if (phase && phase!=='habit') return lead('missed','enter');
  if (phase==='habit') return null; // Let the visit end at home.
  if (s.cupSeen) return lead('night','sleep');
  return lead(visited(s) ? 'rest' : 'knock','sleep');
}

export function suggestion(s,staff,{passed=false}={}) {
  if (!s.resident || s.inBunk) return null;
  const here=s.room, has=id=>remembers(s,id);
  const toward=(id,room,action,local,extra) =>
    lead(id,here===room ? local : action,room,extra);
  if (!s.sat) {
    if (here==='kitchen') return lead('wick','sit','kitchen',{quiet:true});
    if (!s.met) return toward('coffee','office','office','okafor');
    return lead('wick','kitchen','kitchen');
  }
  if (s.field?.latest) return lead('unpack','home');
  const ride=()=>toward(here==='rover-bay' ? 'depart' : 'outside','rover-bay','bay','cab');
  const brief=briefing(s);
  if (brief) return toward(brief,'office','office','okafor');
  const phase=table(s);
  if (phase==='cup' || phase==='company') {
    if (here==='kitchen') return lead('watch','watch','kitchen',{quiet:true});
    return lead(phase==='cup' ? 'cup' : 'waiting','kitchen','kitchen');
  }
  if (phase==='place') {
    if (here!=='kitchen') return lead('place','kitchen','kitchen');
    return lead('look','watch','kitchen',{quiet:true});
  }
  if (phase==='habit') {
    if (s.habitSeen) return null;
    if (here!=='kitchen') return lead('again','kitchen','kitchen');
    if (!s.gathering) return null; // Wick sees the new setting first.
    return lead('update','file','kitchen',{message:intercept(s,'sana','company')});
  }
  // A note belongs to the moment that produced it, even if Sana was helped a day early.
  const torch=here==='rover-bay' && s.memories.at(-1)==='torch' ? intercept(s,'sana','torch') : undefined;
  if (s.cupSeen) {
    if (passed && !has('torch')) return lead('passed','home');
    if (repairing(s) && !has('torch')) return toward(here==='rover-bay' ? 'light' : 'repair','rover-bay','bay','sana');
    if (s.field && !Object.values(s.field.picked).includes(s.sol) && !passed) return ride();
    const together=here!=='meeting' && staff.marcus?.[0]==='meeting' && staff.wick?.[0]==='meeting';
    return lead('tomorrow','home',null,{message:torch,line:together ? t('trace.guide') : t('guide.tomorrow')});
  }
  if (!has('tiny') && !visited(s)) {
    if (here==='quarters') return lead(s.companion==='pim' ? 'together' : 'locker','locker','quarters');
    if (s.companion==='pim' || staff.pim?.[0]!=='kitchen') return lead('quarters','quarters','quarters',{message:torch});
    return toward('pim','kitchen','findPim','pim',{message:intercept(s,'wick','seat')});
  }
  if (s.sol===1 && !s.field && !passed && has('tiny')) {
    if (repairing(s)) return toward(here==='rover-bay' ? 'light' : 'outing','rover-bay','bay','sana');
    return ride();
  }
  return lead(visited(s) ? 'back' : 'wall','home',null,{message:torch});
}
