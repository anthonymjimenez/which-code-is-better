// The station manual: “How We Stay Alive”, a document the whole crew writes in and only you can approve.
// Drafts show up as suggested edits, the crew argue underneath, and HAB runs what gets through.
import { el, text } from '../ui.js';
import { PEOPLE } from '../story-data.js';
import { SECTIONS, SHIFTS } from '../acts.js';
import { codeFor, edgeOptions, slotsOf } from '../act2.js';
import { storyState, optionOrder } from '../story.js';
import { crewIn } from '../talks.js';
import { face, chip, message, trustMeter, toMe, myName } from './shared.js';
import { orb } from './ai.js';

// On your own machine you can open the manual without finishing Act 1 first.
const local = ['localhost', '127.0.0.1'].includes(location.hostname);
const name = who => (who === 'you' ? myName() || 'You' : PEOPLE[who][0]);
const block = (source, comment) => el('pre', { className: 'doc-code' }, el('code', { textContent: comment ? `${comment}\n${source}` : source }));
export function manual({ evals, store }) {
  const state = storyState(evals, store.storyAttempts());
  const preview = local && location.hash.split('/')[2] === 'preview';
  if (state.act.id < 2 && !state.manual.size && !preview) {
    return el('div', { className: 'stack' }, text('h1', '', 'Station manual'),
      text('p', 'muted', 'Finish your first day and the crew will open this.'), el('a', { className: 'button primary', href: '#/', textContent: 'Back to work' }));
  }

  // Sections arrive with the shifts of Act 2, and are written one at a time.
  const now = SHIFTS[state.shift];
  const reached = preview || !now || now.act.id > 2 ? Infinity : now.act.id === 2 ? now.index : -1;
  const merged = SECTIONS.filter(s => state.manual.get(s.id)?.merged);
  const open = SECTIONS.find(s => s.shift <= reached && !state.manual.get(s.id)?.merged);
  const statusOf = s => (state.manual.get(s.id)?.merged ? 'done' : s === open ? 'open' : s.shift <= reached ? 'next' : 'later');
  const jump = id => document.getElementById(`sec-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return el('div', { className: 'manual' },
    el('div', { className: 'chat-head' },
      el('div', {}, el('h1', { textContent: 'Station manual' }), text('div', 'muted', `${merged.length} of ${SECTIONS.length} sections approved · HAB runs what you approve`)),
      trustMeter(state.trust)),
    el('div', { className: 'man-cover' },
      el('img', { src: 'img/station.jpg', alt: '' }),
      el('h2', { textContent: 'How We Stay Alive' }),
      text('p', '', 'The crew write it. You decide what goes in. HAB keeps the doors by it.'),
      el('div', { className: 'man-here' }, el('span', { className: 'faces-row', role: 'img', 'aria-label': 'Who is reading' }, [...crewIn(2), 'you'].map(who => face(who, 'tiny'))),
        text('span', '', `Everyone is reading · last edit by ${name(merged.length ? 'you' : open?.by ?? 'hab')}`)),
      el('div', { className: 'man-pips', 'aria-hidden': 'true' }, SECTIONS.map(s => el('i', { className: statusOf(s) })))),
    el('nav', { className: 'man-tiles', 'aria-label': 'Contents' }, SECTIONS.map(s => el('button', { type: 'button', className: statusOf(s), onclick: () => jump(s.id) },
      picture(s, statusOf(s) === 'done'), el('strong', { textContent: s.title }),
      text('span', '', { done: '✓ Approved', open: 'Needs your review', next: 'Up next', later: 'Still being written' }[statusOf(s)])))),
    el('div', { className: 'man-rule-note' }, message('okafor', 'pinned', el('div', { className: 'man-bubble' },
      text('p', '', 'House rule: if you cannot say what it does when the value is empty, zero or missing, it does not go in.')))),
    SECTIONS.map((s, i) => section(s, i, state.manual.get(s.id), statusOf(s), store)),
    merged.length > 0 && el('section', { className: 'man-appendix' }, el('h3', { textContent: 'Things we learned the hard way' }),
      el('ul', {}, merged.map(s => el('li', { textContent: s.reasons.find(r => r.right).text })))),
    merged.length === SECTIONS.length && el('p', { className: 'doc-end' }, 'Every section is approved. Pim has drawn a small picture of you on the last page.'));
}

// Each section is a part of the station, seen on the same cameras as the tickets.
const CAMS = { 1301: [1104, 'Galley cam'], 1302: [1112, 'Quarters cam'], 1303: [1121, 'Airlock cam'], 1304: [1114, 'Oxygen cam'], 1305: [1102, 'Door cam'], 1306: [1101, 'Records cam'] };
const picture = (s, done) => el('img', { src: `img/scenes/${CAMS[s.id][0]}-${done ? 'good' : 'wait'}.jpg`, alt: '', width: 640, height: 360, loading: 'lazy' });

const note = ([who, line], fresh) => {
  const node = who === 'ai' ? el('div', { className: 'msg from-ai' }, orb(), el('div', { className: 'msg-body' }, el('div', { className: 'msg-head' }, el('strong', { textContent: 'Perfect AI' }), text('span', 'role', 'only visible to you')),
    el('div', { className: 'man-bubble' }, el('p', { textContent: line }))))
    : message(who, '', el('div', { className: 'man-bubble' }, el('p', { textContent: toMe(line) })));
  if (fresh) node.classList.add('fresh');
  return node;
};

const WINCE = ['Ooh. That one looked so reasonable. Read what the crew said, then try the awkward value again.',
  'I would have picked that too, afterwards. Which input was it not thinking about?', 'Not that one. Good. Now you know something you did not, and nothing is on fire.'];

function section(s, index, mine = { tried: {}, done: new Set(), merged: false }, status, store) {
  const title = el('div', { className: 'man-title' }, el('h3', { textContent: `${index + 1}. ${s.title}` }), chip(mine.merged ? 'Approved' : status === 'open' ? 'Draft' : 'Not yet', mine.merged ? 'good' : ''));
  if (status === 'next' || status === 'later') {
    return el('section', { className: 'man-section locked', id: `sec-${s.id}` }, picture(s, false),
      el('div', {}, title, text('p', '', status === 'next' ? `${name(s.by)} is waiting for the section above.` : `${name(s.by)} has not finished writing this.`)));
  }

  const slot = slotsOf(s).find(x => !mine.done.has(x));
  const stage = !slot ? 'done' : slot[0] === 'e' ? 'edges' : slot;
  const pick = choice => store.recordStory(s.id, choice, true);           // the story judges it, and redraws
  const tried = key => mine.tried[key] ?? [];
  const misses = key => (mine.done.has(key) ? tried(key).slice(0, -1) : tried(key));

  // Choices keep one order each, so nothing moves under your pointer.
  const choices = (key, list, letter, body) => el('div', { className: `doc-choices ${letter === 'c' ? 'code' : ''}` },
    optionOrder(s.id + letter.charCodeAt(0)).map(i => el('button', { type: 'button', id: `${letter}-${s.id}-${i}`, disabled: tried(key).includes(i),
      ...(list[i].who && { style: `--who:${PEOPLE[list[i].who][2]}` }), onclick: () => pick(`${letter}${i}`) }, body(list[i], i))));

  // The thread: what was already said, then how everyone takes each thing you try.
  const wrong = [...misses('code').map(i => [s.code[i].who, s.code[i].back]),
    ...(s.edges.some((_, i) => misses(`e${i}`).length) ? [['hab', 'That is not what it returns. Read the line again with that exact value in it.']] : []),
    ...misses('comment').map(i => ['priya', s.comments[i].back]),
    ...misses('reason').map(i => ['priya', s.reasons[i].back])];
  const thread = [...s.margin.map(c => [c, false]), ...wrong.map(c => [c, true]),
    ...(wrong.length && !mine.merged ? [[['ai', WINCE[wrong.length % WINCE.length]], true]] : []),
    ...(mine.merged ? [[['hab', 'Running it now. If it is wrong we will all find out together.'], false]] : [])];

  const steps = [['code', 'Code'], ['edges', 'Behaviour'], ['comment', 'Comment'], ['reason', 'Why']];
  const at = stage === 'done' ? steps.length : steps.findIndex(([k]) => k === stage);
  const codeDone = mine.done.has('code'), commentDone = mine.done.has('comment');
  const comment = commentDone ? s.comments.find(c => c.right).text : null;

  return el('section', { className: `man-section ${status}`, id: `sec-${s.id}` },
    el('figure', { className: 'man-cam' }, picture(s, mine.merged), el('figcaption', { textContent: CAMS[s.id][1] }), mine.merged && el('span', { className: 'stamp', textContent: 'APPROVED' })),
    el('div', { className: 'man-body' }, title,
      el('ol', { className: 'man-steps', 'aria-label': 'Progress' }, steps.map(([, label], n) => el('li', { className: n < at ? 'done' : n === at ? 'now' : '', textContent: label }))),
      message(s.by, s.sol, el('div', { className: 'man-bubble' }, el('p', { textContent: s.intro }))),
      el('p', { className: 'man-rule' }, el('strong', { textContent: 'It must: ' }), s.rule),
      s.setup && block(s.setup),

      codeDone ? block(codeFor(s), comment)
        : el('div', { className: 'doc-slot' }, text('h4', '', 'Three drafts. Which one goes in?'),
          choices('code', s.code, 'c', v => [el('span', { className: 'from' }, face(v.who, 'tiny'), ` ${name(v.who)}’s draft`, text('span', 'merge', 'Merge →')), block(v.src)])),

      codeDone && el('div', { className: 'doc-slot' }, text('h4', '', 'What does it return?'),
        el('table', { className: 'edges' }, el('tbody', {}, s.edges.map((e, i) => {
          const key = `e${i}`, { options, answer } = edgeOptions(s, i), done = mine.done.has(key);
          return el('tr', { className: done ? 'done' : '' },
            el('th', { scope: 'row' }, el('span', { textContent: e.label }), el('code', { textContent: e.call })),
            el('td', {}, done ? el('code', { className: 'answer', textContent: options[answer] })
              : options.map((o, n) => el('button', { type: 'button', id: `e-${s.id}-${i}-${n}`, disabled: tried(key).includes(n), textContent: o, onclick: () => pick(`e${i}${n}`) }))));
        })))),

      stage === 'comment' && el('div', { className: 'doc-slot' }, text('h4', '', 'Which comment goes above it?'),
        choices('comment', s.comments, 'm', c => el('code', { textContent: c.text }))),

      stage === 'reason' && el('div', { className: 'doc-slot' }, text('h4', '', 'Why this version?'),
        choices('reason', s.reasons, 'r', r => r.text)),

      stage === 'done' && el('p', { className: 'man-rule' }, el('strong', { textContent: 'Why: ' }), s.reasons.find(r => r.right).text),
      el('div', { className: 'man-thread' }, el('h4', { textContent: `Thread · ${thread.length}` }), thread.map(([c, fresh]) => note(c, fresh)))));
}
