// A morning at Ares. Room conversations run around the player, never ahead of them.
import { conversationFrame } from '../stage/contact.js';
import { bubble, roomVoice, coin } from '../bubble.js';
import { home, sticker } from './home.js';
import { conversation, discover, findsByRoom, keepsakes, visited, objectTone, roomTone } from '../mornings.js';
import { el, text } from '../ui.js';
import { icon } from '../icons.js';
import { sfx } from '../sfx.js';
import { ROOM_SPOTS } from '../room-spots.js';
import { neighbour, DOORS } from '../codebase-data.js';
import { objects } from '../rooms-data.js';
import { crewStage } from '../stage/crew-stage.js';
import { mars } from './mars.js';
import { now } from '../clock.js';
import { conflictScene } from './scene.js';
import { COMPANIONS, crew, pimRoute } from '../crew.js';
import { active, aftermath, sceneFor, trace, upcoming } from '../conflicts.js';
import { greetingFor } from '../shift-lines.js';
import { orb } from '../perfect-ai.js';
import { person, remember, remembers } from '../trust.js';
import { allowed, canCompanion, dismiss, invite, lockedWhy, roster, rooms, travel, willCome } from '../sim.js';
import { btn, closeKey, div, face, img, label, phoneScreen, primary, stationMap } from '../station-ui.js';

const directions = [['ArrowLeft',-1,0,'left'],['ArrowRight',1,0,'right'],['ArrowUp',0,-1,'up'],['ArrowDown',0,1,'down']];

export function game(initial,saveGame,mix,startOver) {
  let s = {...initial,listening:false}, stage, mode, lastFocus, activeRoom, nodes, host, staff, staged, talkTimer, seen = '', scene;
  const root = el('section',{className:'sol op',tabIndex:-1,'aria-label':'The Last Crew on Mars'});
  const world = div('world'), layer = div('layer');
  root.append(world,layer);
  const save = () => saveGame(s);
  const t = () => now();
  const api = {go,close,startOver,log:[]};
  const spoken = new Set();
  let holdingCard=false;
  let residence, listening=false, stopVoice, saying=false, walking=false, nextSound=0, audioIndex=0;
  const record = id => { s=remember(s,id); save(); };
  const current = () => listening ? active(s,t()) : null;
  const local = () => trace(s,s.room,t());
  const viewKey = () => [s.room,current()?.id,local()?.stamp,local()?.later,s.companion,s.sat,aftermath(s,t())?.id].join('|');

  // ---------------------------------------------------------------- panels
  function show(kind,panel) {
    clearQuiet(); walking=false; stage?.stop();
    if (!mode) lastFocus = document.activeElement;
    if (mode === 'phone' && kind !== 'phone') stage?.phone(false);
    if (mode === 'talk') { layer.querySelector('.speech')?.voice?.(); stage?.speak(null); }
    mix?.focus(kind === 'talk' || kind === 'phone');
    mode = kind; root.dataset.panel = kind; world.inert = true;
    scene?.pause(true);
    layer.replaceChildren(panel);
    layer.setAttribute('role','dialog');
    layer.setAttribute('aria-label',({talk:'Conversation',note:'Note',map:'Station map',phone:'Perfect AI'})[kind]);
    (panel.querySelector('.speech-replies[inert]') ? panel : panel.querySelector('.speech-replies button,.op-primary') || panel.querySelector('button'))?.focus({preventScroll:true});
  }
  function close() {
    if (mode === 'phone') stage?.phone(false);
    if (mode === 'talk') { layer.querySelector('.speech')?.voice?.(); stage?.speak(null); }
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
    const card = bubble(who,line,actions,{mix,anchor,remote,onClose:close,context:remote ? rooms[roster(s,t())[who][0]] : rooms[s.room]+' · To you',mood: mood ?? person(s,who).mood});
    const x = anchor ? parseFloat(anchor.style.left) : 50;
    root.style.setProperty('--lean',Math.min(10,Math.max(-10,(50-x)*.33))+'%');
    const frame=conversationFrame(stage?.position()?.[0] ?? 50,Number.isFinite(x) ? x : 50);
    root.style.setProperty('--speaker',frame.origin+'%');
    root.style.setProperty('--conversation-zoom',frame.scale);
    show('talk',card);
    if (remote) sfx('radio');
    else stage?.speak(who,line,mood ?? person(s,who).mood,card.voice);
  }
  const note = (title,...body) => show('note',div('note',div('paperhead',label(title),closeKey(close)),...body));
  function targets() {
    return !s.sat && s.room!=='kitchen' ? ['kitchen'] : [];
  }
  function showMap() { sfx('open'); show('map',stationMap(s,targets(),go,close)); }
  function phone(tab = 'ai') { sfx('beep'); show('phone',phoneScreen(s,api,tab)); stage?.phone(true); }

  function go(room) {
    if (scene?.finishing()) return;
    if (room !== s.room) { listening=false; walking=false; }
    if (room === s.room) { s = travel(s,room); save(); close(); return; }
    if (!allowed(s,room)) return note(rooms[room],icon('lock',30),el('h2',{},'Not yet'),el('p',{},lockedWhy(s)),primary('Show on map',showMap));
    if (mode) close();
    s = travel(s,room); save();
    if (room==='kitchen') sfx('cup');
    else if (room==='quarters' || room==='airlock') sfx('latch');
    else if (room==='power') sfx(remembers(s,'slot:marcus')?'steady':'filter');
    draw(true);
  }

  // ---------------------------------------------------------------- people
  function okaforTalk() {
    s={...s,met:true,greeted:true}; record('coffee');
    say('okafor','Two sugars, '+s.name+'— sorry. Force of habit. This one’s for you.',
      primary('Thanks, Okafor.',()=>{
        stage?.receiveCoffee(()=>sfx('cup'));
        say('okafor','I cleared your morning. Wick’s in the kitchen defending a chair with his life.',
          [primary('Join them for breakfast',()=>go('kitchen')),btn('sub',close,'I’ll wander a bit')],'happy');
      }),'surprised');
  }
  function keep(id) {
    if (remembers(s,id)) return;
    s=discover(remember(s,id),id); save();
  }
  function souvenir(id,words) {
    keep(id);
    const [name,detail]=keepsakes[id];
    note(rooms[s.room],el('h2',{},name),el('p',{},words),
      div('gift',sticker(id),el('div',{},el('strong',{},'Yours to keep'),el('small',{},detail))),
      primary('See it at home',visitHome),btn('sub',close,'Back to room'));
  }
  function pimTalk() {
    const follow=()=>{
      if (willCome(s,'pim')) s=invite(s,'pim');
      s={...s,showingModel:true}; go('quarters');
    };
    if (s.room!=='quarters') return say('pim','I have a kitchen just like this. Mine fits in a locker. Want to see?',
      [primary('Walk with Pim',follow),btn('sub',close,'See you later')],'happy');
    say('pim','I made the station out of old menus. Lift the roof. That’s your room, there.',
      primary('Look inside',model),'happy');
  }
  function model() {
    stage?.motion('locker'); sfx('paperHouse');
    if (!nodes.has('pim')) return souvenir('tiny','Your bunk. Your rocket. A tiny you, still in bed. Next to the model is a second copy labelled “For B-07”.');
    keep('tiny');
    const inviteHome = !visited(s);
    say('pim',inviteHome ? 'This one’s yours. Can I come by tomorrow? I guessed at the windows.'
      : 'This one’s yours. I put you back in bed. You looked tired.',
      [btn('sub',close,'Stay here'),primary('See it at home',visitHome)],'happy');
    const box=layer.querySelector('.speech');
    box.querySelector('.speech-context').replaceChildren(sticker('tiny'), 'Yours to keep');
    box.classList.add('handoff');
  }
  function savedSeat() {
    stage?.stop();
    say('wick','I sat on both chairs until you got here. My legs are asleep.',
      primary('Sit with Wick',()=>{
        s={...s,sat:true,atTable:true,breakfast:true}; keep('seat'); save();
        holdingCard=true;
        stage?.takeSeat(()=>sfx('stool')); close();
      }),'happy');
  }
  function smallTalk(who) {
    const witness = aftermath(s,t());
    if (witness?.who === who && s.room === witness.room) return witness.words;
    return greetingFor(s,who);
  }
  function crewTalk(who) {
    if (who==='wick' && s.room==='kitchen' && !s.sat) return savedSeat();
    if (who==='pim' && !remembers(s,'tiny') && ['kitchen','quarters'].includes(s.room)) return pimTalk();
    if (who==='sana' && s.room==='medical' && !remembers(s,'quietHour')) return say(who,
      'Could you pull the door to? The latch clicks if you lift it a little.',primary('Close it softly',()=>{
        sfx('rustle'); souvenir('quietHour','The latch slips quietly into place. Sana slides a little moon under the door.');
      }),'tired');
    const greeting = smallTalk(who);
    const withMe = who==='pim' && remembers(s,'trip:pim') ? pimRoute.home :
      who==='pim' && remembers(s,'tiny') ? greeting : COMPANIONS[who]?.idle;
    if (s.companion === who) return say(who,withMe,[primary('Let’s keep going',close),btn('sub',() => {
      s = dismiss(s); save(); close();
    },'You can head back')]);
    if (s.step !== 'open' || !canCompanion(who)) return say(who,greeting);
    if (!willCome(s,who)) return say(who,greeting);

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
    mix?.room('rover');
    const view = mars(s,next => { s = next; save(); },next => {
      s = next;
      save(); view.remove(); root.classList.remove('on-mars'); draw(true);
    },mix);
    root.classList.add('on-mars');
    root.append(view);
    sfx('arrive');
  }

  // ---------------------------------------------------------------- rooms
  function interact(key) {
    if (mode || scene?.finishing()) return;
    if (!s.met && key==='okafor') return okaforTalk();
    if (key==='locker' && !remembers(s,'tiny')) return nodes.has('pim') ? pimTalk() : model();
    if (key==='meter' && !scene && upcoming(s)) {
      record('filter'); sfx('filter'); nextSound=t()+19000;
      return note('Power',el('h2',{},'A loose screw'),el('p',{},'Jo’s left a note for Marcus. “If you test the filter at six, what am I supposed to do with all this bread?”'),
        primary('Back to room',close),btn('sub',()=>{listening=true; s={...s,listening:true}; close();},'Call them over'));
    }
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
    sfx(objectTone[key] ?? 'rustle');
    const id=findsByRoom[s.room+'/'+key];
    if (id && !remembers(s,id)) return souvenir(id,objects[s.room][key][1]);
    note(rooms[s.room],el('h2',{},objects[s.room][key][0]),el('p',{},objects[s.room][key][1]),primary('Back to room',close));
  }
  function approach(b,key) {
    clearQuiet();
    const [x,y] = b._at || [parseFloat(b.style.left),parseFloat(b.style.top)];
    if (s.atTable && key==='pim') return interact(key);
    if (s.atTable) { s={...s,atTable:false}; save(); }
    if (scene || key === aftermath(s,t())?.who || key === s.companion || (key === 'wick' && !s.sat)) return interact(key);
    walking=true;
    stage?.walk(x+(x > 50 ? -12 : 12),Math.max(74,y+4),() => {walking=false; interact(key);},key);
  }
  function visitHome() {
    if (scene?.finishing() || residence) return;
    if (mode) close();
    listening=false; scene?.dispose(); scene=null;
    root.classList.remove('in-scene');
    clearQuiet(); stage?.dispose(); stage=null; activeRoom=null;
    s={...s,inBunk:true,atTable:false,breakfast:false,listening:false}; save();
    mix?.room('bunker'); sfx('latch');
    residence=home(s,next=>{s=next;save();},()=>{
      residence.dispose(); residence.remove(); residence=null;
      s={...travel(s,'office'),inBunk:false,pimWaiting:false}; save(); sfx('latch'); draw(true);
    },mix);
    world.style.setProperty('--place','url("img/rooms/bunker.jpg")');
    world.replaceChildren(residence);
  }
  function focusGoal() {
    if (s.sat) return;
    if (s.room!=='kitchen') return say('wick','Your seat’s still here. Shall I put the kettle on?',
      [primary('Head to breakfast',()=>go('kitchen')),btn('sub',close,'In a minute')],'happy');
    if (nodes.has('wick')) savedSeat();
  }
  function goalCopy() {
    if (s.sat || (s.room!=='kitchen' && !(s.room==='office' && s.met))) return null;
    return ['Wick · Kitchen',s.room==='kitchen' ? 'Sit with Wick' : 'I saved you a seat.'];
  }
  function clearQuiet() {
    clearTimeout(talkTimer); stopVoice?.(); saying=false;
    world.querySelector('.op-exchange')?.remove();
    world.querySelector('[data-person=pim] .op-murmur')?.remove();
    stage?.listen();
  }
  function ambient() {
    clearQuiet();
    if (mode || scene || residence || walking) return;
    if (!s.met && s.room==='office' && !s.greeted) {
      talkTimer=setTimeout(()=>{
        if (!mode && root.isConnected && !document.hidden) okaforTalk();
      },1850);
      return;
    }
    const witness=aftermath(s,t());
    const lines=conversation(s,nodes);
    if (witness?.room===s.room && nodes.has(witness.who)) lines.unshift([witness.who,witness.words]);
    function next() {
      if (mode || scene || residence || !host.isConnected) return;
      if (document.hidden) { talkTimer=setTimeout(next,800); return; }
      const row=lines.find(([,line])=>!spoken.has(line));
      if (!row) {
        // Leave the invitation with the person, even after the subtitles go away.
        if (s.atTable && !remembers(s,'tiny')) {
          const pim=nodes.get('pim');
          if (pim && !pim.querySelector('.op-murmur')) pim.append(div('murmur','Want to see?'));
        }
        return;
      }
      const [who,line,mood='neutral',sound,addressed=false]=row;
      const b=nodes.get(who);
      if (!b?.isConnected) return;
      spoken.add(line); saying=true;
      api.log.push({room:s.room,who,line,mood,addressed});
      let exchange=world.querySelector('.op-exchange');
      if (!exchange) {
        exchange=div('exchange');
        exchange.setAttribute('aria-live','polite');
        world.append(exchange);
      }
      const quiet=mood==='quiet';
      if (exchange.dataset.audience !== String(addressed)) exchange.replaceChildren();
      exchange.dataset.audience=String(addressed);
      exchange.classList.toggle('quiet',quiet);
      const words=text('span','',line);
      const slip=div('slip',coin(who,mood),div('copy',el('strong',{},crew[who][0]),words));
      slip.dataset.voice=who;
      if (quiet) slip.dataset.quiet='true';
      exchange.append(slip);
      while (exchange.childElementCount>4) exchange.firstElementChild.remove();
      for (const [index,child] of [...exchange.children].reverse().entries()) {
        child.style.setProperty('--age',index);
        if (index) child.setAttribute('aria-hidden','true');
      }
      const bounds=b.getBoundingClientRect();
      const side=bounds.left+bounds.width/2 < innerWidth/2;
      exchange.classList.toggle('right',!side);
      stopVoice=roomVoice(who,line,mood,mix);
      stage?.listen(who,line,mood,stopVoice);
      stage?.act(who,{face:mood});
      if (sound) sfx(sound);
      const beats=stopVoice.beats;
      const length=beats.at(-1)?.at ?? 0;
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const currentVoice=stopVoice;
        let shown=0;
        const rest=text('span','speech-rest',line);
        const visible=document.createTextNode('');
        words.setAttribute('aria-hidden','true');
        slip.setAttribute('aria-label',crew[who][0]+' · '+line);
        words.replaceChildren(visible,rest);
        const reveal=()=>{
          if (!slip.isConnected) return;
          while(shown<beats.length && beats[shown].at<=currentVoice.elapsed()) visible.appendData(beats[shown++].char);
          rest.textContent=line.slice(visible.length);
          if (shown<beats.length) requestAnimationFrame(reveal);
        };
        requestAnimationFrame(reveal);
      }
      talkTimer=setTimeout(()=>{
        stage?.listen(); saying=false;
        exchange.classList.remove('quiet');
        if (s.atTable && who==='wick' && !quiet && s.inHand==='seat') {
          holdingCard=false;
          world.querySelector('.op-return')?.classList.remove('waiting');
        }
        if (!lines.some(([,words])=>!spoken.has(words))) exchange.remove();
        next();
      },Math.max(2400,length+(quiet ? 1700 : 1250)));
    }
    talkTimer=setTimeout(next,s.atTable ? 1450 : 850);
  }
  function sounds() {
    if (saying || scene || t()<nextSound) return;
    const effects=roomTone[s.room];
    nextSound=t()+12000+Math.random()*16000;
    if (!effects || (s.room==='power' && remembers(s,'slot:marcus'))) return;
    sfx(effects[audioIndex++ % effects.length]);
  }
  function refresh() { staff = roster(s,t()); draw(false); }
  function draw(enter) {
    if (enter) { holdingCard=false; walking=false; nextSound=t()+(s.room==='power'?17500:7300); audioIndex=0; }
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
        walking=false;
        if (s.atTable) { s={...s,atTable:false}; save(); }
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
      if (slug === 'office') screen('board',img('inside.jpg',''));
      if (slug === 'meeting') screen('board',img('field/welcome.png',''));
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
  function stopScene() {
    listening=false; s={...s,listening:false}; save();
    scene?.dispose(); scene=null; nextSound=t()+15500; refresh();
  }
  function syncScene() {
    const c = current(), here = c?.room === s.room;
    root.classList.toggle('in-scene',!!here);
    if (here && !scene) {
      scene = conflictScene(sceneFor(s,c),{
        root,mix,nodes: () => nodes,stage: () => stage,getState: () => s,now: t,
        setState(next) { s = next; save(); },
        ended() {
          stopScene();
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
      btn('return',visitHome,icon('home',18),el('span',{},'Bunker'),el('kbd',{},'H')),
      goal && btn('goal',focusGoal,face('wick'),div('copy',label(goal[0]),el('strong',{},goal[1])),icon('arrow',20)));
    for (const [,dx,dy,dir] of directions) {
      const dest = neighbour(slug,[dx,dy],() => true);
      if (!dest) continue;
      const b = btn('edge',() => go(dest),icon(allowed(s,dest) ? 'arrow' : 'lock',16),text('span','op-tag',rooms[dest]));
      b.dataset.dir = dir; b.classList.toggle('locked-edge',!allowed(s,dest));
      b.setAttribute('aria-label','Walk to '+rooms[dest]); hud.append(b);
    }
    const homeButton = hud.querySelector('.op-return');
    homeButton.setAttribute('aria-label','My bunker');
    if (s.inHand) {
      homeButton.prepend(sticker(s.inHand));
      homeButton.title=keepsakes[s.inHand][0]+' · See it at home';
      homeButton.setAttribute('aria-description',homeButton.title);
      homeButton.classList.toggle('waiting',!!s.atTable && holdingCard);
    }
    world.append(hud);
  }
  function keys(e) {
    if (scene?.finishing() || !root.isConnected || root.classList.contains('on-mars') || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const k = e.key.toLowerCase(), edge = directions.find(([key]) => e.key === key);
    if (residence) {
      if (k==='escape' || k==='h') { e.preventDefault(); residence.back(); }
      return;
    }
    if (k==='h' && !mode) { e.preventDefault(); visitHome(); return; }
    if (k==='escape' && scene && !mode) { stopScene(); return; }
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
    if (!root.isConnected || residence || walking || s.step !== 'open' || document.hidden || mode || scene || root.classList.contains('on-mars')) return;
    sounds();
    const currentStaff = roster(s,t());
    if (viewKey() !== seen || Object.keys(currentStaff).some(who => currentStaff[who][0] !== staff[who]?.[0])) refresh();
  },1000);
  root.dispose = () => { layer.querySelector('.speech')?.voice?.(); root.querySelector('.mr-root')?.dispose(); clearInterval(tick); residence?.dispose(); mix?.stop(); clearQuiet(); removeEventListener('keydown',keys,true); scene?.dispose(); stage?.dispose(); };
  if (s.inBunk) visitHome(); else draw(true);
  return root;
}
