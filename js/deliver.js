// New messages arrive one at a time, as if someone were sending them. Every message carries a stable
// data-key; the ones you have watched arrive are remembered in this browser.
import { el, text, button } from './ui.js';
import { PEOPLE } from './story-data.js';
import { face } from './pages/shared.js';

const SEEN = 'wcib.seen';
const load = () => { try { const list = JSON.parse(localStorage.getItem(SEEN)); return Array.isArray(list) ? new Set(list) : null; } catch { return null; } };
const save = set => { try { localStorage.setItem(SEEN, JSON.stringify([...set])); } catch {} };
const mark = nodes => { const set = load() ?? new Set(); for (const n of nodes) set.add(n.dataset.key); save(set); };

// Which messages you have not watched arrive. Progress from before this was tracked counts as read.
export function unseen(feed, played) {
  let set = load();
  if (!set) { if (!played) return feed; mark(feed); return []; }
  return feed.filter(n => !set.has(n.dataset.key));
}
// The badge counts what is addressed to you: small talk and banter can wait without nagging.
export const unreadCount = (feed, played) => unseen(feed, played).filter(n => n.dataset.from && n.dataset.from !== 'you' && n.dataset.kind !== 'chatter' && !n.classList.contains('banter')).length;
// Lines you have already read somewhere else (on the ticket itself).
export const markRead = (matches, feed) => mark(feed.filter(n => matches(n.dataset.key)));

// Everything before the latest shift you have already read folds away.
export function foldEarlier(feed, fresh) {
  const first = fresh.length ? feed.indexOf(fresh[0]) : feed.length - 1;
  const cut = feed.findLastIndex((n, i) => i <= first && n.classList.contains('shift-head'));
  if (cut <= 0) return feed;
  const old = feed.slice(0, cut);
  const count = old.filter(n => n.dataset.from).length;
  const show = button(`Show earlier shifts · ${count} messages`, () => { for (const n of old) n.hidden = false; show.remove(); }, 'earlier');
  for (const n of old) n.hidden = true;
  return [show, ...feed];
}

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// Long lines take a little longer to type. Dividers and your own words need no typing.
const delay = n => (!n.dataset.from || n.dataset.from === 'you' ? 220 : Math.min(900, 350 + (n.querySelector('.msg-body p')?.textContent.length ?? 0) * 5));

const typing = who => el('div', { className: 'typing', role: 'status' }, face(who),
  el('span', { className: 'dots', 'aria-hidden': 'true' }, el('i'), el('i'), el('i')), text('span', 'muted', `${PEOPLE[who][0]} is typing`));

let run = 0;
export const stopDelivery = () => { run++; };

// `types` says which messages are being written while you watch. The rest were sent already, so they
// are simply there.
export function deliver(fresh, { done, first, types = () => true }) {
  const mine = ++run;
  const divider = el('div', { className: 'day new', role: 'separator' }, text('span', '', 'New'));
  if (!fresh.length || still() || !fresh.some(types)) {
    if (fresh.length && !first) requestAnimationFrame(() => fresh[0].before(divider));
    mark(fresh); done(false); return null;
  }
  for (const n of fresh) n.hidden = true;
  let skipped = false, wake = () => {};
  const skip = button('Skip ›', () => { skipped = true; wake(); }, 'skip');
  const wait = ms => new Promise(resolve => { wake = resolve; setTimeout(resolve, ms); });
  // Follow the conversation down, unless you have scrolled up to read.
  let follow = true;
  const nudge = node => { if (follow) node.scrollIntoView({ block: 'end', behavior: 'smooth' }); };
  const hold = () => { follow = false; };

  requestAnimationFrame(async () => {
    if (mine !== run || !fresh[0].isConnected) return;
    if (!first) fresh[0].before(divider);        // on the very first visit everything is new
    addEventListener('wheel', hold, { passive: true, once: true });
    addEventListener('touchmove', hold, { passive: true, once: true });
    for (const node of fresh) {
      const who = node.dataset.from;
      const live = !skipped && types(node);
      if (live) {
        const dots = who && who !== 'you' ? typing(who) : null;
        if (dots) { node.before(dots); nudge(dots); }
        await wait(delay(node));
        dots?.remove();
        if (mine !== run || !node.isConnected) return;      // you moved on: the rest is still waiting
      }
      node.hidden = false;
      mark([node]);
      if (live && !skipped) { node.classList.add('arriving'); nudge(node); }
    }
    removeEventListener('wheel', hold);
    removeEventListener('touchmove', hold);
    skip.remove();
    done(skipped);
  });
  return skip;
}
