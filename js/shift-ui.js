import { available, orb, perfect, coaching, fallout } from './trust-view.js';
import { el, text } from './ui.js';
import { icon } from './icons.js';
import { rooms, crew, passes, access, atBriefing, briefingTime, allowed, locked, task, roster, logbook, hired } from './shift.js';
import { INSIDE } from './inside-spots.js';
import { sfx, soundOn, setSound } from './sfx.js';

export const div = (c,...kids) => el('div',{className:'op-'+c},...kids);
export const label = t => text('span','sol-label',t);
export const img = (src,alt='') => el('img',{src:'img/'+src,alt});
export const face = id => {
  const photo = img('crew/'+id+'-idle.png');
  photo.className = 'op-portrait'; photo.dataset.crew = id;
  return photo;
};
export const btn = (c,onclick,...kids) => el('button',{type:'button',className:'op-'+c,onclick},...kids);
export const primary = (t,act) => btn('primary',act,t,icon('arrow'));
export const closeKey = (act,name='Close') => {
  const b = btn('x',act,icon('close',20)); b.setAttribute('aria-label',name); return b;
};
export const choice = (title,detail,act,who) => btn('choice',act,who && face(who),
  div('copy',el('strong',{},title),text('small','',detail)),icon('arrow',18));
export const time = s => atBriefing(s) ? briefingTime :
  s.step==='round' ? '06:13' : s.step==='report' ? '06:16' :
  ['06:02','06:05','06:09','06:18',briefingTime,'06:32'][access(s)];
export const idCard = (s,pim=false) => div('id',
  pim ? face('pim') : img('avatar/'+s.who+'.png'),
  div('copy',label(pim ? 'Ares   /   M-08' : 'Ares   /   B-07'),
    el('strong',{},pim ? 'Pim' : s.name),text('small','',pim ? 'Maintenance  ·  Paid trial' : 'Acting Operations Lead')),
  el('i',{className:'sol-mark'}));

export function stationMap(s,go,close,followOptional=false) {
  const job = task(s), staff = roster(s);
  if (job.optional && !followOptional) job.room=null;
  const board = div('plan',img('inside.jpg','Ares Station floor plan'));
  const foot = div('mapfoot');
  const pins = new Map();
  function detail(id) {
    const enabled = allowed(s,id), names = Object.keys(staff).filter(k => staff[k][0] === id).map(k => crew[k][0]);
    for (const [k,b] of pins) b.setAttribute('aria-pressed',String(k === id));
    const heading = id===job.room && s.step==='gather' ? 'Meet the crew at breakfast' :
      id===job.room && s.step==='quiet' ? 'Sana  ·  Medical' :
      id===job.room && s.step==='handoff' ? job.title : rooms[id];
    const hint = id===job.room && s.step==='gather' ? 'The gold outline marks your next stop. Tap Kitchen or travel below.' :
      id===job.room && ['handoff','quiet'].includes(s.step) ? job.message : null;
    foot.replaceChildren(icon(enabled ? 'pin':'lock',23),div('copy',el('strong',{},heading),
      text('small','',enabled ? hint || [id === job.room && job.title, names.join(', ')].filter(Boolean).join('  ·  ') || 'Open to crew' : locked(id))),
      ...(enabled ? [primary(id === s.room ? 'Back to room' : id===job.room && ['gather','handoff','quiet','toast'].includes(s.step) ? 'Go to '+rooms[id] : 'Go there',id === s.room ? close : () => go(id))] : []));
  }
  for (const [id,name] of Object.entries(rooms)) {
    const [x,y,w,h] = INSIDE[id].box;
    const open = allowed(s,id);
    const pin = btn('pin',() => {
      if (open && pin.getAttribute('aria-pressed') === 'true') return go(id);
      detail(id); sfx(open ? 'take':'back');
    },div('pinname',!open ? icon('lock',13) : id === job.room ? icon('flag',14) : id === s.room ? icon('pin',14) : null,name));
    pin.classList.toggle('op-locked',!open);
    pin.classList.toggle('op-destination',id === job.room);
    pin.classList.toggle('op-here',id === s.room);
    pin.style.cssText = 'left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%';
    pin.setAttribute('aria-label',name+(open ? '' : ' · Locked'));
    const occupants=Object.keys(staff).filter(k=>staff[k][0]===id);
    // Keep the coworker you're following visible even in a full room.
    if (id===job.room && occupants.includes(job.target)) {
      occupants.splice(occupants.indexOf(job.target),1);
      occupants.unshift(job.target);
    }
    if (open && occupants.length) {
      const chips=div('mapcast',occupants.slice(0,3).map(who=>img('crew-'+who+'.jpg')),
        occupants.length>3 && text('small','','+'+(occupants.length-3)));
      pin.append(chips);
    }
    board.append(pin); pins.set(id,pin);
  }
  detail(job.room || s.room);
  return div('map',div('mapbar',icon('compass',22),el('strong',{},'Station map'),label(passes[access(s)][0]),closeKey(close)),board,foot);
}

export function phoneScreen(s,api,tab='shift') {
  const {close,showMap,go} = api, job = task(s);
  const screen = div('display');
  const bar = div('phnav');
  const tabs = [['shift','flag','Shift'],['people','signal','Crew'],['history','book','Log']];
  if (available(s)) tabs.splice(1,0,['trust',null,'Perfect AI']);
  function open(key) {
    const lesson=['coach','fallout'].includes(key);
    const profiles=()=>open('trust');
    screen.replaceChildren();
    for (const b of bar.children) b.setAttribute('aria-pressed',String(b.dataset.key === (lesson?'trust':key)));
    if (lesson) screen.append((key==='coach'?coaching:fallout)(s,api,profiles));
    else if (key === 'trust') screen.append(perfect(s,api));
    else if (key === 'shift') {
      screen.append(label(job.optional ? 'Optional  /  Flight pass' : 'Sol 01  /  '+passes[access(s)][0]),el('h2',{},job.title),
        div('msg',div('from',face(job.from),crew[job.from][0]),el('p',{},job.message)),
        job.room ? btn('route',()=>showMap(job.optional),icon('pin'),rooms[job.room],icon('arrow')) : primary('Station map',showMap));
      if (available(s)) screen.append(btn('insight',()=>open(s.step==='huddle'?'coach':s.step==='handoff'?'fallout':'trust'),orb(),div('copy',el('strong',{},'Perfect AI'),text('small','',api.unread()?'New private messages':'See crew trust')),icon('arrow',16)));
    } else if (key === 'people') {
      screen.append(label('On shift'));
      for (const [who,[room,status]] of Object.entries(roster(s))) {
        const name = who === 'pim' && !hired(s) ? 'Visitor' : crew[who][0];
        const row = btn('contact',() => {
          screen.replaceChildren(div('from',face(who),name),el('h2',{},status),el('p',{},rooms[room]),
            allowed(s,room) ? primary(room === s.room ? 'Back to room' : 'Go to '+rooms[room],() => go(room)) : el('p',{},locked(room)));
        },face(who),div('copy',el('strong',{},name),text('small','',rooms[room])),icon('arrow',15));
        screen.append(row);
      }
    } else {
      const sound = btn('route',() => { setSound(!soundOn()); sfx('take'); open('history'); },icon('signal'),soundOn() ? 'Sound on':'Sound off');
      screen.append(label('Your shift'),idCard(s),sound,...(s.mug === 'carrying' ? [text('p','op-record','In your bag · Marcus’s mug. Take it to the break room coffee machine.')] : []),...logbook(s).reverse().map(line => text('p','op-record',line)));
    }
    screen.scrollTop = 0;
  }
  for (const [key,i,title] of tabs) {
    const b = btn('tab',() => { sfx('take'); open(key); },i ? icon(i,18):orb(),title);
    b.dataset.key = key; bar.append(b);
  }
  open(tab);
  return div('phone',div('bezel',icon('signal',16),label('ARES   •   07'),icon('battery',18)),
    div('glass',div('phbar',label(time(s)),closeKey(close,'Put away')),screen,bar),el('i'));
}

// The monitor always opens to the one piece of paper you can act on.
export function desktop(s,api,body) {
  const {close,showMap} = api;
  const job = task(s);
  const file = div('sheet');
  const tabs = div('desktabs');
  const home = () => [label(job.optional?'Optional  /  Flight pass':'Duty desk  /  01'),el('h2',{},job.title),el('p',{},job.message),
    job.room && primary(job.room === s.room ? 'Stand up' : 'Show on map',job.room === s.room ? close : ()=>showMap(job.optional))];
  function select(key) {
    for (const b of tabs.children) b.setAttribute('aria-pressed',String(b.dataset.key === key));
    file.classList.toggle('with-trust',key==='trust');
    const items = key === 'trust' ? [perfect(s,api)] : key === 'work' ? (body || home()) : key === 'badge'
      ? [label('Personnel'),idCard(s),hired(s) && idCard(s,true)]
      : [label('Operations  /  Sol 01'),el('h2',{},'Shift log'),...logbook(s).map(line => text('p','op-record',line)),
        !logbook(s).length && el('p',{},'Your first decision will appear here.')];
    file.replaceChildren(...items.filter(Boolean)); file.scrollTop = 0;
  }
  for (const [key,title] of [['work','Work'],...(available(s)?[['trust','Perfect AI']]:[]),['log','Log'],['badge','Badges']]) {
    const b = btn('desktab',() => select(key),key==='trust' && orb(),title); b.dataset.key = key; tabs.append(b);
  }
  select('work');
  return div('monitor',div('toolbar',el('i',{className:'sol-mark'}),label('ARES  /  OPERATIONS'),label(time(s)),btn('stand',close,'Stand up',icon('door'))),
    div('workspace',tabs,file),div('chin',el('i'),label('B–07')));
}
