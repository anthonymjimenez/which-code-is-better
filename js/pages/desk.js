// The desk: the work. A queue of tickets, and one ticket at a time.
import { el, text, button } from '../ui.js';
import { PEOPLE, SHIFTS, TICKETS } from '../story-data.js';
import { storyState, judge, tierOf, isChoice, byId, shiftTickets, INCIDENT } from '../story.js';
import { stationMap } from './map.js';
import { chip, ticketHref, begun, profile, face, snapshot, code, why, answerText, trustMeter, authorOf, sidesOf } from './shared.js';

const KIND = { merge: 'Two fixes', approve: 'Review', hunt: 'Bug' };
let pick = null, on = null;
export const leaveTicket = () => { pick = null; on = null; };

export function desk({ evals, store, rerender }) {
  const state = storyState(evals, store.storyAttempts());
  if (!state.started && !begun()) { location.replace('#/'); return el('div'); }

  const row = (t, { incident, tag, tone = '', sub, off, extra = '' }) => el('div', { className: `qrow ${extra}` },
    el(off ? 'div' : 'a', { className: 'qlink', ...(!off && { href: ticketHref(t, incident) }) },
      text('span', `prio ${tone}`, tag),
      el('span', { className: 'qmain' }, el('strong', { textContent: t.title }), text('span', 'muted', sub)),
      text('span', 'qsys', t.system)),
    profile(incident ? 'hab' : t.from, face(incident ? 'hab' : t.from, 'small')));
  const open = [
    ...state.due.map(t => row(t, { incident: true, tag: 'P0', tone: 'p0', sub: 'What you shipped is failing', extra: 'hot' })),
    ...[...state.tickets].sort((a, b) => (b === state.urgent) - (a === state.urgent)).map(t =>
      row(t, { tag: t === state.urgent ? 'P1' : 'P2', tone: t === state.urgent ? 'p1' : '', sub: `ARES-${t.id} · ${KIND[t.kind]} · from ${PEOPLE[t.from][0]}` })),
    ...state.incidents.filter(i => !state.due.includes(i.ticket)).map(i => row(i.ticket, { tag: '…', sub: 'Shipped. Something is starting to smoke.', off: true, extra: 'faded' })),
  ];
  const current = state.cleared ? [] : shiftTickets(state.shift, state.startTrust);
  const done = state.log.filter(l => !l.incident && !isChoice(l.ticket.kind) && l.shift === state.shift && current.includes(l.ticket.id) && state.answered.has(l.ticket.id));
  const closed = state.cleared ? state.log.filter(l => !isChoice(l.ticket.kind)).slice(-10) : done;

  return el('div', { className: 'stack desk' },
    el('div', { className: 'chat-head' },
      el('div', {}, el('h1', { textContent: 'Desk' }), text('div', 'muted', state.cleared ? 'Act 1 complete' : `${SHIFTS[state.shift].name} shift · checkpoint ${state.shift + 1} of ${SHIFTS.length}`)),
      trustMeter(state.trust)),
    el('section', { className: 'queue' }, el('h2', { textContent: `Open (${open.length})` }),
      open.length ? open : el('div', { className: 'qrow' }, text('span', 'qmain muted', state.cleared ? 'Nothing left for today.' : 'Desk is clear.'))),
    state.waitingOn && el('a', { className: 'nudge', href: `#/crew/${state.waitingOn.who}`, textContent: `${PEOPLE[state.waitingOn.who][0]} would like an answer before the shift closes →` }),
    state.asks.length > 0 && el('a', { className: 'nudge', href: '#/', textContent: `${PEOPLE[state.asks[0].from][0]} is waiting for a reply in Messages →` }),
    closed.length > 0 && el('section', { className: 'queue' }, el('h2', { textContent: state.cleared ? 'Recently closed' : 'Done this shift' }),
      closed.map(l => row(l.ticket, { incident: l.incident, tag: l.quality === 'wrong' ? '✗' : '✓', tone: l.quality === 'wrong' ? 'p0' : 'ok', sub: answerText(l.ticket, l.incident, l.choice) }))),
    stationMap(state, rerender));
}

export function ticket({ evals, store, rerender }) {
  const state = storyState(evals, store.storyAttempts());
  const id = Number(location.hash.split('/')[2]);
  const incident = id > INCIDENT + 100;
  const t = byId.get(incident ? id - INCIDENT : id);
  const openNow = t && (incident ? state.due.includes(t) : state.tickets.includes(t));
  const entry = t && !openNow ? state.log.findLast(l => l.ticket === t && l.incident === incident) : undefined;
  if (!t || (!openNow && !entry) || (!state.started && !begun())) { location.replace('#/desk'); return el('div'); }
  if (on !== id) { on = id; pick = null; }

  const e = evals.find(x => x.id === t.eval);
  const kind = incident ? 'hunt' : t.kind;
  const low = tierOf(entry ? entry.startTrust : state.startTrust) === 'low';
  const send = value => { pick = null; store.recordStory(id, value, judge(t, e, value, incident) === 'full'); };   // redraws
  const choose = value => { pick = value; rerender(); };
  const tapping = openNow && (kind === 'hunt' || (pick !== null && (kind === 'merge' || pick === 'no')));
  const tap = tapping && (line => send(kind === 'hunt' ? line.toLowerCase() : kind === 'approve' ? `no${line.toLowerCase()}` : `${pick.toLowerCase()}${line.toLowerCase()}`));
  const reveal = !!entry && (entry.quality !== 'wrong' || entry.collapsed || !entry.pending);

  let foot;
  if (openNow) {
    const name = s => PEOPLE[authorOf(t, s)][0];
    const ask = kind === 'hunt' ? ['Tap the line that is causing it.', incident ? 'No blame. Find it first.' : '', []]
      : kind === 'approve' ? (pick === null
        ? ['Does this ship?', '', [button('Approve', () => send('ok'), 'dark'), button('Send back', () => choose('no'), 'dark')]]
        : ['Which line is the problem?', 'Tap it in the code above.', [button('Change my mind', () => choose(null))]])
        : pick === null
          ? ['Which one do you merge?', '', sidesOf(e).map(s => button(`Merge ${name(s)}’s`, () => choose(s), 'dark')).concat(button('I don’t know', () => send('u')))]
          : [`Merging ${name(pick)}’s. Which line decided it?`, 'Tap a line in either fix.', [button('Change my mind', () => choose(null))]];
    foot = el('div', { className: 'composer' }, el('div', {}, el('strong', { textContent: ask[0] }), ask[1] && text('div', 'muted', ask[1])), el('div', { className: 'row' }, ask[2]));
  } else {
    const good = entry.quality !== 'wrong';
    const delta = entry.after - entry.before;
    const status = entry.collapsed ? 'The station went down' : incident ? (good ? 'Resolved' : 'Still broken')
      : entry.quality === 'full' ? 'Closed' : entry.quality === 'partial' ? 'Closed: right call, different line' : entry.pending ? 'Shipped, and it broke' : 'Wrong call';
    foot = el('div', { className: 'stack' },
      el('div', { className: `verdict ${good ? 'good' : 'bad'}`, role: 'status' },
        el('div', {}, el('h2', { textContent: status }), text('p', '', answerText(t, incident, entry.choice))),
        text('span', 'delta', `${delta >= 0 ? '+' : '−'}${Math.abs(delta)} trust`)),
      reveal && why(e, t, true),
      el('div', { className: 'row' }, el('a', { className: 'button primary', href: '#/', textContent: 'See what the crew said' }),
        el('a', { className: 'button', href: '#/desk', textContent: 'Back to desk' }),
        state.crew[t.from].waiting > 0 && el('a', { className: 'button', href: `#/crew/${t.from}`, textContent: `${PEOPLE[t.from][0]} has a question for you` })));
  }

  const meta = (k, v) => el('div', {}, text('dt', '', k), el('dd', {}, v));
  const reporter = incident ? 'hab' : t.from;
  return el('article', { className: 'sheet stack' },
    el('div', { className: 'row between' }, el('a', { href: '#/desk', textContent: '← Desk' }), el('div', { className: 'mini' }, trustMeter(state.trust))),
    el('div', { className: 'row tight' }, chip(incident ? 'Incident' : `ARES-${t.id}`, incident ? 'bad' : ''), chip(t.system)),
    el('h1', { textContent: t.title }),
    el('dl', { className: 'meta' }, meta('Reported by', profile(reporter, face(reporter, 'tiny'), ` ${PEOPLE[reporter][0]}`)),
      meta('Priority', incident ? 'P0 · broken now' : SHIFTS.some(s => s.urgent === t.id) ? 'P1 · do first' : 'P2'),
      meta('Type', incident ? 'Incident' : KIND[kind]), meta('Status', openNow ? 'Waiting on you' : 'Answered')),
    el('div', { className: 'brief' }, el('p', { className: 'desc', textContent: incident ? t.wrong : t.brief }), snapshot(t, incident ? 'hot' : '')),
    low && !incident && el('p', { className: 'hint' }, el('strong', { textContent: 'Note from Marcus: ' }), t.hint),
    code(e, t, incident, { tap, reveal, choice: entry?.choice }),
    foot);
}
