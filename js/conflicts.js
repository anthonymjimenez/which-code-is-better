// Only the first unfinished scene can play. Walking in is always faster than waiting.
import { CONFLICTS, hearingMemory, endingMemory } from './conflicts-data.js';
import { remember, remembers } from './trust.js';

export { CONFLICTS };
export const conflictById = id => CONFLICTS.find(c => c.id === id);
export const endingOf = (s,c) => c.resolutions.find(r => remembers(s,endingMemory(c,r))) ?? null;
export const heard = (s,c,who) => remembers(s,hearingMemory(c,who));
export const upcoming = s => CONFLICTS.find(c => (!s.resident || c.id === 'slot') && !endingOf(s,c)) ?? null;
export const allResolved = s => !upcoming(s);
export const lastDecision = s => Math.max(0,...Object.values(s.ended ?? {}));

export function stage(s,c,now) {
  if (endingOf(s,c)) return 'closed';
  if (upcoming(s)?.id !== c.id) return 'waiting';
  if (s.resident) return s.room === c.room ? 'open' : 'waiting';
  if (c.opening) return s.step === 'kitchen' ? 'open' : 'waiting';
  if (s.step !== 'open') return 'waiting';
  const ready = s.ready === c.id || now-lastDecision(s) >= c.ripens ||
    (c.id === 'locker' && (s.visitedWithPim || remembers(s,'trip:pim')));
  return ready ? 'open' : 'brewing';
}
export function active(s,now) {
  const c = upcoming(s);
  return c && stage(s,c,now) === 'open' ? c : null;
}

export function available(s,c) {
  if (upcoming(s)?.id !== c.id) return [];
  return c.resolutions.filter(r => (!r.needs || r.needs.every(who => heard(s,c,who))) &&
    (!r.requires || remembers(s,r.requires)) && (!r.needsRead || s.readConflicts?.includes(c.id)));
}
export const hear = (s,c,who) => s.room === c.room && upcoming(s)?.id === c.id && c.parties.includes(who) ? remember(s,hearingMemory(c,who)) : s;
export const readConflict = (s,c) => s.room !== c.room || upcoming(s)?.id !== c.id || s.readConflicts?.includes(c.id) ? s :
  {...s,readConflicts:[...(s.readConflicts ?? []),c.id]};
export function resolve(s,c,key,now) {
  if (s.room !== c.room || stage(s,c,now) !== 'open') return s;
  const r = available(s,c).find(x => x.key === key);
  if (!r) return s;
  const {ready,...rest} = s;
  return remember({...rest,ended:{...s.ended,[c.id]:now}},endingMemory(c,r));
}

export { sceneFor } from './shift-lines.js';

// A physical change now, then a detail to discover when the crew has had time to act.
export const FOLLOW_UP = 18000;
export function trace(s,room,now) {
  const c = CONFLICTS.find(x => x.room === room);
  if (!c) return null;
  const r = endingOf(s,c);
  const copy = room === 'quarters' && remembers(s,'trip:pim') ? 'Rover Zero · Pim' : '';
  if (!r) return copy ? {prop:c.prop,stamp:copy,detail:'Pim taped the repair log to the door. Your signature is underlined twice.'} : null;
  const later = now-(s.ended?.[c.id] ?? 0) >= FOLLOW_UP;
  return {prop:c.prop,stamp:[copy,r.stamp].filter(Boolean).join(' / '),later,
    detail:(copy ? 'The signed repair is on the door. ' : '')+(later ? r.echo : r.ai)};
}

// One person hangs back. The witness can be someone who never had a vote.
export function aftermath(s,now) {
  if (s.step !== 'open' || now-lastDecision(s) >= FOLLOW_UP) return null;
  // Memory order breaks ties between decisions made during one clock tick.
  for (const id of [...s.memories].reverse()) {
    const [slug,key] = id.split(':');
    const c = conflictById(slug);
    const r = c?.resolutions.find(item => item.key === key);
    if (!r) continue;
    const [who,words] = r.witness;
    return {id,room:c.room,who,words,staying:c.parties.filter(p => p !== r.leaves)};
  }
  return null;
}
