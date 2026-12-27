// The map and the phone: the only menus there are.
import { portraitPath } from './bubble.js';
import { orb, perfect } from './perfect-ai.js';
import { el, text } from './ui.js';
import { icon } from './icons.js';
import { allowed, crew, lockedWhy, rooms, roster } from './sim.js';
import { INSIDE } from './inside-spots.js';
import { sfx, soundOn, setSound } from './sfx.js';
import { now } from './clock.js';

export const div = (c,...kids) => el('div',{className:'op-'+c},...kids);
export const solLabel = s => 'Sol '+String(s.sol ?? 1).padStart(2,'0');
export const label = t => text('span','sol-label',t);
export const img = (src,alt='') => el('img',{src:'img/'+src,alt});
export const face = id => { const photo = el('img',{src:portraitPath(id),alt:''}); photo.className = 'op-portrait'; photo.dataset.crew = id; return photo; };
export const btn = (c,onclick,...kids) => el('button',{type:'button',className:'op-'+c,onclick},...kids);
export const primary = (t,act) => btn('primary',act,t,icon('arrow'));
export const closeKey = (act,name='Close') => { const b = btn('x',act,icon('close',20)); b.setAttribute('aria-label',name); return b; };

export function stationMap(s,target,go,close) {
  const staff = roster(s,now());
  const board = div('plan',img('inside.jpg','Ares Station floor plan'));
  const foot = div('mapfoot');
  const pins = new Map();
  function detail(id) {
    const open = allowed(s,id), names = Object.keys(staff).filter(k => staff[k][0] === id).map(k => crew[k][0]);
    for (const [k,b] of pins) b.setAttribute('aria-pressed',String(k === id));
    foot.replaceChildren(icon(open ? 'pin' : 'lock',23),div('copy',el('strong',{},rooms[id]),text('small','',open ? names.join(', ') || 'Nobody here right now' : lockedWhy(s))),
      ...(open ? [primary(id === s.room ? 'Back to room' : 'Go there',id === s.room ? close : () => go(id))] : []));
  }
  for (const [id,name] of Object.entries(rooms)) {
    const [x,y,w,h] = INSIDE[id].box, open = allowed(s,id);
    const pin = btn('pin',() => {
      if (open && pin.getAttribute('aria-pressed') === 'true') return go(id);
      detail(id); sfx(open ? 'take' : 'back');
    },div('pinname',!open ? icon('lock',13) : target?.includes(id) ? icon('flag',14) : id === s.room ? icon('pin',14) : null,name));
    pin.classList.toggle('op-locked',!open); pin.classList.toggle('op-destination',!!target?.includes(id)); pin.classList.toggle('op-here',id === s.room);
    pin.style.cssText = 'left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%';
    pin.setAttribute('aria-label',name+(open ? '' : ' · Locked'));
    const occupants = Object.keys(staff).filter(k => staff[k][0] === id);
    if (open && occupants.length) pin.firstElementChild.append(div('mapcast',occupants.map(who => el('img',{src:portraitPath(who),alt:crew[who][0]}))));
    pin.title = [name,...occupants.map(who=>crew[who][0])].join(' · ');
    board.append(pin); pins.set(id,pin);
  }
  detail(s.room);
  return div('map',div('mapbar',img('prints/seal.webp'),el('strong',{},'Station map'),label('Ares · Deck plan'),closeKey(close)),board,foot);
}

export function phoneScreen(s,api,tab='ai') {
  const {close} = api;
  const screen = div('display'), bar = div('phnav');
  function open(key) {
    screen.replaceChildren();
    for (const b of bar.children) b.setAttribute('aria-pressed',String(b.dataset.key === (key === 'pim' ? 'ai' : key)));
    if (key === 'heard') {
      screen.append(label('Heard · This visit'));
      if (!api.log.length) screen.append(el('p',{},'Nothing yet. Linger near a conversation to catch a few lines.'));
      for (const item of api.log.slice().reverse()) {
        screen.append(div('logline',el('img',{src:portraitPath(item.who,item.mood),alt:''}),div('copy',label(crew[item.who][0]+' · '+rooms[item.room]+(item.addressed?' · To you':'')),text('p','',item.line))));
      }
    } else if (key !== 'station') screen.append(perfect(s,api,key === 'pim' ? 'pim' : null));
    else {
      const sound = btn('route',() => { setSound(!soundOn()); sfx('take'); open('station'); },icon('signal'),soundOn() ? 'Sound on' : 'Sound off');
      screen.append(label('Your station'),el('h2',{},s.name),el('p',{},'Acting Operations Lead'),sound,
        btn('route',() => { if (confirm('Start over? This erases your game.')) api.startOver(); },icon('close'),'Start over'));
    }
    screen.scrollTop = 0;
  }
  for (const [key,i,title] of [['ai',null,'Perfect AI'],['heard','book','Heard'],['station','signal','Settings']]) {
    const b = btn('tab',() => { sfx('take'); open(key); },i ? icon(i,18) : orb(),title);
    b.dataset.key = key; bar.append(b);
  }
  open(tab);
  return div('phone',div('bezel',icon('signal',16),label('ARES   •   07'),icon('battery',18)),
    div('glass',div('phbar',label(solLabel(s)),closeKey(close,'Put away')),screen,bar),el('i'));
}
