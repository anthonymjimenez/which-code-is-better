// First visit. It looks like any other morning in Perfect AI's workspace, until you reach for "Yes".
import { icon } from '../icons.js';
import { el, text } from '../ui.js';
import { begin, face, myName, saveName } from './shared.js';
import { stationName, saveStationName } from './sidebar.js';
import { orb } from './ai.js';
import { AVATARS, choose } from '../avatar.js';
import { markMet } from './intro.js';

const NEWS = [
  ['05:52', 'Return ship departed. Aboard: every senior developer.'],
  ['05:52', 'Next transport: 26 months.'],
  ['05:53', 'Air, water and doors: still running on code.'],
];
// The job, in four lines.
const JOB = [
  ['layers', 'The crew bring you code. Each change says what it has to do. You decide whether it does.'],
  ['flask', 'Don’t take the author’s word for it. Give Perfect Testing an input and watch what comes out.'],
  ['burst', 'Ship something broken and that part of the station stops working. Then I explain why. Afterwards.'],
  ['help', 'You live here now: click to walk, D for your computer, P for your phone. I explain this once. I’m very good at it.'],
];
const COMEBACKS = [['No pressure.', 'Some. Mostly the atmospheric kind.'], ['Is there training?', 'You’re in it.'], ['I quit.', 'To where?']];

let page = null, onDone = null;
export function arrive(done) {
  onDone = done;
  return page ??= build();         // a redraw part way through keeps your place
}

function build() {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pause = ms => new Promise(go => setTimeout(go, still ? 0 : ms));

  const feed = el('div', { className: 'ai-feed', role: 'log', 'aria-live': 'polite' });
  const foot = el('div', { className: 'ai-compose' });
  const title = el('h1', { className: 'gaudy', textContent: 'Morning standup' });
  const status = el('span', { className: 'ai-model' }, icon('spark', 14), ' Hindsight 1.0 ULTRA PRO MAX · never early');
  const show = node => { feed.append(node); node.scrollIntoView({ block: 'end', behavior: still ? 'auto' : 'smooth' }); };
  const mine = words => show(el('div', { className: 'ai-you' }, el('p', { textContent: words })));

  // One message from Perfect AI, after a moment of looking busy.
  const say = async (...body) => {
    const bubble = el('div', { className: 'ai-body' }, el('span', { className: 'boot-dots', 'aria-hidden': 'true' }, el('i'), el('i'), el('i')));
    show(el('div', { className: 'ai-them' }, orb(), bubble));
    await pause(550);
    bubble.replaceChildren(...body.map(b => (typeof b === 'string' ? el('p', { className: 'ai-open', textContent: b }) : b)));
    bubble.scrollIntoView({ block: 'end' });
  };

  // What you can answer with: a row of replies, or one line to type.
  const chips = (...options) => {
    const row = el('div', { className: 'ai-chips' }, options);
    foot.replaceChildren(row);
    feed.scrollTop = feed.scrollHeight;
    return row;
  };
  const reply = (words, act) => el('button', { type: 'button', textContent: words, onclick: act });
  const type = (label, value, attrs, onReach) => new Promise(done => {
    const input = el('input', { type: 'text', value, 'aria-label': label, placeholder: label, autocomplete: 'off', ...attrs });
    foot.replaceChildren(el('form', { onsubmit: e => {
      e.preventDefault();
      const words = input.value.trim();
      if (!words) return input.focus();
      foot.replaceChildren();
      mine(words);
      done(words);
    } }, input, el('button', { type: 'submit', textContent: '↑', 'aria-label': 'Send' })));
    feed.scrollTop = feed.scrollHeight;
    if (!onReach) { input.focus({ preventScroll: true }); input.select(); return; }
    // Left alone on purpose: reaching for it is what brings up the small print.
    let reached = false;
    const reach = () => { if (!reached) { reached = true; onReach(); } };
    setTimeout(() => { for (const event of ['pointerenter', 'pointermove', 'focus', 'input']) input.addEventListener(event, reach); }, 350);
  });

  // What the new role gets you, side by side with the old one.
  const offer = () => {
    const bar = (share, label) => el('td', {}, el('i', { style: `--share:${share}` }), text('span', '', label));
    const row = (what, was, now) => el('tr', {}, el('th', { scope: 'row', textContent: what }), was, now);
    return el('table', { className: 'boot-offer' },
      el('caption', { textContent: 'Your new role, compared' }),
      el('thead', {}, el('tr', {}, el('td'), el('th', { scope: 'col', textContent: 'Intern' }), el('th', { scope: 'col', textContent: 'Senior' }))),
      el('tbody', {},
        row('Gets a name', el('td', { className: 'no', textContent: '✕' }), el('td', { className: 'yes', textContent: '✓' })),
        row('Responsibility', bar(.06, 'snacks'), bar(1, 'air, water')),
        row('Pay', bar(.3, 'a little'), bar(.3, 'no raise'))));
  };

  const badge = (name, who) => {
    const change = (was, now) => el('dd', {}, el('s', { textContent: was }), el('span', { textContent: now }));
    return el('div', { className: 'boot-badge' }, el('div', { className: 'boot-face' }, el('img', { className: 'face', src: `img/avatar/${who}.png`, alt: 'Your badge photo' }), text('span', 'stamp', 'PROMOTED')),
      el('dl', {}, el('dt', { textContent: 'Name' }), el('dd', { textContent: name }),
        el('dt', { textContent: 'Role' }), change('Intern', 'Senior Reviewer (acting)'),
        el('dt', { textContent: 'Can approve' }), change('Lunch', 'Everything')));
  };

  let interrupted = false;
  const urgent = async () => {
    if (interrupted) return;
    interrupted = true;                          // you never do get to say yes
    foot.replaceChildren();
    box.classList.add('urgent', 'open');    // the small window takes over
    title.textContent = 'URGENT';
    status.textContent = '● HAB is interrupting';
    await say('Hold that thought.', el('div', { className: 'term' },
      el('div', { className: 'term-bar' }, face('hab'), text('span', '', 'HAB · station kernel')),
      el('ol', {}, NEWS.map(([at, line], i) => el('li', { style: `--i:${i}` }, text('time', '', at), text('span', '', line))))));
    await pause(1600);
    await say('Small change to your role. Name, for the paperwork?');
    const name = await type('Your name', myName(), { maxLength: 24, id: 'arrive-name' },
      () => say('Before you type it, the fine print. There is a little.', offer()));
    await say('And this station?');
    const station = await type('Station name', stationName(), { maxLength: 32, id: 'arrive-station' });
    await say('A photo, for the badge. Which one is you?');
    const who = await new Promise(done => chips(...AVATARS.map((id, i) => el('button', { type: 'button', className: 'boot-pick', 'aria-label': `Character ${i + 1}`, onclick: () => {
      foot.replaceChildren(); show(el('div', { className: 'ai-you' }, el('img', { className: 'boot-picked', src: `img/avatar/${id}.png`, alt: `Character ${i + 1}` }))); done(id);
    } }, el('img', { src: `img/avatar/${id}.png`, alt: '' })))));
    choose(who);
    box.classList.remove('urgent');
    title.textContent = station;
    status.replaceChildren(icon('spark', 14), ' Hindsight 1.0 ULTRA PRO MAX · never early');
    await say(badge(name, who), 'Congratulations. Nothing ships without you now.');
    await pause(1200);
    const answer = await new Promise(done => chips(...COMEBACKS.map(([words, back]) => reply(words, () => { foot.replaceChildren(); mine(words); done(back); }))));
    await say(answer);
    await say('The job, briefly. You’re senior now; I won’t labour it.');
    for (const [glyph, words] of JOB) {
      await say(el('p', { className: 'boot-job' }, el('span', { className: 'boot-ico', 'aria-hidden': 'true' }, icon(glyph, 20)), text('span', '', words)));
      await pause(900);
    }
    chips(reply('Clock in', () => {
      saveName(name); saveStationName(station); markMet(); begin();
      onDone();
    }));
  };

  const box = el('div', { className: 'ai' },
    el('aside', { className: 'ai-side' },
      el('div', { className: 'ai-hero' }, orb('large'), el('strong', { className: 'gaudy', textContent: 'Perfect AI' }), text('span', '', 'powered by Hindsight™'),
        el('span', { className: 'ai-award' }, icon('trophy', 16), ' #1 AI on Mars*'), text('small', '', '*also last')),
      el('dl', { className: 'ai-stats' },
        el('div', {}, text('dt', '', 'Mistakes corrected'), text('dd', '', 0)),
        el('div', {}, text('dt', '', 'Mistakes prevented'), text('dd', '', 0))),
      el('p', { className: 'ai-seat' }, 'Badged in before? ', el('a', { href: '#/login', textContent: 'Log in' }))),
    el('section', { className: 'ai-chat', 'aria-label': 'Conversation with Perfect AI' },
      el('div', { className: 'ai-head' }, title, status), feed, foot));

  (async () => {
    await pause(400);
    await say('GREETINGS, INTERN.');
    await say('Ready for work?');
    const yes = reply('Yes', urgent);
    chips(yes);
    // Reaching for it is enough. The short wait stops a pointer already resting there from setting it off.
    await pause(350);
    for (const event of ['pointerenter', 'pointermove', 'focus']) yes.addEventListener(event, urgent);
  })();

  // The whole page is the view: the last ship going, and you, watching.
  const outside = el('picture', { className: 'boot-scene' },
    el('source', { media: '(max-width: 719px)', srcset: 'img/mars-tall.jpg' }),
    el('img', { src: 'img/mars-wide.jpg', alt: 'Mars at dawn. A lone figure in a space suit watches the last ship leave the station behind.' }));
  const masthead = el('div', { className: 'boot-title' },
    el('p', { className: 'boot-name' }, text('span', '', 'The Last Dev Team'), text('span', '', 'on Mars')),
    el('p', { className: 'boot-tag', textContent: 'A code review game. Somebody has to check it.' }));
  const telemetry = el('p', { className: 'boot-telemetry' }, text('span', '', 'Sol 1 · 06:00'), text('span', '', '−63 °C'), text('span', '', 'Next transport: 26 months'));
  return el('div', { className: 'cold boot' }, outside, masthead, telemetry, box);
}
