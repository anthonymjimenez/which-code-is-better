// Your own file: badge, record, how the crew are doing with you, and everything you have signed.
import { el, text, button } from '../ui.js';
import { PEOPLE } from '../story-data.js';
import { SHIFTS, talkById } from '../acts.js';
import { spareCells } from '../bench.js';
import { storyState, tierOf, talksIn } from '../story.js';
import { crewIn } from '../talks.js';
import { face, chip, myFace, saveFace, unlockedFaces, ticketHref, answerText, myName, saveName } from './shared.js';
import { stationName, saveStationName } from './sidebar.js';
import { grasp } from './crew.js';
import { facesIn } from '../explore-data.js';
import { myTitle } from '../eggs.js';

const ROLE = { low: 'Senior Reviewer (under watch)', mid: 'Senior Reviewer (acting)', high: 'Lead Reviewer' };
const when = at => new Date(at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

export function me({ evals, store, rerender }) {
  const state = storyState(evals, store.storyAttempts());
  const right = state.log.filter(l => l.quality !== 'wrong').length;
  const answeredTalks = talksIn(state.act.id).filter(t => state.talks.get(t.id)?.right).length;

  const name = el('input', { value: myName(), maxLength: 24, id: 'me-name', placeholder: 'Your name' });
  const station = el('input', { value: stationName(), maxLength: 32, id: 'me-station' });
  const edit = el('form', { className: 'me-edit', onsubmit: e => { e.preventDefault(); saveName(name.value); saveStationName(station.value); rerender(); } },
    el('label', { for: 'me-name' }, 'Name', name), el('label', { for: 'me-station' }, 'Station', station),
    el('button', { type: 'submit', textContent: 'Save' }));

  // Tickets come from the replayed story; crew chats only need their saved answers.
  const tried = new Map();
  const chats = store.storyAttempts().filter(a => talkById.has(a.evalId)).sort((a, b) => a.at - b.at).flatMap(a => {
    const talk = talkById.get(a.evalId), ok = Number(a.choice) === talk.answer;
    if (tried.get(talk.id)) return [];
    tried.set(talk.id, ok);
    return [{ at: a.at, href: `#/crew/${talk.who}`, who: talk.who, title: `Chat with ${PEOPLE[talk.who][0]}`, did: talk.options[Number(a.choice)],
      tag: ok ? 'Landed' : 'Missed', tone: ok ? 'good' : 'bad' }];
  });
  const work = state.log.map(l => ({ at: l.at, href: ticketHref(l.ticket, l.incident), who: l.incident ? 'hab' : l.ticket.from,
    title: `${l.incident ? 'Incident' : `ARES-${l.ticket.id}`} · ${l.ticket.title}`, did: answerText(l.ticket, l.incident, l.choice),
    tag: l.collapsed ? 'Station down' : l.quality === 'full' ? 'Right call' : l.quality === 'partial' ? 'Half right' : 'Missed',
    tone: l.quality === 'wrong' ? 'bad' : 'good', delta: l.after - l.before,
    note: l.checkpoint ? `${SHIFTS[l.shift].name} shift closed${l.handoff.bonus ? ` · crew stepped up, +${l.handoff.bonus} trust` : ''}` : '' }));
  const history = [...work, ...chats].sort((a, b) => b.at - a.at);

  const stat = (n, label) => el('div', { className: 'panel stat' }, text('div', 'big', n), text('div', 'muted', label));
  return el('div', { className: 'stack me' },
    el('section', { className: 'me-card' }, face('you'),
      el('div', { className: 'me-who' }, el('h1', { textContent: myName() || 'Unnamed reviewer' }),
        text('div', 'muted', `${myTitle() ? `“${myTitle()}” · ` : ''}${ROLE[tierOf(state.trust)]} · ${stationName()}`),
        el('a', { href: '#/secrets', textContent: 'Secrets & titles →' })),
      edit),
    el('div', { className: 'grid' }, stat(`${state.trust}`, 'crew trust'), stat(`${right}`, 'calls right'), stat(`${state.log.length - right}`, 'calls missed'),
      stat(`${answeredTalks}/${talksIn(state.act.id).length}`, 'crew questions answered'), stat(`${state.restores}`, 'checkpoint restores'), stat(`${spareCells(state)}`, 'saved testing tokens')),
    el('section', { className: 'panel stack tight' }, el('h2', { textContent: 'Profile picture' }),
      el('div', { className: 'faces' }, [['', 'Standard issue'], ...facesIn(state.act.id)].map(([key, label]) => {
        const have = !key || unlockedFaces(state.found).has(key);
        return el('button', { type: 'button', disabled: !have, 'aria-pressed': String(myFace() === key), onclick: () => { saveFace(key); rerender(); } },
          el('img', { src: key ? `img/avatars/${key}.jpg` : 'img/crew-you.jpg', alt: '', width: 72, height: 72 }),
          text('span', '', have ? label : key === 'crown' ? 'Run every errand' : 'Find it on the station'));
      })),
      el('a', { href: '#/station', textContent: 'Explore the station →' })),
    el('section', { className: 'panel stack tight' }, el('h2', { textContent: 'Your crew' }),
      el('div', { className: 'me-crew' }, crewIn(state.act.id).map(who => el('a', { href: `#/crew/${who}` }, face(who),
        el('span', {}, el('strong', { textContent: PEOPLE[who][0] }), text('span', 'muted', grasp(state.crew[who]))))))),
    el('section', { className: 'panel stack tight' }, el('h2', { textContent: 'History' }),
      history.length ? el('ol', { className: 'history' }, history.map(h => el('li', {},
        face(h.who, 'small'),
        el('div', {}, el('a', { href: h.href, textContent: h.title }), text('p', '', h.did), h.note && text('p', 'muted', h.note),
          text('time', 'muted', when(h.at))),
        el('span', { className: 'me-result' }, chip(h.tag, h.tone), h.delta ? text('span', `mono ${h.delta < 0 ? 'bad' : 'good'}`, `${h.delta > 0 ? '+' : '−'}${Math.abs(h.delta)}`) : null))))
        : text('p', 'muted', 'Nothing signed yet. Your first call will show up here.')),
    startOver(store));
}

// Everything goes: answers (in the account too, if signed in), name, badge and what you have read.
async function wipe(store) {
  await store.sync();
  await store.erase();
  Object.keys(localStorage).filter(key => key.startsWith('wcib.') && key !== 'wcib.v1').forEach(key => localStorage.removeItem(key));
  location.hash = '#/';
  location.reload();
}

// Asked twice, because there is no way back.
function startOver(store) {
  const account = store.user() ? ' It also deletes the answers saved in your account.' : '';
  const note = text('p', 'muted', `Go back to day one: your story, finds, portraits, drill answers and name are all erased.${account}`);
  const row = el('div', { className: 'row' });
  const offer = () => row.replaceChildren(button('Start over…', confirm));
  const confirm = () => row.replaceChildren(el('strong', { textContent: 'Erase everything? This cannot be undone.' }),
    button('Yes, erase it all', () => wipe(store).catch(() => { note.textContent = 'Could not reach your account, so nothing was erased. Try again when you are online.'; offer(); }), 'primary'),
    button('Keep my progress', offer));
  offer();
  return el('section', { className: 'panel stack tight' }, el('h2', { textContent: 'Start over' }), note, row);
}
