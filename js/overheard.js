// New messages are people talking. Whatever has been said since you last heard is said again out loud in the
// room you are in, by whoever said it: over their head if they are here, over the radio if not. All hands keeps
// the record, and a line you have heard is read there too.
import { el, text, button } from './ui.js';
import { PEOPLE } from './story-data.js';
import { storyState } from './story.js';
import { conversation } from './pages/chat.js';
import { face, begun } from './pages/shared.js';
import { unseen, markRead } from './deliver.js';
import { phoneUp } from './phone.js';

// These reach you another way: a job from the person who has it, a question on the phone, an alarm from HAB.
const ELSEWHERE = /^(ping|ask|inc|dmcard)/;
const AT_MOST = 4;                                  // more than this and it is a wall of talk again; the rest is in All hands
const QUIET = '.cb-brief, .cb-console, .cb-meet, .cb-ending, .cb-coach, .ph-ping';

let timer = null;
const hush = () => { clearTimeout(timer); timer = null; document.querySelector('.cb-heard')?.remove(); };

function waiting(context) {
  const state = storyState(context.evals, context.store.storyAttempts());
  const feed = conversation(context.evals, state, { started: true });
  // Before your first call the kickoff has said all this to your face; what comes after it is new.
  if (!state.started) { if (begun()) markRead(() => true, feed); return { lines: [], rest: [], feed }; }
  const fresh = unseen(feed, state.started).filter(n => n.dataset.from && n.dataset.from !== 'you' && !ELSEWHERE.test(n.dataset.key) && n.querySelector('.msg-body > p'));
  // what your call came to first, then anything that is not small talk, then the small talk
  const rank = n => n.dataset.key.startsWith('log') && n.dataset.kind !== 'chatter' && !n.classList.contains('banter') ? 0 : n.dataset.kind === 'chatter' || n.classList.contains('banter') ? 2 : 1;
  const chosen = new Set([...fresh].sort((a, b) => rank(a) - rank(b)).slice(0, AT_MOST));
  return { lines: fresh.filter(n => chosen.has(n)), rest: fresh.filter(n => !chosen.has(n)), feed };
}

const speaker = who => document.querySelector(`.rv-stage [data-who="${who}"]`)
  ?? [...document.querySelectorAll('.rv-stage .lsprite, .rv-stage .cb-who')].find(n => n.querySelector('.ltag, .cb-tag')?.textContent === PEOPLE[who][0]);

export function overheard(context) {
  hush();
  // A day that has ended is not news in the next one: what was said during it counts as heard.
  if (location.hash.startsWith('#/ending/')) { markRead(() => true, waiting(context).feed); return; }
  if (!/^#\/(office|lounge|station\/)/.test(location.hash)) return;
  const at = location.hash;
  const next = () => {
    if (location.hash !== at) return;
    const view = document.querySelector('.cb-away .room-view, .cb-away .cb-view');
    if (!view) return;
    if (phoneUp() || document.querySelector(QUIET)) { timer = setTimeout(next, 1500); return; }      // wait for whoever has your attention
    const { lines, rest, feed } = waiting(context);
    if (!lines.length) return;
    if (rest.length) { const keys = new Set(rest.map(n => n.dataset.key)); markRead(k => keys.has(k), feed); }      // they are there in All hands
    const line = lines[0], who = line.dataset.from, words = line.querySelector('.msg-body > p').textContent;
    const done = () => {
      markRead(k => k === line.dataset.key, feed);
      clearTimeout(timer); card.remove();
      timer = setTimeout(next, 900);
    };
    const near = speaker(who);
    const card = el('div', { className: `cb-heard${near ? ' over' : ''}`, role: 'status', onclick: e => e.stopPropagation() },
      face(who, 'tiny'), el('span', {}, text('b', '', near ? PEOPLE[who][0] : `${PEOPLE[who][0]} · over the radio`), text('span', '', words)),
      button(lines.length > 1 ? 'Next' : 'OK', done));
    view.append(card);
    if (near) {
      const follow = () => {
        if (!card.isConnected || !near.isConnected) return;
        const v = view.getBoundingClientRect(), r = near.getBoundingClientRect();
        card.style.left = `${Math.max(24, Math.min(76, (r.left + r.width / 2 - v.left) / v.width * 100))}%`;
        card.style.top = `${Math.max(card.offsetHeight + 8, r.top - v.top - 8)}px`;
        requestAnimationFrame(follow);
      };
      follow();
    }
    let held = false;
    card.addEventListener('pointerenter', () => { held = true; clearTimeout(timer); });
    card.addEventListener('pointerleave', () => { held = false; timer = setTimeout(done, 3000); });
    timer = setTimeout(() => { if (!held && card.isConnected) done(); }, 4000 + words.length * 55);
  };
  timer = setTimeout(next, 1800);
}
