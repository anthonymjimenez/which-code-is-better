// The story is replayed from saved answers: crew trust, the shift, and what is waiting.
import { acceptedLines } from './path.js';
import { TICKETS, SHIFTS, TALKS, talkById, ERRANDS, HANDOFFS, storyEvals } from './acts.js';
import { ERRAND_TRUST } from './explore-data.js';
import { CREW } from './talks.js';
import { BONUS } from './story-beats.js';
import { INCIDENT, isIncidentId, isFindId } from './ids.js';

export { INCIDENT };

export const START = 50, LOSE = 15, FLOOR = 40, SKIPPED = 3;

// Crew knowledge is how much of what you have talked through has stuck. A crew that understands the
// work forgives more: at full knowledge a mistake costs half the trust, and the station holds 8 lower.
export const softened = (change, share) => (change < 0 ? Math.min(-1, Math.round(change * (1 - share / 2))) : change);
export const breakingPoint = share => LOSE - Math.round(8 * share);
export const tierOf = trust => (trust < 45 ? 'low' : trust < 68 ? 'mid' : 'high');
export const isStory = a => a.kind === 'st';
export const byId = new Map(TICKETS.map(t => [t.id, t]));

export const goodSide = e => e.better;
export const badSide = e => (e.better === 'A' ? 'B' : 'A');
const lineId = s => s.toUpperCase();
const accepted = (e, side, line) => line[0] === side && acceptedLines(e).has(line);
const ORDERS = [[0, 1, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [2, 1, 0], [1, 0, 2]];
export const optionOrder = id => ORDERS[(id * 5 + (id >> 2)) % ORDERS.length];
export const isChoice = kind => kind === 'test' || kind === 'comment' || kind === 'predict';

// Encoded choices: merge "<side><line>" e.g. "aa3" or "u"; approve "ok" or "no<line>";
// hunt and incident "<line>"; test, comment and predict the option number.
export function judge(ticket, e, choice, incident = false) {
  if (incident || ticket.kind === 'hunt') return accepted(e, badSide(e), lineId(choice)) ? 'full' : 'wrong';
  if (isChoice(ticket.kind)) return Number(choice) === ticket.answer ? 'full' : 'wrong';
  if (ticket.kind === 'approve') {
    if (ticket.show === 'good') return choice === 'ok' ? 'full' : 'wrong';
    if (choice === 'ok') return 'wrong';
    return accepted(e, badSide(e), lineId(choice.slice(2))) ? 'full' : 'partial';
  }
  if (lineId(choice[0]) !== e.better) return 'wrong';
  return acceptedLines(e).has(lineId(choice.slice(1))) ? 'full' : 'partial';
}

export function points(ticket, quality, incident, choice) {
  if (incident) return quality === 'full' ? 6 : -10;
  if (isChoice(ticket.kind)) return quality === 'full' ? 5 : -8;
  if (quality === 'full') return 7;
  if (quality === 'partial') return 2;
  return choice === 'u' ? -6 : -12;                 // admitting it costs less than shipping it
}

// Something still broken comes back as an incident: shipped code, or a live bug not yet found.
export const causesIncident = (ticket, choice) => ticket.kind === 'hunt' ||
  (ticket.kind === 'merge' && choice !== 'u') || (ticket.kind === 'approve' && ticket.show === 'bad');

// The fourth ticket depends on the trust the shift started with.
export const shiftTickets = (shift, startTrust) => [...SHIFTS[shift].core, SHIFTS[shift].extra[tierOf(startTrust)]];

export function storyState(evals, attempts) {
  const evalOf = new Map(storyEvals(evals).map(e => [e.id, e]));
  const log = [], slipped = new Set();
  let shift = 0, trust = START, saved = START, restores = 0, answered = new Set(), incidents = [];
  const ticketsNow = () => (SHIFTS[shift] ? shiftTickets(shift, saved) : []);
  const restart = () => { answered = new Set(); incidents = []; };
  const found = new Set();          // things clicked on the station, and errands run
  const talks = new Map();            // talk id -> { choices, right }; kept through restores
  const earned = () => [...talks].reduce((sum, [, x]) => sum + (x.right ? (x.choices.length === 1 ? 2 : 1) : 0), 0);
  const share = () => earned() / (TALKS.length * 2);

  for (const a of [...attempts].filter(isStory).sort((x, y) => x.at - y.at || x.id.localeCompare(y.id))) {
    if (isFindId(a.evalId)) {
      const errand = ERRANDS.find(x => x.id === a.evalId);
      if (errand && !found.has(a.evalId) && log.some(l => l.ticket.id === errand.after)) trust = Math.min(100, trust + ERRAND_TRUST);
      found.add(a.evalId);
      continue;
    }
    const chat = talkById.get(a.evalId);
    if (chat) {
      const mine = talks.get(chat.id) ?? { choices: [], right: false };
      if (!mine.right) { mine.choices.push(Number(a.choice)); mine.right = Number(a.choice) === chat.answer; talks.set(chat.id, mine); }
      continue;
    }
    const incident = isIncidentId(a.evalId);
    const ticket = byId.get(incident ? a.evalId - INCIDENT : a.evalId);
    if (!ticket || !evalOf.has(ticket.eval) || !ticketsNow().includes(ticket.id)) continue;
    const live = incidents.find(i => i.ticket === ticket);
    if (incident ? !live : answered.has(ticket.id)) continue;       // answered twice on two devices

    // Doing other desk work while something urgent waits costs a little. Replying to a message does not.
    const skipped = isChoice(ticket.kind) && !incident ? undefined
      : [...incidents.filter(i => i.wait <= 0).map(i => i.ticket), ...(answered.has(SHIFTS[shift].urgent) ? [] : [byId.get(SHIFTS[shift].urgent)])]
        .find(t => t !== ticket);
    const quality = judge(ticket, evalOf.get(ticket.eval), a.choice, incident);
    const before = trust;
    const change = points(ticket, quality, incident, a.choice) - (skipped ? SKIPPED : 0);
    trust = Math.max(0, Math.min(100, trust + softened(change, share())));
    if (!incident) {
      answered.add(ticket.id);
      for (const i of incidents) i.wait--;
    }
    if (quality === 'wrong') {
      slipped.add(ticket.id);
      if (incident) live.wait = 1;
      else if (causesIncident(ticket, a.choice)) incidents.push({ ticket, wait: 1 });
    } else if (incident) incidents = incidents.filter(i => i !== live);

    const entry = { ticket, incident, quality, before, after: trust, choice: a.choice, at: a.at, shift, startTrust: saved, skipped,
      pending: incidents.some(i => i.ticket === ticket), collapsed: false, checkpoint: false };
    log.push(entry);
    if (trust <= breakingPoint(share())) {
      entry.collapsed = true;
      restores++;
      trust = saved = Math.max(FLOOR, saved);
      restart();
    } else if (!incidents.length && ticketsNow().every(id => answered.has(id))) {
      entry.checkpoint = true;
      // Whoever you helped during the shift pays it back at the handover.
      const helped = !!talks.get(HANDOFFS[shift]?.talk)?.right;
      const bonus = helped ? Math.min(BONUS, 100 - trust) : 0;
      entry.handoff = { helped, bonus };
      trust += bonus;
      shift++;
      saved = trust;
      restart();
    }
  }

  // What is waiting. An incident comes back after one more job, so trouble can pile up, or at once when nothing else is left.
  const fresh = ticketsNow().filter(id => !answered.has(id)).map(id => byId.get(id));
  const tickets = fresh.filter(t => !isChoice(t.kind));
  // Messages alternate with desk work: the next one arrives after another ticket is dealt with.
  const done = ticketsNow().filter(id => answered.has(id)).map(id => byId.get(id));
  const replies = done.filter(t => isChoice(t.kind)).length;
  const asks = done.length - replies > replies || !tickets.length ? fresh.filter(t => isChoice(t.kind)).slice(0, 1) : [];
  const due = incidents.filter(i => i.wait <= 0 || !fresh.length).map(i => i.ticket);
  const urgent = fresh.find(t => t.id === SHIFTS[shift]?.urgent);
  const first = urgent ?? asks[0] ?? tickets[0];
  const next = due[0] ? { ticket: due[0], incident: true } : first ? { ticket: first } : null;
  // The chat that will change the handover, once its ticket has come in and until you have answered it.
  const key = talkById.get(HANDOFFS[shift]?.talk);
  const waitingOn = key && !talks.get(key.id)?.right && answered.has(key.after) ? key : null;
  const errands = ERRANDS.filter(x => !found.has(x.id) && log.some(l => l.ticket.id === x.after));
  // What the side of the story has earned you: each errand run is a spare cell for the test bench,
  // and anyone you have answered well leaves notes on their tickets.
  const cells = ERRANDS.filter(x => found.has(x.id)).length;
  const helpers = new Set([...talks].filter(([, x]) => x.right).map(([id]) => talkById.get(id).who));
  const act = SHIFTS[Math.min(shift, SHIFTS.length - 1)].act;
  return { act, cells, helpers, found, errands, waitingOn, trust, shift, startTrust: saved, restores, log, next, answered, incidents, due, tickets, asks, urgent, slipped,
    cleared: shift === SHIFTS.length, started: log.length > 0, talks, knowledge: share(), breaking: breakingPoint(share()),
    crew: Object.fromEntries(CREW.map(who => {
      const mine = TALKS.filter(x => x.who === who);
      const open = mine.filter(x => !x.after || log.some(l => l.ticket.id === x.after));
      return [who, { open, waiting: open.filter(x => !talks.get(x.id)?.right).length, total: mine.length, learned: mine.filter(x => talks.get(x.id)?.right).length }];
    })) };
}
