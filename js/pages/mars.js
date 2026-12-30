import { available, collect, findAt, nextSite, specimenName, specimens, catalogued } from '../fieldwork.js';
import { searchPlate, stone } from './fieldwork.js';
// Out on Mars with a crew member. You pick a spot, the rover drives itself, your companion talks.
// Out of signal range Perfect AI can't reach you: the only voice you have is the person beside you.
import { t } from '../script.js';
import { el, text } from '../ui.js';
import { icon } from '../icons.js';
import { portraitPath, roomVoice } from '../bubble.js';
import { sfx } from '../sfx.js';
import { COMPANIONS, crew, outOfRange, pimRoute } from '../crew.js';
import { W, H, HOME, PLACES, SIGHTS } from '../mars-data.js';
import { arrive, CELL, cellOf, creditPim, guidedPlace, outOfSignal, passSight, revealRadius, survey, surveyed } from '../sim.js';

const SPEED = 340;         // map units a second
const ARRIVE = 170, SIGHT = 210;
const CLOSE = .62;          // how near the view comes while driving. Parked, it pulls back to show all of Mars.
const div = (c,...kids) => el('div',{className:'mr-'+c},...kids);
const heading = (dx,dy) => ((Math.round(Math.atan2(-dy,dx)/(Math.PI/4))%8)+8)%8;

export function mars(initial,save,leave,mix) {
  let stopVoice,stopSearch;
  const destination=()=>guidedPlace(s) ?? nextSite(s);
  let s = initial, x = HOME.x, y = HOME.y, h = 3, target = null, raf, last, said = 0, signal = false, carding = false, zoom = .3, view;
  const root = div('root'), map = div('map'), fog = el('canvas',{className:'mr-fog',width:W/10,height:H/10});
  const rover = el('img',{className:'mr-rover',src:'img/rover/r3.png',alt:t('ui.the.rover')});
  const pins = div('pins'), voice = div('voice'), top = div('top'), card = div('layer'), ink = fog.getContext('2d');
  const mark = div('target');
  const print = id => el('img',{src:'img/prints/'+id+'.webp',alt:''});
  const log = div('log');
  voice.setAttribute('aria-live','polite');
  card.setAttribute('role','dialog');
  card.setAttribute('aria-modal','true');
  card.setAttribute('aria-labelledby','plate-name');
  // A preview of Pim's route is separate from permanently surveyed cells.
  function traceRoute() {
    const guide = destination();
    if (!guide) return;
    ink.save();
    ink.globalCompositeOperation = 'source-over';
    ink.lineWidth = 2;
    ink.strokeStyle = '#ffdf82';
    ink.lineCap = 'round';
    ink.setLineDash([3,6]);
    ink.beginPath();
    ink.moveTo(HOME.x/10,HOME.y/10);
    ink.lineTo(guide.x/10,guide.y/10);
    ink.stroke();
    ink.restore();
  }
  map.style.backgroundImage = 'url("img/world.jpg")';
  map.append(fog,pins,mark,rover);
  const follow = t('ui.follow.pim').replace('{place}',pimRoute.destination)+'  →';
  const route = el('button',{type:'button',className:'mr-guide',hidden:true,onclick:() => {
    const p = destination();
    if (p) goTo(p.x,p.y);
  }},follow);
  root.append(map,top,log,voice,route,card);
  const commit = next => { s = next; save(s); };

  function paintFog() {
    ink.globalCompositeOperation = 'source-over';
    ink.clearRect(0,0,fog.width,fog.height);
    ink.fillStyle = '#251722aa';
    ink.fillRect(0,0,fog.width,fog.height);
    ink.globalCompositeOperation = 'destination-out';
    for (const cell of s.fog ?? []) {
      const cx = (cell%1000)*CELL+CELL/2, cy = Math.floor(cell/1000)*CELL+CELL/2;
      const g = ink.createRadialGradient(cx/10,cy/10,4,cx/10,cy/10,CELL/7);
      g.addColorStop(0,'#000'); g.addColorStop(.55,'#000'); g.addColorStop(1,'#0000');
      ink.fillStyle = g; ink.beginPath(); ink.arc(cx/10,cy/10,CELL/7,0,7); ink.fill();
    }
    traceRoute();
  }
  function drawPins() {
    pins.replaceChildren();
    const guide = destination();
    for (const p of PLACES) {
      const shortcut = guide === p;
      if (guidedPlace(s) && !shortcut && !s.found?.includes(p.id) && !surveyed(s,p.x,p.y)) continue;
      const seen = shortcut || s.found?.includes(p.id) || surveyed(s,p.x,p.y);
      const pin = el('button',{type:'button',className:'mr-pin'+(s.found?.includes(p.id) ? ' found' : seen ? ' seen' : ' rumour'),
        onclick: e => { e.stopPropagation(); goTo(p.x,p.y); }},seen ? print(p.id) : '?',text('span','',(seen ? p.name : p.lead)));
      pin.setAttribute('aria-label',seen ? p.name : p.lead);
      pin.classList.toggle('east',p.x>W*.72);
      pin.classList.toggle('west',p.x<W*.28);
      if (shortcut) pin.classList.add('shortcut');
      if (!available(s,p)) pin.classList.add('searched');
      pin.style.left = p.x+'px'; pin.style.top = p.y+'px';
      pins.append(pin);
    }
    const bay = el('button',{type:'button',className:'mr-pin home',onclick: e => { e.stopPropagation(); goHome(); }},print('station'),text('span','',t('room.name.rover-bay')));
    bay.style.left = HOME.x+'px'; bay.style.top = HOME.y+'px';
    pins.append(bay);
  }
  function hud() {
    const guide = destination();
    route.hidden = !!target || carding || !guide;
    if (!route.hidden) route.textContent=guidedPlace(s) ? follow : t('field.next')+'  ·  '+guide.name+' →';
    log.hidden = !!target || carding;
    log.replaceChildren(text('strong','',t('ui.mars')),text('span','', t('field.book')+'  '+specimens.filter(id=>catalogued(s,id)).length+' / '+specimens.length));
    top.replaceChildren(
      signal ? div('signal',icon('signal',16),t('ui.no.signal.perfect.ai.cant.hear.you')) : div('signal on',icon('signal',16),t('ui.perfect.ai.is.listening')),
      el('button',{type:'button',className:'op-primary',onclick:goHome},icon('door',18),x === HOME.x && y === HOME.y ? t('ui.back.inside') : t('ui.head.home')));
  }
  const say = (line,sight) => {
    const me = s.companion;
    if (!me || !line) { voice.replaceChildren(); return; }
    stopVoice=roomVoice(me,line,'neutral',mix);
    voice.replaceChildren(el('img',{src:portraitPath(me),alt:''}),div('words',el('strong',{},crew[me][0]),text('p','',line)),
      ...(sight ? [el('img',{className:'mr-sighting',alt:sight.name,src:'img/spotted/sight-'+sight.i+'.jpg'})] : []));
  };
  // Driving or stopped to look, the view follows the rover. Parked with nothing to read, it shows the whole of Mars.
  function camera(dt = 1) {
    const vw = root.clientWidth, vh = root.clientHeight;
    // Leave headroom above the northern destination instead of cropping its label.
    const wide = Math.min(vw/W,vh/H)*.88;
    zoom += ((target || carding ? CLOSE : wide)-zoom)*Math.min(1,dt*3);
    const offset = (span,size,pos) => size*zoom < span ? (span-size*zoom)/2 : Math.max(span-size*zoom,Math.min(0,span/2-pos*zoom));
    const tx = offset(vw,W,x), ty = offset(vh,H,y);
    map.style.transform = 'translate('+tx+'px,'+ty+'px) scale('+zoom+')';
    map.style.setProperty('--pin',(vw < 660 ? .64 : .82)/zoom);
    rover.style.left = x+'px'; rover.style.top = y+'px';
  }
  function watchView() {
    const frameView = t => {
      if (!root.isConnected) return;
      const dt = Math.min(.05,(t-(view ?? t))/1000); view = t;
      if (!raf) camera(dt);
      requestAnimationFrame(frameView);
    };
    requestAnimationFrame(frameView);
  }
  function goHome() {
    if (x === HOME.x && y === HOME.y) return finish();
    route.hidden = true; mark.hidden=true;
    stopVoice?.();
    target = {x:HOME.x,y:HOME.y,home:true};
    voice.replaceChildren();
    start();
  }
  function goTo(tx,ty) {
    if (carding || target?.home) return;
    if (voice.querySelector('.mr-sighting')) { stopVoice?.(); voice.replaceChildren(); }
    target = {x:tx,y:ty};
    sfx('take');
    mark.style.left = tx+'px'; mark.style.top = ty+'px'; mark.hidden = false;
    hud(); start();
  }
  function start() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function frame(t) {
    raf = null;
    if (!root.isConnected || !target) return;
    const dt = Math.min(.05,(t-last)/1000); last = t;
    const dx = target.x-x, dy = target.y-y, d = Math.hypot(dx,dy), step = SPEED*dt;
    if (d <= step) { x = target.x; y = target.y; }
    else { x += dx/d*step; y += dy/d*step; }
    const face = heading(dx,dy);
    if (face !== h) { h = face; rover.src = 'img/rover/r'+h+'.png'; }
    camera(dt);
    const cell = cellOf(x,y);
    if (cell !== said) {
      said = cell;
      commit(survey(s,x,y)); paintFog();
      for (const sight of SIGHTS) if (!s.sights?.includes(sight.i) && Math.hypot(sight.x-x,sight.y-y) < SIGHT) { commit(passSight(s,sight.i)); sfx('take'); say(sight.name+'. '+sight.line,sight); }
      drawPins(); hud();
      const out = outOfSignal(x,y);
      if (out !== signal) {
        signal = out;
        root.classList.toggle('no-signal',out);
        if (out) { sfx('radio'); say(outOfRange[s.companion] ?? ''); }
        hud();
      }
    }
    if (x === target.x && y === target.y) return arrived();
    raf = requestAnimationFrame(frame);
  }
  function arrived() {
    const going = target;
    target = null; mark.hidden = true;
    if (going.home) return finish();
    const place = PLACES.find(p => Math.hypot(p.x-x,p.y-y) < ARRIVE);
    if (!place) { if (!voice.querySelector('.mr-sighting')) say(COMPANIONS[s.companion]?.road[said%3] ?? ''); hud(); drawPins(); return; }
    const first = !s.found?.includes(place.id);
    commit(arrive(s,place));
    drawPins(); hud(); sfx(first ? 'sparkle' : 'take');
    carding = true;
    log.hidden = route.hidden = true;
    voice.replaceChildren();
    map.inert = top.inert = true;
    const close = () => {
      stopSearch?.(); stopSearch=null;
      stopVoice?.();
      carding = map.inert = top.inert = false;
      card.replaceChildren(); drawPins(); hud();
      (route.hidden ? top.querySelector('button') : route).focus({preventScroll:true});
    };
    card.onkeydown = e => { if (e.key==='Escape') { e.stopPropagation(); close(); } };
    const guided = guidedPlace(s) === place;
    const id=findAt(place);
    const plate=div('plate',print(place.id));
    const heading=el('h2',{id:'plate-name'},place.name);
    const entry=div('entry',heading);
    const cardBody=div('card',plate,entry);
    card.replaceChildren(cardBody);
    const button=(caption,action,primary=false)=>el('button',{type:'button',className:primary?'op-primary':'op-sub',onclick:action},caption);
    const home=()=>{close();goHome();};
    function comment(line) {
      stopVoice?.();
      if (line) stopVoice=roomVoice(s.companion,line,'happy',mix);
      return div('said',el('img',{src:portraitPath(s.companion,'happy'),alt:''}),el('p',{},line));
    }
    const stamp=text('span','print-stamp',first ? t('ui.first.visit') : t('ui.revisited'));
    if (available(s,place)) {
      const hint=guided ? t('field.pim') : t('field.search');
      entry.append(comment(hint),button(t('field.pass'),close));
      stopSearch=searchPlate(plate,id,place,s.sol,()=>{
        let next=collect(s,place);
        if (next===s) return;
        if (guided) next=creditPim(next);
        commit(next);
        sfx('take');
        const photo=div('plate',print(place.id),div('recovered',stone(id)));
        const name=el('h2',{id:'plate-name'},specimenName(id));
        if (guided) photo.append(text('span','mr-number',pimRoute.signed));
        const caption=guided ? t('field.first') : t('notes.'+id);
        const collected=div('entry',text('small','mr-gain',place.name+'   /   '+t('field.bag')),name,
          comment(caption),button(t('field.home'),home,true),button(t('ui.keep.exploring'),close));
        cardBody.replaceChildren(photo,collected);
        cardBody.scrollTop=0;
        collected.querySelector('button').focus({preventScroll:true});
      });
    } else {
      // A friend can still get credit if another crew member drove here first.
      if (guided) { commit(creditPim(s)); paintFog(); }
      plate.append(stamp);
      entry.append(el('p',{},place.text),text('small','mr-gain',guided ? pimRoute.signed : t('field.spent')),
        button(t('ui.keep.exploring'),close,true),button(t('ui.head.home'),home));
    }
    card.querySelector('button').focus({preventScroll:true});
  }
  function finish() { root.dispose(); leave(s); }
  map.addEventListener('click',e => {
    const r = map.getBoundingClientRect();
    goTo((e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height);
  });
  root.dispose = () => { stopSearch?.(); stopVoice?.(); cancelAnimationFrame(raf); };
  requestAnimationFrame(() => {
    commit(survey(s,x,y)); paintFog(); drawPins(); zoom = Math.min(root.clientWidth/W,root.clientHeight/H)*.88; camera(); watchView(); hud();
    say(guidedPlace(s) ? pimRoute.map : COMPANIONS[s.companion]?.road[0] ?? '');
    mark.hidden = true;
  });
  return root;
}
