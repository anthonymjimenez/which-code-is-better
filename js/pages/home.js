import { el, text } from '../ui.js';
import { icon } from '../icons.js';
import { sfx } from '../sfx.js';
import { display, keepsakes, pins } from '../mornings.js';
import { bunkerStage } from '../stage/bunker.js';
import { finds } from '../arrival-data.js';
import { btn, closeKey, div, img, label, primary } from '../station-ui.js';

export const sticker = id => img('keepsakes/'+id+'.svg',keepsakes[id][0]);

// Return to the same bunk. The fold-down panel doubles as a magnetic board.
export function home(s,save,leave) {
  const host = el('div',{className:'sol-room rv-stage'},img('rooms/bunker.jpg','Bunker B-07'));
  const stage = bunkerStage(host,s.who,'free');
  const wall = btn('wall',openWall);
  wall.setAttribute('aria-label','Arrange keepsakes');
  const door = btn('home-exit',leave,icon('door',18),'Codebase',icon('arrow',16));
  const layer = div('layer');
  const view = div('home',el('div',{className:'sol-scene'},host),div('home-id',icon('home',16),s.name+' · B-07'),layer);
  host.append(wall,door);
  const paint = () => wall.replaceChildren(...(s.wall.length ? s.wall.map(sticker) : [label('B-07')]));
  paint();
  function close() {
    host.inert=false; layer.replaceChildren(); wall.focus({preventScroll:true});
  }
  function paper(title,...parts) {
    host.inert=true;
    layer.replaceChildren(div('note',div('paperhead',label('Bunker B-07'),closeKey(close)),el('h2',{},title),...parts));
    layer.querySelector('button').focus({preventScroll:true});
  }
  function openWall() {
    const grid=div('pins');
    const story=el('p',{'aria-live':'polite'},pins(s).length ? 'Tap a keepsake to put it up or tuck it away.' : 'A blank panel. Wick’s saved you something in the kitchen.');
    for (const id of pins(s)) {
      const b=btn('pin-item',()=>{
        s=display(s,id); save(s); paint();
        b.setAttribute('aria-pressed',String(s.wall.includes(id)));
        story.textContent=keepsakes[id][1]; sfx('rustle');
      },sticker(id),text('span','',keepsakes[id][0]));
      b.setAttribute('aria-label',keepsakes[id][0]);
      b.setAttribute('aria-pressed',String(s.wall.includes(id)));
      grid.append(b);
    }
    paper('My keepsakes',grid,story,primary('Done',close));
  }
  const shelf=btn('shelf',openWall,icon('book',18),'Keepsakes');
  host.append(shelf);
  for (const [id,x,y,title] of [['rocket',24,21,'Model rocket'],['mars',55,27,'Look outside']]) {
    const b=btn('home-spot',()=>{stage.walk(x,72,()=>{
      if (host.inert) return;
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
  view.back=()=>host.inert ? close() : leave();
  view.dispose=()=>stage.dispose();
  return view;
}
