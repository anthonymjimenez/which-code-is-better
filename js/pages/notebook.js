// Your notebook: one line for every habit the job has tested you on, and what to do about it.
import { el, text, button } from '../ui.js';
import { habitBook, unsealed } from '../habits.js';
import { storyState } from '../story.js';
import { train } from '../round.js';

export function notebook({ evals, store, summary }) {
  const state = storyState(evals, store.storyAttempts());
  const book = habitBook(evals, unsealed(state), store.attempts());
  const row = h => el('li', { className: `habit${h.cleared ? ' cleared' : h.slipped ? ' open' : ''}` },
    el('div', {}, el('strong', { textContent: h.name }), h.ask && text('p', 'muted', h.ask),
      text('small', '', `caught ${h.caught} · caught you ${h.slipped}${h.trained ? ` · practised ${h.trained}` : ''}`)),
    text('span', 'habit-state', h.cleared ? 'Cleared' : h.slipped ? 'Still catching you' : 'Met once'),
    button('Practise three', () => train(evals, summary, h.key, state.shift), h.cleared ? '' : 'primary'));
  return el('div', { className: 'stack notebook' },
    text('h1', '', 'Your notebook'),
    text('p', 'dim', 'A habit is cleared when you catch it again on code you have not seen.'),
    book.length ? el('ul', { className: 'plain' }, book.map(row)) : text('p', '', 'Nothing yet. Your first call starts the first line.'),
    el('p', {}, el('a', { href: '#/handbook', textContent: 'The handbook' }), ' · ', el('a', { href: '#/choose', textContent: 'Practise anything' })));
}
