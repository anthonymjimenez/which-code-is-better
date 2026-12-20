// Perfect AI as company. It waits in the corner of every page and helps with where you are: what you were
// doing, what the symbols mean, and a mistake somebody else already made. It never marks your paper early.
import { el, text, button } from '../ui.js';
import { rich } from '../rich.js';
import { PEOPLE } from '../story-data.js';
import { CODE, SECTIONS, SHIFTS, storyEvals } from '../acts.js';
import { storyState, isChoice, byId, INCIDENT, tierOf } from '../story.js';
import { askedAI, askAI, tokensLeft } from '../bench.js';
import { stormNow } from './hud.js';
import { isIncidentId } from '../ids.js';
import { corrections, localSource, rightCall } from '../perfect.js';
import { HABITS, shown } from '../teach.js';
import { habitName } from '../habits.js';
import { slotsOf } from '../act2.js';
import { reviewById } from '../reviews.js';
import { wordsIn, ARCHIVE, SECTION_SLIP, PRAISE, manualSlipsFor } from '../buddy-data.js';
import { orb } from './ai.js';
import { ticketHref, chip, begun } from './shared.js';
import { habits } from '../path.js';
import { ROOM_LINES, WORLD_LINES, PAGE_MORE, CREW_LINES, tagCounts, adviceFor } from '../perfect-lines.js';
import { visitorsNow } from '../secrets.js';
import { controlsIn } from '../controls.js';

const heading = words => text('h3', 'buddy-h', words);
const tried = new Map();        // puzzles answered this visit
let dock = null, open = false, place = '', hush = null, again = null;
// The IDE on a ticket opens Perfect AI's panel from here.
export const openBuddy = () => { open = true; again?.(); };
const SPEAKS = 6000;              // how long a remark stays up
const said = new Map();           // each remark this visit, and when it stops showing

// The symbols in the code, each one tappable.
function glossary(source) {
  const words = wordsIn(source);
  return words.length > 0 && el('section', { className: 'buddy-block' }, heading('Words in this code'),
    el('div', { className: 'buddy-words' }, words.map(([word, meaning]) => el('details', {}, el('summary', {}, el('code', { textContent: word })), el('p', { textContent: meaning })))));
}

// Somebody else's mistake, with a puzzle you can safely get wrong.
function archive(tag, redraw) {
  const habit = HABITS[tag];
  if (!habit) return false;
  const picked = tried.get(tag), answer = shown(habit.run());
  return el('section', { className: 'buddy-block' }, heading('Something that already happened'),
    text('p', '', ARCHIVE[tag]),
    el('pre', {}, el('code', { textContent: habit.check })),
    el('div', { className: 'ai-chips' }, habit.options.map(option => el('button', { type: 'button', disabled: picked !== undefined, textContent: option,
      className: picked === undefined ? '' : option === answer ? 'right' : option === picked ? 'wrong' : '', onclick: () => { tried.set(tag, option); redraw(); } }))),
    picked !== undefined && el('p', { role: 'status' }, picked === answer ? 'Correct, and nothing had to break.' : `It is ${answer}. You were wrong somewhere free.`),
    el('p', { className: 'ai-ask' }, el('strong', { textContent: 'The question to carry: ' }), habit.ask));
}

const go = (href, label) => el('a', { className: 'buddy-go', href, textContent: label });

// Off the code, Perfect AI is a character, not a guide: a stock of jokes, some about where you are looking.
// Perfect AI keeps you company and says why things go wrong where you are. The pick is steady per place, so it does not flicker.
const hash = str => [...str].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
function quip(page, state, here) {
  const idle = {
    home: ['This is HAB’s room. I am only allowed in the corner.', 'HAB has a pad. I have a gem. We do not talk about who got the better deal.'],
    round: ['Three of the same kind of mistake. Take them slowly; the second one is usually the tell.', 'Practice. Nothing here can set anything on fire, which I find restful.'],
    notebook: ['Every habit that has caught you, in one list. I did not need the list.', 'Pick the one at the top. It is at the top for a reason.'],
    office: ['Your desk is the one with nothing on it but work. I kept it that way.', 'Everyone here can hear you sigh. I can hear you think about sighing.'],
    meeting: ['A meeting. Listen for who owns what. The rest is biscuits.', 'Everything said in here is written down. I checked. I wrote some of it.'],
    lounge: ['A break. Recommended by nobody on this rota and taken by all of them.', 'Talk to whoever is on the sofa. People on sofas tell you about the bug before the ticket does.'],
    inside: ['The whole station with the roof off. Do not tell the roof.', 'Yellow is waiting on somebody. Check whether the somebody is you.'],
    station: ['A map. Somebody drew a very small Mars and then built on it.', 'I can see the whole station from here. It is mostly corridors.', 'If something is hidden out here, I have strong opinions and no evidence.'],
    cameras: ['Surveillance, my second-favourite thing after being right.', 'Everyone is on camera. Nobody is better looking than me.'],
    controls: ['Every fault in here is a bug with a nicer button.', 'Fix a control and a door opens. Fix a bug and a door opens. Doors are the point.'],
    secrets: ['I knew about all of these. I was being supportive by saying nothing.', 'Hidden things are my kind of thing. Mostly because I made some of them.'],
    crew: ['Direct messages. I prefer them to indirect ones. Fewer typos.', 'Be nice. They can see when you are typing. I can see everything.'],
    manual: ['The manual. It is a long way to say read the rule first.'],
    me: ['That is you. A bit taller than I pictured.', 'I would call it a flattering profile, if I were not so honest.'],
    log: ['The log remembers everything you did. It does not judge. I do, a little.'],
    messages: ['Messages. Read first, answer second. The order matters more than people think.', 'If a message says it is urgent, check who sent it. Then panic politely.'],
  };
  const pool = [...(idle[page] ?? ['I have nothing to say about this page, which is its own kind of review.']), ...here_lines(page)];
  // Lines that depend on what you are looking at.
  if (page === 'station') { const v = visitorsNow(state)[0]; if (v) pool.unshift(`${PEOPLE[v.who][0]} is out wandering. Wandering is not in anyone’s job description.`); }
  if (page === 'controls') { const n = controlsIn(state.act.id).filter(c => !state.found.has(c.id)).length; pool.unshift(n ? `${n} fault${n === 1 ? '' : 's'} left. Do not look at me, I am not on the rota.` : 'Everything is online. I am suspicious of this.'); }
  if (page === 'cameras') { const dead = controlsIn(state.act.id).some(c => !state.found.has(c.id)); if (dead) pool.unshift('Some of these feeds are dead. Somebody should fix that. It is not me.'); }
  if (stormNow(state)) pool.unshift('Dust storm. I have never been so comfortable indoors.');
  else if (state.trust >= 70) pool.push('They trust you now. Please do not make that my problem.');
  else if (state.trust <= 25) pool.push('Trust is low. Be the change you wish to see in the commit log.');
  return pool[hash(here) % pool.length];
}

// What to say about where you are: the room, the map, Mars, a person, or the page.
function here_lines(page) {
  const [, , a, b] = location.hash.split('/');
  if (page === 'station') return a === 'world' ? WORLD_LINES.world : ROOM_LINES[a]?.lines ?? WORLD_LINES.map;
  if (page === 'crew') return CREW_LINES[a] ? [CREW_LINES[a]] : [];
  if (page === 'profile') return CREW_LINES[a] ? [CREW_LINES[a]] : [];
  return PAGE_MORE[page] ?? [];
}

// Off the code the panel is just company: the line above is its remark, and below it, at most one quiet note
// about you (a habit it has watched). No lists, no headings, no directions: where to go next is HAB's job.
function around(context, page, state) {
  const slips = tagCounts(corrections(context.evals, state), context.summary ? habits(context.evals, context.summary) : []);
  const [, , a] = location.hash.split('/');
  const room = page === 'station' && ROOM_LINES[a];
  const mine = room && slips.find(([tag]) => tag === room.tag);
  const top = mine ?? (hash(location.hash + state.shift) % 3 === 0 ? slips[0] : null);   // not every visit: it should not nag
  const note = top ? adviceFor(top[0], top[1]) : null;
  return note ? [text('p', 'buddy-note', note)] : [];
}

// Before a decision: how to look, the words, and an old story. After it: the debrief.
function content(context, page, state, redraw) {
  if (page === 'ticket') {
    const id = Number(location.hash.split('/')[2]), incident = isIncidentId(id);
    const t = byId.get(incident ? id - INCIDENT : id);
    if (t) {
      const e = storyEvals(context.evals).find(x => x.id === t.eval);
      const source = Object.keys(e.snippets).map(side => localSource(e, t, side)).join('\n');
      const waiting = incident ? state.due.includes(t) : state.tickets.includes(t);
      if (!waiting) return { line: 'Decided. Now I know everything.', body: [glossary(source)] };
      const stumbled = manualSlipsFor(state.manual, SECTIONS, e.mistake)[0];
      const key = `${t.id}${incident ? 'i' : ''}.${state.shift}.${state.restores}`;
      // In a storm Perfect AI keeps quiet. Lead reviewers are not walked through how to look. The old stories cost a token.
      if (stormNow(state)) return { line: 'Storm rules. I am keeping quiet. The words in the code are still free.', body: [glossary(source)] };
      const priced = !!CODE[t.id].runs, told = !priced || askedAI(key);
      const left = tokensLeft(key, state);
      const lead = tierOf(state.startTrust) === 'high';
      return { line: lead ? 'You know how to look. I will not insult you.' : 'I cannot see how this one ends. I can show you how to look.', body: [
        !lead && el('section', { className: 'buddy-block' }, heading('How to look'), el('ol', { className: 'steps' },
          el('li', {}, 'Read the “Must” line. That is the whole job.'),
          el('li', {}, 'Pick the most awkward input: empty, zero, missing, or the same thing twice.'),
          el('li', {}, priced ? 'Spend a token on Perfect Testing before you decide.' : 'Trace the code with that input, one line at a time.'))),
        glossary(source),
        !told && el('section', { className: 'buddy-block locked' }, heading('Something that already happened'),
          text('p', '', 'I know a story about this kind of slip, with a quick check. It costs one of this ticket’s testing tokens, the same one a test run uses.'),
          el('button', { type: 'button', disabled: left < 1, textContent: left < 1 ? 'No tokens left' : `Tell me · 1 token (${left} left)`, onclick: () => { askAI(key); context.rerender(); } })),
        told && stumbled && el('section', { className: 'buddy-block' }, heading('You have met this before'),
          text('p', '', `You stumbled on this kind of slip in the manual, in “${stumbled[0].title}”. Ask yourself what was different about the input that caught you out.`),
          go('#/manual', 'Reread the manual →')),
        told && archive(e.mistake, redraw)] };
    }
  }
  if (page === 'pr') {
    const review = reviewById.get(Number(location.hash.split('/')[2]));
    if (review) {
      return { line: 'You are doing the thing I never do: saying it before it breaks.', body: [
        el('section', { className: 'buddy-block' }, heading('How to review'), el('ol', { className: 'steps' },
          el('li', {}, 'Read the rule. Each clause in it is a test you can run.'),
          el('li', {}, 'Ignore what is merely untidy. Block on what gives a wrong result.'),
          el('li', {}, 'Feed it the awkward value for each clause: empty, zero, exactly the limit, two of the same.'),
          el('li', {}, 'Say what went in, what should come out, and what to change.'))),
        glossary(review.lines.join('\n')), archive(review.tag, redraw)] };
    }
  }
  if (page === 'manual') {
    const open = SECTIONS.find(s => !state.manual.get(s.id)?.merged);
    if (open) {
      const done = state.manual.get(open.id)?.done ?? new Set();
      const slot = slotsOf(open).find(x => !done.has(x));
      const how = slot === 'code' ? 'Read the rule first. Then feed each draft the value most likely to upset it.'
        : slot[0] === 'e' ? 'You are the computer now. Put the exact value in and follow the line, character by character.'
          : slot === 'comment' ? 'A good comment promises only what the code does. Check it against your own answers above.'
            : 'A good reason names the input that behaves differently. “It is better” names nothing.';
      return { line: how, body: [el('section', { className: 'buddy-block' }, heading('You are on'), text('p', '', open.title)),
        glossary(open.code.map(v => v.src).join('\n')), archive(SECTION_SLIP[open.id], redraw)] };
    }
  }
  // Not on code: HAB says what is next (he is the hub, so this is the same answer), and Perfect AI keeps its jokes.
  // The one exception is a question waiting in Messages, where the code is on the page and its words are free.
  const ask = state.asks[0];
  const code = page === 'messages' && ask && storyEvals(context.evals).find(x => x.id === ask.eval);
  return { line: quip(page, state, `${page}${location.hash}.${state.shift}`), body: [...around(context, page, state),
    code && glossary(Object.keys(code.snippets).map(side => localSource(code, ask, side)).join('\n'))] };
}

// Called after every draw of the app. `fresh` is a mistake made just now.
// The bar can arrive late (it waits for messages to finish), so this runs again whenever the page grows.
const BARS = '#main .composer:not([hidden]), #main .workorder, #main .reply:not([hidden]), #main .find.panel';
const lift = () => {
  const bar = document.querySelector(BARS);
  const box = bar?.getBoundingClientRect();
  const inTheWay = box && !open && box.bottom > innerHeight - 90 && box.top < innerHeight - 16;
  dock?.style.setProperty('--lift', inTheWay ? `${Math.round(innerHeight - box.top - 6)}px` : '0px');
};
let watching = false;

export function buddy(context, page, fresh) {
  if (!watching) { watching = true; new ResizeObserver(lift).observe(document.getElementById('main')); addEventListener('scroll', lift, { passive: true }); }
  const state = storyState(context.evals, context.store.storyAttempts());
  const here = `${page}${location.hash}`;
  if (here !== place) { open = false; place = here; }
  dock?.remove(); dock = null;
  clearTimeout(hush);
  if (page === 'ai' || (!state.started && !begun()) || document.body.classList.contains('opening')) return;
  // In a room it keeps quiet: it is the assistant on your monitor, not something hanging over the office.
  if (document.querySelector('#main .cb:not(.cb-desk)')) return;
  const draw = () => {
    const { line, body } = content(context, page, state, draw);
    const words = fresh && page !== 'ticket' ? 'I know why that happened. Now.' : line;
    const orbit = el('button', { type: 'button', className: 'buddy-orb', 'aria-expanded': String(open), 'aria-label': 'Perfect AI', onclick: () => { open = !open; draw(); } }, orb());
    // Never twice, and not where the page already points the way (the map, the desk, the manual, Perfect Testing).
    // Not over a verdict that is still playing: it waits for the stamp and the meter, then speaks.
    const playing = !!document.querySelector('#main .landing');
    const room = !playing && !['manual', 'station', 'desk', 'home'].includes(page) && !(page === 'ticket' && document.querySelector('#main .bench'));
    const talky = ['ticket', 'pr', 'manual'].includes(page) || fresh || hash(here) % 3 === 0;
    if (room && talky && !said.has(words)) said.set(words, Date.now() + SPEAKS);
    const left = room && talky ? said.get(words) - Date.now() : 0;
    clearTimeout(hush);
    const bubble = !open && left > 0 && el('button', { type: 'button', className: 'buddy-bubble', textContent: words, onclick: () => { open = true; draw(); } });
    const panel = open && el('aside', { className: 'buddy-panel', 'aria-label': 'Perfect AI' },
      el('div', { className: 'buddy-head' }, orb(), el('div', {}, el('strong', { className: 'gaudy', textContent: 'Perfect AI' }), text('span', '', 'never early, always here')),
        el('button', { type: 'button', textContent: '×', 'aria-label': 'Close', onclick: () => { open = false; draw(); } })),
      text('p', 'buddy-line', words), body);
    const next = el('div', { className: `buddy${open ? ' open' : ''}` }, panel, bubble, orbit);
    dock?.remove(); dock = next;
    document.body.append(next);
    // It steps up out of the way of whatever is asking you to answer.
    requestAnimationFrame(lift);
    if (bubble) hush = setTimeout(() => bubble.remove(), left);
    if (playing) hush = setTimeout(() => { document.querySelector('#main .landing')?.classList.remove('landing'); draw(); }, 3000);
  };
  again = draw;
  draw();
}

// On a ticket you have decided, it is the one who talks you through it.
export function debrief(evals, state, entry, t, e, reveal, offer) {
  const c = corrections(evals, state).find(x => x.entry.at === entry.at);
  const sealed = c?.sealed || (!c && !reveal);
  const wrong = c?.answered && !sealed;
  return el('section', { className: `debrief${wrong ? ' wrong' : ''}`, 'aria-label': 'Perfect AI' },
    el('div', { className: 'buddy-head' }, orb(), el('div', {}, el('strong', { className: 'gaudy', textContent: 'Perfect AI' }),
      text('span', '', sealed ? 'sealed until you fix it' : wrong ? 'thought for 0.0s, after the fact' : 'almost useful'))),
    text('p', 'debrief-open', sealed ? 'I know exactly what went wrong. I will tell you once you no longer need to hear it.' : c ? c.opener : PRAISE[t.id % PRAISE.length]),
    wrong && c.lines.length > 0 && el('pre', { className: 'ai-code' }, c.lines.map(l => el('div', {}, text('span', 'no', l.n), el('code', { textContent: l.source.trim() })))),
    wrong && text('p', 'ai-verdict', rightCall(t, e, entry.incident)),
    !sealed && reveal && rich('p', '', e.takeaway),
    !sealed && reveal && el('details', {}, el('summary', { textContent: 'Line by line' }),
      e.notes.map(n => el('p', {}, el('strong', { textContent: `Line ${n.lines.join(' and ')}, ${n.snippet === e.better ? 'sound version' : 'faulty version'}: ` }), n.text))),
    wrong && el('a', { className: 'buddy-go', href: `#/ai/${entry.at}`, textContent: 'Walk me through it →' }),
    // the habit by name, and three more like it while it is fresh
    !sealed && reveal && e.mistake && el('div', { className: 'debrief-habit' },
      el('p', {}, 'The habit: ', el('strong', { textContent: habitName(e.mistake) })),
      offer && button(wrong ? 'Practise three like it' : 'Three more like it', offer)));
}
