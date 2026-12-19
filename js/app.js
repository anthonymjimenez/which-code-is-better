import { createStore } from './store.js';
import { connect, configured } from './remote.js';
import { summarize } from './stats.js';
import { chat, conversation } from './pages/chat.js';
import { unreadCount, stopDelivery } from './deliver.js';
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
import { home } from './pages/home.js';
import { controls, leaveControls } from './pages/controls.js';
import { cameras, leaveCameras } from './pages/cameras.js';
import { collection } from './pages/collection.js';
import { lessons, lesson } from './pages/lessons.js';
import { rationales, rationale } from './pages/rationales.js';
import { practice } from './pages/practice.js';
import { round } from './pages/round.js';
import { review } from './pages/review.js';
import { progress } from './pages/progress.js';
import { about } from './pages/about.js';
import { login } from './pages/login.js';

const PAGES = { channel, profile, home, controls, cameras, secrets: collection, pr: writeReview, manual, station, me, crew, ai: perfectAI, messages: chat, desk, ticket, log: stationLog, handbook: lessons, choose: practice, round, review, progress, about, login, rationales, rationale, lessons, lesson };
const main = document.getElementById('main');
const banner = document.getElementById('banner');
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

function render() {
  const name = route();
  context.summary = summarize(context.store.attempts(), Date.now(), context.evals, [...context.store.rationaleAttempts(), ...context.store.lessonAttempts(), ...context.store.storyAttempts()].map(a => a.at));
  main.replaceChildren(PAGES[name](context));
  const tab = { pr: 'home', ticket: 'home', desk: 'home', controls: 'home', cameras: 'home', secrets: 'me', lessons: 'handbook', lesson: 'handbook', rationales: 'handbook', rationale: 'handbook',
    choose: 'handbook', round: 'handbook', review: 'log', progress: 'log', about: 'log' }[name] ?? name;
  document.body.classList.toggle('pai', tab === 'handbook');
  document.body.classList.toggle('map-full', !!main.querySelector('.map-page'));
  document.body.classList.toggle('world-full', !!main.querySelector('.world-page'));
  document.body.classList.toggle('opening', !!main.querySelector('.cold'));
  for (const a of document.querySelectorAll('nav a')) {
    if (a.getAttribute('href') === (tab === 'messages' ? '#/' : `#/${tab}`)) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  badges(name);
  const state = storyState(context.evals, context.store.storyAttempts());
  sidebar(state, state.started || begun());
  hud(state, state.started || begun());
  hindsight(name);
  buddy(context, name, fresh);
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
  for (const [selector, count] of [['nav a[href="#/"]', unread], ['nav a[href="#/home"]', started ? state.tickets.length + state.due.length + (state.writing ? 1 : 0) : 0],
    ['nav a[href="#/station"]', started ? Math.min(state.errands.length, NEWEST) : 0],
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
  addEventListener('hashchange', () => { leaveTicket(); stopDelivery(); leaveStation(); leaveControls(); leaveCameras(); closeMap(); render(); main.focus({ preventScroll: true }); scrollTo(0, 0); });
  addEventListener('online', () => context.store.sync().catch(() => {}));
  setupRail();
  // A returning player lands on the station, unless something is waiting for them in the feed.
  if (!location.hash.slice(2)) {
    const state = storyState(context.evals, context.store.storyAttempts());
    const started = state.started || begun();
    const waiting = started && (state.asks.length || state.due.length || state.waitingOn || unreadCount(conversation(context.evals, state, { started }), state.started));
    if (started && !waiting) location.replace('#/home');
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
