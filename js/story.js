// The story is replayed from saved answers: crew trust, the shift, and what is waiting.
import { acceptedLines } from './path.js';
import { TICKETS, SHIFTS, TALKS, talkById, ERRANDS, HANDOFFS, SECTIONS, storyEvals } from './acts.js';
import { judgeSlot, slotsOf } from './act2.js';
import { REVIEWS, COMEBACKS, reviewById, comebackId, judgeStep, stepsOf } from './reviews.js';
import { ERRAND_TRUST } from './explore-data.js';
import { crewIn } from './talks.js';
import { MISSIONS, missionById } from './secrets.js';
import { BONUS } from './story-beats.js';
import { INCIDENT, isIncidentId, isFindId, isSectionId, isReviewId } from './ids.js';

export { INCIDENT };

export const START = 50, LOSE = 15, FLOOR = 40, SKIPPED = 3;
export const SLIP = 2, MERGED = 6;        // the manual: a wrong pick, and a finished section
const sectionById = new Map(SECTIONS.map(s => [s.id, s]));
// The review that belongs to each shift, in the same order as SHIFTS.
export const shiftReview = SHIFTS.map(s => REVIEWS.find(r => r.shift === s.index && Math.floor(r.id / 1000) + 1 === s.act.id) ?? null);

// Crew knowledge is how much of what you have talked through has stuck. A crew that understands the
// work forgives more: at full knowledge a mistake costs half the trust, and the station holds 8 lower.
export const softened = (change, share) => (change < 0 ? Math.min(-1, Math.round(change * (1 - share / 2))) : change);
export const breakingPoint = share => LOSE - Math.round(8 * share);
export const LOW = 45, HIGH = 75, CEILING = 95;
export const tierOf = trust => (trust < LOW ? 'low' : trust < HIGH ? 'mid' : 'high');
// Trust is harder to win the more you have: full value up to 45, then less and less, never past the
// ceiling. Losses are always felt in full, so a high score has to be kept up.
// Answers saved before this moment keep the score they were given at the time, so no published save
// is replayed into a station-down it never had. This is when the change was published.
export const REBALANCED = 1797618349000;
export const gain = (points, trust, at) => {
  if (points <= 0) return points;
  if (at > 1e12 && at < REBALANCED) return Math.min(points, 100 - trust);
  return Math.max(trust < CEILING ? 1 : 0, Math.round(points * Math.min(1, Math.max(0, CEILING - trust) / 50)));
};
export const isStory = a => a.kind === 'st';
const actOfTalk = talk => Math.floor(talk.id / 1000) + 1;
export const talksIn = act => TALKS.filter(t => actOfTalk(t) <= act);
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
// One already answered stays the fourth, so a change to the trust rules never swaps it out of a saved game.
// Everyone starts the first shift on the same trust, so there the fourth job follows how the urgent one went
// (`opening`), and it arrives once that is decided.
export const shiftTickets = (shift, startTrust, ever, opening) => {
  const { core, extra } = SHIFTS[shift];
  const fourth = Object.values(extra).find(id => ever?.has(id)) ?? extra[shift === 0 ? opening : tierOf(startTrust)];
  return fourth ? [...core, fourth] : [...core];
};

export function storyState(evals, attempts) {
  const evalOf = new Map(storyEvals(evals).map(e => [e.id, e]));
  const log = [], slipped = new Set();
  let shift = 0, trust = START, saved = START, restores = 0, answered = new Set(), incidents = [], opening = null;
  const ever = new Set(attempts.filter(isStory).map(a => a.evalId));
  const ticketsNow = () => (SHIFTS[shift] ? shiftTickets(shift, saved, ever, opening) : []);
  const written = new Map();          // review id -> { tried: {step: [picks]}, done: Set, merged }
  // A shift already under way before reviews existed is not held up by one.
  const before = new Set(attempts.filter(a => isStory(a) && a.at > 1e12 && a.at < REBALANCED).map(a => a.evalId));
  const exempt = i => [...SHIFTS[i].core, ...Object.values(SHIFTS[i].extra)].some(id => before.has(id));
  const owed = () => {
    const r = shiftReview[shift];
    return r && !written.get(r.id)?.merged && !exempt(shift) && !answered.has(ticketsNow().at(-1)) ? r : null;
  };
  const restart = () => { answered = new Set(); incidents = []; opening = null; };
  const found = new Set();          // things clicked on the station, and errands run
  const talks = new Map();            // talk id -> { choices, right }; kept through restores
  const manual = new Map();           // section id -> { tried: {slot: [picks]}, done: Set, merged }
  let storyTrust = null;              // what trust was before any work on the manual
  const earned = () => [...talks].reduce((sum, [, x]) => sum + (x.right ? (x.choices.length === 1 ? 2 : 1) : 0), 0);
  const reached = () => SHIFTS[Math.min(shift, SHIFTS.length - 1)].act.id;
  const share = () => earned() / (talksIn(reached()).length * 2);

  for (const a of [...attempts].filter(isStory).sort((x, y) => x.at - y.at || x.id.localeCompare(y.id))) {
    if (isFindId(a.evalId)) {
      const errand = ERRANDS.find(x => x.id === a.evalId);
      if ((errand || missionById.get(a.evalId)) && !found.has(a.evalId) && (!(errand ?? missionById.get(a.evalId)).after || log.some(l => l.ticket.id === (errand ?? missionById.get(a.evalId)).after))) trust += gain(ERRAND_TRUST, trust, a.at);
      found.add(a.evalId);
      continue;
    }
    if (isReviewId(a.evalId)) {
      const review = reviewById.get(a.evalId), judged = review && judgeStep(review, String(a.choice));
      if (!judged) continue;
      const mine = written.get(review.id) ?? { tried: {}, done: new Set(), merged: false };
      written.set(review.id, mine);
      if (mine.done.has(judged.step)) continue;
      (mine.tried[judged.step] ??= []).push(judged.picked);
      // Same stakes as the manual: a slip costs a little and never takes the station down.
      if (!judged.right) trust = Math.max(Math.min(trust, FLOOR), trust + softened(-SLIP, share()));
      else mine.done.add(judged.step);
      if (!mine.merged && stepsOf(review).every(step => mine.done.has(step))) { mine.merged = true; mine.at = a.at; mine.shift = Math.min(shift, SHIFTS.length - 1); trust += gain(MERGED, trust, a.at); }
      continue;
    }
    if (isSectionId(a.evalId)) {
      const section = sectionById.get(a.evalId), judged = section && judgeSlot(section, String(a.choice));
      if (!judged) continue;
      const mine = manual.get(section.id) ?? { tried: {}, done: new Set(), merged: false };
      manual.set(section.id, mine);
      if (mine.done.has(judged.slot)) continue;
      (mine.tried[judged.slot] ??= []).push(judged.picked);
      storyTrust ??= trust;
      // A slip costs a little, but the manual never takes the station down.
      if (!judged.right) trust = Math.max(Math.min(trust, FLOOR), trust + softened(-SLIP, share()));
      else mine.done.add(judged.slot);
      if (!mine.merged && slotsOf(section).every(slot => mine.done.has(slot))) { mine.merged = true; mine.at = a.at; trust += gain(MERGED, trust, a.at); }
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
    trust = Math.max(0, trust + gain(softened(change, share()), trust, a.at));
    if (!incident) {
      answered.add(ticket.id);
      if (shift === 0 && ticket.id === SHIFTS[0].urgent) opening = { full: 'high', partial: 'mid', wrong: 'low' }[quality];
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
      const bonus = helped ? gain(BONUS, trust, a.at) : 0;
      entry.handoff = { helped, bonus };
      trust += bonus;
      shift++;
      saved = trust;
      restart();
    }
  }

  // What is waiting. An incident comes back after one more job, so trouble can pile up, or at once when nothing else is left.
  const locked = shift < SHIFTS.length && owed() ? ticketsNow().at(-1) : null;
  // The fourth job also waits for the ticket that opens the handover chat, so the shift cannot close before you were asked.
  const handover = talkById.get(HANDOFFS[shift]?.talk);
  const held = handover && !talks.get(handover.id)?.right && !answered.has(handover.after) ? ticketsNow()[SHIFTS[shift].core.length] : null;
  const fresh = ticketsNow().filter(id => !answered.has(id) && id !== locked && id !== held).map(id => byId.get(id));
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
  // Oldest first, by when each was asked.
  const askedAt = x => (x.after == null ? 0 : log.findIndex(l => l.ticket.id === x.after));
  const errands = ERRANDS.filter(x => !found.has(x.id) && askedAt(x) >= 0).sort((a, b) => askedAt(a) - askedAt(b));
  // What the side of the story has earned you: each errand run is a spare cell for the test bench,
  // and anyone you have answered well leaves notes on their tickets.
  const cells = ERRANDS.filter(x => found.has(x.id)).length + MISSIONS.filter(x => found.has(x.id)).length
    + [...found].filter(id => id >= 790 && id < 800).length;          // training pays one a shift (habits.js)
  const helpers = new Set([...talks].filter(([, x]) => x.right).map(([id]) => talkById.get(id).who));
  const act = SHIFTS[Math.min(shift, SHIFTS.length - 1)].act;
  // Reviews you can write now: this shift's once its urgent job is done, any you went past, and a second
  // look at whatever caught you in an earlier shift.
  const at = Math.min(shift, SHIFTS.length - 1);
  const open = shiftReview.flatMap((r, i) => {
    if (!r || written.get(r.id)?.merged || i > at) return [];
    const now = i === shift;
    if (now && !exempt(i) && !answered.has(SHIFTS[i].urgent)) return [];
    return [{ review: r, required: now && !exempt(i) }];
  });
  // Second looks start after Act 1, one an act at most, and each idea comes back only once in the whole story.
  const looked = [...written].filter(([id]) => reviewById.get(id).comeback).map(([, m]) => m);
  const actNow = SHIFTS[at].act.id;
  if (actNow > 1 && !looked.some(m => m.merged && SHIFTS[m.shift].act.id === actNow)) {
    const seen = c => [1, 2].some(act => written.get(comebackId(act, c.key))?.merged);
    for (const l of log) {
      if (l.quality !== 'wrong' || l.incident || l.shift >= shift) continue;
      const c = COMEBACKS.find(x => x.tags.includes(evalOf.get(l.ticket.eval).mistake) && !seen(x));
      if (!c) continue;
      open.push({ review: reviewById.get(comebackId(SHIFTS[at].act.id, c.key)), required: false, after: l.ticket });
      break;
    }
  }
  const writing = open.find(x => x.required)?.review ?? null;
  return { opening, reviews: open, writing, written, ever, manual, storyTrust: storyTrust ?? trust, act, cells, helpers, found, errands, waitingOn, trust, shift, startTrust: saved, restores, log, next, answered, incidents, due, tickets, asks, urgent, slipped,
    cleared: shift === SHIFTS.length, started: log.length > 0, talks, knowledge: share(), breaking: breakingPoint(share()),
    crew: Object.fromEntries(crewIn(act.id).map(who => {
      const mine = talksIn(act.id).filter(x => x.who === who);
      const open = mine.filter(x => !x.after || log.some(l => l.ticket.id === x.after));
      return [who, { open, waiting: open.filter(x => !talks.get(x.id)?.right).length, total: mine.length, learned: mine.filter(x => talks.get(x.id)?.right).length }];
    })) };
}
