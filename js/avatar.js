// Who you are on the station: one of four, picked the first time you walk in. Kept in this browser.
import { el, text } from './ui.js';

export const AVATARS = ['you1', 'you2', 'you3', 'you4'];
const KEY = 'wcib.avatar';
export const avatar = () => { try { const v = localStorage.getItem(KEY); return AVATARS.includes(v) ? v : null; } catch { return null; } };
let chosen = null;                                             // used when storage is blocked
const waiting = [];
export function choose(who) {
  chosen = who; try { localStorage.setItem(KEY, who); } catch {}
  waiting.splice(0).forEach(done => done(who));
}
export const whenAvatar = () => new Promise(done => { const who = avatar() ?? chosen; if (who) done(who); else waiting.push(done); });

export function chooser() {
  const node = el('div', { className: 'cb-choose', role: 'dialog', 'aria-label': 'Which one is you?' },
    text('h2', '', 'Which one is you?'),
    el('div', {}, AVATARS.map((who, i) => el('button', { type: 'button', 'aria-label': `Character ${i + 1}`, onclick: () => { node.remove(); choose(who); } }, el('img', { src: `img/avatar/${who}.png`, alt: '' })))),
    text('p', '', 'Click anywhere to walk there. D is your computer, P is your work phone.'));
  return node;
}
