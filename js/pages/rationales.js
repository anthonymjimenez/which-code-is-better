import { el, text, button } from '../ui.js';
import { FLAWS, choiceIsRight, stageStats, flawStats, rationaleRound } from '../rationale.js';

const KEY = 'wcib.rationale';
let run = null;
try { run = JSON.parse(sessionStorage.getItem(KEY)); } catch {}
const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(run)); } catch {} };
// Comments mark code with backticks.
const rich = (tag, className, s) => el(tag, { className }, s.split('`').map((part, i) => (i % 2 ? el('code', { textContent: part }) : part)));
// The label above already says "Sound".
const trim = s => s.replace(/^Sound[:.,]\s*(\w)/, (_, c) => c.toUpperCase());
const other = side => (side === 'A' ? 'B' : 'A');
const STAGE = {
  compare: ['Stage 1', 'Pick the best rationale', 'Four review comments on the same pair. One holds up. See what goes wrong in the other three.'],
  judge: ['Stage 2', 'Judge a rationale', 'One comment, nothing to compare it with. Is it sound? If not, what is wrong with it?'],
};

function start(data, attempts, stage) {
  const ids = rationaleRound(data[stage], attempts, stage);
  run = {
    stage, ids, pos: 0, choices: {}, flawed: {},
    swap: Object.fromEntries(ids.map(id => [id, Math.random() < 0.5])),
    order: Object.fromEntries(ids.map(id => [id, [0, 1, 2, 3].map(i => [Math.random(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1])])),
  };
  save();
  if (location.hash === '#/rationale') dispatchEvent(new HashChangeEvent('hashchange'));
  else location.hash = '#/rationale';
}

export function rationales({ rationales: data, store }) {
  const attempts = store.rationaleAttempts();
  const card = stage => {
    const [step, title, detail] = STAGE[stage];
    const stats = stageStats(attempts, stage);
    const tried = stats.first.size;
    return el('section', { className: 'panel side stack' },
      text('div', 'label', step), text('h2', '', title), text('p', 'dim', detail),
      text('p', 'muted', tried ? `${tried} of ${data[stage].length} answered · ${stats.right} right first time` : `${data[stage].length} questions`),
      button(tried ? 'Continue with 10' : 'Start 10 questions', () => start(data, attempts, stage), 'primary'));
  };
  const flaws = flawStats(data, attempts);
  return el('div', { className: 'stack' },
    text('h1', '', 'Read the reasoning'),
    text('p', 'dim', 'A good review comment picks the right version for a reason the author can check. These exercises train you to tell one from a comment that only sounds right. Start with stage 1.'),
    el('div', { className: 'cols' }, card('compare'), card('judge')),
    el('section', { className: 'panel stack' }, text('h2', '', 'Five ways a rationale fails'),
      el('ul', { className: 'plain' }, Object.entries(FLAWS).map(([key, [name, meaning]]) => {
        const s = flaws[key];
        const record = [s.seen && `Named ${s.caught} of ${s.seen} when judging`, s.fellFor && `picked ${s.fellFor} time${s.fellFor > 1 ? 's' : ''} when comparing`].filter(Boolean).join(' · ');
        return el('li', {}, el('strong', { textContent: name }), text('p', 'muted', meaning), record && text('p', 'label', record));
      }))));
}

export function rationale({ evals, rationales: data, store, rerender }) {
  const items = run && new Map(data[run.stage].map(i => [i.eval, i]));
  if (!run?.ids.every(id => items.has(id))) { location.replace('#/rationales'); return el('div'); }
  const back = el('a', { href: '#/rationales', textContent: 'Back to rationales' });
  if (run.pos >= run.ids.length) {
    const answered = run.ids.filter(id => run.choices[id] !== undefined);
    const right = answered.filter(id => choiceIsRight(items.get(id), run.stage, run.choices[id])).length;
    return el('div', { className: 'stack' }, text('h1', '', `${right} of ${answered.length} right`),
      text('p', 'dim', right < answered.length ? 'The ones you missed come first next time.' : 'Nothing to repeat from this round.'),
      el('div', { className: 'row' }, button('Another 10', () => start(data, store.rationaleAttempts(), run.stage), 'primary'), back));
  }

  const { stage } = run;
  const id = run.ids[run.pos];
  const item = items.get(id);
  const e = evals.find(x => x.id === id);
  const flip = side => (run.swap[id] ? other(side) : side);         // shown letter <-> stored letter
  const better = flip(e.better);
  const fill = s => s.replaceAll('{W}', better).replaceAll('{L}', other(better));
  const choice = run.choices[id];
  const done = choice !== undefined;
  const move = () => { run.pos++; save(); rerender(); scrollTo(0, 0); };
  const answer = value => {
    run.choices[id] = value;
    save();
    store.recordRationale(id, stage, value, choiceIsRight(item, stage, value));   // redraws the page
  };

  const snippet = side => {
    const stored = flip(side);
    const win = stored === e.better;
    const marked = new Set(done ? e.notes.filter(n => n.snippet === stored).flatMap(n => n.lines) : []);
    return el('section', { className: `snippet ${done ? (win ? 'win' : 'lose') : ''}` },
      el('div', { className: 'snippet-head' }, el('span', {}, `Snippet ${side} `, done && text('span', win ? 'good' : 'bad', `· ${win ? 'better' : 'weaker'}`))),
      el('pre', {}, e.snippets[stored].split('\n').map((source, i) =>
        el('div', { className: `ln${marked.has(i + 1) ? ' mark' : ''}` }, text('span', 'no', i + 1), text('code', '', source)))));
  };
  const verdict = flaw => (flaw ? FLAWS[flaw][0] : 'Sound');

  let body;
  if (stage === 'compare') {
    body = el('div', { className: 'stack' }, text('h2', '', done ? 'What each one does' : 'Which comment explains it best?'),
      run.order[id].map((index, n) => {
        const option = item.options[index];
        if (!done) return el('button', { type: 'button', className: 'quote', id: `option-${n}`, onclick: () => answer(String(index)) }, rich('span', '', fill(option.text)));
        return el('div', { className: `quote${option.flaw ? '' : ' sound'}` },
          text('div', `label ${option.flaw ? 'bad' : 'good'}`, `${verdict(option.flaw)}${choice === String(index) ? ' · your pick' : ''}`),
          rich('p', '', fill(option.text)), rich('p', 'muted', trim(fill(option.feedback))));
      }));
  } else {
    const flawed = run.flawed[id];
    body = el('div', { className: 'stack' }, text('h2', '', 'A reviewer wrote:'),
      rich('blockquote', `quote${done && !item.flaw ? ' sound' : ''}`, fill(item.text)),
      !done && !flawed && el('div', { className: 'row' }, button('Sound', () => answer('sound')),
        button('Flawed', () => { run.flawed[id] = true; save(); rerender(); })),
      !done && flawed && el('div', { className: 'stack' }, text('h3', '', 'What is wrong with it?'),
        Object.entries(FLAWS).map(([key, [name, meaning]]) => el('button', { type: 'button', className: 'quote', id: `flaw-${key}`, onclick: () => answer(key) },
          el('strong', { textContent: name }), ` · ${meaning}`)),
        button('Back', () => { delete run.flawed[id]; save(); rerender(); })),
      done && el('div', { className: 'panel stack' },
        text('h3', choiceIsRight(item, stage, choice) ? 'good' : 'bad',
          choiceIsRight(item, stage, choice) ? 'Correct.' : item.flaw && choice !== 'sound' ? 'Flawed, yes, but a different flaw.' : 'Not quite.'),
        rich('p', '', `${verdict(item.flaw)}. ${trim(fill(item.feedback))}`),
        choice !== (item.flaw ?? 'sound') && text('p', 'muted', `You answered: ${choice === 'sound' ? 'Sound' : FLAWS[choice][0]}`)));
  }

  return el('div', { className: 'stack' }, back,
    text('div', 'label', `${STAGE[stage][0]} · ${run.pos + 1} of ${run.ids.length} · #${e.id} · level ${e.level}`),
    text('h1', '', e.title), text('p', 'dim', e.task),
    el('div', { className: 'cols' },
      el('div', { className: 'wide stack' }, snippet('A'), snippet('B')),
      el('div', { className: 'side stack', 'aria-live': 'polite' }, body,
        el('div', { className: 'row' }, button(run.pos === run.ids.length - 1 ? 'Finish' : done ? 'Next question' : 'Skip', move, done ? 'primary' : '')))));
}
