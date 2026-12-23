// Codebase: the meeting room and the open office. The crew are really there (the Stage); the code stays big and flat on its own pages,
// so everything here is a way in: your monitor, the person who wrote the change, the wall screen.
import { el, text, button } from '../ui.js';
import { PEOPLE } from '../story-data.js';
import { SHIFTS } from '../acts.js';
import { storyState, shiftTickets, optionOrder, judge, tierOf } from '../story.js';
import { crewIn } from '../talks.js';
import { WICK, wickHere, visitorsNow, activeMissions } from '../secrets.js';
import { ROOM_SPOTS } from '../room-spots.js';
import { INSIDE, RING } from '../inside-spots.js';
import { stageFor } from '../stage/bridge.js';
import { slotOf } from '../activity.js';
import { AREAS } from '../explore-data.js';
import { lockedBy } from '../controls.js';
import { sightsSeen } from '../world.js';
import { boardRover } from './world.js';
import { POSTS, COFFEE, DOORS, SEAT_LIFT, ROLE_LINES, PLAN, neighbour, project } from '../codebase-data.js';
import { retro, unsealed } from '../habits.js';
import { walkable, goToDesk } from '../walk.js';
import { openPhone, dropPhone } from '../phone.js';
import { converse, hasSomething, forget } from '../converse.js';
import { voice, greeting, lower, spoken } from '../voices.js';
import { PROFILES } from '../profiles.js';
import { probeState, PROBES, askedYet } from '../probes.js';
import { arriving, greetCrew } from './arrive.js';
import { avatar, chooser } from '../avatar.js';
import { CODE, storyEvals } from '../acts.js';
import { helper } from '../cheats.js';
import { MEETINGS, hold, meetingDue, meetingChannels, endingDue } from '../meetings.js';
import { SIDE_CHANNELS } from '../channels.js';
import { face, ticketHref, myName, toMe, message, begun, code } from './shared.js';
import { objective, systems, clockOf } from './hud.js';
import { queue } from './desk.js';
import { roomStates, STATE, ROOMS } from './map.js';
import { openToYou, habCard } from './habhub.js';
import { roomHref } from './explore.js';
import { addPanel } from '../panels.js';

const name = who => PEOPLE[who]?.[0] ?? (who === 'biscuit' ? 'Biscuit' : who);
const stateOf = context => storyState(context.evals, context.store.storyAttempts());
const played = state => state.log.length > 0;
const shiftOf = state => SHIFTS[Math.min(state.shift, SHIFTS.length - 1)];
const lastCall = state => state.log.findLast(l => !l.collapsed);

// Who is where. The crew are at their desks, except whoever is out on the map with a job for you and one person taking a break.
export function whereabouts(state, slot = slotOf()) {
  const out = new Set(visitorsNow(state).map(v => v.who));
  const busy = new Set(['hab', objective(state).who, lastCall(state)?.ticket.from]);
  const free = crewIn(state.act.id).filter(who => POSTS.lounge[who] && !out.has(who) && !busy.has(who));
  return { out, resting: played(state) && free.length ? free[slot % free.length] : null };
}
let called = null, inSession = false;          // the meeting you called, and whether one is going on
const castOf = (room, state) => {
  const all = Object.keys(POSTS[room]).filter(who => who === 'biscuit' || (who === WICK ? wickHere(state) : crewIn(state.act.id).includes(who)));
  if (room === 'meeting') return inSession ? all : [];
  const { out, resting } = whereabouts(state);
  return all.filter(who => (room === 'lounge' ? who === resting || who === 'biscuit' : who !== resting && !out.has(who)));
};

// ---------------------------------------------------------------- the frame every Codebase screen sits in
const CODEBASE_ROOMS = { meeting: ['Meeting room', '#/meeting'], office: ['Open office', '#/office'], lounge: ['Break room', '#/lounge'] };
// what a room is called, where it is, and whether you can walk in: the one answer the map, the small map and the arrows share
function roomOn(slug, state) {
  if (CODEBASE_ROOMS[slug]) { const [label, href] = CODEBASE_ROOMS[slug]; return { label, href, open: played(state) || slug !== 'lounge', home: true }; }
  const [key, area] = Object.entries(AREAS).find(([, a]) => a.slug === slug);
  if ((area.act ?? 1) > state.act.id) return { key, label: 'Sealed', open: false, sealed: true };
  if (lockedBy(state.found, key)) return { key, label: `${ROOMS[key].name} · door locked`, href: roomHref(key), open: false };
  return { key, label: ROOMS[key].name, href: roomHref(key), open: played(state) };     // the rest of the station opens after your first call
}
const WAYS = [['prev', 'ArrowLeft', [-1, 0], '‹'], ['next', 'ArrowRight', [1, 0], '›'], ['up', 'ArrowUp', [0, -1], '‹'], ['down', 'ArrowDown', [0, 1], '›']];
document.addEventListener('keydown', e => {
  const way = WAYS.find(w => w[1] === e.key);
  if (!way || e.altKey || e.metaKey || e.ctrlKey || e.target.closest?.('input, textarea, select, [contenteditable]') || document.querySelector('.lightbox')) return;
  if (way[2][1] && document.documentElement.scrollHeight > innerHeight + 4) return;          // up and down scroll first
  const link = document.querySelector(`.cb-edge.${way[0]}`);
  if (link) { e.preventDefault(); link.click(); }
});

// the round floor in the middle that is yours
const wing = () => el('i', { className: 'cb-ours', 'aria-hidden': 'true', style: `left:${RING[0]}%;top:${RING[1]}%;width:${RING[2]}%;height:${RING[3]}%` });

let wasOut = null, stood = 'office';           // the room you were last in: where the map says you are
// M opens the map from any room, and M again puts you back where you were.
addEventListener('keydown', e => {
  if (e.key.toLowerCase() !== 'm' || e.altKey || e.metaKey || e.ctrlKey || e.target.closest?.('input, textarea, select, [contenteditable]')) return;
  if (location.hash === '#/inside') { e.preventDefault(); location.hash = stood; }
  else if (document.querySelector('.cb-away .cb-mapkey')) { e.preventDefault(); location.hash = '#/inside'; }
});
function frame(state, here, body, extra = '', at = here) {
  const out = played(state);
  const room = PLAN[at] ? roomOn(at, state) : null;
  const arrows = !room || extra.includes('cb-desk') ? [] : WAYS.map(([cls, , step, mark]) => {
    const slug = neighbour(at, step, s => roomOn(s, state).open); if (!slug) return null;
    const to = roomOn(slug, state);
    return el('a', { className: `cb-edge ${cls}`, href: to.href, title: to.label, 'aria-label': to.label }, el('b', { 'aria-hidden': 'true', textContent: mark }), text('span', '', to.label));
  });
  const walking = !!room && !extra.includes('cb-desk') && !extra.includes('cb-intro');
  if (walking) stood = location.hash;
  const where = [text('strong', 'cb-brand', !room || room.home ? 'Codebase' : 'Station'), room && text('span', '', room.label)];
  // a standup you have not been to comes before the next job: it is where the last shift is talked over
  const due = out && here !== 'meeting' && meetingDue(state);
  const next = due ? { kicker: 'On your calendar', title: `Call the ${due.title.toLowerCase()}`, href: '#/meeting' } : loopNow(state).next;
  const away = !!room && !extra.includes('cb-desk');
  const outside = !!room && !room.home;
  const door = played(state) && !extra.includes('cb-desk') && !extra.includes('cb-intro') && (outside
    ? el('a', { className: 'cb-door-bar', href: '#/office', textContent: '← Back to Codebase' })
    : room && el('a', { className: 'cb-door-bar', href: '#/inside', textContent: 'Out to the station →' }));
  const node = el('section', { className: `cb ${away ? 'cb-away ' : ''}${outside ? 'cb-outer ' : ''}${extra}` },
    el('div', { className: 'cb-bar' },
      walking && out ? el('a', { className: 'cb-crumb cb-mapkey', href: '#/inside', title: 'The map' }, where, el('kbd', { textContent: 'M' }))     // where you are is the way to the map
        : el('span', { className: 'cb-crumb' }, where),
      (!state.cleared || endingDue(state)) && (away ? wordOfMouth(state, next) : el('a', { className: 'cb-next', href: next.href }, text('small', '', next.kicker), text('span', '', next.title))),
      door,
      away && el('button', { type: 'button', className: 'cb-desk-go', onclick: goToDesk }, 'My desk ', el('kbd', { textContent: 'D' })),
      text('span', 'cb-clock', state.cleared ? 'Day done' : `${shiftOf(state).name} · ${clockOf(state)}`)),
    el('div', { className: 'cb-main wide' }, el('div', { className: 'cb-stagewrap' }, body, arrows)));
  if (away && !avatar()) node.append(chooser());
  if (away) {                                                        // say so when you step from one place into the other
    if (wasOut !== null && wasOut !== outside) node.append(el('div', { className: 'cb-cross', 'aria-hidden': 'true' },
      text('strong', '', outside ? 'The station' : 'Codebase'), text('small', '', outside ? 'Out where the code runs' : 'Where the code gets read')));
    wasOut = outside;
  }
  return node;
}

// ---------------------------------------------------------------- the loop
// A shift goes round one circle: stand-up, take a job, read it and decide, then go and see what your call did.
const SEEN = 'wcib.looked';
const seen = () => { try { return JSON.parse(localStorage.getItem(SEEN)) ?? []; } catch { return []; } };
const callKey = l => `${l.ticket.id}.${l.quality}`;
const freshCall = state => state.log.findLast(l => !l.collapsed && l.ticket.right && l.shift >= state.shift - 1) ?? null;
// The call you have not been to look at yet, and the room to look in.
function toSee(state) {
  const call = freshCall(state), slug = call && roomHref(call.ticket.system)?.split('/').pop();
  return call && slug && INSIDE[slug] && roomOn(slug, state).open && !seen().includes(callKey(call)) && !location.hash.startsWith(roomOn(slug, state).href) ? { call, slug } : null;
}
const LOOP = ['Stand up', 'Take a job', 'Read and decide', 'See what changed'];
function loopNow(state) {
  const see = !state.due.length && toSee(state), job = jobOf(state);
  if (meetingDue(state) && (state.shift > 0 || !played(state))) return { at: 0, next: { kicker: 'On your calendar', title: `Call the ${meetingDue(state).title.toLowerCase()}`, href: '#/meeting' } };
  if (see) return { at: 3, next: { kicker: 'See what changed', title: `Go and see the ${(ROOMS[see.call.ticket.system]?.name ?? 'station').toLowerCase()}`, href: roomOn(see.slug, state).href, see: true } };
  const next = objective(state);
  if (!job) return { at: next.href.startsWith('#/pr') || state.asks.length ? 2 : null, next };
  return { at: briefed().includes(job.id) ? 2 : 1, next };
}
const loopStrip = (at, list = 'ol', item = 'li') => el(list, { className: 'cb-loop', 'aria-label': 'How a shift goes' },
  LOOP.map((step, i) => el(item, { className: i === at ? 'now' : '', ...(i === at && { 'aria-current': 'step' }) }, text('i', '', String(i + 1)), text('span', '', step))));
function lastLine(state) {
  const call = freshCall(state);
  if (!call) return null;
  const bad = call.quality === 'wrong';
  return el('span', { className: `cb-last ${bad ? 'bad' : 'good'}` }, el('img', { src: `img/scenes/${call.ticket.id}-${bad ? 'bad' : 'good'}.jpg`, alt: '' }),
    el('span', {}, text('b', '', bad ? 'Your last call broke something' : 'Your last call is holding'), text('small', '', call.ticket.title)));
}

// ---------------------------------------------------------------- word of mouth
// Away from your desk a job reaches you the way it would at work: somebody wants a word, then you go and look.
const BRIEFED = 'wcib.briefed';
const briefed = () => { try { return JSON.parse(localStorage.getItem(BRIEFED)) ?? []; } catch { return []; } };
function jobOf(state) {
  const id = Number(objective(state).href.match(/^#\/ticket\/(\d+)/)?.[1]);
  return id ? [...state.due, ...state.tickets].find(t => t.id === id) ?? null : null;
}
function wordOfMouth(state, next) {
  const t = jobOf(state), line = (kicker, title) => el('span', { className: 'cb-next' }, text('small', '', kicker), text('span', '', title));
  if (next.href === '#/meeting') return line('On your calendar', next.title);
  if (next.see || next.href.startsWith('#/ending')) return el('a', { className: 'cb-next', href: next.href }, text('small', '', next.kicker), text('span', '', next.title));
  if (t && !briefed().includes(t.id) && next.who && next.who !== 'hab') return line('Somebody wants a word', `Find ${name(next.who)}`);
  if (t) return line(next.kicker, `${ROOMS[t.system]?.name ?? 'The station'}, or your desk`);
  return line(next.kicker, next.title);
}
// The person with the job tells you about it, out loud, the first time you go up to them.
function brief(R, state, who) {
  const t = jobOf(state);
  if (!t || objective(state).who !== who || briefed().includes(t.id)) return false;
  const words = toMe(spoken(t));
  R.actors.get(who)?.say(words);
  const card = speech(R, who, words, button('Got it', () => { try { localStorage.setItem(BRIEFED, JSON.stringify([...briefed(), t.id])); } catch {} card.remove(); dispatchEvent(new HashChangeEvent('hashchange')); }, 'primary'));
  const where = ROOMS[t.system]?.name;
  card.querySelector('p').after(text('small', 'muted', `${where ? `${where} · ` : ''}the change is on your computer`));
  return true;
}
// A conversation is a chat window in the room with you, never a panel beside it.
function chat(title, sub, cls, ...children) {
  return el('div', { className: `cb-win ${cls}`, onclick: e => e.stopPropagation() },
    el('div', { className: 'cb-win-head' }, text('strong', '', title), sub && text('small', '', sub)), ...children);
}
function dm(who, words, actions, title = 'Direct message') {
  const said = el('p', { textContent: words });
  const line = who === 'biscuit' ? el('div', { className: 'msg' }, el('div', { className: 'msg-body' }, el('strong', { textContent: name(who) }), said)) : message(who, 'now', said);
  const card = chat(title, who === 'biscuit' ? '' : name(who), 'cb-brief', el('div', { className: 'cb-win-body' }, line), el('div', { className: 'cb-replies' }, ...actions));
  card.setAttribute('role', 'status');
  return card;
}
// where somebody's head is in the picture, in percent, and a bubble placed just above it
function headOf(slug, who) {
  const p = POSTS[slug]?.[who];
  return p ? project([p.x, p.y, p.sit ? 1.55 : 1.9]) : [50, 60];
}
function place(bubble, x, y, below) {
  const left = Math.max(23, Math.min(77, x));
  bubble.classList.toggle('below', !!below);
  Object.assign(bubble.style, { left: `${left}%`, top: below ? `${y}%` : 'auto', bottom: below ? 'auto' : `${Math.min(70, 101 - y)}%` });
  bubble.style.setProperty('--tail', `${Math.max(8, Math.min(92, 50 + (x - left) * 100 / 44))}%`);
}
function speech(R, who, words, ...actions) {
  R.view.querySelector('.cb-brief')?.remove();
  const card = dm(who, words, actions);
  if (POSTS[R.slug]?.[who]) { card.classList.add('over'); place(card, ...headOf(R.slug, who)); }
  R.view.append(card);
  // a long speech over a head near the back would run off the top of the picture: then it hangs from the top instead
  requestAnimationFrame(() => {
    if (card.getBoundingClientRect().top >= R.view.getBoundingClientRect().top + 8) return;
    Object.assign(card.style, { top: '8px', bottom: 'auto' });
    card.classList.add('pinned');
  });
  return card;
}
// Somebody with a question for you gets a conversation at the foot of the picture: you answer them to their face.
let talking = null;                       // { who, at }: an answer redraws the room, and the conversation carries on
function sitWith(R, state, who, context) {
  R.view.querySelector('.cb-brief')?.remove();
  R.view.querySelector('.cb-talking')?.remove();
  talking = { who, at: location.hash };
  const box = el('div', { className: 'cb-talking cb-brief' });
  box.append(converse(state, who, { store: context.store, evals: context.evals, close: () => { talking = null; box.remove(); } }));
  R.view.append(box);
}
const resume = (R, state, context) => { if (talking && talking.at === location.hash) sitWith(R, state, talking.who, context); else { talking = null; forget(); } };
// Everybody else you walk up to just talks. No menu: whatever they need from you, the reading happens at your desk.
function talk(R, state, who, context) {
  if (brief(R, state, who)) return;
  const a = R.actors.get(who);
  if (who !== 'biscuit' && hasSomething(state, who)) { a?.react('wave', 1100); return sitWith(R, state, who, context); }
  if (who === 'biscuit') { speech(R, who, 'Mrrp.', button('Step back', () => R.view.querySelector('.cb-brief')?.remove())); return; }
  const theirs = t => t.from === who;
  const broke = state.due.find(theirs), asked = state.asks.find(theirs), job = state.tickets.find(theirs);
  const errand = state.errands.find(e => e.who === who);
  const v = voice(who), trust = PROFILES[who]?.sees[tierOf(state.trust)];      // idle, they tell you what they think of you
  const words = broke ? v.broke(broke.title)
    : asked ? toMe(asked.brief)
    : state.writing?.from === who ? toMe(state.writing.ask)
    : job ? v.still(job.title)
    : state.crew[who]?.waiting ? v.dm
    : errand ? errand.ask
    : trust ?? ROLE_LINES[who] ?? 'Hi.';
  const wants = broke || asked || job || state.writing?.from === who || state.crew[who]?.waiting;
  a?.react('wave', 1100);
  a?.say(wants ? v.met : greeting(who, state.log.length));
  speech(R, who, words,
    wants && (broke || asked || job || state.writing?.from === who) && button(asked ? 'Answer on your phone' : 'Look on your phone', () => openPhone(broke ? `#/ticket/${broke.id}` : asked ? '#/phoneask' : job ? `#/ticket/${job.id}` : state.crew[who]?.waiting ? `#/crew/${who}` : `#/pr/${state.writing.id}`), 'primary'),
    !(broke || asked || job || state.writing?.from === who) && state.crew[who]?.waiting && button('Read it on your phone', () => openPhone(`#/crew/${who}`), 'primary'),
    button(wants ? 'Not yet' : 'Step back', () => R.view.querySelector('.cb-brief')?.remove()));
}

// ---------------------------------------------------------------- the room itself
// Builds the picture with a button over each person, then brings the 3D stage up behind them. `onPick(who)` is a click on a person.
function room(slug, state, onPick) {
  const view = el('div', { className: 'cb-view' });
  const host = el('div', { className: 'rv-stage' }, el('img', { src: `img/rooms/${slug}.jpg`, alt: slug === 'office' ? 'The open office in Codebase' : 'The Codebase meeting room' }));
  const nodes = new Map();
  for (const who of castOf(slug, state)) {
    const node = el('button', { type: 'button', className: 'cb-who flat', 'data-who': who, 'aria-label': name(who), onclick: e => { e.stopPropagation(); onPick(who); } },
      el('span', { className: 'cb-mark', 'aria-hidden': 'true' }), el('span', { className: 'cb-face', 'aria-hidden': 'true' }, who === 'biscuit' ? null : face(who)), text('span', 'cb-tag', name(who)));
    const p = POSTS[slug][who], [x, y] = project([p.x, p.y, p.loaf ? p.lift + .1 : p.sit ? 1.05 : 1.2]);
    node.style.left = `${x}%`; node.style.top = `${y}%`;
    nodes.set(who, node);
  }
  host.append(...nodes.values());
  for (const [spot, href] of Object.entries(DOORS[slug] ?? {})) {
    const shut = href === '#/lounge' && !played(state), label = { '#/office': 'To the office', '#/meeting': 'To the meeting room', '#/lounge': 'To the break room' }[href];
    host.append(onSpot(slug, spot, el(shut ? 'span' : 'a', { className: `cb-door${shut ? ' shut' : ''}`, ...(shut ? {} : { href }), title: shut ? 'Opens after your first call' : label, 'aria-label': label },
      text('span', '', shut ? 'Locked' : label))));
  }
  view.append(host);
  const api = { view, host, nodes, stage: null, actors: new Map() };
  api.ready = new Promise(done => setTimeout(() => up(api, slug).catch(err => console.warn('Stage unavailable, using the picture:', err)).then(() => done(api)), 0));
  return api;
}

async function up(api, slug) {
  const { view, host, nodes } = api;
  if (!stageFor(slug) || !host.isConnected) return;
  const S = await (await import('../stage/stage.js')).acquire(slug);
  if (!host.isConnected) return;
  api.slug = slug;
  api.stage = S; S.mount(host); S.setLights({ mood: 'day' }); S.coffee = COFFEE[slug];
  const flat = () => { host.classList.remove('stage-on'); S.canvas.remove(); api.stage = null; };
  S.onSlow = flat;
  view.addEventListener('pointermove', e => { const r = host.getBoundingClientRect(); S.setPointer((e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100); });
  view.addEventListener('pointerleave', () => S.setPointer(null));
  const floor = ([x, y]) => { const s = S.nav.snap([x, y]); return [s[0], -s[1]]; };            // a free spot, in the stage's own axes
  for (const [who, node] of nodes) {
    const p = POSTS[slug][who], had = S.actors.get(who), a = had ?? await S.addActor(who, who, [50, 80], null, node);
    node.classList.remove('flat'); a.node = node; api.actors.set(who, a);
    if (had) continue;                                                                            // still where they were
    if (p.loaf) { a.post = { loaf: true }; a.place(p.x, -p.y + .01); a.setPose({ kind: 'loaf', to: [p.x, -p.y], lift: p.lift, yaw: .4 }); a.pose.k = 1; continue; }
    const post = { x: p.x, z: -p.y, sit: p.sit, work: p.work, roam: p.roam, lift: SEAT_LIFT, yaw: p.sit ? p.face * Math.PI / 2 : p.face,
      stand: p.stand ? floor(p.stand) : [p.x, -p.y], visit: p.visit ? floor(p.visit) : null };
    a.post = post; a.home = post.stand;
    if (p.sit) a.seatNow(post); else { a.place(post.x, post.z); a.faceYaw = a.goalYaw = a.yaw = post.yaw; }
  }
  for (const [k, a] of S.actors) if (!nodes.has(k) && !a.player) a.dead = true;                              // gone since last time
  const entry = slug === 'office' && arriving;
  await walkable(S, view, host, entry);
  if (entry && host.isConnected) api.actors.get('okafor')?.react('wave', 1800);
  setTimeout(async () => { for (const other of ['office', 'meeting', 'lounge']) if (other !== slug && stageFor(other)) await (await import('../stage/stage.js')).acquire(other).catch(() => {}); }, 2500);
}

// Something drawn on a screen or a monitor in the picture, placed from where render/rooms.py says it is.
function onSpot(slug, key, node) {
  const [x, y, w, h] = ROOM_SPOTS[slug]?.[key] ?? [50, 30, 30, 20];
  Object.assign(node.style, { left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` });
  return node;
}

// ---------------------------------------------------------------- the office
const REACTED = 'wcib.reacted';
const reacted = () => { try { return Number(localStorage.getItem(REACTED)); } catch { return 0; } };
const sawReaction = at => { try { localStorage.setItem(REACTED, String(at)); } catch {} };

// The first time you are back after a call, the office has heard about it: they turn, wave or jump. What they
// say comes through overheard.js, and the wall screen and the pill already tell you where to go and look.
function react(R, state) {
  const entry = lastCall(state);
  if (!entry || reacted() === entry.at) return;
  sawReaction(entry.at);
  const t = entry.ticket, good = entry.quality !== 'wrong', who = entry.incident ? 'okafor' : t.from;
  R.ready.then(() => {
    const S = R.stage, a = R.actors.get(who);
    if (!S || !a) return;
    if (!good) { S.setLights({ mood: 'day', alarm: true }); setTimeout(() => S.setLights({ mood: 'day' }), 4500); }
    const head = a.root.position.clone(); head.y = 1.1;
    for (const o of R.actors.values()) if (o !== a && o.who !== 'biscuit') { o.lookAt = head; setTimeout(() => { o.lookAt = null; }, 7000); o.react(good ? 'wave' : 'startle', good ? 1500 : 900); }
    a.react(good ? 'wave' : 'startle', 1800);                        // what they say about it comes through overheard.js
  });
}

export function office(context) {
  const state = stateOf(context);
  if (!state.started && !begun()) { location.replace('#/'); return el('div'); }
  const shift = shiftOf(state), next = objective(state), due = meetingDue(state);
  let R;
  R = room('office', state, who => talk(R, state, who, context));

  if (arriving) return greetCrew(R, context.rerender);

  // your own monitor stays quiet: it is just where you sit. What is going on is on the big screen behind you.
  const mine = onSpot('office', 'mine', el('a', { className: 'cb-screen cb-mine', href: '#/computer', 'aria-label': 'Your computer: sit down' },
    text('strong', '', 'CODEBASE'), text('span', 'go', 'Sit down')));
  const open = openToYou(state).length, calling = due && state.shift > 0, loop = loopNow(state);
  const board = el('a', { className: 'cb-wall-screen', href: calling ? '#/meeting' : '#/hub', 'aria-label': `${state.cleared ? 'Day done' : loop.next.title}. ${calling ? 'Go to the meeting room' : 'Open the station hub'}` },
    el('span', { className: 'ws-map', 'aria-hidden': 'true' }, el('img', { src: taskPicture(state, loop), alt: '' })),
    el('span', { className: 'ws-news' },
      text('small', '', state.cleared ? 'Day done' : `${shift.name} shift · ${clockOf(state)}`),
      text('strong', '', state.cleared ? 'Everything is shipped' : loop.next.title),
      text('span', 'go', calling ? 'Meeting room →' : open ? `Station hub · ${open} open →` : 'Station hub →')),
    !state.cleared && loopStrip(loop.at, 'span', 'span'));
  R.host.append(mine, board);
  R.nodes.get(next.who)?.classList.add('wants');
  react(R, state);
  resume(R, state, context);
  // the day is over: Okafor is the one who says so
  const ended = endingDue(state);
  if (ended) R.view.append(dm('okafor', 'That is the act. Before anyone goes to bed, come and hear how it went.', [el('a', { className: 'button primary', href: `#/ending/${ended}`, textContent: 'See how it went →' })]));

  return frame(state, 'office', R.view);
}

// The big screen shows the most urgent task there is: its scene, smoking if you shipped it. A question from someone
// does not replace it. Only with no task open at all does it show the room the next step is in.
const topTask = state => jobOf(state) ?? state.due[0] ?? state.urgent ?? state.tickets[0] ?? null;
function taskPicture(state, loop) {
  const t = topTask(state);
  if (t) return `img/scenes/${t.id}-${state.due.includes(t) ? 'bad' : 'wait'}.jpg`;
  const slug = loop.next.href.startsWith('#/station/') ? loop.next.href.split('/')[2] : null;
  return `img/rooms/${slug ?? 'office'}.jpg`;
}

// ---------------------------------------------------------------- the station hub: the big screen on the office wall
export function hub(context) {
  const state = stateOf(context);
  if (!state.started && !begun()) { location.replace('#/'); return el('div'); }
  const loop = loopNow(state), next = loop.next, open = openToYou(state), due = meetingDue(state);
  const node = el('div', { className: 'cb-hub' },
    el('div', { className: 'cb-hub-head' }, text('strong', '', 'Station hub'),
      el('ul', {}, systems(state).map(x => el('li', { className: x.look }, el('i', { 'aria-hidden': 'true' }), `${x.name} ${{ good: 'fixed', wait: 'waiting', bad: 'broken' }[x.look]}`))),
      el('a', { className: 'cb-close', href: '#/office', textContent: '✕ Close' })),
    !state.cleared && loopStrip(loop.at),
    el('div', { className: 'cb-hub-body' },
      el('a', { className: 'cb-hub-pic', href: due && state.shift > 0 ? '#/meeting' : next.href, 'aria-label': next.title }, el('img', { src: taskPicture(state, loop), alt: '' }),
        text('span', '', topTask(state)?.title ?? next.title)),
      el('div', { className: 'cb-hub-list' },
        el('a', { className: 'cb-hub-next', href: due && state.shift > 0 ? '#/meeting' : next.href },
          text('small', '', due && state.shift > 0 ? 'HAB · On your calendar' : `HAB · ${next.kicker}`),
          text('strong', '', due && state.shift > 0 ? `Call the ${due.title.toLowerCase()}` : next.title), text('span', '', 'Go →')),
        lastLine(state),
        open.length ? open.map(o => habCard(o, false)) : text('p', 'muted', 'Nothing else is waiting. Walk about.'))));
  return frame(state, 'office', node, 'cb-desk cb-hubview');
}

// ---------------------------------------------------------------- your computer: everything that was a menu lives here
export function computer(context) {
  const home = phoneHome(context);
  if (!(stateOf(context).started || begun())) return home;
  home.querySelector('.cb-asks')?.remove();                  // at the computer, questions are answered in all hands
  return atDesk(context, deskHome(stateOf(context), home));
}
// Your screen shows one thing: what to do now. Everything else that is waiting is one fold away.
function deskHome(state, all) {
  const loop = loopNow(state), next = loop.next, t = jobOf(state);
  const asked = !state.due.length && !t && state.asks[0];
  const who = t ? (state.due.includes(t) ? 'hab' : t.from) : asked ? asked.from : next.who ?? 'hab';
  const words = next.see ? 'Your call is out there now. Go and have a look at it.'
    : t ? (state.due.includes(t) ? voice('hab').broke(t.title) : toMe(spoken(t)))
    : asked ? toMe(asked.brief)
    : state.cleared ? 'Everything is shipped. Walk about.' : null;
  const href = next.see || !asked ? next.href : '#/';
  const waiting = state.due.length + state.tickets.length + state.asks.length + state.reviews.length - (t || asked ? 1 : 0);
  return el('div', { className: 'cb-now' },
    loopStrip(loop.at),
    el('article', { className: 'cb-now-card' }, face(who, 'small'),
      el('div', {}, text('small', '', asked && !next.see ? `${name(who)} asked you something` : `${name(who)} · ${next.kicker}`),
        text('h2', '', asked && !next.see ? 'A quick question' : next.title),
        words && text('p', '', words)),
      !state.cleared && el('a', { className: 'button primary', href, textContent: next.see ? 'Go there →' : t ? 'Read it →' : asked ? 'Answer →' : 'Go →' })),
    el('details', { className: 'cb-rest' }, el('summary', { textContent: waiting > 0 ? `Also waiting (${waiting})` : 'Nothing else is waiting' }), all));
}
export function phoneMap(context) {
  const state = stateOf(context);
  return el('div', { className: 'cb-phonemap' }, text('h3', '', 'The station'), el('div', { className: 'cb-pmap' }, el('img', { src: 'img/inside.jpg', alt: '' }), Object.keys(INSIDE).map(slug => {
    const to = roomOn(slug, state), [x, y, w, h] = INSIDE[slug].box;
    return to.open && el('a', { href: to.href, title: to.label, 'aria-label': to.label, style: `left:${x}%;top:${y}%;width:${w}%;height:${h}%` });
  })), el('div', { className: 'cb-rooms' }, Object.keys(INSIDE).map(slug => roomOn(slug, state)).filter(to => to.open).map(to => el('a', { href: to.href, textContent: to.label }))));
}
// what is still being asked about, room by room, most first
function askedAround(state) {
  return Object.entries(AREAS).filter(([key, a]) => (a.act ?? 1) <= state.act.id && !lockedBy(state.found, key)).map(([key, a]) => {
    const open = Object.values(a.spots).filter(s => s.task && askedYet(s.task, state.shift) && !probeState(s.task).right);
    return { href: roomHref(key), room: ROOMS[key].name, left: open.length, first: open[0] };
  }).filter(a => a.left).sort((a, b) => b.left - a.left);
}
// Who wants something from you right now: what the phone buzzes about.
export function waitingOnYou(context) {
  const state = stateOf(context);
  return [
    ...state.due.map(t => ({ key: `due${t.id}`, from: 'HAB', line: voice('hab').broke(t.title), to: `#/ticket/${t.id}` })),
    ...state.asks.map(t => ({ key: `ask${t.id}`, from: name(t.from), line: toMe(t.brief), to: '#/phoneask' })),
    ...state.tickets.map(t => ({ key: `job${t.id}`, from: name(t.from), line: toMe(spoken(t)), to: `#/ticket/${t.id}` })),
    // when nothing is waiting, somebody asks you over to look at something of theirs
    ...(!state.due.length && !state.tickets.length && played(state) ? askedAround(state).slice(0, 1).map(a => ({ key: a.first.task, from: name(PROBES[a.first.task].who), line: voice(PROBES[a.first.task].who).come(lower(a.first.name), a.room), to: a.href })) : []),
  ];
}
export function phoneHome(context) {
  const state = stateOf(context);
  if (!state.started && !begun()) { location.replace('#/'); return el('div'); }
  const due = meetingDue(state), around = played(state) ? askedAround(state) : [];
  return el('div', { className: 'cb-computer' },
    due && state.shift > 0 && el('a', { className: 'cb-due', href: '#/meeting' }, text('strong', '', `Call the ${due.title.toLowerCase()}`), text('span', '', 'In the meeting room →')),
    state.asks.length > 0 && el('a', { className: 'cb-due cb-asks', href: '#/phoneask' }, text('strong', '', `${name(state.asks[0].from)} asked you something`), text('span', '', 'Answer →')),
    queue(state),
    around.length > 0 && el('div', { className: 'cb-links' }, text('h3', '', 'People asking about their things'), around.slice(0, 3).map(a => el('a', { href: a.href, textContent: `${a.room}: ${a.first.name.replace(/^The /, 'the ')}` })), around.length > 3 && text('small', 'muted', `and ${around.length - 3} more rooms, when you pass`)));
}
// The phone is where the running of the day lives: what is next and a way there, the time, and where else you can go.
// Where the next thing is: a room to walk to, and whoever is standing there with it.
function destination(state) {
  const next = loopNow(state).next, job = jobOf(state);
  if (next.href.startsWith('#/station/') || next.href === '#/meeting' || next.href === '#/inside') return { to: next.href };
  if (job && !briefed().includes(job.id) && next.who && next.who !== 'hab') return { to: '#/office', who: next.who };
  if (job && ROOMS[job.system] && !lockedBy(state.found, job.system)) return { to: roomHref(job.system) };
  if (next.href.startsWith('#/crew/')) return { to: '#/office', who: next.who };
  return { to: '#/computer' };
}
function placeName(to) {
  const slug = to.split('/')[2], area = slug && Object.entries(AREAS).find(([, a]) => a.slug === slug);
  return area ? ROOMS[area[0]].name : { '#/office': 'the office', '#/meeting': 'the meeting room', '#/computer': 'your desk', '#/inside': 'the station map' }[to] ?? 'there';
}
function go({ to, who }) {
  dropPhone();
  if (location.hash !== to) location.hash = to; else dispatchEvent(new HashChangeEvent('hashchange'));
  if (!who) return;
  let tries = 0;                                     // walk up to whoever it is, once the room is up
  const walk = setInterval(() => {
    const them = location.hash === to && document.querySelector(`.cb-view [data-who="${who}"]`);
    if (them || ++tries > 20) clearInterval(walk);
    if (them) setTimeout(() => them.click(), 600);
  }, 300);
}
// the line on the phone button itself, so you know what it is about without opening it
export function nextLine(context) {
  const state = stateOf(context);
  if (state.cleared && !endingDue(state)) return '';
  const next = loopNow(state).next, job = jobOf(state);
  return job && !briefed().includes(job.id) && next.who && next.who !== 'hab' ? `Find ${name(next.who)}` : next.title;
}
export const phoneStatus = context => {
  const state = stateOf(context);
  return state.cleared ? { shift: 'Day done', clock: clockOf(state) } : { shift: `${shiftOf(state).name} shift`, clock: clockOf(state) };
};
// who is waiting on an answer from you, a question first
function whoWaits(state) {
  const list = state.asks.map(t => ({ who: t.from, line: toMe(t.brief), href: state.asks[0] === t ? `#/crew/${t.from}` : null }));
  for (const [who, c] of Object.entries(state.crew)) if (c.waiting && !list.some(x => x.who === who)) list.push({ who, line: 'Wants your opinion on something', href: `#/crew/${who}` });
  return list.filter(x => x.href);
}
export function phone(context) {
  const state = stateOf(context);
  if (!(state.started || begun())) return el('div');
  const dest = destination(state), line = nextLine(context), waits = whoWaits(state);
  const jobs = state.due.length + state.tickets.length + (state.writing ? 1 : 0);
  const out = document.querySelector('.cb-away')?.classList.contains('cb-outer');
  const app = (glyph, label, act, badge) => el('button', { type: 'button', className: 'ph-app', onclick: act },
    el('i', { className: `ph-ico ${glyph}`, 'aria-hidden': 'true' }), text('span', '', label), badge ? text('b', '', String(badge)) : null);
  return el('div', { className: 'ph-home-screen' },
    el('div', { className: 'ph-now' },
      text('small', '', line ? 'NEXT UP' : 'ALL QUIET'),
      text('strong', '', line || 'Walk about.'),
      line && button(`Take me to ${dest.who ? name(dest.who) : placeName(dest.to)} ➤`, () => go(dest), 'ph-go')),
    el('div', { className: 'ph-apps' },
      app('tasks', 'Tasks', () => { location.hash = '#/phonetasks'; }, jobs),
      app('msgs', 'Messages', () => { location.hash = '#/phonemsgs'; }, waits.length),
      app('map', 'Map', () => { location.hash = '#/phonemap'; }),
      app('desk', 'My desk', () => go({ to: '#/computer' })),
      out ? app('back', 'Codebase', () => go({ to: '#/office' })) : app('rover', 'Mars', () => { dropPhone(); boardRover(); location.hash = '#/station'; })));
}
export function phoneTasks(context) {
  const page = phoneHome(context);
  page.querySelectorAll('.cb-due').forEach(n => n.remove());
  return page;
}
export function phoneMsgs(context) {
  const state = stateOf(context), waits = whoWaits(state);
  return el('div', { className: 'ph-msgs' }, text('h3', '', 'Messages'),
    waits.length ? waits.map(w => el('a', { href: w.href }, face(w.who, 'small'), el('span', {}, text('b', '', name(w.who)), text('small', '', w.line))))
      : text('p', '', 'Nobody is waiting on you.'),
    text('p', 'ph-note', 'The whole record is on your computer, under Messages.'));
}
// One question, answered from wherever you are standing.
export function phoneAsk(context) {
  const state = stateOf(context), t = state.asks[0];
  if (!t) return el('div', { className: 'cb-ask' }, text('p', '', 'Sent. Nothing else is waiting on an answer.'), el('a', { href: '#/phone', textContent: 'Back to your tasks' }));
  const e = storyEvals(context.evals).find(x => x.id === t.eval);
  const send = (i, right) => context.store.recordStory(t.id, String(i), right);
  return el('div', { className: 'cb-ask' },
    el('div', { className: 'cb-card-head' }, face(t.from), text('strong', '', name(t.from))),
    text('p', '', toMe(t.brief)), t.comment && el('blockquote', { textContent: t.comment }), code(e, t, false, { reveal: false }),
    optionOrder(t.id).map(i => button(t.options[i], () => send(i, judge(t, e, String(i)) === 'full'), 'suggest')),
    helper('Use the answer ▸', () => send(t.answer, true)));
}

// ---------------------------------------------------------------- the break room
export function lounge(context) {
  const state = stateOf(context);
  if (!played(state)) { location.replace('#/office'); return el('div'); }
  const { resting } = whereabouts(state);
  let R;
  R = room('lounge', state, who => talk(R, state, who, context));
  resume(R, state, context);
  return frame(state, 'lounge', R.view);
}

// ---------------------------------------------------------------- the meeting room
let held = null;                      // the meeting in progress, so a redraw never starts it over
const stamp = (m, i) => `${String(SHIFTS[m.shift].time).padStart(2, '0')}:${String(i).padStart(2, '0')}`;

export function meeting(context) {
  const state = stateOf(context);
  if (!state.started && !begun()) { location.replace('#/'); return el('div'); }
  const due = meetingDue(state), m = due ?? meetingChannels(state).at(-1) ?? MEETINGS[0];
  const first = m.shift === 0 && !!due;
  if (held?.node.isConnected) return held.node;
  // The room is empty until a meeting is called. Only the kickoff, the day you arrive, is waiting for you.
  inSession = !!due && ((first && !played(state)) || called === due.id);
  if (!inSession) return emptyRoom(state, due, context);
  called = null;

  const present = castOf('meeting', state);
  const script = [...retro(context.evals, unsealed(state), m.shift), ...m.lines];
  const job = state.due[0] ?? state.urgent ?? state.tickets[0];
  const screen = onSpot('meeting', 'screen', el('div', { className: 'cb-screen cb-wall' }));
  const show = what => {
    if (what === 'priya') return screen.replaceChildren(el('div', { className: 'cb-call' }, face('priya'), el('div', {}, text('strong', '', 'Priya'), text('small', '', 'On the ship home · slow signal'))));
    if (what === 'ticket' && job) return screen.replaceChildren(el('div', { className: 'cb-ticket' }, el('img', { src: `img/scenes/${job.id}-${state.due.includes(job) ? 'bad' : 'wait'}.jpg`, alt: '' }),
      el('div', {}, text('small', '', state.due.includes(job) ? 'On fire' : 'Urgent'), text('strong', '', job.title))));
    screen.replaceChildren(el('div', { className: 'cb-title' }, text('strong', '', m.title), text('small', '', 'Codebase · how we ship: read it, run it, decide')));
  };

  // The standup is a conversation in the room: whoever has the floor speaks over their own head, the camera leans
  // in to them, and a click moves it on. What was said is kept, and can be read back.
  let at = -1, typing = 0, done = false;
  const thread = el('div', { className: 'cb-thread cb-log', role: 'log', hidden: true }, text('p', 'dm-start', `#${m.id}`));
  const bubble = el('div', { className: 'cb-talk', role: 'status', 'aria-live': 'polite' });
  const count = text('small', '', '');
  const skip = button('Skip', () => { while (at < script.length - 1) step(at + 1, true); }, 'cb-skip');
  const logBtn = button('What was said', () => { thread.hidden = !thread.hidden; thread.scrollTop = thread.scrollHeight; }, 'cb-logbtn');
  const hint = text('span', 'cb-hint', 'Click, or press Space');
  const controls = el('div', { className: 'cb-meet', onclick: e => e.stopPropagation() }, text('strong', '', m.title), count, hint, logBtn, skip);
  const R = room('meeting', state, who => { if (done) speak({ who, text: ROLE_LINES[who] }); });
  R.host.append(screen);
  R.view.classList.add('cb-meeting');
  R.view.append(el('div', { className: 'cb-card', 'aria-hidden': 'true' }, text('small', '', `${SHIFTS[m.shift].name} · ${stamp(m, 0)}`), text('strong', '', m.title)), bubble, thread, controls);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finishTyping = () => {
    if (!typing) return false;
    clearInterval(typing); typing = 0;
    const p = bubble.querySelector('[data-full]'); if (p) { p.textContent = p.dataset.full; p.removeAttribute('data-full'); }
    return true;
  };

  function speak(line, { quiet, last } = {}) {
    const who = line.who, full = toMe(line.text);
    thread.append(who === 'biscuit' ? el('p', { className: 'system', textContent: 'Biscuit: mrrp' }) : message(who, stamp(m, Math.max(0, at)), el('p', { textContent: full })));
    thread.scrollTop = thread.scrollHeight;
    if (quiet) return;
    finishTyping();
    // Priya is a face on the wall screen; everybody else is in a chair
    const away = who === 'priya' || !POSTS.meeting[who];
    const [x, y] = away ? (ROOM_SPOTS.meeting?.screen ?? [50, 30]) : headOf('meeting', who);
    R.host.style.transformOrigin = `${x}% ${y}%`;
    R.host.style.transform = done || still ? '' : 'scale(1.16)';
    const said = el('p', { textContent: full });
    bubble.replaceChildren(el('div', { className: 'cb-talk-who' }, who === 'biscuit' ? null : face(who, 'small'), text('strong', '', name(who)), text('small', '', PEOPLE[who]?.[1] ?? '')), said);
    place(bubble, x, away ? y + 12 : y, away);
    if (last) bubble.append(el('div', { className: 'cb-replies cb-end' }, el('a', { className: 'button primary', href: '#/office', textContent: first ? 'On it →' : 'Back to it →' })));
    bubble.classList.remove('in'); void bubble.offsetWidth; bubble.classList.add('in');
    if (!still && !last) {
      let n = 0; said.dataset.full = full; said.textContent = '';
      typing = setInterval(() => { said.textContent = full.slice(0, n += 2); if (n >= full.length) finishTyping(); }, 18);
    }
  }
  // the others turn to look, and the speaker's name lights up
  function act(speaker, words, wave) {
    for (const [k, node] of R.nodes) node.classList.toggle('speaking', k === speaker);
    const a = R.actors.get(speaker), head = x => { const v = x.root.position.clone(); v.y = 1.1; return v; };
    for (const [k, o] of R.actors) if (o.who !== 'biscuit' && !o.player) { o.lookAt = a && k !== speaker ? head(a) : null; o.face = k === speaker ? 'happy' : 'neutral'; }
    if (a && wave) a.react('wave', 1600);
  }
  function step(i, quiet) {
    at = Math.min(i, script.length - 1);
    const line = script[at], last = at === script.length - 1;
    done = last;
    show(line.screen ?? 'title');
    speak(line, { quiet: quiet && !last, last });
    act(line.who, line.text, line.wave && !quiet);
    count.textContent = `${at + 1} / ${script.length}`;
    skip.hidden = last || script.length < 4;
    hint.hidden = last;
    if (last) { hold(m.id); R.view.classList.remove('cb-meeting'); R.host.style.transform = ''; thread.append(el('p', { className: 'system' }, el('a', { href: `#/channel/${m.id}`, textContent: `#${m.id} is now in your messages` }))); }
    for (const o of R.actors.values()) o.scripted = !last;           // once it is over they relax
  }
  const onward = () => { if (!done && at >= 0 && !finishTyping()) step(at + 1); };
  // while the meeting runs a click means "go on", not "walk there"
  R.view.addEventListener('click', e => {
    if (done || e.target.closest('.cb-meet, .cb-log, a, button:not(.cb-who)')) return;
    e.preventDefault(); e.stopImmediatePropagation(); onward();
  }, true);
  const keys = e => {
    if (!R.view.isConnected) return removeEventListener('keydown', keys, true);
    if (done || e.metaKey || e.ctrlKey || !['Space', 'Enter', 'ArrowRight'].includes(e.code) || e.target.closest?.('button, a, input, textarea')) return;
    e.preventDefault(); e.stopImmediatePropagation(); onward();
  };
  addEventListener('keydown', keys, true);
  show('title');
  skip.disabled = true;
  R.ready.then(() => { skip.disabled = false; setTimeout(() => { if (at < 0) step(0); }, still ? 0 : 1400); });

  const node = frame(state, 'meeting', R.view, first ? 'cb-intro' : '');
  held = { node };
  inSession = false;                                              // the next redraw finds the room empty again
  return node;
}
function emptyRoom(state, due, context) {
  const R = room('meeting', state, () => {});
  const last = meetingChannels(state).at(-1);
  R.host.append(onSpot('meeting', 'screen', el('div', { className: 'cb-screen cb-wall cb-call-it' },
    text('strong', '', due ? due.title : 'No meeting on'),
    due ? button('Call it', () => { called = due.id; held = null; dispatchEvent(new HashChangeEvent('hashchange')); }, 'primary')
      : last && el('a', { href: `#/channel/${last.id}`, textContent: 'What was said last time →' }))));
  return frame(state, 'meeting', R.view);
}

// ---------------------------------------------------------------- the station, seen whole
export function inside(context) {
  const state = stateOf(context);
  if (!played(state)) { location.replace('#/office'); return el('div'); }
  const rooms = roomStates(state), { out, resting } = whereabouts(state);
  const here = [...visitorsNow(state)];
  const map = el('div', { className: 'cb-map' }, el('img', { src: 'img/inside.jpg', alt: 'The inside of the station: Codebase, round, in the middle, with a way out to every room' }));
  const place = (slug, node) => { const [x, y, w, h] = INSIDE[slug].box; Object.assign(node.style, { left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` }); map.append(node); };
  const faces = (slug, people) => people.forEach((who, i) => {
    const [x, y] = INSIDE[slug].stand[i % INSIDE[slug].stand.length];
    map.append(el('span', { className: 'cb-pin', style: `left:${x}%;top:${y}%`, title: `${name(who)}` }, face(who, 'small')));
  });
  const goal = loopNow(state).next.href.match(/^#\/station\/([\w-]+)/)?.[1];
  for (const slug of Object.keys(INSIDE)) {
    const to = roomOn(slug, state);
    if (to.home) { place(slug, el('a', { className: 'cb-room is-home', href: to.href }, text('strong', '', to.label))); continue; }
    if (!to.open) { place(slug, el(to.href ? 'a' : 'span', { className: 'cb-room shut', ...(to.href && { href: to.href }) }, text('strong', '', to.label))); continue; }
    const now = rooms[to.key]?.state ?? 'idle';
    place(slug, el('a', { className: `cb-room is-${now}`, href: to.href, title: STATE[now]?.[1] },
      text('strong', '', to.label), (now === 'alarm' || now === 'urgent') && text('em', '', STATE[now][0])));      // only what cannot wait is flagged
    if (slug === goal) map.lastChild.classList.add('is-goal');       // the one room your job points at
    faces(slug, here.filter(v => v.area === to.key).map(v => v.who));
  }
  // one name over the three rooms in the middle
  map.append(el('span', { className: 'cb-wing', style: `left:50%;top:${RING[1] + RING[3] * .86}%` }, 'Codebase'));
  faces('office', crewIn(state.act.id).filter(who => POSTS.office[who] && who !== resting && !out.has(who)))
  map.querySelectorAll('.cb-pin').forEach(p => { if (parseFloat(p.style.top) > RING[1] + RING[3] * .55) p.style.top = `${parseFloat(p.style.top) - 5}%`; });   // clear of the office's name
  if (resting) faces('lounge', [resting]);
  map.prepend(wing());
  const from = stood.split('/')[2] ?? stood.split('/')[1], spot = INSIDE[from];
  if (spot) { const [x, y, w] = spot.box; map.append(el('span', { className: 'cb-youare', style: `left:${x + w / 2}%;top:${y + 1}%`, textContent: 'You' })); }
  // the same station from further off: it stands on Mars, and the rover waits outside the bay
  const mars = el('div', { className: 'cb-marsmap' }, map,
    el('a', { className: 'cb-mars-drive', href: '#/station', onclick: () => boardRover() }, el('img', { src: 'img/rover/r0.png', alt: '' }), el('span', {}, text('b', '', 'Mars'), text('small', '', 'Take the rover out →'))),
    el('a', { className: 'cb-mars-look', href: '#/station', textContent: 'See all of Mars' }),
    el('a', { className: 'cb-mapback', href: stood, textContent: '← Back (M)' }));
  return frame(state, 'inside', mars, '', null);
}

// Work opened from your desk (a ticket, a review, a repair) opens on your monitor, with the office still behind it.
const WINDOWS = { computer: 'Your computer', ticket: 'Ticket', pr: 'Code review', controls: 'Side repairs', cameras: 'Camera roll', round: 'Training', notebook: 'Notebook' };
export function atDesk(context, page) {
  const [, kind, id] = location.hash.split('/');
  const title = kind === 'ticket' && id ? `ARES-${id}` : WINDOWS[kind] ?? 'Your desk';
  // Three things, not a workspace: the job, who wants you, and what you can look up.
  const here = kind === 'computer' || kind === 'ticket' || kind === 'pr' ? 'work' : ['', 'crew', 'channel', 'profile'].includes(kind) ? 'msgs' : 'notes';
  const menu = el('div', { className: 'cb-menu-list', hidden: true });
  let open = null;
  const show = which => {
    open = open === which ? null : which;
    menu.hidden = !open;
    if (!open) return;
    const link = a => { const n = a.cloneNode(true); n.removeAttribute('id'); n.hidden = false; return n; };
    if (which === 'msgs') {
      const all = [...document.querySelectorAll('#side-msgs a')];
      const waiting = all.filter(a => a.classList.contains('unread') || a.querySelector('.badge, .dot'));
      const quiet = all.filter(a => !waiting.includes(a));
      menu.replaceChildren(text('h4', '', waiting.length ? 'Waiting for you' : 'Nobody is waiting on you'), ...waiting.map(link),
        el('details', {}, el('summary', { textContent: `Everything else (${quiet.length})` }), ...quiet.map(link)));
    } else menu.replaceChildren(...[...document.querySelectorAll('#rail > a:not(.nav-ai):not([href="#/computer"]), #rail .side-foot a')].filter(a => !a.hidden).map(link));
  };
  const app = (key, label, make) => { const n = make(label); n.classList.add('cb-app'); if (here === key) n.classList.add('on'); n.dataset.app = key; return n; };
  const screen = el('div', { className: 'cb-rig' },
    el('div', { className: 'cb-monitor' },
      el('div', { className: 'cb-titlebar' },
        app('work', 'Work', label => el('a', { href: '#/computer', textContent: label })),
        app('msgs', 'Messages', label => button(label, () => show('msgs'))),
        app('notes', 'Notes', label => button(label, () => show('notes'))),
        text('strong', '', title),
        el('a', kind === 'computer' ? { className: 'cb-close', href: '#/office', textContent: '✕ Stand up', title: 'Back to the office (Esc)' } : { className: 'cb-close', href: '#/computer', textContent: '✕ Close', title: 'Back to your work (Esc)' })),
      menu,
      el('div', { className: 'cb-glass' }, page)),
    el('div', { className: 'cb-stand', 'aria-hidden': 'true' }),
    el('div', { className: 'cb-deskline', 'aria-hidden': 'true' }, el('i', { className: 'kb' }), el('i', { className: 'mouse' }), el('i', { className: 'mug' }), el('i', { className: 'note' })));
  if (here === 'msgs') foldEarlier(page);
  return frame(stateOf(context), 'office', screen, 'cb-desk');
}
// On your screen a conversation opens at its end: the last few lines and anything still waiting on you.
const KEEP = 4;
function foldEarlier(page) {
  for (const feed of page.querySelectorAll('.feed')) {
    const lines = [...feed.children], old = lines.slice(0, -KEEP).filter(n => !n.querySelector('button:not(:disabled), input, textarea'));
    if (old.length < 3) continue;
    const fold = el('details', { className: 'cb-earlier' }, el('summary', { textContent: `Earlier (${old.length})` }));
    old[0].before(fold);
    fold.append(...old);
  }
}
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || e.defaultPrevented || e.target.closest?.('input, textarea, select, [contenteditable]') || document.querySelector('.lightbox')) return;
  const close = document.querySelector('.cb-close');
  if (close && !document.body.classList.contains('nav-open')) location.hash = close.getAttribute('href');
});

// A room out on the station, in the same frame: the picture large, what is known about it in the panel.
const JOB_SPOTS = { 103: 'cabinet' };       // the thing in the room that the job is about
export function stationRoom(context, page) {
  const state = stateOf(context), slug = location.hash.split('/')[2];
  const node = frame(state, 'inside', page, 'cb-station', slug);
  lookAt(state, page, slug);
  aftermath(state, page, slug);
  const area = Object.keys(ROOMS).find(k => AREAS[k]?.slug === slug);
  if (area) addPanel({ page, area, slug, state, store: context.store });
  inWorld(state, page, slug, area);
  if (slug === 'rover-bay') page.querySelector('.rv-stage')?.append(el('a', { className: 'cb-outside', href: '#/station', textContent: 'Take the rover out →', onclick: () => boardRover() }));
  return node;
}
// Nothing is listed over a station room. What the page used to say is in the room: whoever needs you says so over their own head, and who is here is whoever you can see.
function inWorld(state, page, slug, area) {
  const view = page.querySelector('.room-view'), host = view?.querySelector('.rv-stage');
  if (!host) return;                                               // a locked door: the notice on it is all there is
  const shut = () => view.querySelector('.cb-brief')?.remove();
  const say = (who, words, ...actions) => { shut(); view.append(dm(who, words, [...actions, button('Step back', shut)])); };
  const note = (who, label, open) => {
    const chip = el('button', { type: 'button', className: 'cb-note', onclick: e => { e.stopPropagation(); open(); } }, face(who, 'tiny'), text('span', '', label));
    host.append(chip);
    let at = null;
    const follow = () => {                                         // over their head if they are here, pinned up if not
      const person = host.querySelector(`[data-who="${who}"]`), h = host.getBoundingClientRect(), r = person?.getBoundingClientRect();
      const [x, y] = r && h.width ? [(r.left + r.width / 2 - h.left) / h.width * 100, (r.top - h.top) / h.height * 100 - 9] : [50, 12];
      const to = [Math.max(16, Math.min(83, x)), Math.max(3, Math.min(80, y))];
      // it must be something you can click: it holds still under the pointer and only moves when they really have
      if (chip.matches(':hover') || chip.dataset.go || (at && Math.hypot(to[0] - at[0], to[1] - at[1]) < 7)) return;
      at = to;
      Object.assign(chip.style, { left: `${to[0]}%`, top: `${to[1]}%` });
    };
    let seen = false;
    const tick = setInterval(() => { if (chip.isConnected) { seen = true; follow(); } else if (seen) clearInterval(tick); }, 250);
    follow();
  };
  const wanted = [...state.errands, ...activeMissions(state)].find(e => e.area === area);
  if (wanted) note(wanted.who, wanted.secret ? 'Keep this quiet' : `${name(wanted.who)} needs a hand`,
    () => say(wanted.who, `${wanted.ask} ◈ Pays a Perfect Testing token.`));
  const cards = [...page.querySelectorAll('.visitor-card:not(.met)')];
  visitorsNow(state).filter(v => v.area === area).forEach((v, i) => note(v.who, `${name(v.who)} wants a word`,
    () => say(v.who, 'Got a second? Not on the channels.', button('Go on', () => cards[i]?.querySelector('button')?.click(), 'primary'))));
  const met = page.querySelector('.visitor-card.met');
  if (met) {
    const link = met.querySelector('a'), who = Object.keys(PEOPLE).find(k => PEOPLE[k][0] === met.querySelector('strong').textContent);
    if (who) say(who, met.querySelector('span > span').textContent, el('a', { className: 'button primary', href: link.getAttribute('href'), textContent: link.textContent }));
  }
  for (const n of page.querySelectorAll('.chat-head, .room-now, .errand, .visitor-card, .okafor-tip, .room-calls, .room-work, .pocket')) n.remove();
}
// What your calls did is visible in the room they were made for: broken things flash, held ones are noted.
function aftermath(state, page, slug) {
  const view = page.querySelector('.room-view');
  if (!view) return;
  const here = state.log.filter(l => roomHref(l.ticket.system)?.endsWith(`/${slug}`) && l.ticket.right
    && l.shift >= state.shift - 1);                                               // old news is not on the walls for ever
  const latest = [...new Map(here.map(l => [l.ticket, l])).values()];              // the last word on each ticket
  const call = latest.find(l => l.quality === 'wrong') ?? latest.at(-1);
  if (!call) return;
  const fresh = here.map(callKey).filter(k => !seen().includes(k));
  if (fresh.length) localStorage.setItem(SEEN, JSON.stringify([...seen(), ...fresh]));
  const t = call.ticket, bad = call.quality === 'wrong';
  view.classList.toggle('cb-broken', bad);
  view.append(el('button', { type: 'button', className: `cb-after ${bad ? 'bad' : 'good'}`, onclick: e => {
    e.stopPropagation();
    view.querySelector('.cb-brief')?.remove();
    view.append(dm(t.from, toMe(bad ? t.wrong : t.right), [button('Step back', () => view.querySelector('.cb-brief')?.remove())], `ARES-${t.id} · ${t.title}`));
  } }, text('strong', '', bad ? 'Broken since your call' : 'Your call is holding'), text('span', '', t.title)));
}

// Out in the room there is no ticket list: you go up to the thing that is wrong and look at it.
function lookAt(state, page, slug) {
  const id = Number(page.querySelector('a.room-work')?.getAttribute('href').match(/^#\/ticket\/(\d+)/)?.[1]);
  const t = [...state.due, ...state.tickets].find(t => t.id === id), host = page.querySelector('.rv-stage'), view = page.querySelector('.room-view');
  if (!t || !host || !view) return;
  const [x, y] = ROOM_SPOTS[slug]?.[JOB_SPOTS[t.id]] ?? [50, 45];
  const mark = el('button', { type: 'button', className: 'cb-look', 'aria-label': `Look: ${t.title}`, textContent: '!', onclick: e => {
    e.stopPropagation();
    view.querySelector('.cb-brief')?.remove();
    view.append(dm(t.from, `${CODE[t.id]?.goal ?? ''} My change for it is waiting on your computer.`, [button('Look on your phone', () => openPhone(`#/ticket/${t.id}`), 'primary'), button('Sit down and look', () => goToDesk()), button('Step back', () => view.querySelector('.cb-brief')?.remove())], `ARES-${t.id} · ${t.title}`));
  } });
  Object.assign(mark.style, { left: `${x}%`, top: `${Math.max(8, y - 17)}%` });
  host.append(mark);
}
