import { createStore } from './store.js';
import { connect, configured } from './remote.js';
import { summarize } from './stats.js';
import { start, placementPage, result, today } from './pages/path.js';
import { el } from './ui.js';
import { lessons, lesson } from './pages/lessons.js';
import { rationales, rationale } from './pages/rationales.js';
import { practice } from './pages/practice.js';
import { round } from './pages/round.js';
import { review } from './pages/review.js';
import { progress } from './pages/progress.js';
import { about } from './pages/about.js';
import { login } from './pages/login.js';

const PAGES = { today, start, placement: placementPage, result, choose: practice, round, review, progress, about, login, rationales, rationale, lessons, lesson };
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
  return Object.hasOwn(PAGES, name) ? name : name === 'practice' ? 'choose' : 'today';
}

function render() {
  const name = route();
  context.summary = summarize(context.store.attempts(), Date.now(), context.evals, [...context.store.rationaleAttempts(), ...context.store.lessonAttempts()].map(a => a.at));
  main.replaceChildren(PAGES[name](context));
  const tab = ['round', 'start', 'placement', 'result', 'choose'].includes(name) ? 'today' : name === 'rationale' ? 'rationales' : name === 'lesson' ? 'lessons' : name;
  for (const a of document.querySelectorAll('nav a')) {
    if (a.hash === `#/${tab}`) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  document.getElementById('account').textContent = context.store.user() ? 'Account' : 'Log in';
}
context.rerender = render;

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
  addEventListener('hashchange', () => { render(); main.focus({ preventScroll: true }); scrollTo(0, 0); });
  addEventListener('online', () => context.store.sync().catch(() => {}));
  render();
}

init().catch(err => main.replaceChildren(el('p', { textContent: `Could not load the site (${err.message}). Serve this folder over HTTP rather than opening the file.` })));
