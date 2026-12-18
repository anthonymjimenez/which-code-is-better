import { el, text, button } from '../ui.js';
import { getRound, saveRound } from '../round.js';

const other = side => (side === 'A' ? 'B' : 'A');

export function round({ evals, store, rerender }) {
  const state = getRound();
  const byId = new Map(evals.map(e => [e.id, e]));
  if (!state?.ids.every(id => byId.has(id))) { location.replace('#/practice'); return el('div'); }
  if (state.pos >= state.ids.length) return finished(state, byId);

  const e = byId.get(state.ids[state.pos]);
  const swap = state.swap[e.id];
  const flip = side => (swap ? other(side) : side);       // shown letter <-> stored letter
  const picked = state.picks[e.id];                       // stored letter
  const better = flip(e.better);
  const relabel = s => (swap ? s.replace(/Snippet ([AB])\b/g, (_, x) => `Snippet ${other(x)}`) : s);
  const go = delta => { state.pos = Math.max(0, state.pos + delta); saveRound(); rerender(); scrollTo(0, 0); };

  const snippet = side => {
    const stored = flip(side);
    const marked = new Set(picked ? e.notes.filter(n => n.snippet === stored).flatMap(n => n.lines) : []);
    const win = stored === e.better;
    const head = el('div', { className: 'snippet-head' },
      el('span', {}, `Snippet ${side} `, picked && text('span', win ? 'good' : 'bad',
        `· ${win ? 'better' : 'weaker'}${picked === stored ? ', your pick' : ''}`)),
      !picked && button(`${side} is better`, () => {
        state.picks[e.id] = stored;
        saveRound();
        store.record(e.id, stored, stored === e.better);  // the store change redraws the page
      }));
    const lines = e.snippets[stored].split('\n').map((line, i) =>
      el('div', { className: marked.has(i + 1) ? 'ln mark' : 'ln' }, text('span', 'no', i + 1), text('code', '', line)));
    return el('section', { className: `snippet ${picked ? (win ? 'win' : 'lose') : ''}` }, head, el('pre', {}, lines));
  };

  const where = n => `${flip(n.snippet)}, line${n.lines.length > 1 ? 's' : ''} ${n.lines.join(' and ')}`;
  const last = state.pos === state.ids.length - 1;
  const aside = el('aside', { className: 'side stack', 'aria-live': 'polite' });
  if (!picked) aside.append(text('p', 'muted rule', 'Choose a snippet. The deciding lines and notes appear after you answer.'));
  else aside.append(
    text('h2', picked === e.better ? 'good' : 'bad', `${picked === e.better ? 'Correct' : 'Not quite'}. ${better} is better.`),
    text('p', 'dim', relabel(e.why)),
    ...[...e.notes].sort((a, b) => Number(b.snippet === e.better) - Number(a.snippet === e.better)).map(n =>
      el('div', {}, text('div', 'label', where(n)), text('p', '', n.text))),
    el('div', { className: 'rule' }, text('h3', '', 'Remember'), text('p', '', e.takeaway)),
    el('details', {}, el('summary', { textContent: `Proof: this test passes for ${better} only` }),
      el('p', { className: 'muted', textContent: 'assert, eq (compares as JSON) and sleep (ms) are test helpers.' }),
      el('pre', { textContent: e.proof })));

  return el('div', { className: 'stack' },
    el('a', { href: '#/practice', textContent: 'Change what you practise' }),
    el('div', { className: 'cols' },
      el('div', { className: 'wide stack' },
        text('div', 'label', `Question ${state.pos + 1} of ${state.ids.length} · #${e.id} · level ${e.level} · ${e.category}${e.type === 'tradeoff' ? ' · trade-off: both work' : ''}`),
        text('h1', '', e.title), text('p', 'dim', e.task),
        snippet('A'), snippet('B'),
        el('div', { className: 'row' },
          state.pos > 0 && button('Previous', () => go(-1)),
          button(last ? 'Finish' : picked ? 'Next question' : 'Skip', () => go(1), picked ? 'primary' : ''))),
      aside));
}

function finished(state, byId) {
  const answered = state.ids.filter(id => state.picks[id]).map(id => byId.get(id));
  const missed = answered.filter(e => state.picks[e.id] !== e.better);
  return el('div', { className: 'stack' },
    text('h1', '', `${answered.length - missed.length} of ${answered.length} correct`),
    text('p', 'dim', missed.length ? 'These are in your review queue now:' : 'Nothing new to review from this round.'),
    el('ul', { className: 'plain' }, missed.map(e => el('li', {}, el('strong', { textContent: `#${e.id} ${e.title}` }), text('p', 'muted', e.takeaway)))),
    el('div', { className: 'row' },
      el('a', { className: 'button primary', href: '#/practice', textContent: 'Choose another round' }),
      el('a', { className: 'button', href: '#/review', textContent: 'See your review' })));
}
