import { arrive } from './pages/arrive.js';
import { createStore } from './store.js';
import { connect, configured } from './remote.js';
import { summarize } from './stats.js';
import { chat, conversation } from './pages/chat.js';
import { unreadCount, stopDelivery } from './deliver.js';
import { overheard } from './overheard.js';
import { desk, ticket, leaveTicket } from './pages/desk.js';
import { channel } from './pages/channel.js';
import { profile } from './pages/profile.js';
import { begun } from './pages/shared.js';
import { storyState } from './story.js';
import { stationLog } from './pages/log.js';
import { el } from './ui.js';
import { perfectAI } from './pages/ai.js';
import { buddy } from './pages/buddy.js';
import { corrections } from './perfect.js';
import { meet } from './pages/intro.js';
import { crew } from './pages/crew.js';
import { manual } from './pages/manual.js';
import { writeReview } from './pages/pr.js';
import { me } from './pages/me.js';
import { station, leaveStation } from './pages/explore.js';
import { closeMap, NEWEST } from './pages/map.js';
import { sidebar, setupRail, callingYou } from './pages/sidebar.js';
import { hud } from './pages/hud.js';
import { controls, leaveControls } from './pages/controls.js';
import { cameras, leaveCameras } from './pages/cameras.js';
import { collection } from './pages/collection.js';
import { lessons, lesson } from './pages/lessons.js';
import { rationales, rationale } from './pages/rationales.js';
import { practice } from './pages/practice.js';
import { round } from './pages/round.js';
import { notebook } from './pages/notebook.js';
import { review } from './pages/review.js';
import { progress } from './pages/progress.js';
import { about } from './pages/about.js';
import { ending } from './pages/ending.js';
import { office, meeting, lounge, inside, stationRoom, atDesk, computer, hub, phone, phoneTasks, phoneMsgs, phoneStatus, nextLine, phoneMap, phoneAsk, waitingOnYou } from './pages/codebase.js';
import { phoneUp, dropPhone, showPhone, pocketPhone } from './phone.js';
import { coach } from './coach.js';
import { login } from './pages/login.js';

// The old Desk hub is the office now; its address still works.
const home = () => { location.replace('#/office'); return el('div'); };
const PAGES = { arrival: () => arrive(true), phone, phonetasks: phoneTasks, phonemsgs: phoneMsgs, phonemap: phoneMap, phoneask: phoneAsk, computer, hub, office, meeting, lounge, inside, ending, channel, profile, home, controls, cameras, secrets: collection, pr: writeReview, manual, station, me, crew, ai: perfectAI, messages: chat, desk, ticket, log: stationLog, handbook: lessons, choose: practice, round, notebook, review, progress, about, login, rationales, rationale, lessons, lesson };
const main = document.getElementById('main');
const banner = document.getElementById('banner');
const rail = document.getElementById('rail'), head = rail.parentNode;
const context = { evals: [], mistakes: {}, remote: null, configured };
let notice;

context.notify = message => {
  banner.textContent = message;
  banner.hidden = false;
  clearTimeout(notice);
  notice = setTimeout(() => { banner.hidden = true; }, 6000);
};

function route() {
  const name = location.hash.slice(2).split('/')[0];   // #/lesson/3
  return Object.hasOwn(PAGES, name) ? name : name === 'practice' ? 'choose' : 'messages';
}

const atComputer = () => el('div', { className: 'cb-atdesk' }, el('p', { textContent: 'HAB: That one is on your computer. I checked.' }),
  el('button', { type: 'button', className: 'primary', textContent: 'Go and sit down', onclick: () => { const to = location.hash; dropPhone(); history.replaceState(null, '', to); render(); } }));

function render() {
  const name = route();
  context.summary = summarize(context.store.attempts(), Date.now(), context.evals, [...context.store.rationaleAttempts(), ...context.store.lessonAttempts(), ...context.store.storyAttempts()].map(a => a.at));
  const asked = location.hash;
  const page = PAGES[name](context);
  const work = ['messages', 'crew', 'channel', 'ai', 'ticket', 'pr', 'controls', 'cameras', 'round', 'notebook', 'handbook', 'lesson', 'lessons', 'log', 'secrets', 'profile', 'manual', 'me', 'progress', 'about', 'login', 'review', 'choose', 'rationales', 'rationale', 'desk'].includes(name);
  // on the phone: the same page, in your hand, and the room stays where it is behind it
  if (phoneUp()) {
    const pocket = ['ticket', 'pr', 'crew', 'phone', 'phonetasks', 'phonemsgs', 'phonemap', 'phoneask'].includes(name);       // the rest of the workspace is on the computer
    if ((work || pocket) && main.querySelector('.cb')) { showPhone(main, name, pocket ? page : atComputer(), phoneStatus(context)); badges(name); hindsight(name); return; }
    dropPhone();
  }
  if (['phone', 'phonetasks', 'phonemsgs', 'phonemap', 'phoneask'].includes(name)) { location.replace('#/office'); return; }
  // messages are read at your desk, in the same window as the rest of your work
  const desk = work
    && !page.matches?.('.cb, .cold') && !page.querySelector?.('.cold') && (begun() || storyState(context.evals, context.store.storyAttempts()).started) && location.hash === asked;
  const shown = name === 'station' && page.matches?.('.explore') ? stationRoom(context, page) : desk ? atDesk(context, page) : page;
  // the workspace list lives in the monitor when you are at your desk
  const slot = shown.querySelector?.('.cb-rail');
  if (slot) slot.append(rail); else if (rail.parentNode !== head) head.append(rail);
  // the screen keeps its place when the page on it redraws (a test run, a hint)
  const glass = main.querySelector('.cb-glass'), kept = glass && glass.dataset.at === asked ? glass.scrollTop : 0;
  main.replaceChildren(shown);
  const now = main.querySelector('.cb-glass');
  if (now) { now.dataset.at = asked; now.scrollTop = kept; }
  const backdrop = shown.querySelector?.('.rv-stage > img');
  if (backdrop) shown.style?.setProperty('--room', `url("${backdrop.src}")`);      // the room, blurred, around the edges of the room
  const tab = { meeting: 'office', lounge: 'office', home: 'office', ending: 'office', pr: 'office', ticket: 'office', desk: 'office', controls: 'office', cameras: 'office', notebook: 'office', secrets: 'me', lessons: 'handbook', lesson: 'handbook', rationales: 'handbook', rationale: 'handbook',
    choose: 'handbook', round: 'handbook', review: 'log', progress: 'log', about: 'log' }[name] ?? name;
  document.body.classList.toggle('pai', tab === 'handbook');
  document.body.classList.toggle('map-full', !!main.querySelector('.map-page'));
  document.body.classList.toggle('world-full', !!main.querySelector('.world-page'));
  document.body.classList.toggle('opening', !!main.querySelector('.cold'));
  document.body.classList.toggle('cb-full', !!main.querySelector('.cb'));
  for (const a of document.querySelectorAll('nav:not(.cb-tabs) a')) {
    if (a.getAttribute('href') === (tab === 'messages' ? '#/' : tab === 'office' ? '#/computer' : `#/${tab}`)) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  badges(name);
  const state = storyState(context.evals, context.store.storyAttempts());
  sidebar(state, state.started || begun());
  hud(state, state.started || begun());
  hindsight(name);
  buddy(context, name, fresh);
  pocketPhone(state.started || begun() ? waitingOnYou(context) : [], state.started || begun() ? nextLine(context) : '');
  coach(state.log.length > 0);
  overheard(context);
  if (name === 'ai' && main.querySelector('.ai')) meet();
  document.getElementById('account').textContent = context.store.user() ? 'Account' : 'Log in';
}
context.rerender = render;

// Perfect AI counts the mistakes it can talk about. Anything still broken is sealed: finding it is the player's job.
const AI_READ = 'wcib.ai2';
let known, fresh = null, freshOn = null;       // a mistake made just now, and the page it happened on
function hindsight(page) {
  const list = corrections(context.evals, storyState(context.evals, context.store.storyAttempts())).filter(c => !c.sealed);
  const wrong = list.filter(c => c.answered);
  const made = known && wrong.findLast(c => !known.has(c.entry.at));
  known = new Set(wrong.map(c => c.entry.at));
  if (made) { fresh = made; freshOn = location.hash; }
  if (freshOn !== location.hash || page === 'ai') fresh = null;
  let unread = 0;
  try {
    if (page === 'ai') localStorage.setItem(AI_READ, list.length);
    else unread = Math.max(0, list.length - Number(localStorage.getItem(AI_READ) ?? 0));
  } catch {}
  const link = document.querySelector('nav a[href="#/ai"]');
  link.querySelector('.badge')?.remove();
  if (unread) link.append(el('span', { className: 'badge', textContent: unread }));
}

// Unread messages and open tickets, so each side of the game calls you to the other.
function badges(page) {
  const state = storyState(context.evals, context.store.storyAttempts());
  const started = state.started || begun();
  // On the Messages page they are arriving in front of you, so no count.
  const unread = page === 'messages' || !started ? 0 : unreadCount(conversation(context.evals, state, { started }), state.started);
  const asking = started && callingYou(state) ? 1 : 0;
  for (const [selector, count] of [['nav a[href="#/"]', unread], ['nav a[href="#/computer"]', started ? state.tickets.length + state.due.length + (state.writing ? 1 : 0) : 0],
    ['#msgs-toggle', unread + asking]]) {
    const link = document.querySelector(selector);
    link.querySelector('.badge')?.remove();
    if (count) link.append(el('span', { className: 'badge', textContent: count }));
  }
}

async function json(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`${path} returned ${res.status}`);
  return res.json();
}

async function init() {
  [context.evals, context.mistakes, context.rationales, context.lessons] = await Promise.all(['evals', 'mistakes', 'rationales', 'lessons'].map(n => json(`data/${n}.json`)));
  let storage;
  try { storage = localStorage; storage.getItem('probe'); }
  catch { storage = { getItem: () => null, setItem: () => { throw new Error('blocked'); } }; context.notify('This browser is blocking storage, so answers will be lost on reload.'); }
  // Connect before building the store, but never let a failed connection stop the site.
  try { context.remote = await connect(); }
  catch { context.notify('Sign-in is unavailable right now. You can still practise.'); }
  context.store = createStore({ storage, remote: context.remote });
  context.store.subscribe(render);
  // Wait briefly to learn who is signed in, so a reload does not first show an empty history.
  // setUser redraws when the user changes; repeat auth events (tab focus) leave the page alone.
  if (context.remote) await new Promise(ready => {
    setTimeout(ready, 3000);
    context.remote.onUser(user => {
      context.store.setUser(user).catch(() => context.notify('Could not sync. Your answers are kept in this browser.'));
      ready();
    });
  });
  addEventListener('storage', e => { if (e.key === null || e.key === 'wcib.v1') context.store.reload(); });
  let moved;
  addEventListener('hashchange', () => { if (!phoneUp()) document.body.classList.add('moving'); clearTimeout(moved); moved = setTimeout(() => document.body.classList.remove('moving'), 450); leaveTicket(); stopDelivery(); leaveStation(); leaveControls(); leaveCameras(); closeMap(); render(); main.focus({ preventScroll: true }); scrollTo(0, 0); });
  addEventListener('online', () => context.store.sync().catch(() => {}));
  setupRail();
  // A returning player lands on the station, unless something is waiting for them in the feed.
  if (!location.hash.slice(2)) {
    const state = storyState(context.evals, context.store.storyAttempts());
    const started = state.started || begun();
    const waiting = started && (state.asks.length || state.due.length || state.waitingOn);       // messages are said to you in the office
    if (started && !waiting) location.replace('#/office');
  }
  render();
}

init().catch(err => main.replaceChildren(el('p', { textContent: `Could not load the site (${err.message}). Serve this folder over HTTP rather than opening the file.` })));


// Click a picture in a message or a ticket to see it large. Click anywhere, or press Escape, to put it away.
document.addEventListener('click', e => {
  const img = e.target.closest?.('.scene img:not(.before), img.zoomable-img');
  if (!img || document.querySelector('.lightbox')) return;
  const close = () => { box.remove(); removeEventListener('keydown', onKey); };
  const onKey = k => { if (k.key === 'Escape') close(); };
  const box = el('div', { className: 'lightbox', role: 'dialog', 'aria-label': 'Picture', onclick: close },
    el('figure', {}, el('img', { src: img.src, alt: img.alt }), el('figcaption', { textContent: img.alt })),
    el('button', { type: 'button', 'aria-label': 'Close', textContent: '×' }));
  document.body.append(box);
  addEventListener('keydown', onKey);
});
new MutationObserver(() => document.querySelectorAll('.scene img:not(.before):not(.zoomable), img.zoomable-img:not(.zoomable)').forEach(i => { i.classList.add('zoomable'); i.title = 'Click to enlarge'; })).observe(document.getElementById('main'), { childList: true, subtree: true });
