import { inspections, observation } from '../inspection.js';
import { introduction } from '../guidance.js';
import { guideChannel } from '../guide-card.js';
import { t, setPlayer } from '../script.js';
import { bubble, portraitPath } from '../bubble.js';
// Sol 1. The badge and the bunker share one cast. Redrawing the shell must never restart a conversation.
import { el, text, button } from '../ui.js';
import { icon } from '../icons.js';
import { myName } from '../identity.js';
import { AVATARS, avatar } from '../avatar.js';
import { sfx, soundOn, setSound } from '../sfx.js';
import { beats, note } from '../arrival-data.js';
import { stageFor } from '../stage/bridge.js';
import { bunkerStage } from '../stage/bunker.js';

const KEY = 'wcib.companions.wakeup.1';
const portrait = id => el('img', { src: portraitPath(id), alt: '' });
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const label = words => text('span', 'sol-label', words);
const next = (words, act) => el('button', { className: 'sol-next', type: 'button', onclick: act }, words, icon('arrow', 20));
const mark = () => el('img', { className: 'station-seal', src:'img/prints/seal.webp', alt:'' });
const replaceName = (line, name) => line.replace('{name}', () => name);
function stored() {
  try {
    const a = JSON.parse(localStorage.getItem(KEY));
    // Older saves may be partway through Wick’s longer introduction.
    if (['hello','human','late','job'].includes(a?.beat)) a.beat = 'badge';
    if (AVATARS.includes(a?.who) && typeof a.name === 'string' && a.name.trim() && (a.beat === 'free' || Object.hasOwn(beats, a.beat))) return a;
  } catch {}
  return null;
}

function soundSwitch() {
  const b = button('', () => { setSound(!soundOn()); update(); sfx('take'); }, 'sol-sound');
  function update() {
    b.replaceChildren(el('i', { 'aria-hidden': 'true' }, [0,1,2,3,4].map(() => el('b'))), soundOn() ? t('ui.sound.on') : t('ui.sound.off'));
    b.setAttribute('aria-pressed', String(soundOn()));
  }
  update();
  return b;
}

function prepare(who) {
  if (!navigator.connection?.saveData && stageFor('bunker')) {
    import('../stage/stage.js').then(module => module.warmCrew(who)).catch(() => {});
  }
}

function registration(start) {
  let who = avatar() || AVATARS[0];
  const name = el('input', { id: 'arrive-name', type: 'text', value: myName(), required: true, maxLength: 24,
    autocomplete: 'nickname', placeholder: t('ui.your.name'), oninput: () => name.setCustomValidity('') });
  prepare('wick');
  name.addEventListener('input',() => prepare(who),{once:true});
  const picks = AVATARS.map((id, i) => el('button', { type: 'button', 'aria-label': t('ui.character').replace('{n}',i + 1),
    'aria-pressed': String(who === id), onclick: () => {
      who = id;
      picks.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
      sfx('take');
    } }, portrait(id), icon('check', 15)));
  const form = el('form', { className: 'sol-form', onsubmit: e => {
    e.preventDefault();
    if (!name.value.trim()) { name.setCustomValidity(t('ui.what.should.wick.call.you')); name.reportValidity(); return; }
    sfx('knock');
    start({ name: name.value.trim(), who, beat: 'wake' });
  } },
    el('div', { className: 'sol-strip' }, mark(), label(t('ui.ares.station.crew.id')), text('span', '', t('ui.hr.01'))),
    el('div', { className: 'sol-paper' },
      el('h2', { textContent: t('ui.update.your.badge') }),
      el('fieldset', {}, el('legend', { textContent: t('ui.choose.your.photo') }), el('div', { className: 'sol-picks' }, picks)),
      el('label', { for: 'arrive-name', textContent: t('ui.name.on.your.badge') }), name,
      el('button', { className: 'sol-next', type: 'submit' }, t('ui.thats.me'), icon('arrow', 20))),
    el('div', { className: 'sol-stub' }, el('i', { 'aria-hidden': 'true' }), label(t('ui.badge.stub')),text('span','print-stamp',t('ui.promoted'))));
  return el('section', { className: 'sol-start' },
    el('div', { className: 'sol-title' }, label(t('ui.title.time')), el('h1', {}, t('title.name.1')+' ', el('br'), t('title.name.2')), text('p','sol-deck',t('title.deck'))),
    el('div',{className:'sol-plate'},mark(),el('div',{},
      label(t('ui.build')), el('strong',{},t('ui.credit'))),el('i')),
    el('div', { className: 'sol-file' }, form));
}

let active;
export function arrive(_, onEnter, mix) {
  if (active?.isConnected) return active;
  const root = el('div', { className: 'cold sol' });
  active = root;
  const sound = soundSwitch();
  const resume = stored();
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
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch {} };
    save();
    const go = () => {
      if (!root.isConnected) return;
      active = null;
      onEnter(a);
    };
    root.replaceChildren(cabin(a, save, go, true, mix), sound);
  };
  if (resume) start(resume);
  else root.append(registration(start), sound);
  return root;
}

function cabin(a, save, go, promoted, mix) {
  setPlayer(a.name);
  const room = el('div', { className: 'rv-stage sol-room' },
    el('img', { src: 'img/rooms/bunker.jpg', alt: t('ui.bunker.alt') }));
  const scene = el('div', { className: 'sol-scene' }, room);
  const cards = el('div', { className: 'sol-cards', 'aria-live': 'polite' });
  const view = el('section', { className: 'sol-cabin', tabIndex: -1 }, scene, cards,
    el('div', { className: 'sol-location' }, mark(), label(t('ui.bunker.location'))));
  const stage = bunkerStage(room, a.who, a.beat);
  let leaving = false;
  const assistant=guideChannel(()=>spots.get('door').click());
  const glance=inspections();
  view.append(assistant.dock,glance.dock);
  const badge = () => el('div', { className: 'sol-id' }, el('div', {}, portrait(a.who)),
    el('div', {}, label(t('ui.badge.id')), text('strong', '', a.name), text('small', '', t('ui.acting.operations.lead'))),text('span','print-stamp',t('ui.promoted')));
  function show(key) {
    a.beat = key;
    save();
    cards.querySelector('.speech')?.voice?.();
    cards.replaceChildren();
    view.classList.toggle('sol-free', key === 'free');
    view.dataset.beat = key;
    mix?.room(key === 'free' ? 'bunker' : 'wake');
    if (key === 'free') {
      prepare('okafor');
      assistant.show(introduction(),still()?250:1000);
      if (!promoted) sfx('sunrise');
      stage.play(key);
      view.focus({ preventScroll: true });
      return;
    }
    const beat = beats[key], line = replaceName(beat.line, a.name);

    const replies = beat.replies.map(([words, to], i) => {
      const answer = () => {
        if (promoted && to === 'badge') sfx('printBadge');
        else sfx(!promoted && to === 'leave' ? 'access' : 'take');
        show(to);
      };
      return i ? button(words, answer, 'sol-other') : next(words, answer);
    });
    const card=bubble('wick',line,replies,{mix,mood:beat.mood,context:t('ui.hr.count').replace('{n}',Object.keys(beats).indexOf(key)+1).replace('{of}',Object.keys(beats).length)});
    stage.play(key,line,beat.mood,card.voice);
    cards.append(card);
    if (key === 'badge') cards.prepend(badge());
    replies[0].focus({ preventScroll: true });
  }
  const spots = new Map();
  function close() {
    mix?.focus(false);
    stage.phone(false);
    cards.querySelector('.speech')?.voice?.();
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
      assistant.hide();
      sfx('access');
      view.classList.add('sol-out');
      return setTimeout(()=>{ stage.dispose(); go(); }, still() ? 0 : 610);
    }
    if (id !== 'phone') {
      sfx(id === 'mars' ? 'sunrise' : id === 'panel' ? 'knock' : 'take');
      return glance.show(observation({room:'bunker'},id),spots.get(id));
    }
    room.inert = true;
    view.dataset.inspect = id;
    view.classList.add('sol-reading');
    const done = next(t('ui.put.away'),close);
    mix?.focus(true);
    stage.phone(true);
    sfx('beep');
    cards.replaceChildren(el('aside', { className: 'sol-phone', 'aria-label': t('ui.perfect.ai') },
      label(t('ui.phone.head')), el('div', {}, label(t('ui.phone.private')),
        text('strong', '', t('ui.perfect.ai')), note.map(line => text('p', '', line))), done));
    done.focus({ preventScroll: true });
  }
  function spot(id, title, x, y, walkX, walkY) {
    const node = button('', () => { glance.clear(); stage.walk(walkX, walkY, () => inspect(id)); }, 'sol-target sol-' + id);
    node.style.left = x + '%'; node.style.top = y + '%';
    node.setAttribute('aria-label', title);
    node.append(id === 'door' ? icon('door', 19) : el('i'), text('span', '', title));
    if (id === 'door') node.append(icon('arrow', 17));
    spots.set(id, node);
    room.append(node);
  }
  spot('door', t('ui.enter.codebase'), 78, 48, 79, 68);
  spot('phone', t('ui.perfect.ai'), 47, 56, 39, 74);
  spot('mars', t('ui.look.outside'), 55, 28, 53, 68);
  spot('panel', t('ui.wall.panel'), 29, 38, 34, 77);
  spot('rocket', t('ui.model.rocket'), 24.5, 20, 31, 76);
  room.addEventListener('click', e => {
    if (a.beat !== 'free' || leaving || room.inert || e.target.closest('button')) return;
    glance.clear();
    const r = room.getBoundingClientRect();
    stage.walk(100 * (e.clientX - r.left) / r.width, Math.max(68, 100 * (e.clientY - r.top) / r.height));
  });
  view.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
    if (e.key === 'Escape') room.inert ? close() : glance.clear();
    if (e.key.toLowerCase() === 'p' && a.beat === 'free') room.inert ? close() : spots.get('phone').click();
  });
  requestAnimationFrame(() => {
    if (!view.isConnected) return;
    show(a.beat);
    if (!promoted && a.beat === 'wake') setTimeout(() => { if (view.isConnected && a.beat === 'wake') sfx('knock'); }, 610);
  });
  return view;
}
