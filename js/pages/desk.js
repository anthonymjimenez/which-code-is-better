import { icon } from '../icons.js';
import { PROBES, solvedCount } from '../probes.js';
// The desk: the work. A queue of tickets, and one ticket at a time.
import { el, text, button } from '../ui.js';
import { CODE, SHIFTS, TICKETS, storyEvals } from '../acts.js';
import { scene } from '../scenes.js';
import { bench } from '../bench.js';
import { localSource } from '../perfect.js';
import { goodSide, badSide } from '../story.js';
import { PEOPLE, COLLAPSE } from '../story-data.js';
import { storyState, judge, tierOf, isChoice, byId, shiftTickets, INCIDENT } from '../story.js';
import { isIncidentId } from '../ids.js';
import { debrief, openBuddy } from './buddy.js';
import { train } from '../round.js';
import { orb } from './ai.js';
import { bot as habBot } from './habhub.js';
import { roomHref } from './explore.js';
import { conversation } from './chat.js';
import { markRead } from '../deliver.js';
import { AREAS } from '../explore-data.js';
import { ROOMS } from './map.js';
import { objective, stormNow } from './hud.js';
import { ticketHref, begun, profile, face, code, answerText, trustMeter, authorOf, sidesOf, toMe } from './shared.js';
import { spoken } from '../voices.js';

const KIND = { merge: 'Two fixes', approve: 'Review', hunt: 'Bug' };
import { helper as easy, rightChoice } from '../cheats.js';
let pick = null, on = null, landed = null, played = null;
export const leaveTicket = () => { pick = null; on = null; landed = null; played = null; };

// The moment after you decide: the camera wipes from how it was to how it is now, and gets stamped.
function payoff(figure, trustBox, t, entry, incident, settled) {
  const good = entry.quality !== 'wrong';
  const word = entry.collapsed ? 'Station down' : incident ? (good ? 'Resolved' : 'Still broken') : good ? (t.kind === 'hunt' ? 'Fixed' : 'Good call') : 'It broke';
  figure.classList.add('payoff', good ? 'won' : 'lost');
  // Played once. Any redraw after that (a hint, a token, a click) shows how it ended and leaves the show alone.
  if (settled) figure.classList.add('settled');
  figure.append(...[...(settled ? [] : [el('img', { className: 'before', src: `img/scenes/${t.id}-${incident ? 'bad' : 'wait'}.jpg`, alt: '' })]),
    el('span', { className: 'verdict-stamp', textContent: word }),
    el('span', { className: 'verdict-delta', textContent: `${entry.after >= entry.before ? '▲ +' : '▼ −'}${Math.abs(entry.after - entry.before)} trust` }),
    good && localStorage.getItem('wcib.world2') && el('span', { className: 'verdict-rover', textContent: 'Rover charge limit +3%' })].filter(Boolean));
  // The meter starts where it was and moves to where it is.
  const fill = trustBox.querySelector('.bar span');
  if (fill && !settled) { fill.style.width = `${entry.before}%`; setTimeout(() => { fill.style.width = `${entry.after}%`; }, 900); }
}

// Closing a shift is the big beat of the day, so it gets its own card.
function shiftDone(state, entry) {
  const calls = state.log.filter(l => l.shift === entry.shift && !l.collapsed);
  const right = calls.filter(l => l.quality !== 'wrong').length;
  const { act, index, name } = SHIFTS[entry.shift];
  const next = SHIFTS[entry.shift + 1]?.act === act ? SHIFTS[entry.shift + 1] : null;
  return el('section', { className: 'shift-done', role: 'status' },
    text('p', 'eyebrow', 'Checkpoint saved'),
    el('h2', { textContent: `${name} shift closed` }),
    text('p', 'shift-line', `${right} of ${calls.length} calls right · crew trust ${entry.after + (entry.handoff?.bonus ?? 0)} · checkpoint ${index + 1} of ${act.shifts.length}`),
    el('a', { className: 'button primary', href: next ? '#/meeting' : `#/ending/${act.id}`, textContent: next ? `Hear the handover · ${next.name} shift →` : 'See how the day ends →' }));
}

// The queue lives on the station screen now, inside HAB's hub. The old address still works.
export const desk = () => { location.replace('#/home'); return el('div'); };

// What is waiting, in the order to do it. The job HAB points at is marked, so the happy path is never in doubt.
export function queue(state) {
  const start = objective(state).href;
  const row = (t, { incident, tag, tone = '', sub, off, extra = '' }) => el('div', { className: `qrow ${extra}${!off && ticketHref(t, incident) === start ? ' start' : ''}` },
    el(off ? 'div' : 'a', { className: 'qlink', ...(!off && { href: ticketHref(t, incident) }) },
      text('span', `prio ${tone}`, tag),
      el('span', { className: 'qmain' }, el('strong', { textContent: t.title }), text('span', 'muted', sub)),
      text('span', 'qsys', t.system), !off && ticketHref(t, incident) === start && text('span', 'qstart', 'HAB says start here')),
    profile(incident ? 'hab' : t.from, face(incident ? 'hab' : t.from, 'small')));
  const open = [
    ...state.due.map(t => row(t, { incident: true, tag: 'P0', tone: 'p0', sub: 'What you shipped is failing', extra: 'hot' })),
    ...[...state.tickets].sort((a, b) => (b === state.urgent) - (a === state.urgent)).map(t =>
      row(t, { tag: t === state.urgent ? 'P1' : 'P2', tone: t === state.urgent ? 'p1' : '', sub: `ARES-${t.id} · ${KIND[t.kind]} · from ${PEOPLE[t.from][0]}` })),
    ...state.incidents.filter(i => !state.due.includes(i.ticket)).map(i => row(i.ticket, { tag: '…', sub: 'Shipped. Something is starting to smoke.', off: true, extra: 'faded' })),
  ];
  const current = state.cleared ? [] : shiftTickets(state.shift, state.startTrust, state.ever, state.opening);
  const done = state.log.filter(l => !l.incident && !isChoice(l.ticket.kind) && l.shift === state.shift && current.includes(l.ticket.id) && state.answered.has(l.ticket.id));
  const closed = state.cleared ? state.log.filter(l => !isChoice(l.ticket.kind)).slice(-10) : done;
  return el('div', { className: 'stack desk' },
    el('section', { className: 'queue' }, el('h2', { textContent: state.cleared ? state.act.finale.title : `Your desk · ${SHIFTS[state.shift].name} shift · ${open.length} open` }),
      open.length ? open : el('div', { className: 'qrow' }, text('span', 'qmain muted', state.cleared ? 'Nothing left for today.' : state.writing ? 'The last job arrives once the review is written.' : 'Nothing open. Walk the station, or read the manual.')),
      !open.length && !state.cleared && !state.writing && fieldNotes()),
    state.reviews.length > 0 && el('section', { className: 'queue reviews' }, el('h2', { textContent: 'Written reviews' }),
      state.reviews.map(({ review, required, after }) => el('div', { className: `qrow${`#/pr/${review.id}` === start ? ' start' : ''}` },
        el('a', { className: 'qlink', href: `#/pr/${review.id}` },
          text('span', `prio ${required ? 'p1' : ''}`, required ? '✎' : after ? '↺' : '✎'),
          el('span', { className: 'qmain' }, el('strong', { textContent: review.title }),
            text('span', 'muted', required ? `${PEOPLE[review.from][0]} · the last job of the shift waits for this` : after ? `A second look, after “${after.title}” · optional` : `${PEOPLE[review.from][0]} · optional`)),
          text('span', 'qsys', review.system), `#/pr/${review.id}` === start && text('span', 'qstart', 'HAB says start here')),
        profile(review.from, face(review.from, 'small'))))),
    closed.length > 0 && el('details', { className: 'queue' }, el('summary', { textContent: `${state.cleared ? 'Recently closed' : 'Done this shift'} (${closed.length})` }),
      closed.map(l => row(l.ticket, { incident: l.incident, tag: l.quality === 'wrong' ? '✗' : '✓', tone: l.quality === 'wrong' ? 'p0' : 'ok', sub: answerText(l.ticket, l.incident, l.choice) }))));
}

// Losing the station stops everything: the picture, what the crew said, and the way back.
function stationDown(t, lines) {
  // the whole screen: losing the station is not a window you can close
  return el('section', { className: 'cb cb-ending' }, el('article', { className: 'sheet station-down ending', role: 'alert' },
    el('div', { className: 'down-art' }, el('img', { src: `img/scenes/${t.id}-bad.jpg`, alt: '' }), el('h1', { textContent: 'Station down' })),
    lines.map(([who, line], i) => el('p', { className: 'down-line', style: `--i:${i}` }, face(who, 'small'), el('span', {}, el('strong', { textContent: `${PEOPLE[who][0]}: ` }), line))),
    text('p', 'muted', 'Your last checkpoint is safe. This shift starts again, and your testing tokens are refilled.'),
    button('Restore the last checkpoint', () => { landed = null; location.hash = '#/home'; }, 'primary')));
}

// Someone you have answered leaves you a pointer on their tickets. When trust is low Marcus does
// anyway. Otherwise, say who could be helping, so the messages are worth opening.
function note(t, state, low) {
  const people = [t.from, ...(t.authors ?? [])];
  const helper = people.find(who => state.helpers.has(who));
  if (helper) return el('p', { className: 'hint' }, el('strong', {}, icon('clip', 14), ` ${PEOPLE[helper][0]}, who owes you one: `), t.hint);
  if (stormNow(state)) return text('p', 'hint storm-note', 'Storm rules: nobody has time to leave notes. Read it yourself.');
  if (low) return el('p', { className: 'hint' }, el('strong', { textContent: 'Note from Marcus: ' }), t.hint);
  const waiting = people.find(who => state.crew[who]?.waiting);
  return waiting && el('a', { className: 'hint ask', href: `#/crew/${waiting}`, textContent: `${PEOPLE[waiting][0]} is waiting on a reply. Help them and they leave you notes →` });
}

// Perfect AI's IDE: the code, the test runner and Perfect AI itself in one window, so looking and testing are one motion.
function ide(t, incident, editor, term, { tapping, openNow, plug }) {
  return el('section', { className: `pide${term ? ' has-term' : ''}`, 'aria-label': 'Perfect IDE' },
    el('div', { className: 'pide-bar' }, el('span', { className: 'pide-dots', 'aria-hidden': 'true' }), orb(), text('strong', 'gaudy', 'Perfect IDE'),
      text('span', 'pide-file', `ARES-${t.id}${incident ? ' · live' : ''}.js`)),
    editor, term,
    plug,
    el('div', { className: 'pide-status' },
      text('span', '', tapping ? '● Tap the line you mean' : openNow ? (term ? '○ Read it, run it, then decide' : '○ Read it, then decide') : '✓ Decided. The marked lines are the answer'),
      el('button', { type: 'button', className: 'pide-ai', onclick: openBuddy }, '✦ Ask Perfect AI')));
}

export function ticket({ evals, store, rerender, summary }) {
  const state = storyState(evals, store.storyAttempts());
  const id = Number(location.hash.split('/')[2]);
  const incident = isIncidentId(id);
  const t = byId.get(incident ? id - INCIDENT : id);
  const last = state.log.at(-1);
  if (t && landed === id && last?.collapsed && last.ticket === t) return stationDown(t, SHIFTS[last.shift].act.collapse ?? COLLAPSE);
  const openNow = t && (incident ? state.due.includes(t) : state.tickets.includes(t));
  const entry = t && !openNow ? state.log.findLast(l => l.ticket === t && l.incident === incident) : undefined;
  if (!t || (!openNow && !entry) || (!state.started && !begun())) { location.replace('#/home'); return el('div'); }
  if (on !== id) { on = id; pick = null; }

  const e = storyEvals(evals).find(x => x.id === t.eval);
  const kind = incident ? 'hunt' : t.kind;
  const low = tierOf(entry ? entry.startTrust : state.startTrust) === 'low';
  const send = value => { pick = null; landed = id; scrollTo(0, 0); store.recordStory(id, value, judge(t, e, value, incident) === 'full'); };   // redraws
  const choose = value => { pick = value; rerender(); };
  const tapping = openNow && (kind === 'hunt' || (pick !== null && (kind === 'merge' || pick === 'no')));
  const tap = tapping && (line => send(kind === 'hunt' ? line.toLowerCase() : kind === 'approve' ? `no${line.toLowerCase()}` : `${pick.toLowerCase()}${line.toLowerCase()}`));
  const reveal = !!entry && (entry.quality !== 'wrong' || entry.collapsed || !entry.pending);

  let foot, afterwards;
  if (openNow) {
    const name = s => PEOPLE[authorOf(t, s)][0];
    const ask = kind === 'hunt' ? ['Tap the line that is causing it.', incident ? 'No blame. Find it first.' : '', []]
      : kind === 'approve' ? (pick === null
        ? ['Does this ship?', '', [button('Approve', () => send('ok'), 'dark'), button('Send back', () => choose('no'), 'dark')]]
        : ['Which line is the problem?', 'Tap it in the code above.', [button('Change my mind', () => choose(null))]])
        : pick === null
          ? ['Which one do you merge?', '', sidesOf(e).map(s => button(`Merge ${name(s)}’s`, () => choose(s), 'dark')).concat(button('I don’t know', () => send('u')))]
          : [`Merging ${name(pick)}’s. Which line decided it?`, 'Tap a line in either fix.', [button('Change my mind', () => choose(null))]];
    const test = CODE[t.id].runs && !tapping ? [button('Run a test first', () => document.querySelector('.pide .bench')?.scrollIntoView({ behavior: 'smooth', block: 'center' }))] : [];
    foot = el('div', { className: `composer${tapping ? ' tapping' : ''}` }, el('div', {}, el('strong', { textContent: ask[0] }), ask[1] && text('div', 'muted', ask[1])), el('div', { className: 'row' }, test, ask[2], easy('Use the answer ▸', () => send(rightChoice(t, e, incident)))));
  } else {
    const good = entry.quality !== 'wrong';
    const delta = entry.after - entry.before;
    const status = entry.collapsed ? 'The station went down' : incident ? (good ? 'Resolved' : 'Still broken')
      : entry.quality === 'full' ? 'Closed' : entry.quality === 'partial' ? 'Closed: right call, different line' : entry.pending ? 'Shipped, and it broke' : 'Wrong call';
    // The way onward comes first: the next job, or whoever is asking for you.
    const next = state.next;
    const asking = next && isChoice(next.ticket.kind) && !next.incident;
    const onward = entry.checkpoint || entry.collapsed || state.cleared ? null
      : !next && state.writing ? el('a', { className: 'button primary', href: `#/pr/${state.writing.id}`, textContent: `Write the review: ${state.writing.title} →` })
      : !next ? null
      : el('a', { className: 'button primary', href: asking ? '#/' : ticketHref(next.ticket, next.incident),
        textContent: asking ? `${PEOPLE[next.ticket.from][0]} is asking you something →` : next.incident ? 'Go and fix it →' : `Next ticket: ${next.ticket.title} →` });
    // HAB turns up once the job is done: the way onward, with Perfect AI's debrief under him.
    foot = el('div', { className: 'stack' },
      el('div', { className: `verdict ${good ? 'good' : 'bad'}`, role: 'status' },
        el('div', {}, el('h2', { textContent: status }), text('p', '', answerText(t, incident, entry.choice))),
        text('span', 'delta', `${delta >= 0 ? '+' : '−'}${Math.abs(delta)} trust`)),
      entry.checkpoint && shiftDone(state, entry),
      !entry.collapsed && el('a', { className: 'button primary see-room', href: '#/office', textContent: 'Tell the office →' }),
      // One next step on show; the rest is there for whoever wants it.
      !entry.collapsed && (AREAS[t.system] || !entry.checkpoint) && el('details', { className: 'see-more' }, el('summary', { textContent: 'More' }),
        AREAS[t.system] && el('a', { className: 'button see-room', href: roomHref(t.system), textContent: `See it happen: ${ROOMS[t.system].name} →` }),
        !entry.checkpoint && el('a', { className: 'ns-link', href: '#/', textContent: 'See what the crew said' })));
    afterwards = el('div', { className: 'pide-plug' },
      el('section', { className: 'next-stage', 'aria-label': 'HAB: what next' },
        habBot(),
        el('div', { className: 'ns-bubble' }, text('small', '', 'HAB'),
          text('strong', '', onward ? (asking ? `${PEOPLE[next.ticket.from][0]} needs an answer` : next?.incident ? 'Something you shipped is smoking' : entry.checkpoint ? 'Shift closed. Nice work' : next ? 'Done. On to the next' : 'One review left to write') : 'That is the lot for now'),
          el('div', { className: 'row' }, onward))),
      debrief(evals, state, entry, t, e, reveal, () => train(evals, summary, e.mistake, state.shift)));
  }

  // You read the request and the result here, so All hands need not count them as unread.
  markRead(k => k.startsWith(`ping${t.id}.`) || (entry && k.startsWith(`log${entry.at}.`)), conversation(evals, state, { started: true }));

  // What the station is doing now. A wrong call stays broken until its incident is put right.
  const stillOpen = state.incidents.some(i => i.ticket === t);
  const look = openNow ? (incident ? 'bad' : 'wait') : stillOpen || entry.quality === 'wrong' ? 'bad' : 'good';
  // The bench shows only what is actually up for decision, never the answer beside it.
  const sides = kind === 'hunt' ? [[incident ? 'What you shipped' : 'Running now', badSide(e)]]
    : kind === 'approve' ? [[`${PEOPLE[t.from][0]}’s`, t.show === 'good' ? goodSide(e) : badSide(e)]]
      : kind === 'merge' ? sidesOf(e).map(s => [`${PEOPLE[authorOf(t, s)][0]}’s`, s]) : [];
  const reporter = incident ? 'hab' : t.from;
  const tries = `${t.id}${incident ? 'i' : ''}.${state.shift}.${state.restores}`;
  const meter = trustMeter(state.trust);
  const view = scene(t.id, look);
  const landing = !!entry && landed === id && played !== id;
  if (entry && landed === id) { payoff(view, meter, t, entry, incident, !landing); played = id; }
  const prio = incident ? 'p0' : SHIFTS.some(s => s.urgent === t.id) ? 'p1' : 'p2';
  const runs = !!CODE[t.id].runs;
  // Where you are in the job: read, test (when testing is on offer), decide.
  const steps = [['Read the code', 'what does it do?'], ...(runs ? [['Test it', 'spend a token']] : []), ['Decide', tapping ? 'tap the line' : 'make the call']];
  const at = tapping ? steps.length - 1 : 0;
  // One job in front of you: who is asking and why, in their own words, then the code and the decision.
  const words = openNow ? (incident ? CODE[t.id].goal : toMe(spoken(t))) : look === 'good' ? t.right : t.wrong;
  return el('article', { className: `sheet stack tk${openNow ? ' working' : ''}${landing ? ' landing' : ''} ${look}` },
    el('div', { className: 'tk-card' }, view,
      el('div', { className: 'tk-ask' },
        el('h1', { textContent: t.title }),
        el('div', { className: 'tk-say' }, face(reporter, 'small'),
          el('p', {}, el('b', { textContent: `${PEOPLE[reporter][0]}: ` }), words)),
        el('small', { className: 'muted' }, `ARES-${t.id} · ${incident ? 'broken right now' : prio === 'p1' ? 'do this one first' : t.system} · `, profile(reporter, text('span', 'tk-msg', 'Message'))))),
    openNow && el('div', { className: 'tk-want' }, el('p', { className: 'goal' }, el('b', { textContent: 'It should: ' }), CODE[t.id].goal), !incident && note(t, state, low)),
    !openNow && foot,
    ide(t, incident, code(e, t, incident, { tap, reveal, choice: entry?.choice }), openNow && sides.length > 0 && bench(t, tries, sides.map(([name, side]) => [name, localSource(e, t, side)]), state, rerender), { tapping, openNow, plug: openNow ? el('div', { className: 'pide-plug' },
        el('div', { className: 'plug-next solo' }, text('small', '', 'Your move'), foot)) : afterwards }));
}

// When the queue is empty the next thing to do is a field note: a bit of code waiting in a room or out on Mars.
function fieldNotes() {
  const total = Object.keys(PROBES).length;
  return el('div', { className: 'qrow fieldnote' },
    el('span', { className: 'qmain' }, text('strong', '', 'Field notes'), text('span', 'muted', ` ${solvedCount()} of ${total} read. Out on Mars, the rover radios in a bit of code for every place and thing you pass.`)),
    el('a', { className: 'button primary', href: '#/station/world', textContent: 'Get in the rover →' }));
}
