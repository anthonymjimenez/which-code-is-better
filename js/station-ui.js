// The map and the phone: the only menus there are.
import { t } from './script.js';
import { portraitPath } from './bubble.js';
import { orb, perfect } from './perfect-ai.js';
import { el, text } from './ui.js';
import { icon } from './icons.js';
import { allowed, crew, lockedWhy, rooms, roster } from './sim.js';
import { INSIDE } from './inside-spots.js';
import { sfx, soundOn, setSound } from './sfx.js';
import { now } from './clock.js';

export const div = (c,...kids) => el('div',{className:'op-'+c},...kids);
export const solLabel = s => t('ui.sol')+' '+String(s.sol ?? 1).padStart(2,'0');
export const label = t => text('span','sol-label',t);
export const img = (src,alt='') => el('img',{src:'img/'+src,alt});
export const face = id => { const photo = el('img',{src:portraitPath(id),alt:''}); photo.className = 'op-portrait'; photo.dataset.crew = id; return photo; };
export const btn = (c,onclick,...kids) => el('button',{type:'button',className:'op-'+c,onclick},...kids);
export const primary = (t,act) => btn('primary',act,t,icon('arrow'));
export const closeKey = (act,name=t('ui.close')) => { const b = btn('x',act,icon('close',20)); b.setAttribute('aria-label',name); return b; };

export function stationMap(s,lead,go,close,follow) {
  const target=lead?.room;
  const staff = roster(s,now());
  const board = div('plan',img('inside.jpg',t('ui.ares.station.floor.plan')));
  const foot = div('mapfoot');
  const pins = new Map();
  function detail(id) {
    const open = allowed(s,id), names = Object.keys(staff).filter(k => staff[k][0] === id).map(k => crew[k][0]);
    for (const [k,b] of pins) b.setAttribute('aria-pressed',String(k === id));
    foot.replaceChildren(icon(open ? 'pin' : 'lock',23),div('copy',el('strong',{},rooms[id]),text('small','',open ? names.join(', ') || t('ui.nobody.here.right.now') : lockedWhy(s))),
      ...(open ? [primary(id === s.room ? t('ui.back.to.room') : t('ui.go.there'),id === s.room ? close : () => go(id))] : []));
  }
  for (const [id,name] of Object.entries(rooms)) {
    const [x,y,w,h] = INSIDE[id].box, open = allowed(s,id);
    const pin = btn('pin',() => {
      if (open && pin.getAttribute('aria-pressed') === 'true') return go(id);
      detail(id); sfx(open ? 'take' : 'back');
    },div('pinname',!open ? icon('lock',13) : target===id ? icon('flag',14) : id === s.room ? icon('pin',14) : null,name));
    pin.classList.toggle('op-locked',!open); pin.classList.toggle('op-destination',target===id); pin.classList.toggle('op-here',id === s.room);
    pin.style.cssText = 'left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%';
    pin.setAttribute('aria-label',name+(open ? '' : ' · Locked'));
    const occupants = Object.keys(staff).filter(k => staff[k][0] === id);
    if (open && occupants.length) pin.firstElementChild.append(div('mapcast',occupants.map(who => el('img',{src:portraitPath(who),alt:crew[who][0]}))));
    pin.title = [name,...occupants.map(who=>crew[who][0])].join(' · ');
    board.append(pin); pins.set(id,pin);
  }
  detail(target ?? s.room);
  if (lead) {
    if (target && target!==s.room) requestAnimationFrame(()=>{
      const pin=pins.get(target);
      if (pin?.isConnected) pin.scrollIntoView({block:'nearest',inline:'nearest'});
    });
    const place=lead.action==='home' ? t('ui.bunker.b.07') : rooms[target];
    foot.replaceChildren(orb(),div('copy',label(t('ui.perfect.ai')),el('strong',{},place)),primary(lead.label,follow));
  }
  return div('map',div('mapbar',img('prints/seal.webp'),el('strong',{},t('ui.station.map')),label(t('ui.ares.deck.plan')),closeKey(close)),board,foot);
}

export function phoneScreen(s,api,tab='ai') {
  const {close} = api;
  const screen = div('display'), bar = div('phnav');
  function open(key) {
    screen.replaceChildren();
    for (const b of bar.children) b.setAttribute('aria-pressed',String(b.dataset.key === (Object.hasOwn(crew,key) ? 'ai' : key)));
    if (key === 'heard') {
      screen.append(label(t('ui.heard.this.visit')));
      if (!api.log.length) screen.append(el('p',{},t('ui.nothing.heard')));
      for (const item of api.log.slice().reverse()) {
        screen.append(div('logline',el('img',{src:portraitPath(item.who,item.mood),alt:''}),div('copy',label(crew[item.who][0]+' · '+rooms[item.room]+(item.addressed?' · To you':'')),text('p','',item.line))));
      }
    } else if (key !== 'station') screen.append(perfect(s,api,Object.hasOwn(crew,key) ? key : null));
    else {
      const sound = btn('route',() => { setSound(!soundOn()); sfx('take'); open('station'); },icon('signal'),soundOn() ? t('ui.sound.on') : t('ui.sound.off'));
      screen.append(label(t('ui.your.station')),el('h2',{},s.name),el('p',{},t('ui.acting.operations.lead')),sound,
        btn('route',() => { if (confirm(t('ui.start.over.confirm'))) api.startOver(); },icon('close'),t('ui.start.over')));
    }
    screen.scrollTop = 0;
  }
  for (const [key,i,title] of [['ai',null,t('ui.perfect.ai')],['heard','book',t('ui.heard')],['station','signal',t('ui.settings')]]) {
    const b = btn('tab',() => { sfx('take'); open(key); },i ? icon(i,18) : orb(),title);
    b.dataset.key = key; bar.append(b);
  }
  open(tab);
  return div('phone',div('bezel',icon('signal',16),label(t('ui.phone.bezel')),icon('battery',18)),
    div('glass',div('phbar',label(solLabel(s)),closeKey(close,t('ui.put.away'))),screen,bar),el('i'));
}
