import { el, text } from '../ui.js';

export function about({ evals }) {
  const steps = [['Choose', 'Pick the levels and topics you want to work on.'], ['Decide', 'Pick a snippet before you see any explanation.'],
    ['Check', 'The deciding lines are highlighted, and a test shows the difference.'], ['Return', 'Missed questions come back right away, then after 1, 3, 7 and 21 days.']];
  const column = (title, body) => el('div', { className: 'side stack rule' }, text('h2', '', title), text('p', 'dim', body));
  return el('div', { className: 'stack' },
    el('div', { className: 'stack', style: 'max-width:68ch' }, text('h1', '', 'Practise the part of coding that is reading'),
      text('p', 'dim', `You compare two versions of the same JavaScript function and decide which is better. There are ${evals.length} of them, from array basics to async concurrency and security.`)),
    el('div', { className: 'grid' }, steps.map(([t, d], i) => el('div', { className: 'panel stack' }, text('div', 'label', `Step ${i + 1}`), text('h2', '', t), text('p', 'muted', d)))),
    el('div', { className: 'cols' },
      column('How answers are checked', 'Every question has a test that the better snippet passes and the weaker one fails. Explanations can still be wrong, so each question has a number you can report.'),
      column('Trade-offs', 'Most pairs have a bug on one side. In the trade-off questions both versions work, and the task says what matters.')),
    el('a', { className: 'button primary', href: '#/practice', textContent: 'Start practising', style: 'align-self:flex-start' }));
}
