// Talking to one person, the same everywhere: in the room with them, on your monitor, on the phone. Their
// face, what they just said, and what you can say back. What was said before is one fold away.
import { el, text, button } from './ui.js';
import { rich } from './rich.js';
import { PEOPLE } from './story-data.js';
import { optionOrder, judge, byId } from './story.js';
import { storyEvals } from './acts.js';
import { helper } from './cheats.js';
import { face, ticketHref, code, toMe } from './pages/shared.js';

let replied = null;                   // what you last said, so their answer is what you see next
export const forget = () => { replied = null; };

const theirs = (line, cls = '') => el('p', { className: `conv-them ${cls}`, textContent: toMe(line) });
const mine = line => el('p', { className: 'conv-me', textContent: line });
const note = talk => talk.quote && el('blockquote', { className: 'conv-quote', textContent: talk.quote });

// The question that affects this shift's handover goes to the front of the queue.
const currentTalk = (state, c) => c?.open.find(x => x.id === state.waitingOn?.id) ?? c?.open.find(x => !state.talks.get(x.id)?.right);
export const hasSomething = (state, who) => state.asks[0]?.from === who || !!currentTalk(state, state.crew[who]) || replied?.who === who;

export function converse(state, who, { store, evals, earlier = false, close }) {
  const c = state.crew[who], name = PEOPLE[who][0];
  const said = [], choices = [];
  const ask = state.asks[0]?.from === who ? state.asks[0] : null;
  const answered = replied?.who === who ? replied : null;
  const talk = answered?.talk ?? (answered ? null : currentTalk(state, c));
  let about = null;
  const stepOn = () => { replied = null; dispatchEvent(new HashChangeEvent('hashchange')); };
  const bye = () => close && button('Step back', () => { replied = null; close(); });

  if (answered?.ask) {
    said.push(mine(answered.text), theirs(answered.right ? answered.ask.right : answered.ask.wrong));
    choices.push(bye());
  } else if (ask && !answered) {
    const e = storyEvals(evals).find(x => x.id === ask.eval);
    const send = (i, right) => { replied = { who, ask, text: ask.options[i], right }; store.recordStory(ask.id, String(i), right); };
    said.push(theirs(ask.brief), ask.comment && el('blockquote', { className: 'conv-quote', textContent: ask.comment }), code(e, ask, false, { reveal: false }));
    choices.push(...optionOrder(ask.id).map(i => button(ask.options[i], () => send(i, judge(ask, e, String(i)) === 'full'), 'conv-say')), helper('Use the answer ▸', () => send(ask.answer, true)), bye());
  } else if (talk) {
    about = byId.get(talk.after);
    const tried = state.talks.get(talk.id)?.choices ?? [];
    const last = tried.at(-1);
    if (answered) {
      const right = last === talk.answer;
      said.push(mine(talk.options[last]), theirs(talk.back[last]),
        right ? el('p', { className: 'conv-why' }, rich('span', '', talk.why)) : el('p', { className: 'conv-why miss', textContent: 'That one did not land. Have another go.' }));
      choices.push(right ? button(currentTalk(state, c) ? `What else, ${name}?` : 'Good', currentTalk(state, c) ? stepOn : () => (close ? (replied = null, close()) : stepOn()), 'primary') : button('Try again', stepOn, 'primary'), bye());
    } else {
      said.push(...talk.say.map(l => theirs(l)), note(talk));
      const send = i => { replied = { who, talk }; store.recordStory(talk.id, String(i), i === talk.answer); };
      choices.push(...optionOrder(talk.id).filter(i => !tried.includes(i)).map(i => button(talk.options[i], () => send(i), 'conv-say')), helper('Use the answer ▸', () => send(talk.answer)), bye());
    }
  } else {
    said.push(el('p', { className: 'conv-them', textContent: c && c.learned === c.total ? 'Nothing more from me. Thank you.' : 'Nothing right now. I will find you.' }));
    choices.push(bye());
  }

  const done = earlier ? (c?.open ?? []).filter(x => x !== talk && state.talks.get(x.id)?.right) : [];
  const lines = el('div', { className: 'conv-lines' }, said);
  if (answered) requestAnimationFrame(() => { lines.scrollTop = lines.scrollHeight; });
  return el('div', { className: 'conv', onclick: e => e.stopPropagation() },
    el('div', { className: 'conv-head' }, face(who), el('span', {}, el('a', { href: `#/profile/${who}`, textContent: name }), text('small', '', PEOPLE[who][1])),
      about && el('a', { className: 'conv-about', href: ticketHref(about), textContent: `About ARES-${about.id}` })),
    done.length > 0 && el('details', { className: 'conv-earlier' }, el('summary', { textContent: `Earlier with ${name} (${done.length})` }),
      done.map(x => el('div', {}, ...x.say.map(l => theirs(l)), mine(x.options[x.answer])))),
    lines,
    el('div', { className: `conv-choices${choices.some(c => c?.classList?.contains('conv-say') && c.textContent.length > 34) ? ' long' : ''}` }, choices));
}
