import { el, text, button } from '../ui.js';
import { getRound, saveRound } from '../round.js';
import { isSolid } from '../path.js';

const other = side => (side === 'A' ? 'B' : 'A');

export function round({ evals, store, rerender }) {
  const state = getRound();
  const byId = new Map(evals.map(e => [e.id, e]));
  if (!state?.ids.every(id => byId.has(id))) { location.replace('#/today'); return el('div'); }
  if (state.pos >= state.ids.length) return finished(state, byId);

  const e = byId.get(state.ids[state.pos]);
  const picked = state.picks[e.id];
  const last = state.pos === state.ids.length - 1;
  const go = delta => { state.pos = Math.max(0, state.pos + delta); saveRound(); rerender(); scrollTo(0, 0); };
  const card = question({
    e, swap: state.swap[e.id], picked, line: state.lines[e.id], pending: state.pending[e.id],
    label: `${state.session ? 'Today’s session' : 'Practice'} · ${state.pos + 1} of ${state.ids.length}`,
    choose: side => { state.pending[e.id] = side; saveRound(); rerender(); },
    answer: (pick, line) => {
      state.picks[e.id] = pick;
      state.lines[e.id] = line;
      delete state.pending[e.id];
      saveRound();
      store.record(e.id, pick, pick === e.better, { line, kind: 'practice' });   // redraws the page
    },
    reveal: true,
    footer: el('div', { className: 'row' },
      state.pos > 0 && button('Previous', () => go(-1)),
      button(last ? 'Finish' : picked ? 'Next question' : 'Skip', () => go(1), picked ? 'primary' : '')),
  });
  return el('div', { className: 'stack' },
    el('a', { href: state.session ? '#/today' : '#/choose', textContent: state.session ? 'Back to today' : 'Change what you practise' }), card);
}

// One question: pick a snippet, then tap the deciding line. Picks and lines use stored letters.
export function question({ e, swap, picked, line, pending, label, choose, answer, reveal, footer }) {
  const flip = side => (swap ? other(side) : side);       // shown letter <-> stored letter
  const better = flip(e.better);
  const relabel = s => (swap ? s.replace(/Snippet ([AB])\b/g, (_, x) => `Snippet ${other(x)}`) : s);
  const shown = !!picked && reveal;

  const snippet = side => {
    const stored = flip(side);
    const marked = new Set(shown ? e.notes.filter(n => n.snippet === stored).flatMap(n => n.lines) : []);
    const win = stored === e.better;
    const head = el('div', { className: 'snippet-head' }, el('span', {}, `Snippet ${side} `,
      shown && text('span', win ? 'good' : 'bad', `· ${win ? 'better' : 'weaker'}${picked === stored ? ', your pick' : ''}`)));
    const lines = e.snippets[stored].split('\n').map((source, i) => {
      const id = stored + (i + 1);
      const parts = [text('span', 'no', i + 1), text('code', '', source)];
      const tone = marked.has(i + 1) ? ' mark' : shown && line === id ? ' tapped' : !picked && line === id ? ' chosen' : '';
      return pending && !picked
        ? el('button', { type: 'button', className: `ln${tone}`, id: `line-${id}`, 'aria-label': `Snippet ${side}, line ${i + 1}: ${source.trim()}`, onclick: () => answer(pending, id) }, parts)
        : el('div', { className: `ln${tone}` }, parts);
    });
    return el('section', { className: `snippet ${shown ? (win ? 'win' : 'lose') : ''}` }, head, el('pre', {}, lines));
  };

  const aside = el('aside', { className: 'side stack', 'aria-live': 'polite' });
  if (!picked && !pending) aside.append(el('div', { className: 'stack rule' }, text('h3', '', 'Which is better?'),
    button('A is better', () => choose(flip('A'))), button('B is better', () => choose(flip('B'))),
    button(reveal ? 'Not sure, show me' : 'Not sure', () => answer('U'))));
  else if (!picked) aside.append(el('div', { className: 'stack rule' },
    text('h3', '', `You chose ${flip(pending)}. Now tap the line that decides it.`),
    text('p', 'muted', 'Tap a line in either snippet.'), button('Change answer', () => choose(undefined))));
  else if (!reveal) aside.append(text('p', 'muted rule', 'Saved.'));
  else {
    const solid = isSolid({ correct: picked === e.better, line }, e);
    const heading = picked === 'U' ? `${better} is better.` : solid ? 'Right, and for the right reason.'
      : picked === e.better ? 'Right snippet, different line.' : `Not quite. ${better} is better.`;
    const where = n => `${flip(n.snippet)}, line${n.lines.length > 1 ? 's' : ''} ${n.lines.join(' and ')}`;
    aside.append(
      text('h2', solid ? 'good' : picked === e.better || picked === 'U' ? '' : 'bad', heading),
      text('p', 'dim', relabel(e.why)),
      ...[...e.notes].sort((a, b) => Number(b.snippet === e.better) - Number(a.snippet === e.better)).map(n =>
        el('div', {}, text('div', 'label', where(n)), text('p', '', n.text))),
      el('div', { className: 'rule' }, text('h3', '', 'Remember'), text('p', '', e.takeaway)),
      el('details', {}, el('summary', { textContent: `Proof: this test passes for ${better} only` }),
        el('p', { className: 'muted', textContent: 'assert, eq (compares as JSON) and sleep (ms) are test helpers.' }),
        el('pre', { textContent: e.proof })));
  }

  return el('div', { className: 'cols' },
    el('div', { className: 'wide stack' },
      text('div', 'label', `${label} · #${e.id} · level ${e.level} · ${e.category}${e.type === 'tradeoff' ? ' · trade-off: both work' : ''}`),
      text('h1', '', e.title), text('p', 'dim', e.task),
      snippet('A'), snippet('B'), footer),
    aside);
}

function finished(state, byId) {
  const answered = state.ids.filter(id => state.picks[id]).map(id => byId.get(id));
  const missed = answered.filter(e => !isSolid({ correct: state.picks[e.id] === e.better, line: state.lines[e.id] }, e));
  return el('div', { className: 'stack' },
    text('h1', '', `${answered.length - missed.length} of ${answered.length} right, line included`),
    text('p', 'dim', missed.length ? 'These are in your review queue now:' : 'Nothing new to review from this round.'),
    el('ul', { className: 'plain' }, missed.map(e => el('li', {}, el('strong', { textContent: `#${e.id} ${e.title}` }), text('p', 'muted', e.takeaway)))),
    el('div', { className: 'row' },
      el('a', { className: 'button primary', href: '#/today', textContent: 'Back to today' }),
      el('a', { className: 'button', href: '#/review', textContent: 'See your review' })));
}
