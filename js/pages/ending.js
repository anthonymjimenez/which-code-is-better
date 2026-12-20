// The end of an act, played in the station: the crew stand in the kitchen and say how it went.
import { el, text } from '../ui.js';
import { SHIFTS } from '../acts.js';
import { PEOPLE } from '../story-data.js';
import { crewIn } from '../talks.js';
import { storyState, tierOf } from '../story.js';
import { face, toMe } from './shared.js';
import { finale } from './chat.js';
import { sawEnding } from '../meetings.js';

export function ending({ evals, store }) {
  const state = storyState(evals, store.storyAttempts());
  const id = Number(location.hash.split('/')[2]);
  const last = state.log.findLast(l => l.checkpoint && SHIFTS[l.shift].act.id === id);
  const act = last && SHIFTS[last.shift].act;
  if (!act || !(state.cleared || state.act.id > id)) { location.replace('#/home'); return el('div'); }
  sawEnding(id);
  const trust = last.after + (last.handoff?.bonus ?? 0);
  const lines = act.endings[tierOf(trust)];
  const crew = crewIn(id).filter(who => who !== 'priya');        // Priya is on the ship home
  // full screen, like the rest of the game: no menus round the last scene of the day
  return el('section', { className: 'cb cb-ending' }, el('article', { className: 'sheet stack ending' },
    el('div', { className: 'end-room' },
      el('img', { className: 'end-bg', src: 'img/rooms/kitchen.jpg', alt: `The crew in the kitchen at the end of the day.` }),
      el('div', { className: 'end-crew' }, crew.map(who => el('img', { src: `img/crew/${who}-idle.png`, alt: PEOPLE[who][0] })))),
    el('h1', { textContent: act.finale.title }),
    el('div', { className: 'stack' }, lines.map(([who, line], i) => el('p', { className: 'end-line', style: `--i:${i}` }, face(who, 'small'),
      el('span', {}, el('strong', { textContent: `${PEOPLE[who][0]}: ` }), toMe(line))))),
    finale(state, act, trust),
    el('div', { className: 'row' },
      !state.cleared && el('a', { className: 'button primary', href: '#/meeting', textContent: 'On to the next day →' }),
      el('a', { className: `button${state.cleared ? ' primary' : ''}`, href: '#/inside', textContent: 'Walk the station' }),
      el('a', { className: 'button', href: '#/office', textContent: 'Back to the office' }))));
}
