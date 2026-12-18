import { el, text, button, bar } from '../ui.js';
import { rich } from '../rich.js';
import { lessonStats } from '../lesson.js';
import { startRound } from '../round.js';
import { REMARKS } from '../perfect.js';
import { orb } from './ai.js';

const byline = () => el('div', { className: 'ai-brand' }, orb(), el('div', {}, el('strong', { textContent: 'Perfect AI’s Handbook' }), text('span', '', 'powered by Hindsight')));
const remark = id => el('p', { className: 'remark' }, el('strong', { textContent: 'Perfect AI: ' }), REMARKS[id - 1]);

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
    byline(),
    text('h1', '', 'Everything I wish you had known'),
    text('p', 'dim', 'What to look for in the code, and how to write down what you found. Compiled from your station’s incidents, shortly after each one. Read it before the next, if that sort of thing is possible.'),
    el('div', { className: 'grid' },
      el('a', { className: 'door', href: '#/rationales' }, el('strong', { textContent: 'Mentoring practice' }), text('span', 'muted', 'Judge other people’s review comments. A rare chance to be wise first.')),
      el('a', { className: 'door', href: '#/choose' }, el('strong', { textContent: 'Drills' }), text('span', 'muted', '320 code pairs, by level or topic. Fail safely.'))),
    text('p', 'muted', `${stats.done} of ${data.length} chapters learned. A chapter counts when its quiz is all correct.`),
    bar(stats.done, data.length, 'good'),
    stats.next && el('a', { className: 'button primary', href: `#/lesson/${stats.next.id}`, style: 'align-self:flex-start',
      textContent: stats.latest.size ? `Continue: ${stats.next.title}` : 'Start chapter 1' }),
    groups.map(group => el('section', { className: 'stack rule' }, text('h2', '', group),
      el('ul', { className: 'plain' }, stats.each.filter(x => x.lesson.group === group).map(x => el('li', { className: 'row between' },
        el('div', { style: 'flex:1 1 360px' }, el('a', { href: `#/lesson/${x.lesson.id}`, textContent: `${x.lesson.id}. ${x.lesson.title}` }), rich('p', 'muted', x.lesson.summary), remark(x.lesson.id)),
        text('span', `label${x.done ? ' good' : ''}`, x.done ? 'Learned' : x.answered ? `${x.right} of ${x.lesson.questions.length} right` : 'Unread')))))));
}

export function lesson({ lessons: data, evals, summary, store, rerender }) {
  const l = data.find(x => x.id === Number(location.hash.split('/')[2]));
  if (!l) { location.replace('#/handbook'); return el('div'); }
  const stats = lessonStats(data, store.lessonAttempts());
  const mine = stats.each[l.id - 1];

  const section = s => {
    const out = [rich('h2', '', s.heading)];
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
        saved.correct ? rich('p', 'good', `Right, and before it mattered. ${q.why}`) : text('p', 'bad', 'Not that one. I knew you would pick it, just now. Read the section again and retry.'),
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
    el('a', { href: '#/handbook', textContent: '← Handbook' }),
    byline(),
    text('div', 'label', `${l.group} · chapter ${l.id} of ${data.length}${mine.done ? ' · learned' : ''}`),
    text('h1', '', l.title), rich('p', 'dim', l.summary), remark(l.id),
    l.sections.map(section),
    l.drills.map(drill),
    el('section', { className: 'stack rule' }, text('h2', '', 'Quiz: a rare chance to be right in advance'), l.questions.map(question)),
    el('div', { className: 'row' },
      next && el('a', { className: `button${mine.done ? ' primary' : ''}`, href: `#/lesson/${next.id}`, textContent: `Next: ${next.title}` }),
      l.practice.length > 0 && button('Practise this on real pairs', () => startRound(evals, summary, { topics: l.practice })),
      l.group === 'Writing rationales' && el('a', { className: 'button', href: '#/rationales', textContent: 'Practise judging rationales' })));
}
