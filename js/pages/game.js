// The game screen. You walk the station, hear people out, settle what's open, and go out with someone who trusts you.
import { bubble } from '../bubble.js';
import { el, text } from '../ui.js';
import { icon } from '../icons.js';
import { sfx } from '../sfx.js';
import { ROOM_SPOTS } from '../room-spots.js';
import { neighbour, DOORS } from '../codebase-data.js';
import { objects } from '../rooms-data.js';
import { crewStage } from '../stage/crew-stage.js';
import { mars } from './mars.js';
import { now } from '../clock.js';
import { HELLO, okafor as okaforScript } from '../arrival-data.js';
import { conflictScene } from './scene.js';
import { COMPANIONS, crew, pimRoute } from '../crew.js';
import { active, aftermath, sceneFor, trace, upcoming } from '../conflicts.js';
import { greetingFor, leads, savedSeatLine } from '../shift-lines.js';
import { orb } from '../perfect-ai.js';
import { person, remembers } from '../trust.js';
import { allowed, canCompanion, pimOffer, dismiss, invite, lockedWhy, metOkafor, roster, rooms, travel, willCome } from '../sim.js';
import { btn, closeKey, div, face, img, label, phoneScreen, primary, stationMap } from '../station-ui.js';

const directions = [['ArrowLeft',-1,0,'left'],['ArrowRight',1,0,'right'],['ArrowUp',0,-1,'up'],['ArrowDown',0,1,'down']];

export function game(initial,saveGame,mix,startOver) {
  let s = initial, stage, mode, lastFocus, activeRoom, nodes, host, staff, staged, talkTimer, seen = '', scene;
  const root = el('section',{className:'sol op',tabIndex:-1,'aria-label':'Ares Station'});
  const world = div('world'), layer = div('layer');
  root.append(world,layer);
  const save = () => saveGame(s);
  const t = () => now();
  const api = {go,close,startOver};
  const spoken = new Set();
  const current = () => active(s,t());
  const local = () => trace(s,s.room,t());
  const viewKey = () => [s.room,current()?.id,local()?.stamp,local()?.later,s.companion,s.sat,aftermath(s,t())?.id].join('|');

  // ---------------------------------------------------------------- panels
  function show(kind,panel) {
    clearQuiet();
    if (!mode) lastFocus = document.activeElement;
    if (mode === 'phone' && kind !== 'phone') stage?.phone(false);
    if (mode === 'talk') stage?.speak(null);
    mix?.focus(kind === 'talk' || kind === 'phone');
    mode = kind; root.dataset.panel = kind; world.inert = true;
    scene?.pause(true);
    layer.replaceChildren(panel);
    layer.setAttribute('role','dialog');
    layer.setAttribute('aria-label',({talk:'Conversation',note:'Note',map:'Station map',phone:'Perfect AI'})[kind]);
    (panel.querySelector('.speech-replies button,.op-primary') || panel.querySelector('button'))?.focus({preventScroll:true});
  }
  function close() {
    if (mode === 'phone') stage?.phone(false);
    if (mode === 'talk') stage?.speak(null);
    mix?.focus(false);
    mode = ''; delete root.dataset.panel;
    layer.removeAttribute('role'); layer.removeAttribute('aria-label'); layer.replaceChildren();
    world.inert = false;
    scene?.pause(false);
    refresh();
    (lastFocus?.isConnected && world.contains(lastFocus) ? lastFocus : root).focus({preventScroll:true});
    ambient();
  }
  layer.onclick = e => { if (e.target === layer) close(); };
  function say(who,line,actions = primary('Back to room',close),mood) {
    const anchor = nodes.get(who), remote = !anchor;
    const card = bubble(who,line,actions,{anchor,remote,onClose:close,mood: mood ?? person(s,who).mood});
    const x = anchor ? parseFloat(anchor.style.left) : 50;
    root.style.setProperty('--lean',Math.min(10,Math.max(-10,(50-x)*.33))+'%');
    show('talk',card);
    if (remote) { card.querySelector('.speech-name').prepend(face(who)); sfx('radio'); }
    else stage?.speak(who,line,mood ?? person(s,who).mood);
  }
  const note = (title,...body) => show('note',div('note',div('paperhead',label(title),closeKey(close)),...body));
  function targets() {
    const next = upcoming(s);
    return next && allowed(s,next.room) ? [next.room] : [];
  }
  function showMap() { sfx('open'); show('map',stationMap(s,targets(),go,close)); }
  function phone(tab = 'ai') { sfx('beep'); show('phone',phoneScreen(s,api,tab)); stage?.phone(true); }

  function go(room) {
    if (scene?.finishing()) return;
    if (room === s.room) { s = travel(s,room); save(); close(); return; }
    if (!allowed(s,room)) return note(rooms[room],icon('lock',30),el('h2',{},'Not yet'),el('p',{},lockedWhy(s)),primary('Show on map',showMap));
    if (mode) close();
    s = travel(s,room); save();
    // Let the new room cue signal the move. The kitchen already has a cup hit.
    if (room === 'kitchen' && s.step === 'kitchen') sfx('queue');
    else if (!['office','meeting','kitchen','lounge'].includes(room)) sfx('arrive');
    draw(true);
  }

  // ---------------------------------------------------------------- people
  function okaforTalk() {
    const {first,replies,kitchen,kitchenReply} = okaforScript;
    say('okafor',first(s.name),replies.map(([words,memory],i) => (i ? primaryLike : primary)(words,() => {
      s = metOkafor(s,memory); save();
      say('okafor',kitchen,primary(kitchenReply,() => go('kitchen')),'worried');
    })),'surprised');
  }
  const primaryLike = (words,act) => btn('sub',act,words);
  function pimTalk() {
    const atBreakfast = upcoming(s)?.id === 'locker';
    const actions = [];
    if (atBreakfast) actions.push(primary('Show me the locker',() => go('quarters')));
    if (pimOffer(s)) actions.push(btn('sub',() => {
      s = invite(s,'pim'); save(); go('rover-bay'); board();
    },pimRoute.invitation));
    actions.push(btn('sub',close,'Stay here'));
    const line = atBreakfast ? 'That slice was mine. My locker orders it. Want to see? I can show you the rover I fixed, too.' : pimRoute.pitch;
    say('pim',line,actions,'thinking');
  }
  function savedSeat() {
    if (s.room !== 'kitchen') go('kitchen');
    stage?.stop();
    say('wick',savedSeatLine(s),primary('Sit with Wick',() => {
      stage?.takeSeat(); s = {...s,sat:true,atTable:true}; save(); close();
    }),'happy');
  }
  function smallTalk(who) {
    const witness = aftermath(s,t());
    if (witness?.who === who && s.room === witness.room) return witness.words;
    return greetingFor(s,who);
  }
  function crewTalk(who) {
    if (who === 'wick' && !upcoming(s) && !s.sat) return savedSeat();
    if (who === 'pim' && pimOffer(s) && !s.companion && upcoming(s)?.id === 'locker') return pimTalk();
    const greeting = smallTalk(who);
    if (s.companion === who) return say(who,who === 'pim' && remembers(s,'trip:pim') ? pimRoute.home : COMPANIONS[who].idle,[primary('Let’s keep going',close),btn('sub',() => {
      s = dismiss(s); save(); close();
    },'You can head back')]);
    if (s.step !== 'open' || !canCompanion(who)) return say(who,greeting);
    if (!willCome(s,who)) return say(who,person(s,who).wary ? COMPANIONS[who].refuse : greeting);
    if (who === 'pim' && pimOffer(s) && greeting === HELLO.pim) return pimTalk();
    say(who,greeting,[btn('sub',() => {
      s = invite(s,who); save();
      say(who,COMPANIONS[who].join,primary('Come on, then',close),'happy');
    },'Take a walk with me?'),primary('See you around',close)]);
  }

  // ---------------------------------------------------------------- the rover
  function board() {
    if (!s.companion || roster(s,t())[s.companion][0] !== s.room) return note('Rover bay',el('h2',{},'Nobody drives alone'),el('p',{},'Station rule, and a good one. Ask someone who trusts you to come out with you.'),primary('See who’d come',() => phone()));
    close();
    stage?.dispose(); stage = null; activeRoom = null; clearQuiet();
    world.replaceChildren();
    mix?.room('station');
    const view = mars(s,next => { s = next; save(); },next => {
      s = next.visitedWithPim && next.companion === 'pim' && upcoming(next)?.id === 'locker' ? dismiss(next) : next;
      save(); view.remove(); root.classList.remove('on-mars'); draw(true);
    });
    root.classList.add('on-mars');
    root.append(view);
    sfx('arrive');
  }

  // ---------------------------------------------------------------- rooms
  function interact(key) {
    if (mode || scene?.finishing()) return;
    if (s.step === 'okafor' && key === 'okafor') return okaforTalk();
    const conflict = current();
    if (scene && conflict?.parties.includes(key)) return scene.hear(key);
    if (scene && conflict?.prop === key) return scene.replay();
    const mark = local();
    if (mark?.prop === key) {
      stage?.motion(key); sfx('take');
      return note(rooms[s.room],el('h2',{},mark.stamp),el('p',{},mark.detail),primary('Back to room',close));
    }
    if (nodes.has(key)) return crewTalk(key);
    if (key === 'cab') return board();
    if (s.room === 'office' && key === 'board') return showMap();
    stage?.motion(key);
    sfx('take');
    note(rooms[s.room],el('h2',{},objects[s.room][key][0]),el('p',{},objects[s.room][key][1]),primary('Back to room',close));
  }
  function approach(b,key) {
    clearQuiet();
    const [x,y] = b._at || [parseFloat(b.style.left),parseFloat(b.style.top)];
    if (scene || key === aftermath(s,t())?.who || key === s.companion || (key === 'wick' && !upcoming(s) && !s.sat)) return interact(key);
    stage?.walk(x+(x > 50 ? -12 : 12),Math.max(74,y+4),() => interact(key));
  }
  function focusGoal() {
    const next = upcoming(s);
    if (s.step === 'okafor') { const b = nodes.get('okafor'); return b && approach(b,'okafor'); }
    if (next) return go(next.room);
    if (!s.sat) return savedSeat();
  }
  function goalCopy() {
    if (s.step === 'okafor') return ['Codebase','Meet Okafor'];
    if (s.step === 'kitchen') return ['Okafor','Go to the Kitchen'];
    const c = upcoming(s);
    if (!c) return s.sat ? null : ['Perfect AI · Kitchen','Wick’s still saving you that seat.'];
    const there = 'Perfect AI · '+rooms[c.room];
    if (current()) return [there,sceneFor(s,c).lead];
    return [there,leads[c.id]?.[aftermath(s,t())?.id] ?? sceneFor(s,c).lead];
  }
  function clearQuiet() {
    clearTimeout(talkTimer);
    host?.querySelectorAll('.op-murmur').forEach(n => n.remove());
    stage?.listen();
  }
  // Okafor greets you when you walk in.
  function ambient() {
    clearQuiet();
    if (mode || scene) return;
    const witness = aftermath(s,t());
    if (witness && witness.room === s.room && nodes.has(witness.who) && !spoken.has(witness.id)) {
      const {who,words:line} = witness;
      talkTimer = setTimeout(() => {
        const b = nodes.get(who);
        if (!b?.isConnected || mode || scene) return;
        const aside = div('murmur',line);
        spoken.add(witness.id); b.append(aside); stage?.listen(who,line);
        const bounds = aside.getBoundingClientRect();
        const offset = Math.max(10-bounds.left,Math.min(0,innerWidth-10-bounds.right));
        aside.style.setProperty('--nudge',offset+'px');
        talkTimer = setTimeout(() => aside.remove(),4100);
      },600);
    }
    if (s.step === 'okafor' && s.room === 'office' && !s.greeted) {
      talkTimer = setTimeout(() => { if (!mode && root.isConnected) { s = {...s,greeted:true}; save(); okaforTalk(); } },1850);
    }
  }
  function refresh() { staff = roster(s,t()); draw(false); }
  function draw(enter) {
    const slug = s.room, c = current(), here = c?.room === slug ? c : null;
    const place = (key,node) => { const [x,y] = ROOM_SPOTS[slug][key]; node.style.left = x+'%'; node.style.top = y+'%'; host.append(node); };
    seen = viewKey();
    mix?.room(slug);
    if (enter || !staff) staff = roster(s,t());
    const inRoom = Object.keys(staff).filter(w => staff[w][0] === slug);
    if (enter || activeRoom !== slug || staged !== here?.id || inRoom.join() !== [...nodes.keys()].join()) {
      const position = !enter && stage?.position();
      clearQuiet(); stage?.dispose();
      staged = here?.id;
      activeRoom = slug;
      host = div('room',img('rooms/'+slug+'.jpg',rooms[slug]));
      host.classList.add('rv-stage');
      host.onclick = e => {
        if (e.target.closest('button') || mode) return;
        clearQuiet();
        const r = host.getBoundingClientRect();
        stage?.walk((e.clientX-r.left)/r.width*100,(e.clientY-r.top)/r.height*100,ambient);
      };
      nodes = new Map();
      for (const who of inRoom) {
        const b = btn('actor',() => approach(b,who),img('crew/'+who+'-idle.png'),text('span','op-tag',crew[who][0]));
        b.setAttribute('aria-label','Talk to '+crew[who][0]);
        b.dataset.person = who;
        b.onpointerdown = e => b.setPointerCapture?.(e.pointerId);
        host.append(b); nodes.set(who,b);
      }
      world.style.setProperty('--place','url("img/rooms/'+slug+'.jpg")');
      const backdrop = div('scene',host);
      if (!enter) backdrop.classList.add('same-room');
      world.replaceChildren(backdrop);
      stage = crewStage(host,s,nodes,position,{conflict:here});
      const screen = (key,content) => {
        if (!ROOM_SPOTS[slug][key]) return;
        const [,,w,h] = ROOM_SPOTS[slug][key], node = div('screen',content);
        node.setAttribute('aria-hidden','true'); node.classList.add('schedule');
        node.style.width = (w-.55)+'%'; node.style.height = (h-.85)+'%';
        place(key,node);
      };
      if (slug === 'office') screen('board',here ? 'DEAR EARTH' : local() ? '' : 'ARES');
      if (slug === 'meeting') screen('board',here ? 'WELCOME' : local() ? '' : 'RESERVED');
      for (const [key,[name]] of Object.entries(objects[slug])) {
        if (!ROOM_SPOTS[slug][key]) continue;
        const b = btn('object',() => approach(b,key),el('i'),text('span','op-tag',name));
        b.setAttribute('aria-label',here?.prop === key ? 'Replay argument' : local()?.prop === key ? 'Inspect '+local().stamp : name); b.dataset.object = key;
        place(key,b);
      }
      for (const [key,href] of Object.entries(DOORS[slug] || {})) {
        const dest = href.slice(2), b = btn('door',() => go(dest),icon(allowed(s,dest) ? 'door' : 'lock',16),text('span','op-tag',rooms[dest]));
        b.setAttribute('aria-label',rooms[dest]); place(key,b);
      }
    }
    host.querySelector('.op-trace')?.remove();
    const mark = local();
    if (mark) {
      const b = btn('trace',() => interact(mark.prop),mark.stamp);
      if (here?.id === 'locker') b.classList.add('on-locker');
      b.classList.toggle('developed',!!mark.later);
      place(mark.prop,b);
    }
    stage?.update(s);
    drawHud();
    if (!mode) ambient();
  }
  function syncScene() {
    const c = current(), here = c?.room === s.room;
    root.classList.toggle('in-scene',!!here);
    if (here && !scene) {
      scene = conflictScene(sceneFor(s,c),{
        root,mix,nodes: () => nodes,stage: () => stage,getState: () => s,now: t,
        setState(next) { s = next; save(); },
        ended() {
          scene?.dispose(); scene = null; refresh();
        },
      });
    } else if (!here && scene && !scene.finishing()) { scene.dispose(); scene = null; }
  }
  function drawHud() {
    if (scene?.finishing()) return;
    world.querySelector('.op-hud')?.remove();
    syncScene();
    const slug = s.room, goal = !scene && goalCopy(), hud = div('hud',
      btn('where',showMap,icon('compass',21),rooms[slug],el('kbd',{},'M')),
      btn('device',() => phone(),orb(),'Perfect AI',el('kbd',{},'P')),
      goal && btn('goal',focusGoal,s.step === 'open' ? orb() : null,div('copy',label(goal[0]),el('strong',{},goal[1])),icon('arrow',20)));
    for (const [,dx,dy,dir] of directions) {
      const dest = neighbour(slug,[dx,dy],() => true);
      if (!dest) continue;
      const b = btn('edge',() => go(dest),icon(allowed(s,dest) ? 'arrow' : 'lock',16),text('span','op-tag',rooms[dest]));
      b.dataset.dir = dir; b.classList.toggle('locked-edge',!allowed(s,dest));
      b.setAttribute('aria-label','Walk to '+rooms[dest]); hud.append(b);
    }
    world.append(hud);
  }
  function keys(e) {
    if (scene?.finishing() || !root.isConnected || root.classList.contains('on-mars') || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const k = e.key.toLowerCase(), edge = directions.find(([key]) => e.key === key);
    if (edge || ['p','m','e'].includes(k)) mix?.start(false);
    if (!mode && scene?.key(e)) { e.preventDefault(); e.stopPropagation(); return; }
    if (k === 'escape' && mode) close();
    else if (k === 'p' && (!mode || mode === 'phone')) mode ? close() : phone();
    else if (k === 'm' && (!mode || mode === 'map' || mode === 'phone')) mode === 'map' ? close() : showMap();
    else if (!scene && !mode && k === 'e') focusGoal();
    else if (!mode && edge) world.querySelector('[data-dir="'+edge[3]+'"]')?.click();
    else return;
    e.preventDefault(); e.stopPropagation();
  }
  addEventListener('keydown',keys,true);
  if (mix) { root.addEventListener('click',() => mix.start(false)); root.addEventListener('keydown',() => mix.start(false)); }

  // No simulated backlog. The clock only changes who is present and what they have left behind.
  const tick = setInterval(() => {
    if (!root.isConnected || s.step !== 'open' || document.hidden || mode || scene || root.classList.contains('on-mars')) return;
    const currentStaff = roster(s,t());
    if (viewKey() !== seen || Object.keys(currentStaff).some(who => currentStaff[who][0] !== staff[who]?.[0])) refresh();
  },1000);
  root.dispose = () => { clearInterval(tick); mix?.stop(); clearQuiet(); removeEventListener('keydown',keys,true); scene?.dispose(); stage?.dispose(); };
  draw(true);
  return root;
}
