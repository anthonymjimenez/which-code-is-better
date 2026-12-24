import { aside, sideScenes, cue, overheard, invitation } from '../crew-scenes.js';
import { recall, remember, remembers } from '../relationships.js';
import { available } from '../trust-view.js';
import { bubble } from '../bubble.js';
import { el, text } from '../ui.js';
import { icon } from '../icons.js';
import { sfx, syllable } from '../sfx.js';
import { ROOM_SPOTS } from '../room-spots.js';
import { neighbour, DOORS } from '../codebase-data.js';
import { inQueue, atBriefing, briefingTime, access, passes, rooms, crew, task, advance, travel, roster, allowed, locked, reached, favour } from '../shift.js';
import { objects, objectText } from '../shift-room.js';
import { morning } from '../morning.js';
import { shiftStage } from '../stage/shift.js';
import { div, img, label, face, primary, btn, closeKey, stationMap, phoneScreen, desktop } from '../shift-ui.js';

// A quiet hint only appears when the player lingers. The button under it
// always performs the suggested action, including after a refresh.
function guidance(s,job) {
  if (s.step==='clear') return '';
  if (s.room!==job.room) return 'Tap here to find '+rooms[job.room]+' on the map';
  return ({
    brief:'Tap a crewmate to talk, or tap here',
    gather:'Tap here to join the crowd',
    huddle:'Choose a face in the room or tap here for Perfect AI',
    breakfast:'Tap the gold marker or tap here to walk over',
    safety:'Find Wick to make your call',
    handoff:'Tap here to follow up in person',
    count:'Check the locker where the tapping is coming from',
    photo:'Tap here to sit down at your desk',
    circle:'Speak to the crew first or tap here to begin',
  })[s.step];
}

const directions = [
  ['ArrowLeft',-1,0,'left'],['ArrowRight',1,0,'right'],['ArrowUp',0,-1,'up'],['ArrowDown',0,1,'down'],
];
export function operations(initial,save,mix) {
  let pendingCastChange = false;
  let s = recall(initial), stage, mode, target, lastFocus, activeRoom, job, nodes, host;
  const root = el('section',{className:'sol op',tabIndex:-1,'aria-label':'Ares Station'});
  const world = div('world'), layer = div('layer');
  root.append(world,layer);
  const unread = () => available(s) && s.readCount !== s.memories.length;
  function markRead(who) {
    s = {...s,readCount:s.memories.length,seenDM:!!s.seenDM || who==='marcus'};
    save(s);
    world.querySelector('.op-device')?.classList.remove('has-news');
  }
  function approachCrew(who) {
    close();
    if (s.room!=='kitchen') go('kitchen');
    approach(nodes.get(who),who);
  }
  const api = {say,inspect,desk,commit,go,close,showMap,scene,markRead,unread,phone,approachCrew};
  function scene(start) {
    const slot = s.step+'-'+start;
    function play(key) {
      const {who,line,options,mood,react}=cue(s,key);
      function answer(next,id,action) {
        if (!root.isConnected) return;
        const cursors={...s.cursors};
        if (next) cursors[slot]=next;
        else delete cursors[slot];
        s=remember({...s,cursors},id);
        if (action) return commit(action);
        if (!next && s.step==='huddle' && ['listenJo','listenMarcus','quote'].some(id=>remembers(s,id))) return commit('checkIn');
        save(s);
        if (id && !pendingCastChange) draw(false);
        if (next) play(next);
        else close();
      }
      const replies=(options.length ? options : [['Back to room']]).map(([title,...args],i)=>
        i ? btn('sub',()=>answer(...args),title) : primary(title,()=>answer(...args)));
      say(who,line,replies,mood,react);
    }
    // Resume older saves at the surviving beat of a shortened scene.
    const old={aside:'options',missing:'recordBook',promotion:'title',perk:'title',consent:'title',fight:'options',reply:'options'};
    const paused=s.cursors?.[slot];
    play(Object.hasOwn(old,paused) ? old[paused] : paused || start);
  }
  // Let an exchange finish once, even across opening a device or changing rooms.
  const heard=new Map();
  let ambience, entry, echo;
  function acknowledge() {
    if (s.called===s.step) return;
    s={...s,called:s.step};
    save(s);
  }
  function stopAmbient() {
    clearTimeout(ambience); clearTimeout(entry); clearTimeout(echo);
    root.classList.remove('op-arriving');
    host?.querySelector('.op-murmur')?.remove();
    stage?.listen();
  }
  function ambient() {
    stopAmbient();
    const call=invitation(s);
    if (call && nodes.has(call.who)) {
      if (s.step!=='photo') root.classList.add('op-arriving');
      entry=setTimeout(()=>{
        if (mode || !root.isConnected || !invitation(s)) return;
        if (document.hidden) { root.classList.remove('op-arriving'); return; }
        acknowledge();
        if (call.scene) scene(call.scene);
        else morning(s,api);
      },call.delay);
    }
    const lines=overheard(s);
    const topic=lines[0]?.[1];
    if (topic && (heard.get(topic) || 0)<lines.length) {
      const beat=()=>{
        host.querySelector('.op-murmur')?.remove();
        stage.listen();
        const index=heard.get(topic) || 0;
        if (mode || !root.isConnected || index===lines.length) return;
        const [who,line]=lines[index];
        heard.set(topic,index+1);
        ambience=setTimeout(beat,s.step==='gather'?1500:3150);
        const actor=nodes.get(who);
        if (!actor) return;
        const words=text('span','op-murmur',line);
        words.setAttribute('role','status');
        actor.append(words);
        stage.listen(who,line);
        if (line!=='…') {
          syllable(who,'o',index,false,'aside');
          echo=setTimeout(()=>{ if(words.isConnected) syllable(who,'a',index+1,true,'aside'); },185);
        }
      };
      ambience=setTimeout(beat,450);
    }
  }
  function show(kind,panel) {
    if (!mode) stopAmbient();
    if (s.step !== 'brief' || kind !== 'talk') stage.stop();
    if (!mode) lastFocus = document.activeElement;
    if (mode === 'phone' && kind !== 'phone') stage.phone(false);
    if (mode === 'desk' && kind !== 'desk') stage.sit(false);
    if (mode === 'talk') stage.speak(null);
    mix?.focus(kind === 'talk' || kind === 'phone' || kind === 'desk');
    mode = kind;
    root.dataset.panel = kind;
    world.inert = true;
    layer.replaceChildren(panel);
    layer.setAttribute('role','dialog');
    layer.setAttribute('aria-label',({talk:'Conversation',note:'Inspection',map:'Station map',desk:'Operations desk',phone:'Work phone',pass:'Badge updated'})[kind]);
    const focus = panel.querySelector('.speech-replies button,.op-primary,.op-choice,.op-key,.op-latch,.op-route,button[aria-pressed=true]') || panel.querySelector('button');
    focus?.focus({preventScroll:true});
  }
  function close() {
    if (mode === 'phone') stage.phone(false);
    if (mode === 'desk') stage.sit(false);
    if (mode === 'talk') stage.speak(null);
    mix?.focus(false);
    mode = '';
    delete root.dataset.panel;
    layer.removeAttribute('role'); layer.removeAttribute('aria-label'); layer.replaceChildren();
    world.inert = false;
    if (pendingCastChange) { pendingCastChange = false; draw(false); }
    ambient();
    (lastFocus?.isConnected && world.contains(lastFocus) ? lastFocus : root).focus({preventScroll:true});
  }
  layer.onclick = e => { if (e.target === layer) close(); };
  function say(who,line,actions = primary('Back to room',close),mood,react) {
    if (invitation(s)?.who===who) acknowledge();
    const anchor = nodes.get(who);
    const remote = !anchor;
    const card = bubble(who,line,actions,{anchor,remote,onClose:close,mood});
    const x = anchor ? parseFloat(anchor.style.left) : 50;
    root.style.setProperty('--lean',Math.min(10,Math.max(-10,(50-x)*.33))+'%');
    show('talk',card);
    if (remote) {
      const portrait=face(who);
      card.querySelector('.speech-name').prepend(portrait);
      sfx('radio');
    } else stage.speak(who,line,mood,react);
  }
  function inspect(title,...body) {
    show('note',div('note',div('paperhead',label(title),closeKey(close)),...body));
  }
  function showMap(followOptional=false) {
    sfx('open'); show('map',stationMap(s,go,close,followOptional===true));
  }
  function phone(tab) {
    tab ??= s.step==='huddle' ? 'coach' : s.step==='handoff' ? 'fallout' : 'shift';
    if (tab!=='coach') sfx(tab==='fallout'?'perfect':'beep');
    show('phone',phoneScreen(s,api,tab)); stage.phone(true);
  }
  function desk(contents) {
    const sitting = mode === 'desk';
    show('desk',desktop(s,api,contents));
    if (!sitting) { sfx('open'); stage.sit(true); }
  }
  function go(room) {
    if (room === s.room) return close();
    if (!allowed(s,room)) return inspect(rooms[room],icon('lock',30),el('h2',{},'Access pending'),el('p',{},locked(room)),primary('Show on map',showMap));
    close();
    s = travel(s,room); save(s);
    sfx('arrive'); draw(true);
    if (room==='kitchen' && s.step==='gather') sfx('queue');
  }
  function commit(action,reply) {
    const before = access(s), result = advance(s,action);
    if (result === s) return;
    close(); s = result; save(s);
    if (action==='bring') { draw(false); showMap(); return; }
    const unlocked = access(s) > before;
    sfx(({introduce:'perfect',checkIn:'take',release:'paper',knock:'knock',serve:'pop',mentor:'printBadge',delegate:'printBadge',sign:'printBadge',repair:'clang'})[action] || (unlocked ? 'access':'take'));
    // Let someone answer in person before they leave for their new assignment.
    pendingCastChange = !!reply && nodes.has(reply[0]) && roster(s)[reply[0]]?.[0] !== s.room;
    if (!pendingCastChange) draw(false);
    const finish = () => {
      close();
      if (s.step==='handoff') return phone('fallout');
      if (!unlocked) return;
      const [title,open] = passes[access(s)];
      show('pass',div('pass',div('stripe',el('i',{className:'sol-mark'}),label('Badge updated'),closeKey(close)),
        div('passbody',div('seal',icon('check',25)),el('h2',{},s.step==='clear' && !s.lost ? 'The station is yours.' : title),
          s.step==='clear' && !s.lost && el('p',{},'Choose where to go next. Your phone has a favour from Wick if you want a flight pass.'),
          el('p',{},open.map(id => rooms[id]).join('  ·  ')),primary('See new access',showMap),btn('sub',close,'Stay here'))));
    };
    if (action==='introduce') return phone('coach');
    if (action==='savePlate' || action==='serveAll') return showMap();
    // Keep a group conversation together. The saved step is also the re-entry
    // point if the player leaves, closes the bubble or reloads.
    if (s.room===task(s).room && ['listen','trial','repair','move','ready'].includes(action)) return morning(s,api);
    if (['accept','floor','shield','pull','release','hear','snap'].includes(action)) return morning(s,api);
    if (action === 'serve') return showMap();
    if (action === 'finish') return inspect('Ten minutes later',el('h2',{},'The first briefing'),
      el('p',{},s.space==='move'?'The crew gathers around your desk in Codebase. Wick has balanced a chair on another chair.':'Everyone’s in the meeting room. Wick has put a little name card at Pim’s seat.'),
      primary('Join the crew',()=>go(task(s).room)));
    if (action==='publish' || action==='review') return inspect('Minutes   /   Sol 01',
      el('h2',{},action==='publish'?'183 nights reopened.':'Lunch for two.'),
      el('p',{},action==='publish'?'Okafor reads the correction twice, then signs next to you. The green zero on the wall blinks out.':'Okafor sets Priya’s stamp on your desk. The zero stays on the board. For now.'),
      el('p',{},remembers(s,'floor')?'Pim asks for a copy of the minutes. His name is spelled right.':'The minutes say “night crew”. Sana gives you a small nod.'),
      primary('Finish handover',finish));
    if (reply) {
      const onward = {
        knock: ['Meet Pim',()=>morning(s,api)],
        invite: ['Find my desk',showMap],
        mentor: ['Walk with Pim',showMap],
        delegate: ['Review their first round',()=>{ close(); morning(s,api); }],
        sign: ['Join Pim for breakfast',showMap],
      }[action];
      return say(...reply,primary(...(onward || [s.step==='handoff' ? 'See how that landed' : 'Got it',finish])));
    }
    finish();
  }
  function help(action) {
    s = favour(s,action); save(s); sfx('take'); close(); draw(false);
    if (action === 'shelveMug') say('jo','I’ve been trying to get that mug back for weeks. Your coffee’s on me. Which, technically, it always is.');
  }
  function interact(key) {
    if (mode) return;
    const here = s.room;
    if (s.step==='gather' && here==='kitchen' && nodes.has(key)) return morning(s,api);
    if (key === job.target && here === job.room && s.step!=='huddle') return morning(s,api);
    if (s.step==='huddle' && key==='toaster' && here==='kitchen') return phone('coach');
    if (s.step==='listen' && here==='lounge' && remembers(s,'bridge') && ['jo','marcus'].includes(key)) return morning(s,api);
    if (s.step==='handoff' && s.cover==='manual' && here==='lounge' && key==='sana') return morning(s,api);
    if (s.step==='toast' && here==='kitchen' && ['jo','sana','toaster'].includes(key)) return morning(s,api);
    if (key === 'wick' && s.step === 'breakfast') {
      if (here==='kitchen') return scene('paper');
      return say('wick','I’m with you. Kitchen first, then we can get back to finding me a chair.',primary('Show me',showMap));
    }
    if (nodes.has(key)) {
      const prefix=s.step+'-';
      const paused=Object.keys(s.cursors || {}).find(k=>k.startsWith(prefix) && sideScenes[k.slice(prefix.length)]===key);
      return scene(paused ? paused.slice(prefix.length) : aside(s,key));
    }
    if (key === 'mine') return desk();
    if (here === 'kitchen' && key === 'toaster' && ['safety','decide'].includes(s.step)) return morning(s,api);
    if (here === 'office' && key === 'board') return showMap();
    if (here==='kitchen' && key==='tin' && remembers(s,'listenJo') && !remembers(s,'screw') && !reached(s,'quiet')) return scene('tin');
    if (key === 'mug') return inspect('Kitchen  /  Lost property',el('h2',{},'Marcus’s mug'),
      el('p',{},'A note from Jo. “Whoever brings this back to the break room coffee machine gets first dibs on the real coffee.”'),
      primary('Take the mug',() => help('pickUpMug')),btn('sub',close,'Leave it'));
    if (key === 'coffee' && here === 'lounge' && s.mug) return s.mug === 'carrying' ?
      inspect('Break room',el('h2',{},'An empty hook'),el('p',{},'The label reads “Marcus. Yes, this means you.”'),primary('Hang up the mug',() => help('shelveMug'))) :
      inspect('Break room',el('h2',{},'Real coffee'),el('p',{},'A little cup with your name on it. It smells like Earth.'),primary('Take a sip',() => { sfx('steam'); close(); }));
    stage.motion(key);
    sfx(key === 'toaster' && reached(s,'quiet') ? 'pop':'take');
    inspect(rooms[here],el('h2',{},objects[here][key][0]),el('p',{},objectText(s,key)),primary('Back to room',close));
  }
  function approach(b,key) {
    // A deliberate interaction always wins a race with a crew invitation.
    stopAmbient();
    const [x,y] = b._at || [parseFloat(b.style.left),parseFloat(b.style.top)];
    if (nodes.has(key) && s.room==='kitchen' && inQueue(s)) {
      // Leave space for Jo and Marcus to look at one another across the player.
      return stage.walk(({jo:34,marcus:36,sana:73,hab:84,wick:30})[key] || 38,94,()=>interact(key));
    }
    if (nodes.has(key) && atBriefing(s)) {
      return stage.walk(s.room==='meeting'?50:49,94,()=>interact(key));
    }
    if (s.step==='toast' && s.room==='kitchen' && ['pim','jo','sana','toaster'].includes(key)) return stage.walk(33,94,()=>interact(key));
    if (key === 'locker') return stage.walk(38,83,() => interact(key));
    if (key === 'toaster') return stage.walk(37,94,() => interact(key));
    if (key === 'pim' && s.room === 'quarters') return stage.walk(39,84,() => interact(key));
    const aside = key === 'mine' ? 0 : x > 50 ? -12 : 12;
    stage.walk(x+aside,key === 'mine' ? 92 : Math.max(74,y+4),() => interact(key));
  }
  function focusJob() {
    if (s.step==='breakfast' && s.room==='kitchen') return scene('paper');
    if (job.optional || !job.room || job.room !== s.room) return showMap();
    if (s.step==='huddle') return phone('coach');
    if (target) approach(target,job.target);
  }
  function draw(enter) {
    const slug = s.room, staff = roster(s);
    mix?.room(slug);
    const inRoom = Object.keys(staff).filter(w => staff[w][0] === slug);
    const rebuild = enter || activeRoom !== slug || inRoom.join() !== [...nodes.keys()].join();
    root.classList.toggle('ensemble',atBriefing(s) || (slug==='kitchen' && inQueue(s)));
    job = task(s); target = null;
    if (rebuild) {
      const position = !enter && stage?.position();
      stopAmbient(); stage?.dispose();
      activeRoom = slug;
      host = div('room',img('rooms/'+slug+'.jpg',rooms[slug]));
      host.classList.add('rv-stage');
      host.onclick = e => {
        if (e.target.closest('button') || mode) return;
        stopAmbient();
        const r = host.getBoundingClientRect();
        stage.walk((e.clientX-r.left)/r.width*100,(e.clientY-r.top)/r.height*100,ambient);
      };
      nodes = new Map();
      for (const who of inRoom) {
        const b = btn('actor',() => approach(b,who),img('crew/'+who+'-idle.png'),text('span','op-tag',crew[who][0]));
        b.setAttribute('aria-label','Talk to '+crew[who][0]);
        b.dataset.person = who;
        // The sprite becomes a live model under the cursor as the room loads.
        b.onpointerdown = e => b.setPointerCapture?.(e.pointerId);
        host.append(b); nodes.set(who,b);
      }
      const scene = div('scene',host);
      world.style.setProperty('--place','url("img/rooms/'+slug+'.jpg")');
      world.replaceChildren(scene);
      stage = shiftStage(host,s,nodes,position);
    }
    stage.update(s);
    world.querySelector('.op-hud')?.remove();
    host.querySelectorAll('.op-object,.op-door,.op-screen').forEach(n => n.remove());
    for (const [who,node] of nodes) {
      node.classList.remove('op-active');
      // An invitation to talk, left off the task list.
      node.classList.toggle('op-aside',slug==='office' && s.step==='photo' && who==='pim' && !remembers(s,'pencil') ||
        slug==='kitchen' && ['huddle','breakfast','safety'].includes(s.step) &&
        ['jo','marcus'].includes(who) && ['heel','initials','apologise'].includes(aside(s,who)));
      if (job.room === slug && job.target === who) target = node;
    }
    const place = (key,node) => {
      const [x,y] = ROOM_SPOTS[slug][key];
      node.style.left=x+'%'; node.style.top=y+'%'; host.append(node);
    };
    function screen(key,content,style='') {
      const [,,w,h] = ROOM_SPOTS[slug][key];
      const node = div('screen',content);
      node.setAttribute('aria-hidden','true');
      if (style) node.classList.add(style);
      node.style.width = (w-.55)+'%'; node.style.height = (h-.85)+'%';
      place(key,node);
    }
    if (slug === 'office') screen('board',remembers(s,'publish')?'183 OPEN':'0 INCIDENTS','schedule');
    if (slug === 'meeting') {
      screen('board',s.space === 'move' ? 'ROOM RESERVED' : briefingTime+'  •  CREW BRIEFING','schedule');
      screen('screen',s.space === 'move' && reached(s,'check') ? 'AUDIO OFF' : 'ARES   /   01');
    }
    for (const [key,[name]] of Object.entries(objects[slug])) {
      if ((key === 'goggles' && s.lost) || (key === 'mug' && s.mug)) continue;
      const b = btn('object',() => approach(b,key),el('i'),text('span','op-tag',name));
      b.setAttribute('aria-label',name);
      b.dataset.object = key;
      place(key,b);
      if (job.room === slug && key === job.target) target = b;
    }
    for (const [key,href] of Object.entries(DOORS[slug] || {})) {
      const dest = href.slice(2);
      const b = btn('door',() => go(dest),icon(allowed(s,dest) ? 'door':'lock',16),text('span','op-tag',rooms[dest]));
      b.setAttribute('aria-label',rooms[dest]); place(key,b);
    }
    if (!job.optional && s.step!=='huddle') target?.classList.add('op-active');
    const hud = div('hud',
      btn('where',showMap,icon('compass',21),rooms[slug],el('kbd',{},'M')),
      btn('device',() => phone(),icon('slab',18),'Phone',el('kbd',{},'P')),
      s.step==='clear' && s.lost!=='found' ?
        btn('goal',showMap,icon('compass',22),div('copy',label('Handover complete'),el('strong',{},'Explore the station'))) :
      btn('goal',focusJob,job.room ? face(job.from) : icon('check'),div('copy',label(job.room ? job.goal : 'Sol 01'),el('strong',{},job.room ? (job.room===slug ? job.title : rooms[job.room]) : job.title)),icon(job.room === slug ? 'arrow':'compass',20)));
    for (const [,dx,dy,dir] of directions) {
      const dest = neighbour(slug,[dx,dy],() => true);
      if (!dest) continue;
      const b = btn('edge',() => go(dest),icon(allowed(s,dest) ? 'arrow':'lock',16),text('span','op-tag',rooms[dest]));
      b.dataset.dir = dir; b.classList.toggle('locked-edge',!allowed(s,dest));
      b.setAttribute('aria-label','Walk to '+rooms[dest]); hud.append(b);
    }
    const tip = guidance(s,job);
    if (tip) {
      const hint=text('span','op-coach-tip',tip);
      hint.setAttribute('aria-hidden','true');
      hud.querySelector('.op-goal').append(hint);
    }
    const device=hud.querySelector('.op-device');
    if (unread()) device.classList.add('has-news');

    world.append(hud);
    if (!mode) ambient();
  }
  function keys(e) {
    if (!root.isConnected || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const k = e.key.toLowerCase();
    const edge = directions.find(([key]) => e.key === key);
    if (edge || ['p','m','d','e'].includes(k)) mix?.start(false);
    if (k === 'escape' && mode) close();
    else if (k === 'p' && (!mode || mode === 'phone')) mode ? close() : phone();
    else if (k === 'm' && (!mode || mode === 'map' || mode === 'phone')) mode === 'map' ? close() : showMap();
    else if (!mode && k === 'd') { if (s.room !== 'office') go('office'); approach(host.querySelector('[data-object="mine"]'),'mine'); }
    else if (!mode && k === 'e') focusJob();
    else if (!mode && edge) world.querySelector('[data-dir="'+edge[3]+'"]')?.click();
    else return;
    e.preventDefault(); e.stopPropagation();
  }
  addEventListener('keydown',keys,true);
  if (mix) {
    // Resume the room after a gesture, without replaying the badge music.
    root.addEventListener('click',() => mix.start(false));
    root.addEventListener('keydown',() => mix.start(false));
  }
  root.dispose = () => { mix?.stop(); stopAmbient(); removeEventListener('keydown',keys,true); stage.dispose(); };
  draw(true);

  return root;
}
