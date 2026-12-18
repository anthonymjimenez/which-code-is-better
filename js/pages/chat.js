// Messages: the people. Tickets are announced and reacted to here; questions are answered here.
import { el, text, button } from '../ui.js';
import { PEOPLE, SHIFTS, OPENERS, ENDINGS, COLLAPSE } from '../story-data.js';
import { arrive } from './arrive.js';
import { BEATS, HANDOFFS, handoffByTalk } from '../story-beats.js';
import { TALKS } from '../talks.js';
import { optionOrder, storyState, judge, tierOf, isChoice, byId, shiftTickets } from '../story.js';
import { chip, ticketHref, begun, face, message, snapshot, code, why, answerText, trustMeter, toMe } from './shared.js';

const clock = (shift, n) => `${String(SHIFTS[shift].time + Math.floor(n / 6)).padStart(2, '0')}:${String((n % 6) * 9 + 2).padStart(2, '0')}`;
const divider = (label, tone = '') => el('div', { className: `day ${tone}`, role: 'separator' }, text('span', '', label));

const ticketCard = (t, incident) => el('a', { className: `unfurl${incident ? ' hot' : ''}`, href: ticketHref(t, incident) },
  chip(incident ? 'Incident' : `ARES-${t.id}`, incident ? 'bad' : ''), el('strong', { textContent: t.title }), text('span', 'muted', 'Open on desk →'));

// A crew member writing to you directly, announced where everyone can see it.
function dmCard(state, talk, shift) {
  const done = state.talks.get(talk.id)?.right;
  const pressing = !done && handoffByTalk.get(talk.id) === shift && state.shift === shift && !state.cleared;
  return el('a', { className: `unfurl dmcard${pressing ? ' pressing' : ''}`, href: `#/crew/${talk.who}` }, face(talk.who, 'small'),
    el('strong', { textContent: `${PEOPLE[talk.who][0]} sent you a direct message` }),
    text('span', 'muted', done ? 'Replied' : pressing ? 'Wants an answer before the shift closes →' : 'Open chat →'));
}

// Builds the whole conversation from the saved story. Also used to count unread messages.
export function conversation(evals, state, { started }) {
  const evalOf = new Map(evals.map(e => [e.id, e]));
  const feed = [];
  let shift = -1, n = 0, restored = false;
  const say = (who, line, extra) => feed.push(message(who, clock(shift, n), text('p', '', toMe(line)), extra));

  const openShift = (i, startTrust) => {
    shift = i; n = 0;
    feed.push(divider(`${SHIFTS[i].name} shift · checkpoint ${i + 1} of ${SHIFTS.length}`));
    if (!restored) for (const [who, line] of SHIFTS[i].intro) say(who, line);
    if (i > 0) for (const [who, line] of OPENERS[tierOf(startTrust)]) say(who, line);
    restored = false;
    if (i === 0 && !started) return;
    for (const id of shiftTickets(i, startTrust)) {
      const t = byId.get(id);
      if (!isChoice(t.kind)) feed.push(message(t.from, clock(i, n), [text('p', '', t.ping), snapshot(t), ticketCard(t)]));
    }
  };

  const ask = (t, e, extra, attach) => feed.push(message(t.from, clock(shift, n), [text('p', '', t.brief), snapshot(t),
    t.comment && el('blockquote', { textContent: t.comment }), attach], extra));

  state.log.forEach((entry, index) => {
    const { ticket: t, incident, quality, choice, before, after, collapsed, checkpoint, pending, skipped } = entry;
    if (entry.shift !== shift || restored) openShift(entry.shift, entry.startTrust);
    const e = evalOf.get(t.eval);
    const latest = index === state.log.length - 1;
    const good = quality !== 'wrong';
    const reveal = good || collapsed || !pending;
    n++;
    if (incident) feed.push(message('hab', clock(shift, n), [text('p', '', `INCIDENT. ${t.wrong}`), snapshot(t, 'hot'), ticketCard(t, true)], 'alarm'));
    if (isChoice(t.kind) && !incident) {
      ask(t, e, '', el('details', { className: 'folded', open: latest }, el('summary', { textContent: 'Code' }), code(e, t, false, { reveal })));
      say('you', answerText(t, false, choice), 'mine');
    } else {
      feed.push(el('p', { className: 'system' }, face('you', 'small'), el('a', { href: ticketHref(t, incident), textContent: `You answered ARES-${t.id}: ${answerText(t, incident, choice)}` })));
    }
    const who = incident ? 'okafor' : t.from;
    const line = incident ? (good ? 'Fixed and holding.' : 'That was not it. It is worse now.')
      : t.kind === 'approve' && t.show === 'bad' && quality === 'partial' ? 'Held it back, good. I am not sure that is the line, though.'
        : good ? t.right : t.wrong;
    const delta = after - before;
    feed.push(message(who, clock(shift, n), [text('p', '', line),
      el('div', { className: 'reactions' },
        delta !== 0 && text('span', `react ${delta > 0 ? 'up' : 'down'}`, `${delta >= 0 ? '▲' : '▼'} ${Math.abs(delta)} trust`),
        good && text('span', 'react', after >= 68 ? '🚀 3' : '👍 2'),
        !good && pending && text('span', 'react', '👀 3')),
      isChoice(t.kind) && !incident && why(e, t, latest)]));
    if (good && !incident && t.chime) say(...t.chime);
    if (!collapsed) for (const [p, l] of (good ? incident ? BEATS[t.id].fixed : BEATS[t.id].good : BEATS[t.id].bad) ?? []) say(p, l);
    if (!incident && !collapsed) for (const talk of TALKS.filter(x => x.after === t.id)) feed.push(dmCard(state, talk, entry.shift));
    if (skipped) say(skipped.from, `While you were on that, “${skipped.title}” was still waiting. Urgent means first.`);

    if (collapsed) {
      feed.push(divider('Station down', 'bad'));
      for (const [p, l] of COLLAPSE) say(p, l);
      feed.push(divider('Restored to the last checkpoint'));
      restored = true;
    }
    if (checkpoint) {
      for (const [p, l] of SHIFTS[shift].done) say(p, l);
      const { helped, bonus } = entry.handoff;
      feed.push(divider('Handover'));
      for (const [p, l] of HANDOFFS[shift][helped ? 'yes' : 'no']) say(p, l);
      if (bonus) feed.push(el('p', { className: 'system' }, text('span', 'react up', `▲ ${bonus} trust · your crew stepped up`)));
    }
  });

  if (state.cleared) for (const [who, line] of ENDINGS[tierOf(state.trust)]) feed.push(message(who, '22:10', text('p', '', toMe(line))));
  else {
    if (state.shift !== shift || restored) openShift(state.shift, state.startTrust);
    n++;
    if (started) {
      for (const t of state.due) feed.push(message('hab', clock(shift, n), [text('p', '', `INCIDENT. ${t.wrong}`), snapshot(t, 'hot'), ticketCard(t, true)], 'alarm'));
      for (const t of state.asks) ask(t, evalOf.get(t.eval), 'live', code(evalOf.get(t.eval), t, false));
    }
  }
  return feed;
}

let seen = -1;
export const leaveChat = () => { seen = -1; };

// HAB announces the desk queue once. Click it and it stays gone until something new is filed.
const NOTICE = 'wcib.notice';
const noticed = () => { try { return new Set(localStorage.getItem(NOTICE)?.split(',')); } catch { return new Set(); } };
function workOrder(state, rerender) {
  const jobs = [...state.due.map(t => [`i${t.id}`, t]), ...state.tickets.map(t => [`t${t.id}`, t])];
  const known = noticed();
  if (!jobs.some(([key]) => !known.has(key))) return null;
  const dismiss = () => {
    try { localStorage.setItem(NOTICE, [...known, ...jobs.map(([key]) => key)].join(',')); } catch {}
    rerender();
  };
  const broken = state.due.length > 0;
  const areas = [...new Set(jobs.map(([, t]) => t.system))].join(' · ');
  const line = broken ? 'Something you shipped is failing.'
    : `${jobs.length} work order${jobs.length === 1 ? '' : 's'} filed to your desk.`;
  return el('div', { className: `workorder${broken ? ' alarm' : ''}`, role: 'status' }, face('hab'),
    el('div', {}, el('strong', { textContent: line }), text('span', '', `HAB dispatch · ${areas}`)),
    el('a', { href: '#/desk', textContent: 'Report to desk →', onclick: dismiss }),
    el('button', { type: 'button', textContent: '×', 'aria-label': 'Dismiss', onclick: dismiss }));
}

export function chat({ evals, store, rerender }) {
  const state = storyState(evals, store.storyAttempts());
  const started = state.started || begun();
  if (!started) return arrive(() => { seen = -1; rerender(); });
  const feed = conversation(evals, state, { started });

  const bar = (title, note, actions) => el('div', { className: 'composer' },
    el('div', {}, el('strong', { textContent: title }), note && text('div', 'muted', note)), el('div', { className: 'row' }, [actions].flat(Infinity)));
  let composer;
  if (state.cleared) composer = bar('End of day one.', 'Act 2, Habitat, is being written.', el('a', { className: 'button primary', href: '#/choose', textContent: 'Keep practising in drills' }));
  else if (state.asks.length && !state.due.length) {
    const t = state.asks[0];
    composer = bar(t.kind === 'predict' ? `Reply to ${PEOPLE[t.from][0]}: what happens?` : t.kind === 'test' ? 'Which test would have caught it?' : 'What do you tell Jo?', '',
      optionOrder(t.id).map(i => {
        const b = button(t.options[i], () => store.recordStory(t.id, String(i), judge(t, evals.find(x => x.id === t.eval), String(i)) === 'full'), 'suggest');
        b.id = `opt-${i}`;
        return b;
      }));
  } else composer = workOrder(state, rerender);

  // Land on the newest messages.
  if (seen !== feed.length) {
    seen = feed.length;
    if (state.started) requestAnimationFrame(() => scrollTo(0, document.body.scrollHeight));
  }

  return el('div', { className: 'chat' },
    el('div', { className: 'chat-main' },
      el('div', { className: 'chat-head' },
        el('div', {}, el('h1', { textContent: '# general' }), text('div', 'muted', state.cleared ? 'Act 1 complete' : `Act 1 · ${SHIFTS[state.shift].name} shift`)),
        trustMeter(state.trust)),
      el('div', { className: 'feed' }, feed),
      composer));
}
