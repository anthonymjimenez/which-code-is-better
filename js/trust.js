// Who trusts you. The save only keeps decisions, as memories, and trust is replayed from them. Nothing changes by itself.
// Each memory counts once, so repeating a conversation can't farm trust.
import { t } from './script.js';
import { mornings, visits } from './mornings.js';
import { message, summary } from './breakfast-script.js';
import { reactions } from './reactions.js';
import { conflictEndings } from './conflicts-data.js';
import { COMPANIONS, firstImpressions, priorities, pimRoute, openingReactions, rideReaction } from './crew.js';

const clamp = n => Math.max(0,Math.min(100,n));
const moments = {
  ...mornings,
  ...openingReactions,
  ...reactions,
  news:{okafor:{to:'sana',trust:3,said:t('message.news.okafor'),read:t('message.news.okafor.read')}},
  honest:{okafor:{to:'hab',trust:3,said:t('message.honest.okafor'),read:t('message.honest.okafor.read')}},
  windows:{pim:{to:'wick',trust:5,said:t('field.thanks'),read:t('field.read')}},
  torch:{sana:{to:'jo',trust:4,said:t('message.torch.sana'),read:t('message.torch.sana.read')}},
  // A first shared breakfast counts once. The message stays hidden until the director writes it.
  company:{sana:{...message,trust:4,strain:-1}},
};
// The first trip out with someone is a moment of its own.
for (const who of Object.keys(COMPANIONS)) moments['trip:'+who] = {[who]:{...rideReaction}};
// Pim trusts you for following through, not for starting the engine.
moments['trip:pim'] = {pim:pimRoute.moment};
if (moments['trip:wick']) moments['trip:wick'].wick.to = 'okafor';
const exclusive = [Object.keys(visits).map(key=>'visit:'+key),['human','late'],['direct','joke'],...conflictEndings()];

export const remembers = (s,id) => s.memories?.includes(id) === true;
export const knownMoment = id => Object.hasOwn(moments,id);
export function remember(s,id) {
  if (!knownMoment(id) || remembers(s,id) || exclusive.some(group => group.includes(id) && group.some(key => remembers(s,key)))) return s;
  const next = {...s,memories:[...(s.memories ?? []),id]};
  if (id === 'news') next.noticeSol = s.sol;
  return next;
}
export function person(s,who) {
  const [base,to,line,read] = firstImpressions(s)[who];
  const messages = line ? [{to,line,read,trust:0,id:'first',who}] : [];
  let trust = base, strain = ['jo','marcus','sana'].includes(who) ? 2 : 0;
  for (const id of s.memories ?? []) {
    const d = moments[id][who];
    if (!d) continue;
    trust = clamp(trust+d.trust); strain = Math.max(0,strain+(d.strain ?? 0));
    if (d.said) messages.unshift({to:d.to,line:d.said,read:d.read,trust:d.trust,who,id});
  }
  const wary = trust < 44 || strain >= 5;
  return {who,base,trust,strain,wary,messages,priority:priorities[who],
    stance:wary ? t('stance.guarded') : trust>=70 ? t('stance.corner') : trust>=56 ? t('stance.warming') : t('stance.stock'),
    mood:wary ? 'worried' : strain>=3 ? 'tired' : trust>=56 ? 'happy' : 'thinking'};
}
// How you have been handling people, read from your decisions. Perfect AI tells you what it has noticed.
export function yourStyle(s) {
  const mem = s.memories ?? [], endings = conflictEndings().flat().filter(m => mem.includes(m));
  if (s.resident && !endings.some(m=>m.startsWith('slot:'))) {
    if (summary && mem.includes('company')) return summary;
    if (mem.includes('honest')) return t('summary.honest');
    if (mem.includes('news')) return t('summary.news');
    if (mem.includes('visit:house')) return t('summary.visit:house');
    if (mem.includes('tiny')) return t('summary.tiny');
    if (mem.includes('seat')) return t('summary.seat');
    if (mem.includes('coffee')) return t('summary.coffee');
  }
  if (!endings.length) return null;
  const used = endings.filter(m => m.endsWith(':misuse')).length, listened = mem.filter(m => m.includes(':hear:')).length, patient = endings.filter(m => /:(both|split|log)$/.test(m)).length;
  if (used >= 2) return t('summary.style.used2');
  if (used) return t('summary.style.used');
  if (patient >= 2) return t('summary.style.patient');
  if (listened < endings.length) return t('summary.style.quick');
  return t('summary.style.listen');
}
