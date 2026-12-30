import { fieldBook, stone } from './fieldwork.js';
import { arrange, specimenName } from '../fieldwork.js';
import { breakfastPrint } from '../breakfast-print.js';
import { inspections, observation as inspectObject } from '../inspection.js';
import { atHome } from '../guidance.js';
import { guideChannel } from '../guide-card.js';
import { t } from '../script.js';
import { el, text } from '../ui.js';
import { icon } from '../icons.js';
import { sfx } from '../sfx.js';
import { bubble, coin } from '../bubble.js';
import { display, keepsakes, observation, pins, visits } from '../mornings.js';
import { sleep, answerPim, invite, willCome } from '../sim.js';
import { bunkerStage } from '../stage/bunker.js';
import { remembers } from '../trust.js';
import { btn, closeKey, div, img, label, primary, solLabel } from '../station-ui.js';

export const sticker = id => img('prints/'+id+'.webp',keepsakes[id][0]);

// The wall stays in view during placement, the morning knock and Pim’s visit.
export function home(s,save,leave,mix) {
  const host = el('div',{className:'sol-room rv-stage'},img('rooms/bunker.jpg',t('ui.bunker.b.07')));
  const stage = bunkerStage(host,s.who,'free');
  const wall = btn('wall',openWall);
  wall.setAttribute('aria-label',t('ui.arrange.keepsakes'));
  const door = btn('home-exit',leave,icon('door',18),t('room.name.office'),icon('arrow',16));
  const shelf = btn('shelf',openWall,icon('book',18),t('ui.keepsakes'));
  const rest = btn('rest',bedtime,icon('moon',18),t('ui.sleep'));
  const welcome = btn('welcome',answer,coin('pim','happy'),el('span',{},t('ui.answer.pim')),icon('arrow',16));
  const caption = div('home-id');
  const tray = div('tray');
  const stand=btn('stand',openBook);
  stand.setAttribute('aria-label',t('field.book'));
  host.append(stand);
  const layer = div('layer');
  const room = div('cabin',el('div',{className:'sol-scene'},host),caption,tray);
  const status=el('span',{className:'op-live',role:'status'});
  const view = div('home',room,status,layer);
  const assistant=guideChannel(()=>atHome(s)?.action==='sleep' ? bedtime() : leave());
  const glance=inspections();
  room.append(assistant.dock,glance.dock);
  const timers = new Set();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let guest, voice, ringing=false, returnFocus;
  function later(delay,action) {
    const id=setTimeout(()=>{
      timers.delete(id);
      if (view.isConnected) action();
    },delay);
    timers.add(id);
  }
  function commit(next) { s=next; save(s); }
  const art=id=>id==='seat' ? breakfastPrint(s.who,'pair') : sticker(id);
  const offer=()=>s.inHand || (s.sol===1 && !s.photoOffered && pins(s).includes('seat') && !s.wall.includes('seat') ? 'seat' : null);
  const signal=btn('signal',()=>{
    commit({...s,signalled:true});
    signal.hidden=true;
    host.classList.add('goodnight');
    sfx('tap');
    later(500,()=>{ if (!room.inert) sfx('tap'); });
    later(2450,()=>{
      host.classList.remove('goodnight');
      if (room.inert || s.sol!==1) return;
      glance.show({key:'fridge',title:t('home.wick'),line:t('home.reply'),photo:'pair',who:s.who},wall);
      assistant.show(atHome(s),5400);
    });
  },t('home.signal'));
  host.append(signal,div('bed-light'),div('window-light'));
  function openBook() {
    paper(t('field.book'),fieldBook(s,(next,action)=>{
      commit(next);
      paint();
      if (action==='gift' || action==='case') later(150,()=>{
        if (!room.inert) glance.show({key:'locker',title:t('field.book'),line:action==='gift'?t('field.sent'):t('field.added')},stand);
      });
    },close),btn('sub',()=>leave('rover-bay'),t('field.toBay')));
  }
  function unpack(show) {
    if (show) commit(arrange(s,s.field.latest,'stand'));
    else {
      const {latest,...field}=s.field;
      commit({...s,field});
    }
    sfx(show ? 'cup' : 'rustle');
    paint();
    (tray.querySelector('button') ?? stand).focus({preventScroll:true});
  }
  function setItem(id) {
    const next=id ? display(s,id) : {...s,inHand:undefined};
    commit(offer()==='seat' ? {...next,photoOffered:true} : next);
    if (id) stage.pin();
    sfx('rustle');
    paint();
    shelf.focus({preventScroll:true});
  }
  function paint() {
    caption.replaceChildren(icon('home',16),el('span',{},s.name+' · B-07'),label(solLabel(s)+(remembers(s,'news') ? ' · '+t('ui.remaining') : '')));
    wall.replaceChildren(...s.wall.map(art));
    tray.replaceChildren();
    stand.hidden=!s.field;
    stand.replaceChildren(s.field?.stand ? stone(s.field.stand) : icon('book',16));
    const sample=s.field?.latest;
    const id=offer();
    signal.hidden=!!sample || !!id || s.sol!==1 || s.signalled===true || !s.wall.includes('seat');
    if (sample) {
      tray.append(stone(sample),div('copy',label(t('field.bag')),el('strong',{},specimenName(sample))),
        primary(t('field.display'),()=>unpack(true)),btn('sub',()=>unpack(false),t('field.store')));
    } else if (id) {
      const preview=art(id);
      preview.classList.add('preview');
      wall.append(preview);
      tray.append(art(id),div('copy',label(id==='seat'?t('home.wick'):t('ui.for.your.wall')),el('strong',{},keepsakes[id][0])),
        primary(t('ui.pin.it.up'),()=>setItem(id)),btn('sub',()=>setItem(null),t('ui.tuck.away')));
    } else if (!s.wall.length) wall.append(label('B-07'));
    wall.classList.toggle('few',wall.childElementCount<=3);
    if (!guest) assistant.show(s.field?.latest || offer() || !signal.hidden ? null : atHome(s));
  }
  function close() {
    if (guest) {
      voice?.(); voice=null; guest=null;
      stage.goodbye(); mix?.focus(false);
      delete view.dataset.look;
    }
    room.inert=false;
    layer.replaceChildren();
    assistant.show(s.field?.latest || offer() || !signal.hidden ? null : atHome(s));
    (returnFocus?.isConnected && !returnFocus.hidden ? returnFocus : shelf).focus({preventScroll:true});
  }
  function paper(title,...parts) {
    glance.clear();
    returnFocus=document.activeElement;
    room.inert=true;
    layer.replaceChildren(div('note',div('paperhead',label(t('ui.bunker.b.07')),closeKey(close)),el('h2',{},title),...parts));
    layer.querySelector('button').focus({preventScroll:true});
  }
  function openWall() {
    const grid=div('pins');
    const story=el('p',{'aria-live':'polite'},pins(s).length ? t('home.wall.full') : t('home.wall.empty'));
    for (const id of pins(s)) {
      const b=btn('pin-item',()=>{
        commit(display(s,id)); paint();
        b.setAttribute('aria-pressed',String(s.wall.includes(id)));
        story.textContent=keepsakes[id][1]; sfx('rustle');
      },art(id),text('span','',keepsakes[id][0]));
      b.setAttribute('aria-label',keepsakes[id][0]);
      b.setAttribute('aria-pressed',String(s.wall.includes(id)));
      grid.append(b);
    }
    paper(t('ui.my.keepsakes'),grid,story,s.field && btn('sub',openBook,t('field.book')),primary(t('ui.done'),close));
  }

  function bedtime() {
    if (view.classList.contains('night')) return;
    paper(t('home.sleep.title'),el('p',{},s.inHand ? t('home.safe').replace('{thing}',keepsakes[s.inHand][0]) :
      t('home.sleep')),
      primary(t('ui.sleep.until.morning'),()=>{
        close();
        commit(sleep(s));
        room.inert=true;
        view.classList.add('night');
        assistant.hide();
        welcome.hidden=true;
        ringing=false;
        stage.lightsOut();
        status.textContent='';
        later(reduced ? 0 : 780,()=>{
          paint();
          stage.morning();
          view.classList.remove('night');
          room.inert=false;
          shelf.focus({preventScroll:true});
          if (s.pimWaiting) later(1550,knock);
        });
      }),btn('sub',close,t('ui.stay.up')));
  }
  function knock() {
    if (!s.pimWaiting || ringing) return;
    if (room.inert || document.hidden) return later(400,knock);
    glance.clear();
    ringing=true;
    welcome.hidden=false;
    status.textContent=t('ui.pim.is.at.the.door');
    if (s.lastKnock===s.sol) return;
    commit({...s,lastKnock:s.sol});
    sfx('finger');
    later(275,()=>{ if (ringing && !room.inert) sfx('tap'); });
  }
  function answer() {
    if (!s.pimWaiting || guest) return;
    ringing=false;
    welcome.hidden=true;
    status.textContent='';
    room.inert=true;
    returnFocus=door;
    glance.clear();
    guest=observation(s);
    commit(answerPim(s));
    paint();
    sfx('latch');
    mix?.focus(true);
    stage.welcome(guest);
    view.dataset.look=guest;
    later(reduced ? 0 : 1750,()=>{
      if (!guest) return;
      const {line}=visits[guest];
      const walk=()=>{
        commit(invite(s,'pim'));
        close();
        leave();
      };
      const actions=(!s.companion && willCome(s,'pim'))
        ? [btn('sub',close,t('ui.see.you.later')),primary(t('ui.walk.out.together'),walk)]
        : [primary(t('ui.see.you.later'),close)];
      if (s.field?.bag.glass && !remembers(s,'windows')) {
        actions.unshift(btn('sub',()=>{
          commit(arrange(s,'glass','gift'));
          paint();
          close();
          sfx('paperHouse');
          glance.show({key:'locker',title:t('field.fitted'),line:t('field.sent')},stand);
        },t('field.gift')));
      }
      const greeting=s.field?.stand==='glass' && !remembers(s,'windows') ? t('field.visit') : line;
      const card=bubble('pim',greeting,actions,{mix,mood:'happy',context:t('ui.b.07.morning.visit'),onClose:close});
      layer.replaceChildren(card);
      voice=card.voice;
      stage.chat(greeting,voice);
      card.querySelector('.speech-replies button').focus({preventScroll:true});
    });
  }

  welcome.hidden=true;
  host.append(wall,door,shelf,rest,welcome);
  // A second print arrives under the door. The player's arrangement stays untouched.
  if (s.place==='shared') {
    const copy=btn('home-spot',()=>{
      glance.clear();
      stage.walk(62,72,()=>{
        if (room.inert) return;
        sfx('rustle');
        glance.show({key:'fridge',title:t('trace.home.title'),line:t('trace.home.copy'),photo:'together',who:s.who},copy);
      });
    },breakfastPrint(s.who,'together'));
    copy.classList.add('home-print');
    copy.setAttribute('aria-label',t('trace.home.title'));
    host.append(copy);
  }
  paint();
  if (s.pimWaiting) later(1450,knock);
  for (const [id,x,y,title] of [['rocket',24,21,t('ui.model.rocket')],['mars',55,27,t('ui.look.outside')]]) {
    const b=btn('home-spot',()=>{stage.walk(x,72,()=>{
      if (room.inert) return;
      sfx(id==='mars'?'kettle':'rustle');
      glance.show(inspectObject({...s,room:'bunker'},id),b);
    });},el('i'));
    b.style.left=x+'%'; b.style.top=y+'%'; b.setAttribute('aria-label',title);
    host.append(b);
  }
  host.onclick=e=>{
    if (e.target.closest('button')) return;
    glance.clear();
    const r=host.getBoundingClientRect();
    stage.walk((e.clientX-r.left)*100/r.width,Math.max(68,(e.clientY-r.top)*100/r.height));
  };
  view.back=()=>{
    if (glance.active) return glance.clear();
    if (!view.classList.contains('night')) room.inert ? close() : leave();
  };
  view.dispose=()=>{
    glance.clear();
    assistant.hide();
    for (const timer of timers) clearTimeout(timer);
    voice?.();
    stage.dispose();
  };
  return view;
}
