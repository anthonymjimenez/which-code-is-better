import { createStore } from './store.js';
import { connect, configured } from './remote.js';
import { summarize } from './stats.js';
import { chat, conversation } from './pages/chat.js';
import { unreadCount, stopDelivery } from './deliver.js';
import { desk, ticket, leaveTicket } from './pages/desk.js';
import { begun } from './pages/shared.js';
import { storyState } from './story.js';
import { stationLog } from './pages/log.js';
import { el } from './ui.js';
import { perfectAI, popup } from './pages/ai.js';
import { corrections } from './perfect.js';
import { meet } from './pages/intro.js';
import { crew } from './pages/crew.js';
import { me } from './pages/me.js';
import { station, leaveStation } from './pages/explore.js';
import { sidebar, setupRail, callingYou } from './pages/sidebar.js';
import { lessons, lesson } from './pages/lessons.js';
import { rationales, rationale } from './pages/rationales.js';
import { practice } from './pages/practice.js';
import { round } from './pages/round.js';
import { review } from './pages/review.js';
import { progress } from './pages/progress.js';
import { about } from './pages/about.js';
import { login } from './pages/login.js';

const PAGES = { station, me, crew, ai: perfectAI, messages: chat, desk, ticket, log: stationLog, handbook: lessons, choose: practice, round, review, progress, about, login, rationales, rationale, lessons, lesson };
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
  const tab = { ticket: 'desk', lessons: 'handbook', lesson: 'handbook', rationales: 'handbook', rationale: 'handbook',
    choose: 'handbook', round: 'handbook', review: 'log', progress: 'log', about: 'log' }[name] ?? name;
  document.body.classList.toggle('pai', tab === 'handbook');
  document.body.classList.toggle('opening', !!main.querySelector('.cold'));
  for (const a of document.querySelectorAll('nav a')) {
    if (a.getAttribute('href') === (tab === 'messages' ? '#/' : `#/${tab}`)) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  badges(name);
  const state = storyState(context.evals, context.store.storyAttempts());
  sidebar(state, state.started || begun());
  hindsight(name);
  if (name === 'ai' && main.querySelector('.ai')) meet();
  document.getElementById('account').textContent = context.store.user() ? 'Account' : 'Log in';
}
context.rerender = render;

// Perfect AI counts the mistakes it can talk about and offers, quietly, when there is a new one.
// Anything still broken is sealed: finding it is the player's job.
const AI_READ = 'wcib.ai2';
let known, card;
function hindsight(page) {
  const list = corrections(context.evals, storyState(context.evals, context.store.storyAttempts())).filter(c => !c.sealed);
  const close = () => { card?.remove(); card = null; };
  close();                                                       // never follows you to another page
  const wrong = list.filter(c => c.answered);
  const fresh = known && wrong.findLast(c => !known.has(c.entry.at));
  known = new Set(wrong.map(c => c.entry.at));
  if (fresh) offer = location.hash;
  if (offer !== location.hash || page === 'ai') offer = null;
  if (offer) { card = popup(() => { offer = null; close(); }); document.body.append(card); }
  let unread = 0;
  try {
    if (page === 'ai') localStorage.setItem(AI_READ, list.length);
    else unread = Math.max(0, list.length - Number(localStorage.getItem(AI_READ) ?? 0));
  } catch {}
  const link = document.querySelector('nav a[href="#/ai"]');
  link.querySelector('.badge')?.remove();
  if (unread) link.append(el('span', { className: 'badge', textContent: unread }));
}
let offer = null;              // the page the offer was made on

// Unread messages and open tickets, so each side of the game calls you to the other.
function badges(page) {
  const state = storyState(context.evals, context.store.storyAttempts());
  const started = state.started || begun();
  // On the Messages page they are arriving in front of you, so no count.
  const unread = page === 'messages' || !started ? 0 : unreadCount(conversation(context.evals, state, { started }), state.started);
  const asking = started && callingYou(state) ? 1 : 0;
  for (const [selector, count] of [['nav a[href="#/"]', unread], ['nav a[href="#/desk"]', started ? state.tickets.length + state.due.length : 0],
    ['nav a[href="#/station"]', started ? state.errands.length : 0],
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
  addEventListener('hashchange', () => { leaveTicket(); stopDelivery(); leaveStation(); render(); main.focus({ preventScroll: true }); scrollTo(0, 0); });
  addEventListener('online', () => context.store.sync().catch(() => {}));
  setupRail();
  render();
}

init().catch(err => main.replaceChildren(el('p', { textContent: `Could not load the site (${err.message}). Serve this folder over HTTP rather than opening the file.` })));
