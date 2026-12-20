// The practice round in progress. Kept per tab so a refresh does not lose it.
import { buildRound } from './stats.js';
const KEY = 'wcib.round';
let round = null;
try { round = JSON.parse(sessionStorage.getItem(KEY)); } catch {}

export const saveRound = () => { try { sessionStorage.setItem(KEY, JSON.stringify(round)); } catch {} };
export const getRound = () => round;

function make(ids, extra = {}) {
  // Sides are swapped at random so a remembered letter is no help.
  round = { ...extra, ids, pos: 0, picks: {}, lines: {}, pending: {}, swap: Object.fromEntries(ids.map(id => [id, Math.random() < 0.5])) };
  saveRound();
  if (location.hash === '#/round') dispatchEvent(new HashChangeEvent('hashchange'));
  else location.hash = '#/round';
}
export const startRound = (evals, summary, choice) => {
  const ids = buildRound(evals, summary, choice);
  if (ids.length) make(ids);
  return ids.length;
};
// Three on one habit, from a debrief or the notebook. Finishing them pays a token, once a shift.
export const train = (evals, summary, habit, shift) => {
  const ids = buildRound(evals, summary, { mistake: habit, size: 3 });
  if (ids.length) make(ids, { habit, shift });
  return ids.length;
};
export const retryOne = id => make([id]);
export const startSession = ids => make(ids, { session: true });
