// Looking closely at one thing in a picture: the camera pushes in on it, the rest of the room dims, and a note slides in beside it.
// Used by the station rooms and the places out on Mars. Everything is percentages, so it needs no measuring.
import { el, text, button } from './ui.js';
import { sfx } from './sfx.js';

// Where the picture's stage should sit so the spot [cx, cy, w, h] lands beside the note.
export function framing([cx, cy, w, h]) {
  const k = Math.max(1.2, Math.min(1.42, 22 / Math.max(w, h * 1.7)));   // a gentle push, not a lunge
  const side = cx < 52 ? 'right' : 'left';
  const aim = side === 'right' ? 34 : 66;
  let tx = aim - cx * k, ty = 50 - cy * k;
  tx = Math.min(0, Math.max(100 - 100 * k, tx)); ty = Math.min(0, Math.max(100 - 100 * k, ty));
  return { k, side, transform: `translate(${tx}%, ${ty}%) scale(${k})` };
}

// Zoom the stage in (or snap there if we were already zoomed on this thing before a redraw).
export function pushIn(view, rect, instant) {
  const f = framing(rect), st = view.querySelector('.rv-stage');
  view.classList.add('zoomed'); view.dataset.side = f.side; view.style.setProperty('--k', f.k);
  if (instant) { st.style.transition = 'none'; st.style.transform = f.transform; void st.offsetWidth; st.style.transition = ''; }
  else { requestAnimationFrame(() => requestAnimationFrame(() => { st.style.transform = f.transform; sfx('open'); })); }
  return f;
}
export function pullOut(view, then) {
  const st = view.querySelector('.rv-stage'); view.classList.remove('zoomed'); view.classList.add('leaving'); view.style.setProperty('--k', 1); st.style.transform = '';
  setTimeout(then, 640);
}

// The note. `parts` are plain nodes; the close button always comes last.
export function note({ eyebrow, title, body, extra = [], onClose, side }) {
  return el('aside', { className: `rv-note ${side}`, role: 'status' },
    el('div', { className: 'rv-eyebrow' }, text('span', '', eyebrow || 'Inspect')),
    el('h2', { textContent: title }), text('p', '', body), ...extra.filter(Boolean),
    el('div', { className: 'rv-actions' }, button('Back', onClose, 'ghost')));
}

// Click empty picture, or press Escape, to step back.
export function wireClose(view, isOpen, close) {
  view.addEventListener('click', e => { if (isOpen() && !e.target.closest('.spot, .lsprite, .rv-note')) close(); });
  window.addEventListener('keydown', function esc(e) { if (!view.isConnected) return window.removeEventListener('keydown', esc); if (e.key === 'Escape' && isOpen()) close(); });
}
