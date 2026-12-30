// Story details ride on the same milestones as the rooms. No rewards or errands.
// Reading a particular object can change what the player recognises elsewhere.
import { t } from './script.js';

const clues = {'life-support/priyanote':'letter','rover-bay/cbradio':'log','meeting/puck':'speaker'};
const knownClues=new Set(Object.values(clues));
export const validDetails = s => s.details === undefined || (Array.isArray(s.details) &&
  s.details.every(id=>knownClues.has(id)) && new Set(s.details).size===s.details.length);

export function notice(s,key) {
  const clue=clues[s.room+'/'+key];
  if (!clue || s.details?.includes(clue) || (clue==='speaker' && !s.memories.includes('news'))) return s;
  return {...s,details:[...(s.details ?? []),clue]};
}

export const picture = s => !s.sat ? null : s.place==='shared' ? 'together' :
  s.place==='saved' ? 'saved' : s.cupSeen ? 'tea' : 'pair';
export const visit = s => s.memories?.find(id=>id.startsWith('visit:'))?.slice(6);
export const comparingDates = s => s.memories.includes('news') && !s.memories.includes('honest');

// A change to an existing inspection. A reply only plays if that speaker is here.
export function detail(s,key) {
  const has=id=>s.memories?.includes(id);
  const saw=id=>s.details?.includes(id);
  const item=(id,who,mood='quiet')=>({
    line:t('trace.'+id), ...(who ? {reply:[who,t('trace.'+id+'.reply'),mood]} : {}),
  });
  const seen=visit(s), phase=picture(s);
  switch (s.room+'/'+key) {
    case 'kitchen/fridge':
      if (phase) return {...item('print.'+phase,phase==='pair' ? 'wick' : undefined,'happy'),
        title:t('trace.print.title'),photo:phase};
      break;
    case 'quarters/locker':
      if (has('windows')) return item('glass','pim','happy');
      if (has('tiny') && seen) return item('model.'+seen,'pim','happy');
      break;
    case 'quarters/trunk':
      if (has('company')) return item('trunk','pim','happy');
      break;
    case 'fabrication/rejects':
      if (seen) return item('rejects.'+seen,'pim','thinking');
      break;
    case 'kitchen/tin':
      if (has('herbs')) return item('butter','jo','happy');
      break;
    case 'cold-store/butter':
      if (has('herbs')) return item('basil','jo','happy');
      break;
    case 'medical/sweets':
      if (has('quietHour') && has('company')) return item('sweets','sana','happy');
      break;
    case 'lounge/table':
      if (has('rally')) return item(has('company') ? 'doubles' : 'score','marcus','thinking');
      break;
    case 'life-support/priyanote':
      if (has('news')) return item('letter','okafor');
      break;
    case 'office/coffee':
      if (saw('letter') && has('news')) return item(has('honest') ? 'call' : 'number','okafor');
      break;
    case 'meeting/puck':
      if (has('company')) return item('song','wick','happy');
      if (has('news')) return item(saw('log') ? 'copy' : 'dates','marcus');
      break;
    case 'rover-bay/cbradio':
      if (has('news') && saw('speaker')) return item('amended','sana');
      break;
    case 'meeting/board':
      if (has('company')) return item('requests','wick','happy');
      break;
    case 'kitchen/toaster':
      if (has('company') && saw('speaker')) return item('radio');
      break;
  }
}

// Keep ambient lines brief and independent of the player's route.
export function exchange(s,cast) {
  const has=id=>s.memories.includes(id);
  const pair=(a,b,id,sound)=>cast.has(a) && cast.has(b) ? [
    [a,t('trace.'+id+'.a'),'thinking',sound],[b,t('trace.'+id+'.b'),'happy'],
  ].filter(([,line])=>line) : null;
  if (s.room==='meeting' && has('news')) {
    if (has('company')) return pair('marcus','wick','duet','radio');
    return pair('marcus','wick',s.details?.includes('log') ? 'proof' : 'check','rustle');
  }
  if (s.room==='quarters' && has('tiny') && visit(s) && cast.has('pim')) {
    return [['pim',t('trace.visit.'+visit(s)),'happy','rustle',true]].filter(([,line])=>line);
  }
  if (s.room==='office' && s.details?.includes('letter') && has('news')) {
    return pair('hab','okafor',has('honest') ? 'home' : 'phone','keys');
  }
  if (s.room==='lounge' && has('rally')) return pair('jo','marcus','rematch','rally');
  if (s.room==='medical' && has('company') && cast.has('sana')) {
    return [['sana',t('trace.break'),'happy','cup',true]].filter(([,line])=>line);
  }
}

// One short transmission on the way back from breakfast. The room still gets
// its usual conversation on later visits. Leave Medical quiet for the night shift.
export function broadcast(s,staff) {
  if (!s.habitSeen || !['office','quarters','lounge','water'].includes(s.room) ||
      staff.wick?.[0]!=='meeting' || staff.marcus?.[0]!=='meeting') return null;
  const line=t('trace.broadcast');
  return line ? ['wick',line,'happy','radio',false,true] : null;
}
