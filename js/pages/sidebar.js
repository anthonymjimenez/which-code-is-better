// The workspace sidebar: the crew sit under Messages, open tickets under Desk, and the station's name at the bottom.
import { el, text, button } from '../ui.js';
import { PEOPLE } from '../story-data.js';
import { TALKS } from '../acts.js';
import { crewIn } from '../talks.js';
import { WICK, wickHere } from '../secrets.js';
import { face, ticketHref, myName } from './shared.js';
import { PRESENCE } from './crew.js';
import { SIDE_CHANNELS } from '../channels.js';
import { meetingChannels } from '../meetings.js';

// One red dot at a time: whoever matters to this shift, or else whoever your last job gave a question.
export function callingYou(state) {
  if (state.waitingOn) return state.waitingOn.who;
  const asked = x => x.after && state.log.some(l => l.ticket.id === x.after) && !state.talks.get(x.id)?.right;
  return TALKS.findLast(asked)?.who ?? null;
}

export function sidebar(state, started) {
  const here = location.hash || '#/';
  const current = href => (here === href ? { 'aria-current': 'page' } : {});
  document.getElementById('me').replaceChildren(el('a', { className: 'side-item me-link', href: '#/me', ...current('#/me') },
    face('you', 'tiny'), text('span', 'side-label', myName() || 'Your profile')));
  const tickets = !started ? [] : [...state.due.map(t => [t, true]), ...state.tickets.map(t => [t, false])];
  document.getElementById('side-tickets').replaceChildren(...tickets.map(([t, incident]) => {
    const href = ticketHref(t, incident);
    return el('a', { className: `side-item${incident ? ' hot' : ''}`, href, ...current(href) },
      text('span', `side-prio${incident ? ' p0' : t === state.urgent ? ' p1' : ''}`, ''), text('span', 'side-label', t.title));
  }));
  // Day one is the ticket, the crew and the map. The rest shows up once you have made a call.
  const played = started && state.log.length > 0;
  document.getElementById('handbook-link').hidden = !played;
  document.getElementById('log-link').hidden = !played;
  for (const a of document.querySelectorAll('.side-played')) a.hidden = !played;
  document.getElementById('manual-link').hidden = state.act.id < 2 && !state.manual.size;
  document.getElementById('side-channels').replaceChildren(...[...(started ? meetingChannels(state).map(m => [m.id, m.id]) : []), ...(played ? SIDE_CHANNELS : [])].map(([id, name]) => el('a', { className: 'side-item', href: `#/channel/${id}`, ...current(`#/channel/${id}`) },
    text('span', 'side-hash', '#'), text('span', 'side-label', name))));
  const calling = started ? callingYou(state) : null;
  document.getElementById('side-dms').replaceChildren(...(started ? [el('a', { className: 'side-item', href: '#/crew/you', ...current('#/crew/you') }, el('span', { className: 'side-face' }, face('you', 'tiny'), el('i', { className: 'presence on' })), text('span', 'side-label', `${myName() || 'You'} (you)`))] : []), ...[...crewIn(state.act.id), ...(started && wickHere(state) ? [WICK] : [])].map(who => {
    const waiting = who === calling;
    return el('a', { className: `side-item${waiting ? ' unread' : ''}`, href: `#/crew/${who}`, ...current(`#/crew/${who}`) },
      el('span', { className: 'side-face' }, face(who, 'tiny'), el('i', { className: `presence ${PRESENCE[who]}` })),
      text('span', 'side-label', PEOPLE[who][0]), waiting && el('span', { className: 'dm-dot', role: 'img', 'aria-label': 'Waiting on a reply' }));
  }));
}

// Messages folds away, like a channel list. The choice is remembered.
const FOLD = 'wcib.msgs';
const RAIL = 'wcib.rail';
const NAME = 'wcib.station';
const DEFAULT_NAME = 'Ares Station';
const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key, value) => { try { localStorage.setItem(key, value); } catch {} };

export const stationName = () => read(NAME) || DEFAULT_NAME;
export const saveStationName = name => { write(NAME, name.trim()); showName(); };

export function setupRail() {
  const fold = document.getElementById('msgs-toggle');
  const open = on => {
    fold.setAttribute('aria-expanded', on);
    document.getElementById('side-msgs').hidden = !on;
  };
  open(read(FOLD) !== 'closed');
  fold.addEventListener('click', () => {
    const on = fold.getAttribute('aria-expanded') !== 'true';
    write(FOLD, on ? 'open' : 'closed');
    open(on);
  });

  // On a phone the sidebar slides in over the page.
  const menu = document.getElementById('menu');
  const drawer = on => {
    document.body.classList.toggle('nav-open', on);
    menu.setAttribute('aria-expanded', on);
  };
  menu.addEventListener('click', () => drawer(!document.body.classList.contains('nav-open')));
  document.getElementById('scrim').addEventListener('click', () => drawer(false));
  document.getElementById('rail').addEventListener('click', e => { if (e.target.closest('a')) drawer(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') drawer(false); });

  // On a wider screen it collapses to a thin strip, and stays that way.
  const collapse = document.getElementById('collapse');
  const shut = on => {
    document.body.classList.toggle('rail-closed', on);
    collapse.textContent = on ? '»' : '«';
    collapse.title = on ? 'Expand sidebar' : 'Collapse sidebar';
    collapse.setAttribute('aria-label', collapse.title);
    collapse.setAttribute('aria-expanded', !on);
  };
  shut(read(RAIL) === 'closed');
  collapse.addEventListener('click', () => {
    const on = !document.body.classList.contains('rail-closed');
    write(RAIL, on ? 'closed' : 'open');
    shut(on);
  });

  showName();
}

function showName() {
  const name = stationName();
  const rename = button('', edit, 'station-name');
  rename.append(text('span', 'side-label', name), text('span', 'station-edit', 'Rename'));
  document.getElementById('station').replaceChildren(rename);
}

function edit() {
  const input = el('input', { value: stationName(), maxLength: 32, 'aria-label': 'Station name' });
  let done = false;
  const finish = save => {
    if (done) return;
    done = true;
    if (save) write(NAME, input.value.trim());
    showName();
  };
  input.addEventListener('blur', () => finish(true));
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') finish(true);
    if (e.key === 'Escape') { e.stopPropagation(); finish(false); }
  });
  document.getElementById('station').replaceChildren(input);
  input.select();
}
