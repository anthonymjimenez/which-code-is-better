// Messages: the people. Tickets are announced and reacted to here; questions are answered here.
import { icon } from '../icons.js';
import { el, text, button } from '../ui.js';
import { PEOPLE, OPENERS, COLLAPSE } from '../story-data.js';
import { SECTIONS, SHIFTS, TALKS, ERRANDS, BEATS, HANDOFFS, handoffByTalk, storyEvals } from '../acts.js';
import { crewIn } from '../talks.js';
import { arrive } from './arrive.js';
import { unseen, foldEarlier, deliver } from '../deliver.js';
import { scene } from '../scenes.js';
import { AREAS } from '../explore-data.js';
import { ROOMS } from './map.js';
import { optionOrder, storyState, judge, tierOf, isChoice, byId, shiftTickets, shiftReview } from '../story.js';
import { helper } from '../cheats.js';
import { OPEN, AFTER } from '../banter.js';
import { chip, ticketHref, begun, face, message, snapshot, code, why, answerText, trustMeter, toMe } from './shared.js';

const clock = (shift, n) => `${String(SHIFTS[shift].time + Math.floor(n / 6)).padStart(2, '0')}:${String((n % 6) * 9 + 2).padStart(2, '0')}`;
const divider = (label, tone = '') => el('div', { className: `day ${tone}`, role: 'separator' }, text('span', '', label));

// The head of each shift: a badge with the hour, the name, and how far through the day you are.
const shiftHead = i => {
  const { name, time, act, index } = SHIFTS[i];
  return el('div', { className: 'shift-head', role: 'separator', 'aria-label': `${name} shift, checkpoint ${index + 1} of ${act.shifts.length}` },
    text('time', '', `${String(time).padStart(2, '0')}:00`), text('strong', '', `${name} shift`),
    el('span', { className: 'pips', 'aria-hidden': 'true' }, act.shifts.map((_, n) => el('i', { className: n < index ? 'done' : n === index ? 'now' : '' }))),
    text('span', '', `Checkpoint ${index + 1}/${act.shifts.length}`));
};

// The end of an act: how it went, and how each of them will remember it.
function finale(state, act, trust) {
  const calls = state.log.filter(l => !l.collapsed && SHIFTS[l.shift].act === act);
  const restores = state.log.filter(l => l.collapsed && SHIFTS[l.shift].act === act).length;
  const errands = act.errands.filter(e => state.found.has(e.id)).length;
  const approved = (act.sections ?? []).filter(s => state.manual.get(s.id)?.merged).length;
  return el('section', { className: 'shift-done final' }, text('p', 'eyebrow', act.finale.eyebrow), el('h2', { textContent: act.finale.title }),
    el('div', { className: 'shift-stats' }, [[`${calls.filter(l => l.quality !== 'wrong').length}/${calls.length}`, 'calls right'], [trust, 'crew trust'], [restores, restores === 1 ? 'restore' : 'restores'], [`${errands}/${act.errands.length}`, 'errands'],
      ...(act.sections ? [[`${approved}/${act.sections.length}`, 'manual']] : [])]
      .map(([value, label]) => el('div', {}, el('strong', { textContent: value }), text('span', '', label)))),
    el('ul', { className: 'epilogue' }, crewIn(act.id).filter(who => act.epilogue[who]).map(who => {
      const helped = act.talks.some(t => t.who === who && state.talks.get(t.id)?.right);
      return el('li', { className: helped ? '' : 'missed' }, face(who, 'small'),
        el('span', {}, el('strong', { textContent: PEOPLE[who][0] }), text('span', '', act.epilogue[who][helped ? 0 : 1])));
    })));
}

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
  const evalOf = new Map(storyEvals(evals).map(e => [e.id, e]));
  const feed = [];
  let shift = -1, n = 0, restored = false, falls = 0, stem = '', part = 0;
  // Every line gets a key that stays the same however often the conversation is rebuilt.
  const add = (node, from, key) => {
    node.dataset.key = key ?? `${stem}.${part++}`;
    if (from) node.dataset.from = from;
    feed.push(node);
  };
  const post = (who, time, body, extra, key) => { const node = message(who, time, body, extra); add(node, who, key); return node; };
  // Small talk is marked, so All hands can fold it away and keep what needs you in front.
  const say = (who, line, extra) => { const node = post(who, clock(shift, n), text('p', '', toMe(line)), extra); if (extra !== 'mine') node.dataset.kind = 'chatter'; return node; };
  // Between jobs the crew just talk: a joke, a grudge, now and then a bit of code to argue over (js/banter.js).
  const banter = (key, lines) => (lines ?? []).forEach(([who, line, bit], i) => post(who, clock(shift, n), [text('p', '', toMe(line)),
    bit && el('pre', { className: 'ban-code' }, el('code', { textContent: bit.code })),
    bit && el('details', { className: 'ban-ans' }, el('summary', { textContent: 'What prints?' }), text('p', '', bit.answer))], 'banter', `ban.${key}.${falls}.${i}`));
  const tries = new Map();          // incident attempts so far, so a second alarm is a new message
  const alarm = (t, time) => post('hab', time, [text('p', '', `INCIDENT. ${t.wrong}`), snapshot(t, 'hot'), ticketCard(t, true)], 'alarm', `inc${t.id}.${falls}.${tries.get(t.id) ?? 0}`);

  const openShift = (i, startTrust) => {
    shift = i; n = 0; stem = `shift${i}.${falls}`; part = 0;
    add(shiftHead(i), null, `head${i}.${falls}`);
    if (!restored) for (const [who, line] of SHIFTS[i].intro) say(who, line);
    if (i > 0) for (const [who, line] of (SHIFTS[i].act.openers ?? OPENERS)[tierOf(startTrust)]) say(who, line);
    if (!restored) banter(`o${i}`, OPEN[i]);
    // The manual arrives with its act, and grows a little every shift.
    const { act, index } = SHIFTS[i];
    if (act.sections) {
      const added = act.sections.filter(s => s.shift === index).length;
      post('hab', clock(i, n), [text('p', '', index ? `${added} more sections have appeared in the manual. Someone has already drawn in the margin.` : `I have opened a shared document: “How We Stay Alive”. ${added} sections are waiting for you.`),
        el('a', { className: 'unfurl', href: '#/manual' }, chip('Shared doc'), el('strong', { textContent: 'How We Stay Alive' }), text('span', 'muted', 'Open the manual →'))], '', `manual.open${i}.${falls}`);
    }
    restored = false;
    if (i === 0 && !started) return;
    for (const id of shiftTickets(i, startTrust, state.ever)) {
      const t = byId.get(id);
      // Only the urgent one comes with a camera still. The rest are a line and a link.
      if (!isChoice(t.kind)) post(t.from, clock(i, n), [text('p', '', t.ping), t.id === SHIFTS[i].urgent && snapshot(t), ticketCard(t)], '', `ping${t.id}.${falls}`);
    }
    // The first errand is asked in the first shift, before any ticket, so the map is never a surprise.
    if (i === 0) for (const e of ERRANDS.filter(x => x.after == null)) {
      const done = state.found.has(e.id);
      post(e.who, clock(i, n), [text('p', '', e.ask), el('a', { className: 'unfurl', href: '#/station' }, chip('Errand', done ? 'good' : ''), el('strong', { textContent: 'Walk the station' }),
        text('span', 'muted', done ? 'Done ✓ · ◈ token earned' : 'Open the map · pays ◈ a token →'))], '', `errand${e.id}`);
      if (done) say(e.who, e.thanks);
    }
  };

  const ask = (t, e, extra, attach) => post(t.from, clock(shift, n), [text('p', '', t.brief),
    t.comment && el('blockquote', { textContent: t.comment }), attach], extra, `ask${t.id}.${falls}`);

  // Act 1 keeps the keys it has always had, so messages already read stay read.
  const closeAct = (act, trust) => {
    const tail = act.id === 1 ? '' : `.${act.id}`;
    act.endings[tierOf(trust)].forEach(([who, line], i) => post(who, '22:10', text('p', '', toMe(line)), '', `end${i}${tail}`));
    add(finale(state, act, trust), null, `endcard${tail}`);
  };

  const merges = SECTIONS.map(s => [s, state.manual.get(s.id)]).filter(([, m]) => m?.merged).sort((a, b) => a[1].at - b[1].at);
  const announce = before => {
    while (merges.length && merges[0][1].at < before) {
      const [s] = merges.shift();
      post('hab', clock(Math.max(shift, 0), n), text('p', '', `Now running your version of “${s.title}”.`), '', `manual.${s.id}`);
    }
  };

  state.log.forEach((entry, index) => {
    announce(entry.at);
    const { ticket: t, incident, quality, choice, before, after, collapsed, checkpoint, pending, skipped } = entry;
    if (entry.shift !== shift || restored) openShift(entry.shift, entry.startTrust);
    const e = evalOf.get(t.eval);
    const latest = index === state.log.length - 1;
    const good = quality !== 'wrong';
    const reveal = good || collapsed || !pending;
    n++;
    stem = `log${entry.at}`; part = 0;
    if (incident) { alarm(t, clock(shift, n)); tries.set(t.id, (tries.get(t.id) ?? 0) + 1); }
    if (isChoice(t.kind) && !incident) {
      ask(t, e, '', el('details', { className: 'folded', open: latest }, el('summary', { textContent: 'Code' }), code(e, t, false, { reveal })));
      say('you', answerText(t, false, choice), 'mine');
    } else {
      add(el('p', { className: 'system' }, face('you', 'small'), el('a', { href: ticketHref(t, incident), textContent: `You answered ARES-${t.id}: ${answerText(t, incident, choice)}` })));
    }
    const who = incident ? 'okafor' : t.from;
    const line = incident ? (good ? 'Fixed and holding.' : 'That was not it. It is worse now.')
      : t.kind === 'approve' && t.show === 'bad' && quality === 'partial' ? 'Held it back, good. I am not sure that is the line, though.'
        : good ? t.right : t.wrong;
    const delta = after - before;
    post(who, clock(shift, n), [text('p', '', line), 
      el('div', { className: 'reactions' },
        delta !== 0 && text('span', `react ${delta > 0 ? 'up' : 'down'}`, `${delta >= 0 ? '▲' : '▼'} ${Math.abs(delta)} trust`),
        good && el('span', { className: 'react' }, icon(tierOf(after) === 'high' ? 'rocket' : 'thumb', 14), tierOf(after) === 'high' ? ' 3' : ' 2'),
        !good && pending && el('span', { className: 'react' }, icon('eye', 14), ' 3')),
      isChoice(t.kind) && !incident && why(e, t, false)]);
    if (!incident && !collapsed) banter(`a${t.id}`, AFTER[t.id]);
    // The crew's chatter after a call lives in #off-shift now, so All hands stays about what you need to know.
    if (!incident && !collapsed) for (const talk of TALKS.filter(x => x.after === t.id && handoffByTalk.has(x.id))) add(dmCard(state, talk, entry.shift), talk.who, `dmcard${talk.id}`);
    // The shift's written review arrives once its urgent job is done.
    const review = shiftReview[entry.shift];
    if (!incident && !collapsed && review && t.id === SHIFTS[entry.shift].urgent && (state.written.get(review.id)?.merged || state.writing?.id === review.id)) {
      const done = state.written.get(review.id)?.merged;
      post(review.from, clock(shift, n), [text('p', '', review.ask), el('a', { className: 'unfurl', href: `#/pr/${review.id}` },
        chip('Written review', done ? 'good' : ''), el('strong', { textContent: review.title }), text('span', 'muted', done ? 'Reviewed ✓' : 'Write your review →'))], '', `review${review.id}`);
      if (done) post(review.from, clock(shift, n), text('p', '', review.thanks), '', `review${review.id}.done`);
    }
    if (!incident && !collapsed) for (const e of ERRANDS.filter(x => x.after === t.id)) {
      const done = state.found.has(e.id);
      post(e.who, clock(shift, n), [text('p', '', e.ask), el('a', { className: 'unfurl', href: `#/station/${AREAS[e.area].slug}` },
        chip('Errand', done ? 'good' : ''), el('strong', { textContent: ROOMS[e.area].name }), text('span', 'muted', done ? 'Done ✓ · ◈ token earned' : 'Go and look · pays ◈ a token →'))]);
      if (done) say(e.who, e.thanks);
    }
    if (skipped) say(skipped.from, `While you were on that, “${skipped.title}” was still waiting. Urgent means first.`);

    if (collapsed) {
      add(divider('Station down', 'bad'));
      for (const [p, l] of SHIFTS[entry.shift].act.collapse ?? COLLAPSE) say(p, l);
      add(divider('Restored to the last checkpoint'));
      restored = true;
      falls++;
    }
    if (checkpoint) {
      for (const [p, l] of SHIFTS[shift].done) say(p, l);
      const { helped, bonus } = entry.handoff;
      if (HANDOFFS[shift]) add(divider('Handover'));
      for (const [p, l] of HANDOFFS[shift]?.[helped ? 'yes' : 'no'] ?? []) say(p, l);
      if (bonus) add(el('p', { className: 'system' }, text('span', 'react up', `▲ ${bonus} trust · your crew stepped up`)));
      const next = SHIFTS[entry.shift + 1];
      if (next && next.act !== SHIFTS[entry.shift].act) closeAct(SHIFTS[entry.shift].act, after + bonus);
    }
  });

  if (state.cleared) {
    const last = state.log.at(-1);
    closeAct(state.act, last.after + (last.handoff?.bonus ?? 0));
    announce(Infinity);
  }
  else {
    if (state.shift !== shift || restored) openShift(state.shift, state.startTrust);
    announce(Infinity);
    n++;
    if (started) {
      for (const t of state.due) alarm(t, clock(shift, n));
      for (const t of state.asks) ask(t, evalOf.get(t.eval), 'live', code(evalOf.get(t.eval), t, false));
    }
  }
  return feed;
}

// HAB announces the desk queue once. Click it and it stays gone until something new is filed.
const NOTICE = 'wcib.notice2';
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
    el('a', { href: '#/home', textContent: 'Report to HAB →', onclick: dismiss }),
    el('button', { type: 'button', textContent: '×', 'aria-label': 'Dismiss', onclick: dismiss }));
}

// Runs of small talk fold into one line. The questions, alarms, errands and results stay out in the open.
function foldChatter(list) {
  const out = [];
  for (let i = 0; i < list.length; i++) {
    if (list[i].dataset?.kind !== 'chatter') { out.push(list[i]); continue; }
    let j = i; while (j < list.length && list[j].dataset?.kind === 'chatter') j++;
    const run = list.slice(i, j);
    if (run.length < 5) { out.push(...run); i = j - 1; continue; }
    const names = [...new Set(run.map(n => PEOPLE[n.dataset.from]?.[0]).filter(Boolean))];
    out.push(el('details', { className: 'chatter' }, el('summary', {}, text('b', '', `${run.length} crew lines`), text('span', '', names.slice(0, 3).join(', ') + (names.length > 3 ? ' and others' : ''))), ...run));
    i = j - 1;
  }
  return out;
}

export function chat({ evals, store, rerender }) {
  const state = storyState(evals, store.storyAttempts());
  const started = state.started || begun();
  if (!started) return arrive(rerender);
  const feed = conversation(evals, state, { started });

  const bar = (title, note, actions) => el('div', { className: 'composer' },
    el('div', {}, el('strong', { textContent: title }), note && text('div', 'muted', note)), el('div', { className: 'row' }, [actions].flat(Infinity)));
  let composer;
  if (state.cleared) composer = bar(state.act.finale.title, 'The station manual stays open.',
    [el('a', { className: 'button primary', href: '#/manual', textContent: 'Open the manual →' }), el('a', { className: 'button', href: '#/choose', textContent: 'Practise in drills' })]);
  else if (state.asks.length && !state.due.length) {
    const t = state.asks[0];
    composer = bar(t.kind === 'predict' ? `Reply to ${PEOPLE[t.from][0]}: what happens?` : t.kind === 'test' ? 'Which test would have caught it?' : 'What do you tell Jo?', '',
      optionOrder(t.id).map(i => {
        const b = button(t.options[i], () => store.recordStory(t.id, String(i), judge(t, storyEvals(evals).find(x => x.id === t.eval), String(i)) === 'full'), 'suggest');
        b.id = `opt-${i}`;
        return b;
      }).concat(helper('Use the answer ▸', () => store.recordStory(t.id, String(t.answer), true))));
    composer.classList.add('answering');
  } else composer = workOrder(state, rerender) ?? (state.writing && !state.tickets.length && !state.due.length
    ? bar(`${PEOPLE[state.writing.from][0]} is waiting for your review`, 'The last job of the shift comes after it.', el('a', { className: 'button primary', href: `#/pr/${state.writing.id}`, textContent: 'Write the review →' })) : null);

  const fresh = unseen(feed, state.started);
  const shown = foldChatter(foldEarlier(feed, fresh));
  // The reply box waits until they have finished talking.
  if (composer && fresh.length) composer.hidden = true;
  const bottom = behavior => scrollTo({ top: document.body.scrollHeight, behavior });
  const skip = deliver(fresh, { types: n => n.dataset.kind !== 'chatter', first: fresh.length === feed.length, done: skipped => {
    if (!fresh.length) return;
    if (composer?.hidden) { composer.hidden = false; composer.classList.add('arriving'); }
    requestAnimationFrame(() => bottom(skipped ? 'auto' : 'smooth'));
  } });
  // Nothing new: land on the latest.
  if (!fresh.length && state.started) requestAnimationFrame(() => scrollTo(0, document.body.scrollHeight));

  return el('div', { className: 'chat' },
    el('div', { className: 'chat-main' },
      el('div', { className: 'chat-head' },
        el('div', {}, el('h1', { textContent: 'All hands' }), text('div', 'muted', state.cleared ? state.act.finale.title : `Act ${state.act.id} · ${SHIFTS[state.shift].name} shift`)),
        trustMeter(state.trust)),
      !state.started && store.hasRetiredStory() && el('p', { className: 'rebuilt', role: 'status', textContent: 'The station has been rebuilt, so your first day starts again. Your drill progress is untouched.' }),
      el('div', { className: 'feed' }, shown),
      skip,
      composer));
}
