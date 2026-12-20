// Writing a review: verdict, line, input, expected result, fix. Your review assembles itself as you go,
// and the author acts on exactly what you said.
import { el, text, button } from '../ui.js';
import { helper } from '../cheats.js';
import { rich } from '../rich.js';
import { PEOPLE } from '../story-data.js';
import { storyState, optionOrder } from '../story.js';
import { reviewById, stepsOf, sourceOf, correctSource, outcome, parseArgs, tryInput, tryExpected } from '../reviews.js';
import { chip, face, message, begun, profile, trustMeter } from './shared.js';

// What you typed, so your review can be read back. Only whether it worked is saved with your answers.
const KEY = 'wcib.reviews';
const drafts = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } };
const keep = (id, patch) => { const all = drafts(); all[id] = { ...all[id], ...patch }; try { localStorage.setItem(KEY, JSON.stringify(all)); } catch {} };
let feedback = null;            // { id, say }: the last thing that did not land, until something does
const typing = {};

export function writeReview({ evals, store, rerender }) {
  const state = storyState(evals, store.storyAttempts());
  const id = Number(location.hash.split('/')[2]), r = reviewById.get(id);
  const mine = state.written.get(id) ?? { tried: {}, done: new Set(), merged: false };
  if (!r || (!state.started && !begun()) || (!mine.merged && !state.reviews.some(x => x.review.id === id))) { location.replace('#/home'); return el('div'); }

  const name = PEOPLE[r.from][0];
  const step = stepsOf(r).find(x => !mine.done.has(x));
  const tried = key => mine.tried[key] ?? [];
  // A draft from another device is missing, so an example stands in for what you typed.
  const typed = drafts()[id]?.input ?? r.probes.find(p => tryInput(r, p).ok);
  const found = mine.done.has('input') ? tryInput(r, typed) : null;
  const approving = r.verdict === 'approve';
  const say = line => { feedback = line ? { id, say: line } : null; };
  const save = (choice, line) => { say(line); store.recordStory(id, choice, true); };        // the story judges it, and redraws

  const code = el('section', { className: 'snippet' },
    el('div', { className: 'snippet-head' }, el('span', { className: 'row tight' }, face(r.from, 'tiny'), `${name}’s change`)),
    el('pre', {}, r.lines.map((source, i) => {
      const n = i + 1, parts = [text('span', 'no', n), text('code', '', source)];
      const tone = mine.done.has('line') && n === r.line ? ' flag' : tried('line').includes(n) ? ' tapped' : '';
      return step === 'line'
        ? el('button', { type: 'button', className: `ln${tone}`, id: `line-${n}`, 'aria-label': `Line ${n}: ${source.trim()}`, onclick: () => save(`l${n}`, n === r.line ? null : r.nits[n] ?? 'Nothing on that line gives a wrong result by itself. Which line decides what comes out?') }, parts)
        : el('div', { className: `ln${tone}` }, parts);
    })));

  const field = (key, label, placeholder, submit) => {
    const input = el('input', { type: 'text', id: `pr-${key}`, value: typing[`${id}.${key}`] ?? '', placeholder, autocomplete: 'off', spellcheck: false, maxLength: 400,
      oninput: e => { typing[`${id}.${key}`] = e.target.value; } });
    return el('form', { className: 'pr-field', onsubmit: e => { e.preventDefault(); submit(input.value); } },
      el('label', { for: `pr-${key}` }, label), el('div', {}, input, el('button', { type: 'submit', className: 'primary', textContent: key === 'input' ? 'Run it' : 'Check' })));
  };

  const ask = () => {
    if (step === 'verdict') {
      return [el('h2', { textContent: 'Your verdict?' }), el('div', { className: 'row' },
        button('Request changes', () => save('v1', approving ? `${name}: “what breaks? give me something I can run.” Read the rule against the code again.` : null), 'dark'),
        button('Approve', () => save('v0', approving ? null : `You approved it, and ${name} was one click from shipping. Then HAB ran it on the awkward case. Have another look.`), 'dark'))];
    }
    if (step === 'line') return [el('h2', { textContent: 'Which line should block the merge?' }), text('p', 'muted', 'Tap it in the code. Some lines are only untidy.')];
    if (step === 'input') {
      return [el('h2', { textContent: approving ? 'What is the nastiest input you can give it?' : 'Show them. Which input breaks it?' }),
        field('input', `It takes ${r.takes}. Type it the way you would in code.`, 'your input', value => {
          const got = tryInput(r, value);
          if (!got.ok) { say(got.why); return rerender(); }
          keep(id, { input: value });
          save('i1');
        })];
    }
    if (step === 'expected') {
      return [el('h2', { textContent: approving ? 'What should that give, by the rule?' : 'And what should it have given?' }),
        field('expected', r.asked ? `Type ${r.asked}.` : r.watch === 'first' ? 'Type what the list passed in should be afterwards.' : 'Type the value the rule asks for.', 'your answer', value => {
          const got = tryExpected(r, found.args, value);
          if (got.why) { say(got.why); return rerender(); }
          keep(id, { expected: value });
          save(got.ok ? 'e1' : 'e0', got.ok ? null : 'Not what the rule asks for. Read the rule again with your input in your hand.');
        })];
    }
    return [el('h2', { textContent: 'What should they change line ' + r.line + ' to?' }), el('div', { className: 'pr-fixes' },
      optionOrder(id).map(i => el('button', { type: 'button', id: `fix-${i}`, disabled: tried('fix').includes(i), onclick: () => {
        // They do exactly what you said, then run it.
        const probe = [typed, ...r.probes].find(p => { try { const a = parseArgs(p); return outcome(r, sourceOf(r, i), a).watched !== outcome(r, correctSource(r), a).watched; } catch { return false; } });
        const args = probe && parseArgs(probe);
        save(`f${i}`, i === r.fix ? null : `${name} did exactly that. With ${probe} it now gives ${outcome(r, sourceOf(r, i), args).watched}, and the rule asks for ${outcome(r, correctSource(r), args).watched}.`);
      } }, el('code', { textContent: r.fixes[i].trim() }))))];
  };

  // the testing helper answers one step of a review at a time
  const easy = () => helper('Use the answer ▸', () => {
    if (step === 'verdict') return save(approving ? 'v0' : 'v1');
    if (step === 'line') return save(`l${r.line}`);
    if (step === 'input') { keep(id, { input: r.probes.find(p => tryInput(r, p).ok) }); return save('i1'); }
    if (step === 'expected') return save('e1');
    save(`f${r.fix}`);
  });

  const blank = '…';
  const comment = el('section', { className: 'pr-comment', 'aria-label': 'Your review' }, el('h3', { textContent: 'Your review' }),
    el('dl', {},
      el('dt', { textContent: 'Verdict' }), el('dd', { textContent: mine.done.has('verdict') ? (approving ? 'Approve' : 'Request changes') : blank }),
      !approving && [el('dt', { textContent: 'Line' }), el('dd', { textContent: mine.done.has('line') ? `${r.line}: ${r.lines[r.line - 1].trim()}` : blank })],
      el('dt', { textContent: approving ? 'I tried' : 'With' }), el('dd', {}, found ? el('code', { textContent: typed }) : blank),
      !approving && [el('dt', { textContent: 'It gives' }), el('dd', {}, mine.done.has('expected') ? el('code', { textContent: found.got.watched }) : blank)],
      el('dt', { textContent: approving ? 'It gives' : 'It should give' }), el('dd', {}, mine.done.has('expected') ? el('code', { textContent: outcome(r, correctSource(r), found.args).watched }) : blank),
      !approving && [el('dt', { textContent: 'Change to' }), el('dd', {}, mine.done.has('fix') ? el('code', { textContent: r.fixes[r.fix].trim() }) : blank)]));

  const done = stepsOf(r).filter(x => mine.done.has(x)).length;
  return el('article', { className: 'sheet stack pr' },
    el('div', { className: 'row between' }, el('a', { href: '#/office', textContent: '← Office' }), el('div', { className: 'mini' }, trustMeter(state.trust))),
    el('div', { className: 'row tight' }, chip(r.comeback ? 'Second look' : 'Written review'), chip(r.system), profile(r.from, face(r.from, 'tiny'), ` ${name}`)),
    el('h1', { textContent: r.title }),
    message(r.from, '', el('p', { textContent: r.ask })),
    el('p', { className: 'goal' }, el('strong', { textContent: 'Must: ' }), r.rule),
    code,
    mine.merged
      ? el('section', { className: 'pr-step done', role: 'status' }, el('h2', { textContent: 'Review sent' }), message(r.from, '', el('p', { textContent: r.thanks })), rich('p', '', r.takeaway),
        el('div', { className: 'row' }, el('a', { className: 'button primary', href: '#/home', textContent: 'Back to the office →' })))
      : el('section', { className: 'pr-step' }, el('ol', { className: 'man-steps', 'aria-label': `Step ${done + 1} of ${stepsOf(r).length}` },
          stepsOf(r).map(x => el('li', { className: mine.done.has(x) ? 'done' : x === step ? 'now' : '', textContent: { verdict: 'Verdict', line: 'Line', input: 'Input', expected: 'Expected', fix: 'Fix' }[x] }))),
        ask(), step && easy(), feedback?.id === id && el('p', { className: 'pr-back', role: 'status', textContent: feedback.say })),
    comment);
}
