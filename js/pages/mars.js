// Out on Mars with a crew member. You pick a spot, the rover drives itself, your companion talks.
// Out of signal range Perfect AI can't reach you: the only voice you have is the person beside you.
import { el, text } from '../ui.js';
import { icon } from '../icons.js';
import { sfx } from '../sfx.js';
import { COMPANIONS, crew, outOfRange, pimRoute } from '../crew.js';
import { W, H, HOME, PLACES, SIGHTS } from '../mars-data.js';
import { arrive, CELL, cellOf, creditPim, guidedPlace, outOfSignal, passSight, revealRadius, survey, surveyed } from '../sim.js';

const SPEED = 340;         // map units a second
const ARRIVE = 170, SIGHT = 210;
const CLOSE = .62;          // how near the view comes while driving. Parked, it pulls back to show all of Mars.
const div = (c,...kids) => el('div',{className:'mr-'+c},...kids);
const heading = (dx,dy) => ((Math.round(Math.atan2(-dy,dx)/(Math.PI/4))%8)+8)%8;

export function mars(initial,save,leave) {
  let s = initial, x = HOME.x, y = HOME.y, h = 3, target = null, raf, last, said = 0, signal = false, carding = false, zoom = .3, view;
  const root = div('root'), map = div('map'), fog = el('canvas',{className:'mr-fog',width:W/10,height:H/10});
  const rover = el('img',{className:'mr-rover',src:'img/rover/r3.png',alt:'The rover'});
  const pins = div('pins'), voice = div('voice'), top = div('top'), card = div('layer'), ink = fog.getContext('2d');
  const mark = div('target');
  // A preview of Pim's route is separate from permanently surveyed cells.
  function traceRoute() {
    const guide = guidedPlace(s);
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
  const follow = 'Follow Pim to '+pimRoute.destination+'  →';
  const route = el('button',{type:'button',className:'mr-guide',hidden:true,onclick:() => {
    const p = guidedPlace(s);
    if (p) goTo(p.x,p.y);
  }},follow);
  root.append(map,top,voice,route,card);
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
    const guide = guidedPlace(s);
    for (const p of PLACES) {
      const shortcut = guide === p;
      if (guide && !shortcut && !s.found?.includes(p.id) && !surveyed(s,p.x,p.y)) continue;
      const seen = shortcut || s.found?.includes(p.id) || surveyed(s,p.x,p.y);
      const pin = el('button',{type:'button',className:'mr-pin'+(s.found?.includes(p.id) ? ' found' : seen ? ' seen' : ' rumour'),
        onclick: e => { e.stopPropagation(); goTo(p.x,p.y); }},seen ? icon('pin',15) : '?',text('span','',(seen ? p.name : p.lead)));
      if (shortcut) pin.classList.add('shortcut');
      pin.style.left = p.x+'px'; pin.style.top = p.y+'px';
      pins.append(pin);
    }
    const bay = el('button',{type:'button',className:'mr-pin home',onclick: e => { e.stopPropagation(); goHome(); }},icon('door',15),text('span','','Rover bay'));
    bay.style.left = HOME.x+'px'; bay.style.top = HOME.y+'px';
    pins.append(bay);
  }
  function hud() {
    const guide = guidedPlace(s);
    route.hidden = !!target || carding || !guide;
    if (!route.hidden) route.textContent = Math.hypot(guide.x-x,guide.y-y) < ARRIVE ? 'Review repair log' : follow;
    top.replaceChildren(
      signal ? div('signal',icon('signal',16),'No signal. Perfect AI can’t hear you.') : div('signal on',icon('signal',16),'Perfect AI is listening'),
      el('button',{type:'button',className:'op-primary',onclick:goHome},icon('door',18),x === HOME.x && y === HOME.y ? 'Back inside' : 'Head home'));
  }
  const say = line => {
    const me = s.companion;
    if (!me) { voice.replaceChildren(); return; }
    voice.replaceChildren(el('img',{src:'img/crew-'+me+'.jpg',alt:''}),div('words',el('strong',{},crew[me][0]),text('p','',line)));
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
    map.style.setProperty('--pin',Math.min(7,.70/zoom));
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
    route.hidden = true;
    target = {x:HOME.x,y:HOME.y,home:true};
    voice.replaceChildren();
    start();
  }
  function goTo(tx,ty) {
    if (carding || target?.home) return;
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
      for (const sight of SIGHTS) if (!s.sights?.includes(sight.i) && Math.hypot(sight.x-x,sight.y-y) < SIGHT) { commit(passSight(s,sight.i)); sfx('take'); say(sight.name+'. '+sight.line); }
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
    if (!place) { say(COMPANIONS[s.companion]?.road[said%3] ?? ''); hud(); drawPins(); return; }
    const first = !s.found?.includes(place.id);
    commit(arrive(s,place));
    drawPins(); hud(); sfx(first ? 'sparkle' : 'take');
    carding = true;
    route.hidden = true;
    const close = () => { carding = false; card.replaceChildren(); drawPins(); hud(); };
    if (guidedPlace(s) === place) {
      card.replaceChildren(div('card',
        el('img',{src:'img/spotted/world-'+place.id+'.jpg',alt:place.name}),
        el('h2',{},place.name),text('small','mr-gain',pimRoute.log),
        div('said',el('img',{src:'img/crew-pim.jpg',alt:'Pim'}),text('p','',pimRoute.response)),
        el('button',{type:'button',className:'op-primary',onclick:() => {
          commit(creditPim(s)); paintFog(); close(); goHome();
        }},pimRoute.action),
        el('button',{type:'button',className:'op-sub',onclick:close},'Keep exploring')));
      card.querySelector('button').focus({preventScroll:true});
      return;
    }
    const road = COMPANIONS[s.companion]?.road;
    card.replaceChildren(div('card',el('img',{src:'img/spotted/world-'+place.id+'.jpg',alt:''}),el('h2',{},place.name),
      place.id === pimRoute.place && s.memories.includes('trip:pim') && text('small','mr-gain',pimRoute.signed),
      text('p','',place.text),
      road && div('said',el('img',{src:'img/crew-'+s.companion+'.jpg',alt:''}),text('p','',road[place.id%road.length])),
      el('button',{type:'button',className:'op-primary',onclick:close},'Keep going',icon('arrow',18))));
    card.querySelector('button').focus({preventScroll:true});
  }
  function finish() { cancelAnimationFrame(raf); leave(s); }
  map.addEventListener('click',e => {
    const r = map.getBoundingClientRect();
    goTo((e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height);
  });
  root.dispose = () => cancelAnimationFrame(raf);
  requestAnimationFrame(() => {
    commit(survey(s,x,y)); paintFog(); drawPins(); zoom = Math.min(root.clientWidth/W,root.clientHeight/H)*.88; camera(); watchView(); hud();
    say(guidedPlace(s) ? pimRoute.map : COMPANIONS[s.companion]?.road[0] ?? '');
    mark.hidden = true;
  });
  return root;
}
