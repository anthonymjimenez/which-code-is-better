// Private chats with the crew. You read their reasoning or take their question, and pick your reply.
import { icon } from '../icons.js';
import { helper, notes, post } from '../cheats.js';
import { el, text, button } from '../ui.js';
import { rich } from '../rich.js';
import { PEOPLE, STATUS } from '../story-data.js';
import { optionOrder, storyState, tierOf, byId } from '../story.js';
import { crewIn } from '../talks.js';
import { face, message, begun, ticketHref, chip, myName } from './shared.js';
import { orb } from './ai.js';
import { unseen, deliver } from '../deliver.js';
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
  if (crewIn(state.act.id).includes(who)) return chat(state, who, store);
  location.replace('#/');      // the sidebar is the list of chats
  return el('div');
}

// The question that affects this shift's handover goes to the front of the queue.
const currentOf = (state, c) => c.open.find(x => x.id === state.waitingOn?.id) ?? c.open.find(x => !state.talks.get(x.id)?.right);

let replied = null;       // the talk you just answered: only their answer to that is typed in front of you

function chat(state, who, store) {
  const live = replied;
  replied = null;
  const c = state.crew[who];
  const current = currentOf(state, c);
  const name = PEOPLE[who][0];
  const feed = [el('p', { className: 'dm-start', textContent: `This is the start of your direct messages with ${name}.` })];
  let stem = '', part = 0;
  const add = (node, from) => {
    node.dataset.key = `dm.${stem}.${part++}`;
    if (from) node.dataset.from = from;
    feed.push(node);
  };
  const say = (line, extra) => add(message(who, '', el('p', { textContent: line }), extra), who);
  // Finished talks first, then the one you are on. Later ones wait their turn.
  // Oldest answer first, so the thread reads in the order it happened.
  const answeredAt = [...state.talks.keys()];
  const shown = c.open.filter(x => x !== current && state.talks.get(x.id)?.right).sort((x, y) => answeredAt.indexOf(x.id) - answeredAt.indexOf(y.id));
  let owes = false;       // said once, the first time one of your answers lands with them
  for (const talk of current ? [...shown, current] : shown) {
    const mine = state.talks.get(talk.id);
    const about = byId.get(talk.after);
    stem = talk.id; part = 0;
    if (about) add(el('a', { className: 'unfurl about', href: ticketHref(about) }, chip(`ARES-${about.id}`), el('strong', { textContent: about.title }), text('span', 'muted', 'View ticket →')));
    for (const line of talk.say) say(line);
    if (talk.quote) add(el('blockquote', { className: 'shared-note' }, text('span', '', talk.who === 'okafor' ? 'Forwarded note' : 'Draft comment'), el('p', { textContent: talk.quote })));
    for (const choice of mine?.choices ?? []) {
      const right = choice === talk.answer;
      add(message('you', '', el('p', { textContent: talk.options[choice] }), 'mine'), 'you');
      say(talk.back[choice]);
      add(right ? el('p', { className: 'takeaway' }, rich('span', '', talk.why))
        : el('div', { className: 'ai-aside' }, orb(), el('p', {}, el('strong', { textContent: 'Perfect AI, only visible to you: ' }), 'That one did not land. Have another go; I will know how it went.')));
      if (right && !owes) {
        owes = true;
        add(el('p', { className: 'favour' }, icon('clip', 14), ` ${name} owes you one, and will leave notes on their tickets.`));
      }
    }
  }

  const tried = state.talks.get(current?.id)?.choices ?? [];
  const foot = current
    ? el('div', { className: 'reply' }, text('span', 'reply-label', `Reply to ${name}`),
      [...optionOrder(current.id).map(i => !tried.includes(i) && button(current.options[i], () => { replied = current.id; store.recordStory(current.id, String(i), i === current.answer); }, 'reply-option')),
        helper('Use the answer ▸', () => { replied = current.id; store.recordStory(current.id, String(current.answer), true); })])
    : el('p', { className: 'reply-idle', textContent: c.learned === c.total ? `${name} has nothing more to ask.` : `${name} will message when something comes up.` });

  // What they sent is already there. Their answer to you is the one thing still being typed.
  const thread = feed.filter(n => n.dataset.key?.startsWith(`dm.${live}.`));
  const answer = thread.slice(thread.findLastIndex(n => n.dataset.from === 'you') + 1).find(n => n.dataset.from === who);
  if (!answer) requestAnimationFrame(() => scrollTo(0, document.documentElement.scrollHeight));      // open at the latest message
  const fresh = unseen(feed.slice(1), state.started);      // the opening line is not a message
  if (fresh.length) foot.hidden = true;
  const skip = deliver(fresh, { first: fresh[0] === feed[1], types: n => n === answer, done: () => {
    if (!foot.hidden) return;
    foot.hidden = false;
    // Back to what you said, so their answer and whatever follows read downwards from it.
    requestAnimationFrame(() => answer?.previousElementSibling?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
  } });

  return el('div', { className: 'dms' },
    el('div', { className: 'dm-window' },
      el('div', { className: 'dm-bar' }, el('a', { href: `#/profile/${who}`, title: `${name}'s profile` }, portrait(who, c)), el('div', { className: 'dm-main' }, el('a', { href: `#/profile/${who}` }, el('h1', { textContent: name })),
        text('span', 'muted', `${PEOPLE[who][1]} · ${doing(who, state)}`)), text('span', 'dm-grasp', grasp(c))),
      state.tickets.some(t => t.from === who) && el('div', { className: 'dm-tickets' }, text('span', 'muted', `Waiting on you from ${name}:`),
        state.tickets.filter(t => t.from === who).map(t => el('a', { href: ticketHref(t), textContent: `ARES-${t.id} ${t.title}` }))),
      el('div', { className: 'feed' }, feed),
      skip,
      foot));
}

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
