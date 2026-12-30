import { t } from '../script.js';
import { arrange, catalogued, count, specimens, specimenName } from '../fieldwork.js';
import { btn, div, img, label, primary } from '../station-ui.js';
import { el, text } from '../ui.js';
import { sfx } from '../sfx.js';

export const stone=id=>img('finds/'+id+'.svg',specimenName(id));

// A companion can point at the reflection. The player moves the light, even
// on a single tap. Lifting a finger leaves it where it was aimed.
export function searchPlate(plate,id,place,sol,found) {
  const seed=(place.id*13+sol*29)%64;
  const x=seed<39 ? 14+seed : 75+(seed-39)/2, y=60+(place.id+sol*7)%21;
  const spot=btn('glint',()=>aim(x,y),stone(id),el('i'));
  spot.setAttribute('aria-label',t('field.shine'));
  spot.style.left=x+'%';
  spot.style.top=y+'%';
  const beam=div('lantern',div('grip',el('i'),el('b'),el('span')));
  plate.classList.add('searching');
  plate.append(beam,spot);
  let timer,done=false,px=48,py=34;
  function reset() {
    clearTimeout(timer);
    timer=null;
    spot.classList.remove('lit');
  }
  function aim(a,b) {
    if (done) return;
    px=Math.min(100,Math.max(0,a));
    py=Math.min(100,Math.max(0,b));
    beam.style.setProperty('--x',px+'%');
    beam.style.setProperty('--y',py+'%');
    beam.style.setProperty('--turn',Math.atan2(px-66,(106-py)*.66)+'rad');
    if (Math.hypot(px-x,(py-y)*.66)>9) return reset();
    if (timer) return;
    spot.classList.add('lit');
    timer=setTimeout(()=>{
      if (!plate.isConnected || document.hidden) return reset();
      done=true;
      found();
    },1050);
  }
  function track(event) {
    const r=plate.getBoundingClientRect();
    aim((event.clientX-r.left)*100/r.width,(event.clientY-r.top)*100/r.height);
  }
  plate.onpointerdown=e=>{
    if (!e.isPrimary) return;
    plate.setPointerCapture(e.pointerId);
    spot.focus({preventScroll:true});
    track(e);
  };
  plate.onpointermove=e=>{if (plate.hasPointerCapture(e.pointerId)) track(e);};
  spot.onkeydown=e=>{
    const step={ArrowLeft:[-4,0],ArrowRight:[4,0],ArrowUp:[0,-6],ArrowDown:[0,6]}[e.key];
    if (!step) return;
    e.preventDefault();
    aim(px+step[0],py+step[1]);
  };
  aim(px,py);
  return reset;
}

// One journal shared by the window shelf and the communal case in the bay.
export function fieldBook(s,save,close) {
  const gallery=div('samples'), detail=div('specimen');
  const book=div('journal',gallery,detail);
  function select(id) {
    const have=count(s,id), known=catalogued(s,id), shown=s.field.case.includes(id);
    const move=action=>{
      const next=arrange(s,id,action);
      if (next===s) return;
      sfx(action==='gift'?'paperHouse':'cup');
      save(next,action);
      close(action);
    };
    for (const b of gallery.children) b.setAttribute('aria-pressed',String(b.dataset.id===id));
    detail.replaceChildren(known ? stone(id) : div('unknown','?'),
      el('h3',{},known ? specimenName(id) : t('field.unknown')),
      text('p','',known ? t('notes.'+id) : t('field.hint.'+id)),
      label([t('field.bag')+' × '+have,shown && t('field.onShow'),
        id==='glass' && s.memories.includes('windows') && t('field.fitted')].filter(Boolean).join(' · ')));
    if (!have) return;
    detail.append(primary(s.field.stand===id ? t('field.store') : t('field.display'),()=>move('stand')));
    if (s.sol>=2 && id==='glass' && !s.memories.includes('windows'))
      detail.append(btn('sub',()=>move('gift'),t('field.gift')));
    if (s.sol>=2 && !shown) detail.append(btn('sub',()=>move('case'),t('field.donate')));
  }
  for (const id of specimens) {
    const known=catalogued(s,id);
    const b=btn('sample',()=>select(id),known ? stone(id) : '?');
    b.dataset.id=id;
    b.setAttribute('aria-label',known ? specimenName(id) : t('field.hint.'+id));
    if (s.field.case.includes(id)) b.append(el('i',{},'✓'));
    gallery.append(b);
  }
  const first=specimens.find(id=>count(s,id)) ?? specimens.find(id=>catalogued(s,id));
  select(s.field.latest ?? first ?? specimens[0]);
  return book;
}
