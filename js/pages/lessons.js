import { el, text, button, bar } from '../ui.js';
import { rich } from '../rich.js';
import { lessonStats } from '../lesson.js';
import { startRound } from '../round.js';

// Per visit: option order, questions being retried, and drafts, which are never saved.
const order = new Map(), retry = new Set(), drafts = new Map(), revealed = new Set();
const shuffled = id => {
  if (!order.has(id)) order.set(id, [0, 1, 2, 3].map(i => [Math.random(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]));
  return order.get(id);
};
const code = source => el('pre', { className: 'example' }, el('code', { textContent: source }));

export function lessons({ lessons: data, store }) {
  const stats = lessonStats(data, store.lessonAttempts());
  const groups = [...new Set(data.map(l => l.group))];
  return el('div', { className: 'center stack' },
    text('h1', '', 'Lessons'),
    text('p', 'dim', 'What to look for when you assess JavaScript, and how to write down what you found.'),
    text('p', 'muted', `${stats.done} of ${data.length} complete. A lesson is complete when its quiz is all correct.`),
    bar(stats.done, data.length, 'good'),
    stats.next && el('a', { className: 'button primary', href: `#/lesson/${stats.next.id}`, style: 'align-self:flex-start',
      textContent: stats.latest.size ? `Continue: ${stats.next.title}` : 'Start the first lesson' }),
    groups.map(group => el('section', { className: 'stack rule' }, text('h2', '', group),
      el('ul', { className: 'plain' }, stats.each.filter(x => x.lesson.group === group).map(x => el('li', { className: 'row between' },
        el('div', { style: 'flex:1 1 360px' }, el('a', { href: `#/lesson/${x.lesson.id}`, textContent: `${x.lesson.id}. ${x.lesson.title}` }), rich('p', 'muted', x.lesson.summary)),
        text('span', `label${x.done ? ' good' : ''}`, x.done ? 'Complete' : x.answered ? `${x.right} of ${x.lesson.questions.length} right` : 'Not started')))))));
}

export function lesson({ lessons: data, evals, summary, store, rerender }) {
  const l = data.find(x => x.id === Number(location.hash.split('/')[2]));
  if (!l) { location.replace('#/lessons'); return el('div'); }
  const stats = lessonStats(data, store.lessonAttempts());
  const mine = stats.each[l.id - 1];

  const section = s => {
    const out = [text('h2', '', s.heading)];
    let list = null;
    for (const b of s.blocks) {
      if (b.item) { if (!list) out.push(list = el('ol')); list.append(rich('li', '', b.item)); continue; }
      list = null;
      out.push(b.code ? code(b.code) : rich('p', 'dim', b.text));
    }
    return el('section', { className: 'stack' }, out);
  };

  const question = (q, n) => {
    const saved = !retry.has(q.id) && stats.latest.get(q.id);
    return el('fieldset', { className: 'panel stack' },
      el('legend', { className: 'label', textContent: `Question ${n + 1} of ${l.questions.length}` }),
      rich('p', '', q.ask), q.code && code(q.code),
      shuffled(q.id).map(index => {
        const picked = saved && saved.choice === String(index);
        const tone = !saved ? '' : saved.correct && index === 0 ? ' sound' : picked ? ' wrong' : '';
        const answer = () => {
          retry.delete(q.id);
          store.recordLesson(q.id, String(index), index === 0);      // redraws the page
        };
        return el(saved ? 'div' : 'button', { className: `quote${tone}`, id: `q${q.id}-${index}`, ...(!saved && { type: 'button', onclick: answer }) },
          rich('span', '', q.options[index]), picked && text('span', `label ${saved.correct ? 'good' : 'bad'}`, ' · your answer'));
      }),
      saved && el('div', { className: 'stack', role: 'status' },
        saved.correct ? rich('p', 'good', `Right. ${q.why}`) : text('p', 'bad', 'Not that one. Read the section again and retry.'),
        button(saved.correct ? 'Answer again' : 'Try again', () => { retry.add(q.id); order.delete(q.id); rerender(); })));
  };

  const drill = (d, n) => {
    const key = `${l.id}.${n}`;
    const area = el('textarea', { id: `draft-${key}`, rows: 4, value: drafts.get(key) ?? '', 'aria-label': 'Your rationale', placeholder: 'Which would you take, and why?' });
    area.oninput = () => drafts.set(key, area.value);
    return el('section', { className: 'panel accent-top stack' },
      text('h2', '', 'Write one yourself'), text('p', 'dim', d.task),
      el('div', { className: 'grid' }, d.snippets.map((source, i) => el('div', {}, text('div', 'label', `Snippet ${'AB'[i]}`), code(source)))),
      area,
      revealed.has(key)
        ? el('div', { className: 'stack' }, text('h3', '', 'A model answer'), rich('blockquote', 'quote sound', d.model),
          text('p', 'muted', 'Check yours: does it name a version, the deciding difference, the situation and what happens? Is every claim true?'))
        : button('Compare with a model answer', () => { revealed.add(key); rerender(); }),
      text('p', 'label', 'What you write here is not saved.'));
  };

  const next = data[l.id];
  return el('article', { className: 'center stack' },
    el('a', { href: '#/lessons', textContent: 'All lessons' }),
    text('div', 'label', `${l.group} · lesson ${l.id} of ${data.length}${mine.done ? ' · complete' : ''}`),
    text('h1', '', l.title), rich('p', 'dim', l.summary),
    l.sections.map(section),
    l.drills.map(drill),
    el('section', { className: 'stack rule' }, text('h2', '', 'Quiz'), l.questions.map(question)),
    el('div', { className: 'row' },
      next && el('a', { className: `button${mine.done ? ' primary' : ''}`, href: `#/lesson/${next.id}`, textContent: `Next: ${next.title}` }),
      l.practice.length > 0 && button('Practise this on real pairs', () => startRound(evals, summary, { topics: l.practice })),
      l.group === 'Writing rationales' && el('a', { className: 'button', href: '#/rationales', textContent: 'Practise judging rationales' })));
}
