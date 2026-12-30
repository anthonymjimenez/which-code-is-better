// The shared breakfast (docs/FIRST-THREE-SOLS.md): late cup, place, company, habit.
// Pure functions of the save. The saved history is ordinary -> saved -> shared, and whether the cup was seen.
import { table } from './breakfast-table.js';
import { remember } from './trust.js';

export { table };
// A moment that still has something to happen in it. The habit is just how the room is now.
export const unfinished = s => [ 'cup', 'place', 'company' ].includes(table(s));
// Jo, Wick and Sana stay with a moment until the player walks out of it.
export const gathered = s => s.room === 'kitchen' && !s.inBunk && (unfinished(s) || s.gathering === true);

const here = (s,phase) => s.room === 'kitchen' && !s.inBunk && table(s) === phase;
export const seeCup = s => here(s,'cup') ? {...s,cupSeen:true,gathering:true} : s;
// Wick signals at the window. Keep the existing 'saved' checkpoint for returning players.
export const savePlace = s => here(s,'place') ? {...s,place:'saved'} : s;
export const sharePlace = s => here(s,'company') ? remember({...s,place:'shared',gathering:true},'company') : s;

export const validTable = s =>
  [undefined,true].includes(s.cupSeen) && [undefined,true].includes(s.gathering) &&
  [undefined,true].includes(s.habitSeen) && (!s.habitSeen || s.place === 'shared') &&
  (s.place === undefined || (['saved','shared'].includes(s.place) && s.sat === true && s.sol >= 3)) &&
  ((s.place === 'shared') === (s.memories?.includes('company') === true));
