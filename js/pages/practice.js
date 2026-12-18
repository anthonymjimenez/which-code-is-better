import { el, text, button } from '../ui.js';
import { startRound } from '../round.js';

const FAMILIES = [
  ['Data', ['arrays', 'objects', 'strings', 'numbers', 'types', 'equality', 'dates', 'data-structures']],
  ['Language', ['functions', 'closures', 'this', 'operators', 'syntax', 'errors', 'iteration', 'recursion', 'metaprogramming']],
  ['Async', ['async', 'promises', 'async-closures', 'concurrency', 'event-loop', 'cancellation', 'streams']],
  ['Quality', ['security', 'performance', 'memory', 'algorithms']],
];
const choice = { levels: new Set(), topics: new Set(), size: 10 };

export function practice({ evals, summary }) {
  const main = el('div', { className: 'stack' });
  const draw = () => {
    const { levels, topics } = choice;
    const count = evals.filter(e => (!levels.size || levels.has(e.level)) && (!topics.size || topics.has(e.category))).length;
    const chip = (set, value, label, n, number) => {
      const b = el('button', { type: 'button', className: 'chip', id: `chip-${value}`, 'aria-pressed': String(set.has(value)) },
        number && text('span', 'label', number), text('span', 'name', label), text('span', 'n', n));
      b.onclick = () => { if (!set.delete(value)) set.add(value); redraw(b.id); };
      return b;
    };
    const tally = key => evals.reduce((m, e) => m.set(e[key], (m.get(e[key]) ?? 0) + 1), new Map());
    const byLevel = tally('level'), byTopic = tally('category');
    const names = new Map(evals.map(e => [e.level, e.levelName]));
    const known = FAMILIES.flatMap(f => f[1]);
    const families = [...FAMILIES, ['Other', [...byTopic.keys()].filter(c => !known.includes(c))]].filter(f => f[1].length);

    const sizes = [10, 20, 'all'].map(size => {
      const b = el('button', { type: 'button', className: 'chip', id: `size-${size}`, textContent: size === 'all' ? 'All' : size, 'aria-pressed': String(choice.size === size) });
      b.onclick = () => { choice.size = size; redraw(b.id); };
      return b;
    });
    const n = choice.size === 'all' ? count : Math.min(count, choice.size);
    const due = summary.due.length;

    main.replaceChildren(
      el('div', { className: 'stack' }, el('a', { href: '#/today', textContent: 'Back to today' }), text('h1', '', 'Practise something specific'),
        text('p', 'dim', 'Pick difficulty levels, topics or both. Leave a group empty to include all of it.'),
        due > 0 && text('p', 'label', `${due} due for review. Those in your selection come first.`)),
      el('div', { className: 'cols' },
        el('div', { className: 'wide stack' },
          text('h2', '', 'Difficulty'),
          el('div', { className: 'grid' }, [...names.keys()].sort().map(l => chip(levels, l, names.get(l), byLevel.get(l), l))),
          el('div', { className: 'stack rule' }, text('h2', '', 'Topics'), families.map(([family, list]) =>
            el('div', { className: 'stack' }, text('div', 'label', family),
              el('div', { className: 'row' }, list.map(c => chip(topics, c, c.replaceAll('-', ' '), byTopic.get(c) ?? 0))))))),
        el('aside', { className: 'side stack panel accent-top' },
          el('div', {}, text('div', 'big', count), text('div', 'muted', 'questions match')),
          el('div', { className: 'stack' }, text('div', 'label', 'Round length'), el('div', { className: 'row' }, sizes)),
          count
            ? button(`Start ${n} ${n === 1 ? 'question' : 'questions'}`, () =>
                startRound(evals, summary, { levels: [...levels], topics: [...topics], size: choice.size }), 'primary')
            : text('p', 'bad', 'No questions match. Remove a level or a topic.'),
          button('Clear selection', () => { levels.clear(); topics.clear(); choice.size = 10; redraw(); }))));
  };
  const redraw = focusId => { draw(); if (focusId) document.getElementById(focusId)?.focus(); };
  draw();
  return main;
}
