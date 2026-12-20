// The station's heads-up display: where and when you are, what is wrong right now, and the next thing to do.
// It sits above every page after the opening, so the game always shows its own loop.
import { endingDue } from '../meetings.js';
import { el, text } from '../ui.js';
import { SHIFTS } from '../acts.js';
import { PEOPLE } from '../story-data.js';
import { shiftTickets, byId, isChoice } from '../story.js';
import { ticketHref } from './shared.js';
import { stationName } from './sidebar.js';
import { roomHref } from './explore.js';
import { ROOMS } from './map.js';

const pad = n => String(n).padStart(2, '0');
export const stormNow = state => !state.cleared && !!SHIFTS[Math.min(state.shift, SHIFTS.length - 1)].storm;

// Act 1 is Sol 1. Act 2 runs over three sols, one per shift (the manual dates its sections the same way).
export const solOf = (shift, act) => (act.id === 2 ? 412 + SHIFTS[shift].index : 1);

// Jobs of this shift, each with what the station is doing about it: waiting, fine, or broken.
export function systems(state) {
  if (state.cleared) return [];
  const mood = new Map();                     // system -> { look, ticket }
  const rank = { good: 0, wait: 1, bad: 2 };
  for (const id of shiftTickets(state.shift, state.startTrust, state.ever, state.opening)) {
    const t = byId.get(id);
    if (!t || isChoice(t.kind)) continue;
    const entry = state.log.findLast(l => l.ticket === t && !l.incident && l.shift === state.shift);
    const broken = state.incidents.some(i => i.ticket === t);
    const look = broken || (entry && entry.quality === 'wrong') ? 'bad' : state.answered.has(t.id) ? 'good' : 'wait';
    const open = state.tickets.includes(t) || state.due.includes(t);
    if (!open && !entry && !broken) continue;               // not on the desk yet
    const was = mood.get(t.system);
    if (!was || rank[look] > rank[was.look]) mood.set(t.system, { look, ticket: t, open });
  }
  return [...mood].map(([name, m]) => ({ name, ...m }));
}

// The single next thing to do, with a picture when there is one.
export function objective(state) {
  const job = (t, incident, kicker) => ({ kicker, title: t.title, href: ticketHref(t, incident), img: `img/scenes/${t.id}-${incident ? 'bad' : 'wait'}.jpg`, who: incident ? 'hab' : t.from });
  const ended = endingDue(state);
  if (ended) return { kicker: 'End of the act', title: 'See how the day went', href: `#/ending/${ended}` };
  if (state.due.length) return job(state.due[0], true, 'On fire');
  if (state.asks.length) return { kicker: 'Waiting on you', title: `${PEOPLE[state.asks[0].from][0]} asked you something`, href: '#/', who: state.asks[0].from };
  if (state.writing && !state.tickets.length) return { kicker: 'Last job of the shift', title: `Write the review: ${state.writing.title}`, href: `#/pr/${state.writing.id}`, who: state.writing.from };
  if (state.urgent) return job(state.urgent, false, 'Do first');
  if (state.tickets.length) return job(state.tickets[0], false, 'Next job');
  if (state.waitingOn) return { kicker: 'Before the shift closes', title: `${PEOPLE[state.waitingOn.who][0]} would like an answer`, href: `#/crew/${state.waitingOn.who}`, who: state.waitingOn.who };
  const errand = state.errands.find(e => !e.tour) ?? state.errands[0];
  // a favour says which room, and takes you there
  if (errand && !state.cleared) return { kicker: 'A favour', title: `${PEOPLE[errand.who][0]} needs a hand in the ${ROOMS[errand.area].name.toLowerCase()}`, href: roomHref(errand.area), who: errand.who };
  if (state.cleared) return { kicker: 'All quiet', title: 'Read the manual, or walk the station', href: state.act.id > 1 ? '#/manual' : '#/inside' };
  return { kicker: 'All quiet', title: 'Walk the station while you wait', href: '#/inside' };
}

// The clock runs a little with every job you finish.
export function clockOf(state) {
  if (state.cleared) return '22:00';
  const shift = SHIFTS[Math.min(state.shift, SHIFTS.length - 1)];
  const done = shiftTickets(state.shift, state.startTrust, state.ever, state.opening).filter(id => state.answered.has(id)).length;
  const minutes = shift.time * 60 + done * 25;
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

export function hud(state, started) {
  const bar = document.getElementById('hud');
  const show = started && !document.body.classList.contains('opening');
  document.body.classList.toggle('storm', show && stormNow(state));
  bar.hidden = !show;
  if (!show) return;

  const shift = SHIFTS[Math.min(state.shift, SHIFTS.length - 1)];
  const current = state.cleared ? [] : shiftTickets(state.shift, state.startTrust, state.ever, state.opening);
  const doneHere = current.filter(id => state.answered.has(id)).length;
  const minutes = shift.time * 60 + doneHere * 25;
  const left = state.tickets.length + state.due.length;
  const next = objective(state);
  const jobs = state.cleared ? null : stormNow(state) ? `Dust storm in ${left} job${left === 1 ? '' : 's'}` : null;

  // On the job itself, or on the desk card that says the same thing, the bar would only repeat it.
  bar.classList.toggle('here', location.hash === next.href || location.hash === '#/office');
  bar.replaceChildren(
    el('div', { className: 'hud-where' },
      el('a', { className: 'hud-station', href: '#/office', title: 'Your desk' }, stationName()),
      text('span', 'hud-sol', `Sol ${solOf(Math.min(state.shift, SHIFTS.length - 1), state.cleared ? SHIFTS[SHIFTS.length - 1].act : shift.act)}`),
      text('span', 'hud-clock', state.cleared ? 'Day done' : `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`),
      !state.cleared && text('span', 'hud-shift', `${shift.name} · ${shift.index + 1}/${shift.act.shifts.length}`),
      jobs && text('span', 'hud-storm', jobs)),
    el('div', { className: 'hud-systems', role: 'list', 'aria-label': 'Station systems' }, systems(state).map(s =>
      el('a', { className: `sys ${s.look}`, role: 'listitem', href: s.open ? ticketHref(s.ticket, state.due.includes(s.ticket)) : '#/inside',
        title: `${s.name}: ${{ good: 'fixed', wait: 'needs a decision', bad: 'broken' }[s.look]}` }, el('i', { 'aria-hidden': 'true' }), text('span', '', s.name)))),
    el('a', { className: 'hud-next', href: next.href }, text('small', '', next.kicker), text('strong', '', next.title), text('span', 'go', '→')));
}
