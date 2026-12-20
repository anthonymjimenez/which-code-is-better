// Okafor shows a new hand round, one thing at a time, as each becomes useful. A tip goes away once you have done it.
import { el, text, button } from './ui.js';

const KEY = 'wcib.coach';
const done = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? []; } catch { return []; } };
export function learned(id) {
  const list = done();
  if (!list.includes(id)) try { localStorage.setItem(KEY, JSON.stringify([...list, id])); } catch {}
  if (document.querySelector('.cb-coach')?.dataset.step === id) document.querySelector('.cb-coach').remove();
}

const STEPS = [
  ['walk', 'You are allowed to walk. Click the floor. Click a person and you arrive in front of them, which is generally considered polite.'],
  ['desk', 'Press D, or click your monitor, and sit down. Everyone who wants something from you is on there. All of them.'],
  ['phone', 'Press P. Work phone. It is for what cannot wait, not for reading about toast.'],
  ['doors', 'Every edge of a room is a doorway, and the arrow keys work. Go and look at what our code runs. It is more persuasive than a ticket.', 'played'],
  ['things', 'Stand by a thing and it shows a dot. Some of them have a question about their code. Answer it. We notice.', 'marked'],
];
export function coach(played) {
  document.querySelector('.cb-coach')?.remove();
  if (!document.querySelector('.cb-away') || document.querySelector('.cb-intro, .cb-choose')) return;
  const seen = done(), step = STEPS.find(([id, , when]) => !seen.includes(id) && (when !== 'played' || played) && (when !== 'marked' || document.querySelector('.spot.has-code')));
  if (!step) return;
  const [id, words] = step;
  document.body.append(el('div', { className: 'cb-coach', 'data-step': id, role: 'status' },
    el('p', {}, el('strong', { textContent: 'Okafor: ' }), words), button('Got it', () => { learned(id); coach(played); })));
}

addEventListener('hashchange', () => {
  const at = location.hash;
  if (at === '#/computer') learned('desk');
  else if (at.startsWith('#/phone')) learned('phone');
  else if (at.startsWith('#/station/')) learned('doors');
});
document.addEventListener('click', e => {
  if (e.target.closest?.('.spot.has-code')) learned('things');
  else if (e.target.closest?.('.cb-away .rv-stage') && !e.target.closest('button, a')) learned('walk');
}, true);
