import { bubble } from '../bubble.js';
// Sol 1. The badge and the bunker share one cast. Redrawing the shell must never restart a conversation.
import { el, text, button } from '../ui.js';
import { icon } from '../icons.js';
import { begin, begun, myName, saveName } from '../identity.js';
import { AVATARS, avatar, choose } from '../avatar.js';
import { sfx, soundOn, setSound } from '../sfx.js';
import { beats, finds, welcome, note } from '../arrival-data.js';
import { bunkerStage } from '../stage/bunker.js';

const KEY = 'wcib.wakeup.1';
const portrait = id => el('img', { src: 'img/avatar/' + id + '.png', alt: '' });
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const label = words => text('span', 'sol-label', words);
const next = (words, act) => el('button', { className: 'sol-next', type: 'button', onclick: act }, words, icon('arrow', 20));
const mark = () => el('i', { className: 'sol-mark', 'aria-hidden': 'true' });
const replaceName = (line, name) => line.replace('{name}', () => name);
function stored() {
  try {
    const a = JSON.parse(localStorage.getItem(KEY));
    if (AVATARS.includes(a?.who) && typeof a.name === 'string' && a.name.trim() && (a.beat === 'free' || Object.hasOwn(beats, a.beat))) return a;
  } catch {}
  return null;
}

function soundSwitch() {
  const b = button('', () => { setSound(!soundOn()); update(); sfx('take'); }, 'sol-sound');
  function update() {
    b.replaceChildren(el('i', { 'aria-hidden': 'true' }, [0,1,2,3,4].map(() => el('b'))), soundOn() ? 'Sound on' : 'Sound off');
    b.setAttribute('aria-pressed', String(soundOn()));
  }
  update();
  return b;
}

function registration(start,classic) {
  let who = avatar() || AVATARS[0];
  const name = el('input', { id: 'arrive-name', type: 'text', value: myName(), required: true, maxLength: 24,
    autocomplete: 'nickname', placeholder: 'Your name', oninput: () => name.setCustomValidity('') });
  const picks = AVATARS.map((id, i) => el('button', { type: 'button', 'aria-label': 'Character ' + (i + 1),
    'aria-pressed': String(who === id), onclick: () => {
      who = id;
      picks.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
      sfx('take');
    } }, portrait(id), icon('check', 15)));
  const form = el('form', { className: 'sol-form', onsubmit: e => {
    e.preventDefault();
    if (!name.value.trim()) { name.setCustomValidity('What should Wick call you?'); name.reportValidity(); return; }
    sfx(classic ? 'printBadge' : 'knock');
    start({ name: name.value.trim(), who, beat: 'wake' });
  } },
    el('div', { className: 'sol-strip' }, mark(), label('Ares Station'), text('span', '', 'HR / 01')),
    el('div', { className: 'sol-paper' },
      el('h2', { textContent: classic ? 'Crew registration' : 'Update your badge' }),
      el('fieldset', {}, el('legend', { textContent: 'Choose your character' }), el('div', { className: 'sol-picks' }, picks)),
      el('label', { for: 'arrive-name', textContent: 'Name on your badge' }), name,
      el('button', { className: 'sol-next', type: 'submit' }, 'That’s me', icon('arrow', 20))),
    el('div', { className: 'sol-stub' }, el('i', { 'aria-hidden': 'true' }), label('BUNKER  /  B-07')));
  return el('section', { className: 'sol-start' },
    el('div', { className: 'sol-title' }, label('Sol 01   /   05:59'), el('h1', {}, 'First day ', el('br'), classic ? 'on Mars.' : 'in charge.')),
    !classic && el('div',{className:'sol-plate'},el('i'),el('div',{},
      label('Ares Station   /   Build 01'), el('strong',{},'Built on Earth by Anthony Jimenez')),el('i')),
    el('div', { className: 'sol-file' }, form, classic && el('a', { href: '#/login', textContent: 'Already have a badge? Log in' })));
}

let active;
export let arriving = null;
export function greetCrew(R, resume) {
  const { view } = R;
  const { name } = arriving;
  view.inert = true;
  const proceed = next('Look around', () => { arriving = null; resume(); });
  const line = replaceName(welcome, name);
  const root = el('div', { className: 'cold sol sol-welcome' },
    el('section', { className: 'sol-cabin' }, view,
      el('div', { className: 'sol-location' }, mark(), label('Codebase  /  Open office')),
      el('div', { className: 'sol-cards' }, el('article', { className: 'sol-talk' },
        el('div', { className: 'sol-by' }, el('img', { src: 'img/crew-okafor.jpg', alt: '' }), 'Okafor', label('Commander')),
        text('p', '', line), proceed))), soundSwitch());
  const cards = root.querySelector('.sol-cards');
  cards.hidden = true;
  const speak = () => {
    if (!root.isConnected || !cards.hidden) return;
    cards.hidden = false;
    R.actors.get('okafor')?.say(line);
    proceed.focus({ preventScroll: true });
  };
  R.ready.then(() => setTimeout(speak, still() ? 0 : 800));
  setTimeout(speak, 3200); // a slow model download must never lock the player in

  return root;
}

export function arrive(rehearse = false, onEnter = null, mix) {
  if (active?.isConnected) return active;
  const root = el('div', { className: 'cold sol' });
  active = root;
  const sound = soundSwitch();
  // The explicit rehearsal route can be used without touching an existing save.
  const preview = rehearse && begun();
  const resume = !rehearse && stored();
  if (mix) {
    // Click bubbles after the sound switch has updated. Typing a name also
    // counts as a first gesture. A restored conversation skips the score.
    const listen = () => mix.start(!resume);
    root.addEventListener('click',listen);
    root.addEventListener('input',listen);
    root.addEventListener('keydown',e => {
      if (e.target.id === 'arrive-name' && !e.metaKey && !e.ctrlKey) listen();
    });
    root.dispose = mix.stop;
  }
  const start = a => {
    const save = () => { if (!rehearse) try { localStorage.setItem(KEY, JSON.stringify(a)); } catch {} };
    save();
    const go = () => {
      if (!root.isConnected) return;
      if (onEnter) {
        active = null;
        onEnter(a);
        return;
      }
      if (!preview) {
        choose(a.who); saveName(a.name); begin();
        try { localStorage.removeItem(KEY); } catch {}
      }
      arriving = a;
      sfx('sunrise');
      active = null;
      location.replace('#/office');
    };
    root.replaceChildren(cabin(a, save, go, !!onEnter, mix), sound);
  };
  if (resume) start(resume);
  else root.append(registration(start,!onEnter), sound);
  return root;
}

const promotion = {
  hello:'Wick, Human Resources. Yes, it’s been six months. I have to reintroduce myself when your job changes.',
  late:'No. I got here early. It’s a three-second commute from my vent.',
  job:'Priya left on the morning ship. Her replacement missed it. You know that box on your internship form? “Happy to help out”?',
  badge:'Congratulations. You’re Acting Operations Lead for the next twenty-six months. I got most of the “INTERN” sticker off.',
  leave:'Okafor’s through the orange door. Everyone else is at breakfast. I’ll save you a seat.',
};
function cabin(a, save, go, promoted, mix) {
  const room = el('div', { className: 'rv-stage sol-room' },
    el('img', { src: 'img/rooms/bunker.jpg', alt: 'Your bunk under a folded panel, a window onto Mars, and an orange door to Codebase.' }));
  const scene = el('div', { className: 'sol-scene' }, room);
  const cards = el('div', { className: 'sol-cards', 'aria-live': 'polite' });
  const view = el('section', { className: 'sol-cabin', tabIndex: -1 }, scene, cards,
    el('div', { className: 'sol-location' }, mark(), label('Bunker B-07  /  Sol 01')));
  const stage = bunkerStage(room, a.who, a.beat);
  let leaving = false;
  const badge = () => el('div', { className: 'sol-id' }, el('div', {}, portrait(a.who)),
    el('div', {}, label('ARES   /   B-07'), text('strong', '', a.name), text('small', '', 'Acting Operations Lead')));
  function show(key) {
    a.beat = key;
    save();
    cards.replaceChildren();
    view.classList.toggle('sol-free', key === 'free');
    view.dataset.beat = key;
    mix?.room(key === 'free' ? 'bunker' : 'wake');
    if (key === 'free') {
      if (!promoted) sfx('sunrise');
      stage.play(key);
      view.focus({ preventScroll: true });
      return;
    }
    const beat = beats[key], line = replaceName(promoted && promotion[key] || beat.line, a.name);
    stage.play(key, line, beat.mood);
    const replies = beat.replies.map(([words, to], i) => {
      if (promoted && key==='job') words='I ticked it once.';
      const answer = () => {
        if (key === 'hello') a.greeting = to;
        if (promoted && to === 'badge') sfx('printBadge');
        else sfx(!promoted && to === 'leave' ? 'access' : 'take');
        show(to);
      };
      return i ? button(words, answer, 'sol-other') : next(words, answer);
    });
    cards.append(bubble('wick',line,replies,{mood:beat.mood}));
    if (key === 'badge') cards.prepend(badge());
    replies[0].focus({ preventScroll: true });
  }
  const spots = new Map();
  function close() {
    stage.phone(false);
    cards.replaceChildren();
    view.classList.remove('sol-reading');
    room.inert = false;
    delete view.dataset.inspect;
    view.focus({ preventScroll: true });
  }
  function inspect(id) {
    if (leaving || a.beat !== 'free') return;
    if (id === 'door') {
      leaving = true;
      sfx('access');
      view.classList.add('sol-out');
      return setTimeout(go, still() ? 0 : 610);
    }
    room.inert = true;
    view.dataset.inspect = id;
    view.classList.add('sol-reading');
    const done = next(id === 'phone' ? 'Put away' : 'Back to room', close);
    if (id === 'phone') {
      stage.phone(true);
      sfx('beep');
      cards.replaceChildren(el('aside', { className: 'sol-phone', 'aria-label': 'Work phone' },
        label('ARES   •   FIELD UNIT 07'), el('div', {}, label('06:00   /   INBOX'),
          text('strong', '', 'Wick · HR'), note.map(line => text('p', '', line))), done));
    } else {
      sfx(id === 'mars' ? 'sunrise' : id === 'panel' ? 'knock' : 'take');
      const [title, line] = finds[id];
      cards.replaceChildren(el('article', { className: 'sol-talk' }, label(title), text('p', '', line), done));
    }
    done.focus({ preventScroll: true });
  }
  function spot(id, title, x, y, walkX, walkY) {
    const node = button('', () => stage.walk(walkX, walkY, () => inspect(id)), 'sol-target sol-' + id);
    node.style.left = x + '%'; node.style.top = y + '%';
    node.setAttribute('aria-label', title);
    node.append(id === 'door' ? icon('door', 19) : el('i'), text('span', '', title));
    if (id === 'door') node.append(icon('arrow', 17));
    spots.set(id, node);
    room.append(node);
  }
  spot('door', 'Enter Codebase', 78, 48, 79, 68);
  spot('phone', 'Work phone', 47, 56, 39, 74);
  spot('mars', 'Look outside', 55, 28, 53, 68);
  spot('panel', 'Wall panel', 29, 38, 34, 77);
  spot('rocket', 'Model rocket', 24.5, 20, 31, 76);
  room.addEventListener('click', e => {
    if (a.beat !== 'free' || leaving || room.inert || e.target.closest('button')) return;
    const r = room.getBoundingClientRect();
    stage.walk(100 * (e.clientX - r.left) / r.width, Math.max(68, 100 * (e.clientY - r.top) / r.height));
  });
  view.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
    if (e.key === 'Escape' && room.inert) close();
    if (e.key.toLowerCase() === 'p' && a.beat === 'free') room.inert ? close() : spots.get('phone').click();
  });
  requestAnimationFrame(() => {
    if (!view.isConnected) return;
    show(a.beat);
    if (!promoted && a.beat === 'wake') setTimeout(() => { if (view.isConnected && a.beat === 'wake') sfx('knock'); }, 610);
  });
  return view;
}
