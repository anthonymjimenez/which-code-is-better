import { el, text } from '../ui.js';
import { icon } from '../icons.js';
import { sfx } from '../sfx.js';
import { bubble, coin } from '../bubble.js';
import { display, keepsakes, observation, pins, visits } from '../mornings.js';
import { sleep, answerPim, invite, willCome } from '../sim.js';
import { bunkerStage } from '../stage/bunker.js';
import { finds } from '../arrival-data.js';
import { btn, closeKey, div, img, label, primary, solLabel } from '../station-ui.js';

export const sticker = id => img('prints/'+id+'.webp',keepsakes[id][0]);

// The wall stays in view during placement, the morning knock and Pim’s visit.
export function home(s,save,leave,mix) {
  const host = el('div',{className:'sol-room rv-stage'},img('rooms/bunker.jpg','Bunker B-07'));
  const stage = bunkerStage(host,s.who,'free');
  const wall = btn('wall',openWall);
  wall.setAttribute('aria-label','Arrange keepsakes');
  const door = btn('home-exit',leave,icon('door',18),'Codebase',icon('arrow',16));
  const shelf = btn('shelf',openWall,icon('book',18),'Keepsakes');
  const rest = btn('rest',bedtime,icon('moon',18),'Sleep');
  const welcome = btn('welcome',answer,coin('pim','happy'),el('span',{},'Answer Pim'),icon('arrow',16));
  const caption = div('home-id');
  const tray = div('tray');
  const layer = div('layer');
  const room = div('cabin',el('div',{className:'sol-scene'},host),caption,tray);
  const status=el('span',{className:'op-live',role:'status'});
  const view = div('home',room,status,layer);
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
  function setItem(id) {
    commit(id ? display(s,id) : {...s,inHand:undefined});
    if (id) stage.pin();
    sfx('rustle');
    paint();
    shelf.focus({preventScroll:true});
  }
  function paint() {
    caption.replaceChildren(icon('home',16),el('span',{},s.name+' · B-07'),label(solLabel(s)));
    wall.replaceChildren(...s.wall.map(sticker));
    tray.replaceChildren();
    if (s.inHand) {
      const id=s.inHand;
      const preview=sticker(id);
      preview.className='preview';
      wall.append(preview);
      tray.append(sticker(id),div('copy',label('For your wall'),el('strong',{},keepsakes[id][0])),
        primary('Pin it up',()=>setItem(id)),btn('sub',()=>setItem(null),'Tuck away'));
    } else if (!s.wall.length) wall.append(label('B-07'));
    wall.classList.toggle('few',wall.childElementCount<=3);
  }
  function close() {
    if (guest) {
      voice?.(); voice=null; guest=null;
      stage.goodbye(); mix?.focus(false);
      delete view.dataset.look;
    }
    room.inert=false;
    layer.replaceChildren();
    (returnFocus?.isConnected && !returnFocus.hidden ? returnFocus : shelf).focus({preventScroll:true});
  }
  function paper(title,...parts) {
    returnFocus=document.activeElement;
    room.inert=true;
    layer.replaceChildren(div('note',div('paperhead',label('Bunker B-07'),closeKey(close)),el('h2',{},title),...parts));
    layer.querySelector('button').focus({preventScroll:true});
  }
  function openWall() {
    const grid=div('pins');
    const story=el('p',{'aria-live':'polite'},pins(s).length ? 'Tap a keepsake to put it up or tuck it away.' : 'A blank panel. Wick’s saved you something in the kitchen.');
    for (const id of pins(s)) {
      const b=btn('pin-item',()=>{
        commit(display(s,id)); paint();
        b.setAttribute('aria-pressed',String(s.wall.includes(id)));
        story.textContent=keepsakes[id][1]; sfx('rustle');
      },sticker(id),text('span','',keepsakes[id][0]));
      b.setAttribute('aria-label',keepsakes[id][0]);
      b.setAttribute('aria-pressed',String(s.wall.includes(id)));
      grid.append(b);
    }
    paper('My keepsakes',grid,story,primary('Done',close));
  }

  function bedtime() {
    if (view.classList.contains('night')) return;
    paper('Call it a day?',el('p',{},s.inHand ? keepsakes[s.inHand][0]+' will be safe in Keepsakes.' :
      'You can pick up where you left off in the morning.'),
      primary('Sleep until morning',()=>{
        close();
        commit(sleep(s));
        room.inert=true;
        view.classList.add('night');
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
      }),btn('sub',close,'Stay up'));
  }
  function knock() {
    if (!s.pimWaiting || ringing) return;
    if (room.inert || document.hidden) return later(400,knock);
    ringing=true;
    welcome.hidden=false;
    status.textContent='Pim is at the door.';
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
        ? [btn('sub',close,'See you later'),primary('Walk out together',walk)]
        : primary('See you later',close);
      const card=bubble('pim',line,actions,{mix,mood:'happy',context:'B-07 · Morning visit',onClose:close});
      layer.replaceChildren(card);
      voice=card.voice;
      stage.chat(line,voice);
      card.querySelector('.speech-replies button').focus({preventScroll:true});
    });
  }

  welcome.hidden=true;
  host.append(wall,door,shelf,rest,welcome);
  paint();
  if (s.pimWaiting) later(1450,knock);
  for (const [id,x,y,title] of [['rocket',24,21,'Model rocket'],['mars',55,27,'Look outside']]) {
    const b=btn('home-spot',()=>{stage.walk(x,72,()=>{
      if (room.inert) return;
      sfx(id==='mars'?'kettle':'rustle');
      paper(finds[id][0],el('p',{},finds[id][1]),primary('Back to room',close));
    });},el('i'));
    b.style.left=x+'%'; b.style.top=y+'%'; b.setAttribute('aria-label',title);
    host.append(b);
  }
  host.onclick=e=>{
    if (e.target.closest('button')) return;
    const r=host.getBoundingClientRect();
    stage.walk((e.clientX-r.left)*100/r.width,Math.max(68,(e.clientY-r.top)*100/r.height));
  };
  view.back=()=>{
    if (!view.classList.contains('night')) room.inert ? close() : leave();
  };
  view.dispose=()=>{
    for (const timer of timers) clearTimeout(timer);
    voice?.();
    stage.dispose();
  };
  return view;
}
