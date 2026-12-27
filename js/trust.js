// Who trusts you. The save only keeps decisions, as memories, and trust is replayed from them. Nothing changes by itself.
// Each memory counts once, so repeating a conversation can't farm trust.
import { mornings, visits } from './mornings.js';
import { reactions } from './reactions.js';
import { conflictEndings } from './conflicts-data.js';
import { COMPANIONS, firstImpressions, priorities, pimRoute, openingReactions, rideReaction } from './crew.js';

const clamp = n => Math.max(0,Math.min(100,n));
const moments = {
  ...mornings,
  ...openingReactions,
  ...reactions,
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
  return {...s,memories:[...(s.memories ?? []),id]};
}
export function person(s,who) {
  const [base,to,line,read] = firstImpressions(s)[who];
  const messages = [{to,line,read,trust:0,id:'first',who}];
  let trust = base, strain = ['jo','marcus','sana'].includes(who) ? 2 : 0;
  for (const id of s.memories ?? []) {
    const d = moments[id][who];
    if (!d) continue;
    trust = clamp(trust+d.trust); strain = Math.max(0,strain+(d.strain ?? 0));
    messages.unshift({to:d.to,line:d.said,read:d.read,trust:d.trust,who,id});
  }
  const wary = trust < 44 || strain >= 5;
  return {who,base,trust,strain,wary,messages,priority:priorities[who],
    stance:wary ? 'Guarded' : trust>=70 ? 'In your corner' : trust>=56 ? 'Warming up' : 'Taking stock',
    mood:wary ? 'worried' : strain>=3 ? 'tired' : trust>=56 ? 'happy' : 'thinking'};
}
// How you have been handling people, read from your decisions. Perfect AI tells you what it has noticed.
export function yourStyle(s) {
  const mem = s.memories ?? [], endings = conflictEndings().flat().filter(m => mem.includes(m));
  if (s.resident && !endings.some(m=>m.startsWith('slot:'))) {
    if (mem.includes('visit:house')) return 'Pim wants to know the smallest size of pencil we stock. I traced the request back to your wall.';
    if (mem.includes('tiny')) return 'Pim put you in his model. You’re the only one with a face. I’ve zoomed in to check.';
    if (mem.includes('seat')) return 'Wick arrived early to save your seat. He asked me to keep that private. We’re having a very good morning.';
    if (mem.includes('coffee')) return 'I’m Perfect AI. I know where everyone is and how they feel about you. They think these messages are private.';
  }
  if (!endings.length) return null;
  const used = endings.filter(m => m.endsWith(':misuse')).length, listened = mem.filter(m => m.includes(':hear:')).length, patient = endings.filter(m => /:(both|split|log)$/.test(m)).length;
  if (used >= 2) return 'You use what I show you. I admire that. Nobody else on this station will.';
  if (used) return 'You used something I showed you once. I’m told that is how it starts.';
  if (patient >= 2) return 'You keep finding the answer that suits everyone, at someone else’s expense. I’ve started taking notes.';
  if (listened < endings.length) return 'You settle things quickly, before you’ve heard everyone. Very efficient. So am I, and look how that goes.';
  return 'You go and hear people before you decide. It takes much longer than asking me.';
}
