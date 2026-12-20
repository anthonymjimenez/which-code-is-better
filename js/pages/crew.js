// Private chats with the crew. You read their reasoning or take their question, and pick your reply.
import { icon } from '../icons.js';
import { notes, post } from '../cheats.js';
import { el, text, button } from '../ui.js';
import { PEOPLE, STATUS } from '../story-data.js';
import { storyState, tierOf } from '../story.js';
import { converse } from '../converse.js';
import { crewIn } from '../talks.js';
import { face, message, begun, myName } from './shared.js';
import { WICK, wickHere, visitorsNow } from '../secrets.js';
import { ROOMS } from './map.js';

// Progress is a thin ring round the portrait and a few words, not a score.
export const grasp = c => (c.learned === 0 ? 'New to this' : c.learned === c.total ? 'Thinks like a reviewer' : c.learned * 2 < c.total ? 'Picking it up' : 'Getting sharp');
export const PRESENCE = { okafor: 'on', marcus: 'on', jo: 'on', priya: 'away', hab: 'on', sana: 'on', pim: 'on', wick: 'on' };
const portrait = (who, c, size = '') => el('span', { className: `who-ring ${size}`, style: `--done:${c.learned / c.total}` }, face(who), el('i', { className: `presence ${PRESENCE[who]}` }));
const doing = (who, state) => STATUS[who]?.[tierOf(state.trust)] ?? 'On the ship home, slow signal';

export function crew({ evals, store, rerender }) {
  const state = storyState(evals, store.storyAttempts());
  if (!state.started && !begun()) { location.replace('#/'); return el('div'); }
  const who = location.hash.split('/')[2];
  if (who === 'you') return self(rerender);
  if (who === WICK && wickHere(state)) return wick(state);
  if (crewIn(state.act.id).includes(who)) return chat(state, who, store, evals);
  location.replace('#/');      // the sidebar is the list of chats
  return el('div');
}

// One person, one conversation: the same box you get when you walk up to them (js/converse.js).
const chat = (state, who, store, evals) => el('div', { className: 'dms talk' }, converse(state, who, { store, evals, earlier: true }));

// Wick is not on any ticket. He tells you where the crew are out on the map, which is the whole of his job.
function wick(state) {
  const out = visitorsNow(state);
  const say = line => message(WICK, '', el('p', { textContent: line }));
  const lines = ['hi. i am wick. i live in the walls behind the kitchen. officially i do not exist.',
    'okafor knows. marcus does not. please do not tell marcus. he would want to fix me.',
    state.cleared ? 'the day is done. everyone is inside. even the dust is tired.'
      : out.length ? `right now ${out.map(v => `${PEOPLE[v.who][0]} is out in the ${ROOMS[v.area].name}`).join(' and ')}. go and say hello. people say things outside that they never say on the feed. also: i am on the cameras sometimes. try night vision.`
        : 'nobody is out on the map right now. i will know first when someone is. people wander when they think nobody needs them.'];
  return el('div', { className: 'dms' }, el('div', { className: 'dm-window' },
    el('div', { className: 'dm-bar' }, el('span', { className: 'who-ring' }, face(WICK), el('i', { className: 'presence on' })), el('div', { className: 'dm-main' }, el('h1', { textContent: 'Wick' }),
      text('span', 'muted', PEOPLE[WICK][1]))),
    el('div', { className: 'feed' }, el('p', { className: 'dm-start', textContent: 'This is the start of your direct messages with Wick.' }), lines.map(say))));
}

// Notes to yourself, the way a chat app gives you a thread with your own name on it.
const clock = at => new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
function self(rerender) {
  const name = myName() || 'You';
  const input = el('input', { type: 'text', placeholder: 'Jot something down', autocomplete: 'off', 'aria-label': 'Message to yourself', maxLength: 500 });
  const form = el('form', { className: 'self-compose', onsubmit: ev => { ev.preventDefault(); if (!input.value.trim()) return; post(input.value); rerender(); requestAnimationFrame(() => document.querySelector('.self-compose input')?.focus()); } },
    input, el('button', { type: 'submit', className: 'primary', 'aria-label': 'Send' }, icon('send', 16)));
  const list = notes();
  requestAnimationFrame(() => scrollTo(0, document.documentElement.scrollHeight));
  return el('div', { className: 'dms' }, el('div', { className: 'dm-window' },
    el('div', { className: 'dm-bar' }, el('span', { className: 'who-ring' }, face('you'), el('i', { className: 'presence on' })), el('div', { className: 'dm-main' }, el('h1', { textContent: `${name} (you)` }),
      text('span', 'muted', 'Just for you')), ),
    el('div', { className: 'feed' },
      el('p', { className: 'dm-start', textContent: 'This space is yours. Draft messages, keep a list, jot something down. Only you can see it.' }),
      list.map(n => message('you', clock(n.at), el('p', { textContent: n.text }), 'mine'))),
    form));
}
