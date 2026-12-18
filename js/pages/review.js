import { el, text, button, statRow } from '../ui.js';
import { group, strengths, MIN_TO_RATE } from '../stats.js';
import { startRound, retryOne } from '../round.js';
import { isSolid } from '../path.js';
import { lessonFor } from '../lesson.js';

export function review({ evals, mistakes, summary, lessons }) {
  if (!summary.latest.size) return el('div', { className: 'stack' }, text('h1', '', 'What to work on'),
    text('p', 'dim', 'Answer a few questions and your strengths and weak spots will show here.'),
    el('a', { className: 'button primary', href: '#/today', textContent: 'Start practising', style: 'align-self:flex-start' }));

  const topics = strengths(group(evals, summary, e => e.category));
  const habits = strengths(group(evals, summary, e => e.mistake));
  const name = key => key.replaceAll('-', ' ');
  const rows = (list, tone) => list.length
    ? list.slice(0, 6).map(g => statRow(name(g.key), g.right, g.tried, `${Math.round(g.rate * 100)}% · ${g.right}/${g.tried}`, tone))
    : [text('p', 'muted', 'Nothing here yet.')];
  const panel = (title, tone, children) => el('section', { className: 'panel side stack' }, text('h2', tone, title), el('div', {}, children));

  const worst = topics.weak[0];
  const callout = worst && el('div', { className: 'panel accent-top row between' },
    el('div', {}, text('h2', '', `${name(worst.key)} is your weakest topic`), text('p', 'dim', `You got ${worst.right} of ${worst.tried} right on the first try, counting the line you tapped.`)),
    el('div', { className: 'row' },
      lessonFor(lessons, worst.key) && el('a', { className: 'button', href: `#/lesson/${lessonFor(lessons, worst.key).id}`, textContent: 'Read the lesson' }),
      button('Practise 10 on this', () => startRound(evals, summary, { topics: [worst.key] }), 'primary')));

  const byId = new Map(evals.map(e => [e.id, e]));
  // Most recent wrong answers that have not since been corrected.
  const missed = [...summary.latest.values()].filter(a => byId.has(a.evalId) && !isSolid(a, byId.get(a.evalId)))
    .sort((a, b) => b.at - a.at).slice(0, 8);

  return el('div', { className: 'stack' },
    text('h1', '', 'What to work on'),
    callout,
    el('div', { className: 'cols' },
      panel('You do well at', 'good', rows(topics.strong, 'good')),
      panel('You struggle with', 'bad', rows(topics.weak, 'bad'))),
    habits.weak.length > 0 && el('section', { className: 'panel stack' }, text('h2', '', 'Kinds of mistake you repeat'), el('div', {}, habits.weak.slice(0, 4).map(g =>
      el('div', { className: 'row between', style: 'border-top:1px solid var(--line);padding:10px 0' },
        el('div', {}, text('strong', '', mistakes[g.key] ?? g.key), text('p', 'muted', `${g.right} of ${g.tried} right`)),
        button('Practise these', () => startRound(evals, summary, { mistake: g.key })))))),
    text('p', 'label', `A topic is rated once you have answered ${MIN_TO_RATE} questions in it. Ratings use your first answer to each question.`),
    el('div', {}, text('h2', '', 'Recently missed'),
      missed.length ? el('ul', { className: 'plain' }, missed.map(a => {
        const e = byId.get(a.evalId);
        const note = e.notes.find(n => n.snippet === a.pick);
        const times = summary.misses.get(e.id);
        return el('li', { className: 'row between' },
          el('div', { style: 'flex:1 1 420px' }, el('strong', { textContent: `#${e.id} ${e.title}` }),
            text('p', 'muted', a.correct ? `Right snippet, different line. ${e.takeaway}` : note ? `In the version you picked: ${note.text}` : e.takeaway)),
          text('span', 'label bad', times > 1 ? `Missed ${times} times` : 'Missed once'),
          button('Try again', () => retryOne(e.id)));
      })) : text('p', 'muted', 'Nothing outstanding.')));
}
