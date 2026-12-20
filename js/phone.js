// The work phone: the same pages as your computer, held in your hand, with the room still there behind it.
// The hash still says what is on the screen; `back` remembers the room you are standing in.
import { el, text, button } from './ui.js';

let back = null;
export const phoneUp = () => back !== null;
export const dropPhone = () => { back = null; document.querySelector('.ph')?.remove(); };
export function openPhone(to = '#/phone') {
  if (back === null && !document.querySelector('.cb-away')) return;
  back ??= location.hash;
  document.querySelector('.ph-ping')?.remove();
  if (location.hash !== to) location.hash = to;
}
export function closePhone() {
  const to = back;
  dropPhone();
  if (to !== null && location.hash !== to) location.hash = to;
}
// A station-issue handset: rubber case, stub aerial, a dim amber screen, one fat Home key.
export function showPhone(main, name, page, status = {}) {
  let node = main.querySelector(':scope > .ph');
  if (!node) {
    node = el('aside', { className: 'ph', 'aria-label': 'Work phone' },
      el('i', { className: 'ph-aerial', 'aria-hidden': 'true' }),
      el('div', { className: 'ph-top', 'aria-hidden': 'true' }, el('i', { className: 'ph-grill' }), text('b', '', 'ARES · FIELD UNIT 7')),
      el('div', { className: 'ph-glass' }, el('div', { className: 'ph-status' }), el('div', { className: 'ph-screen' })),
      el('div', { className: 'ph-keys' },
        button('‹ Back', () => history.back(), 'ph-key'),
        el('a', { className: 'ph-home', href: '#/phone', title: 'Home', 'aria-label': 'Home' }, el('i', { 'aria-hidden': 'true' })),
        button('Put away', closePhone, 'ph-key')));
    main.append(node);
  }
  const screen = node.querySelector('.ph-screen'), moved = screen.dataset.at !== location.hash, at = screen.scrollTop;
  screen.classList.toggle('paper', !['phone', 'phonetasks', 'phonemsgs', 'phonemap'].includes(name));
  screen.dataset.at = location.hash;
  screen.replaceChildren(page);
  requestAnimationFrame(() => { screen.scrollTop = moved ? 0 : at; });
  node.querySelector('.ph-status').replaceChildren(el('span', { className: 'ph-bars', 'aria-hidden': 'true' }, el('i'), el('i'), el('i'), el('i')),
    text('span', '', status.shift ?? ''), text('b', '', status.clock ?? ''), el('span', { className: 'ph-batt', 'aria-hidden': 'true' }, el('i')));
}

// The button that lives in the corner of every room, and the buzz when somebody new wants you.
const PINGED = 'wcib.pinged';
// One voice at a time: a buzz waits until nobody else has your attention.
const BUSY = '.cb-brief, .cb-console, .cb-meet, .cb-ending, .cb-coach, .cb-heard, .cb-talk, .rv-note, .ph';
let buzz = null;
export function pocketPhone(waiting, next = '') {          // waiting: [{ key, from, line, to }], newest need first
  document.querySelector('.ph-fab')?.remove(); document.querySelector('.ph-ping')?.remove();
  clearTimeout(buzz);
  if (!document.querySelector('.cb-away') || document.querySelector('.cb-intro')) return;
  document.body.append(el('button', { type: 'button', className: 'ph-fab', 'aria-label': `Work phone, ${waiting.length} waiting`, onclick: () => (phoneUp() ? closePhone() : openPhone()) },
    next ? text('small', '', next) : null, text('span', '', 'Phone'), el('kbd', { textContent: 'P' }), waiting.length ? text('b', '', String(waiting.length)) : null));
  let seen = [];
  try { seen = JSON.parse(localStorage.getItem(PINGED)) ?? []; } catch {}
  const news = waiting.find(w => !seen.includes(w.key));
  if (!news) return;
  if (!(localStorage.getItem('wcib.coach') ?? '').includes('phone')) return;       // no buzzing until you have been shown the phone
  const show = () => {
  if (document.querySelector(BUSY)) { buzz = setTimeout(show, 1500); return; }
  try { localStorage.setItem(PINGED, JSON.stringify([...seen, news.key].slice(-60))); } catch {}
  const ping = el('div', { className: 'ph-ping', role: 'status' }, el('strong', { textContent: news.from }), el('p', { textContent: news.line }),
    el('div', { className: 'row' }, button('Read', () => openPhone(news.to), 'primary'), button('Later', () => ping.remove())));
  document.body.append(ping);
  setTimeout(() => ping.remove(), 14000);
  };
  buzz = setTimeout(show, 1200);
}

addEventListener('keydown', e => {
  if (e.altKey || e.metaKey || e.ctrlKey || e.target.closest?.('input, textarea, select, [contenteditable]')) return;
  if (e.key === 'Escape' && phoneUp()) { e.preventDefault(); closePhone(); }
  else if (e.key.toLowerCase() === 'p' && (phoneUp() || document.querySelector('.cb-away'))) { e.preventDefault(); phoneUp() ? closePhone() : openPhone(); }
});
