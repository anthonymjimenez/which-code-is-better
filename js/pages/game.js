import { specimens } from '../fieldwork.js';
import { fieldBook, stone } from './fieldwork.js';
import { flashlight } from './flashlight.js';
import { meetingScreen } from '../meeting-screen.js';
import { hangPrint } from '../breakfast-print.js';
import { notice, broadcast } from '../threads.js';
import { inspections, observation } from '../inspection.js';
// A morning at Ares. Room conversations run around the player, never ahead of them.
import { t } from '../script.js';
import { suggestion } from '../guidance.js';
import { guideChannel } from '../guide-card.js';
import { conversationFrame } from '../stage/contact.js';
import { bubble, roomVoice, coin } from '../bubble.js';
import { home, sticker } from './home.js';
import { conversation, discover, findsByRoom, keepsakes, visited, objectTone, roomTone } from '../mornings.js';
import { el, text } from '../ui.js';
import { icon } from '../icons.js';
import { sfx } from '../sfx.js';
import { ROOM_SPOTS } from '../room-spots.js';
import { neighbour, DOORS } from '../codebase-data.js';
import { objects, extraSpots } from '../rooms-data.js';
import { briefings, briefing, inProgress, learnedAt } from '../story.js';
import { repairing, roverFixed } from '../story-rules.js';
import { fill } from '../script.js';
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

import { table, gathered, unfinished, seeCup, savePlace, sharePlace } from '../breakfast.js';
import { greeting, lines as breakfastLines, status as breakfastStatus } from '../breakfast-script.js';

const directions = [['ArrowLeft',-1,0,'left'],['ArrowRight',1,0,'right'],['ArrowUp',0,-1,'up'],['ArrowDown',0,1,'down']];

export function game(initial,saveGame,mix,startOver) {
  let s = {...initial,listening:false}, stage, mode, lastFocus, activeRoom, nodes, host, staff, staged, talkTimer, seen = '', scene;
  const root = el('section',{className:'sol op',tabIndex:-1,'aria-label':t('game.title')});
  const world = div('world'), layer = div('layer');
  const live = el('span',{className:'op-live',role:'status'});
  root.append(world,layer,live);
  const cued = [];
  let briefed = '';
  const save = () => saveGame(s);
  const clock = () => now();
  let passedSol, readSana=false;
  const lead = () => suggestion(s,roster(s,clock()),{passed:passedSol===s.sol});
  const assistant=guideChannel(()=>lead()?.onMap ? showMap() : focusGoal());
  const glance=inspections();
  root.append(assistant.dock,glance.dock);
  const api = {go,close,startOver,log:[],suggestion:()=>scene ? null : lead(),follow:focusGoal};
  const spoken = new Set();
  const habits=new Map(); // Short-term room memory. Never written to the save.
  let holdingCard=false;
  let residence, listening=false, stopVoice, saying=false, walking=false, nextSound=0, audioIndex=0;
  const record = id => { s=remember(s,id); save(); };
  const current = () => listening ? active(s,clock()) : null;
  const local = () => trace(s,s.room,clock());
  const viewKey = () => [s.room,current()?.id,local()?.stamp,local()?.later,s.companion,s.sat,aftermath(s,clock())?.id].join('|');

  // ---------------------------------------------------------------- panels
  function show(kind,panel) {
    clearQuiet(); walking=false; stage?.stop();
    if (!mode) lastFocus = document.activeElement;
    if (mode === 'phone' && kind !== 'phone') stage?.phone(false);
    if (mode === 'light') layer.firstElementChild?.dispose();
    if (mode === 'talk') { layer.querySelector('.speech')?.voice?.(); stage?.speak(null); }
    mix?.focus(kind === 'light' || kind === 'talk' || kind === 'phone');
    mode = kind; root.dataset.panel = kind; world.inert = true;
    scene?.pause(true);
    layer.replaceChildren(panel);
    layer.setAttribute('role','dialog');
    layer.setAttribute('aria-label',({light:t('repair.help'),talk:t('ui.conversation'),note:t('ui.note'),map:t('ui.station.map'),phone:t('ui.perfect.ai')})[kind]);
    (panel.querySelector('.speech-replies[inert]') ? panel : panel.querySelector('.speech-replies button,.op-primary') || panel.querySelector('button'))?.focus({preventScroll:true});
  }
  function close() {
    if (mode === 'phone') stage?.phone(false);
    if (mode === 'light') layer.firstElementChild?.dispose();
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
  function say(who,line,actions = primary(t('ui.back.to.room'),close),mood) {
    const anchor = nodes.get(who), remote = !anchor;
    const card = bubble(who,line,actions,{mix,anchor,remote,onClose:close,context:remote ? rooms[roster(s,clock())[who][0]] : rooms[s.room]+' · '+t('ui.to.you'),mood: mood ?? person(s,who).mood});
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
  function showMap() { sfx('open'); show('map',stationMap(s,scene ? null : lead(),go,close,focusGoal)); }
  function phone(tab = 'ai') { sfx('beep'); show('phone',phoneScreen(s,api,tab)); stage?.phone(true); }

  function go(room) {
    if (scene?.finishing()) return;
    if (room !== s.room) { listening=false; walking=false; briefed=''; }
    if (room === s.room) { s = travel(s,room); save(); close(); return; }
    if (!allowed(s,room)) return note(rooms[room],icon('lock',30),el('h2',{},t('ui.not.yet')),el('p',{},lockedWhy(s)),primary(t('ui.show.on.map'),showMap));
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
    say('okafor',t('coffee.catch'),
      primary(t('coffee.reply'),()=>{
        stage?.receiveCoffee(()=>sfx('cup'));
        say('okafor',t('coffee.cleared'),
          [primary(t('coffee.join'),()=>go('kitchen')),btn('sub',close,t('coffee.wander'))],'happy');
      }),'surprised');
  }
  function briefTalk(key,step=0) {
    briefed=key;
    const [who,line,mood,reply]=briefings[key][step];
    if (step===learnedAt(key)) record(key);
    const last=step===briefings[key].length-1;
    const onward=()=>{
      if (!last) return briefTalk(key,step+1);
      if (!s.sat || unfinished(s)) go('kitchen'); else close();
    };
    say(who,t(line),primary(t(reply),onward),mood);
    if (line==='news.proof') {
      sfx('printBadge');
      const card=layer.querySelector('.speech');
      card.classList.add('with-receipt');
      card.querySelector('.speech-name').append(text('small','op-receipt',t('news.receipt')));
    }
  }
  function repairTalk() {
    if (remembers(s,'torch')) return say('sana',t('repair.busy'),primary(t('ui.see.you.around'),close),'tired');
    say('sana',t('repair.theory'),[primary(t('repair.help'),()=>{
      show('light',flashlight(mix,()=>{ passedSol=s.sol; close(); },()=>{
        record('torch');
        say('sana',t('repair.thanks'),[primary(rideLabel(),depart),
          btn('sub',()=>{passedSol=s.sol; close();},t('field.later'))],'happy');
      }));
    }),btn('sub',()=>{ passedSol=s.sol; close(); },t('repair.leave'))],'tired');
  }
  function keep(id) {
    if (remembers(s,id)) return;
    s=discover(remember(s,id),id); save();
  }
  function inspect(item,key=item.key) {
    if (mode) close();
    clearQuiet();
    const next=notice(s,key);
    if (next!==s) { s=next; save(); }
    const anchor=host.querySelector('[data-object="'+key+'"]');
    const [who,words]=item.reply ?? [];
    const reply=words && nodes.has(who) && !nodes.get(who).hidden && !spoken.has(who+'|'+words) &&
      !table(s) && !briefing(s) && !scene && !cued.length;
    glance.show(item,anchor,ambient,reply ? ()=>{
      spoken.add(who+'|'+words);
      return roomLine(item.reply);
    } : null);
  }
  function souvenir(id,words,key=id,reply) {
    keep(id);
    drawHud();
    const object=objects[s.room][key];
    inspect({key:object ? key : id,title:object?.[0] ?? keepsakes[id][0],line:words,
      tag:t('ui.yours.to.keep')+' · '+keepsakes[id][0],
      action:{label:t('ui.see.it.at.home'),run:visitHome},reply},key);
  }
  function pimTalk() {
    const follow=()=>{
      if (willCome(s,'pim')) s=invite(s,'pim');
      s={...s,showingModel:true}; go('quarters');
    };
    if (s.room!=='quarters') return say('pim',t('model.ask'),
      [primary(t('ui.walk.with.pim'),follow),btn('sub',close,t('ui.see.you.later'))],'happy');
    say('pim',t('model.show'),
      primary(t('ui.look.inside'),model),'happy');
  }
  function model() {
    stage?.motion('locker'); sfx('paperHouse');
    if (!nodes.has('pim')) return souvenir('tiny',t('model.alone'),'locker');
    keep('tiny');
    const inviteHome = !visited(s);
    const outing=s.sol===1 && !s.field && s.sat;
    say('pim',outing ? t('model.outing') : inviteHome ? t('model.gift')
      : t('model.gift.later'),
      outing ? [btn('sub',close,t('ui.stay.here')),primary(t('field.toBay'),()=>go('rover-bay'))]
        : [btn('sub',close,t('ui.stay.here')),primary(t('ui.see.it.at.home'),visitHome)],'happy');
    const box=layer.querySelector('.speech');
    box.querySelector('.speech-context').replaceChildren(sticker('tiny'), t('ui.yours.to.keep'));
    box.classList.add('handoff');
  }
  function savedSeat() {
    stage?.stop();
    say('wick',t('seat.held'),
      primary(t('ui.sit.with.wick'),()=>{
        s={...s,sat:true,atTable:true,breakfast:true}; keep('seat'); save();
        updatePrint();
        holdingCard=true;
        stage?.takeSeat(()=>sfx('stool')); close();
      }),'happy');
  }
  function smallTalk(who) {
    const witness = aftermath(s,clock());
    if (witness?.who === who && s.room === witness.room) return witness.words;
    return greetingFor(s,who);
  }
  function crewTalk(who) {
    if (who==='wick' && s.room==='kitchen' && !s.sat) return savedSeat();
    if (who==='sana' && s.room==='rover-bay' && repairing(s)) return repairTalk();
    if ((who==='okafor' || who==='hab') && s.room==='office' && briefing(s)) return briefTalk(briefing(s));
    if (who==='pim' && !remembers(s,'tiny') && ['kitchen','quarters'].includes(s.room)) return pimTalk();
    if (who==='sana' && s.room==='medical' && !remembers(s,'quietHour')) return say(who,
      t('medical.ask'),primary(t('medical.reply'),()=>{
        sfx('rustle'); souvenir('quietHour',t('medical.gift'),'sweets');
      }),'tired');
    const greeting = smallTalk(who);
    const withMe = who==='pim' && remembers(s,'trip:pim') ? pimRoute.home :
      who==='pim' && remembers(s,'tiny') ? greeting : COMPANIONS[who]?.idle;
    if (s.companion === who) return say(who,withMe,[primary(t('ui.lets.keep.going'),close),btn('sub',() => {
      s = dismiss(s); save(); close();
    },t('ui.you.can.head.back'))]);
    if (s.step !== 'open' || !canCompanion(who)) return say(who,greeting);
    if (!willCome(s,who)) return say(who,greeting);

    say(who,greeting,[btn('sub',() => {
      s = invite(s,who); save();
      say(who,COMPANIONS[who].join,primary(t('ui.come.on.then'),close),'happy');
    },t('companion.ask')),primary(t('ui.see.you.around'),close)]);
  }

  // ---------------------------------------------------------------- the rover
  const rideLabel=()=>s.companion ? t('look.drive') : willCome(s,'pim') ? pimRoute.invitation : t('ui.see.whod.come');
  function depart() {
    if (!roverFixed(s)) return board();
    if (!s.companion) {
      s=invite(s,'pim');
      if (!s.companion) return phone();
      save();
    }
    drive();
  }
  function board() {
    const item=observation(s,'cab');
    sfx('latch');
    if (!roverFixed(s)) {
      if (nodes.has('sana')) item.action={label:t('guide.do.sana'),run:repairTalk};
    } else if (!s.companion || roster(s,clock())[s.companion][0] !== s.room) {
      item.line=t('rover.rule');
      item.action={label:rideLabel(),run:depart};
    } else item.action={label:t('look.drive'),run:drive};
    inspect(item);
  }
  function journal() {
    const title=t('field.case')+'  ·  '+s.field.case.length+' / '+specimens.length;
    note(title,fieldBook(s,next=>{
      s=next; save();
    },action=>{
      close();
      if (action==='gift' || action==='case') {
        const line=action==='gift' ? t('field.sent') : t('field.added');
        glance.show({key:'locker',title:t('field.book'),line},host.querySelector('.op-exhibit'),ambient);
      }
    }));
  }
  function drive() {
    close();
    stage?.dispose(); stage = null; activeRoom = null; clearQuiet();
    world.replaceChildren();
    mix?.room('rover');
    const view = mars(s,next => { s = next; save(); },next => {
      s = next; passedSol=s.sol;
      save(); view.remove(); root.classList.remove('on-mars'); draw(true);
    },mix);
    root.classList.add('on-mars');
    root.append(view);
    sfx('arrive');
  }

  // ---------------------------------------------------------------- rooms
  function interact(key) {
    if (mode || scene?.finishing()) return;
    if (!s.met && !s.sat && key==='okafor') return okaforTalk();
    if (key==='locker' && !remembers(s,'tiny')) {
      sfx('latch');
      return inspect({...observation(s,key),line:t('look.locker.first'),
        action:{label:t('ui.look.inside'),run:model}});
    }
    if (key==='meter' && !scene && upcoming(s)) {
      record('filter'); sfx('filter'); nextSound=clock()+19000;
      return inspect({...observation(s,key),title:t('ui.a.loose.screw'),line:t('power.note'),
        action:{label:t('ui.call.them.over'),run:()=>{listening=true; s={...s,listening:true}; save(); refresh();}}});
    }
    const conflict = current();
    if (scene && conflict?.parties.includes(key)) return scene.hear(key);
    if (scene && conflict?.prop === key) return scene.replay();
    const mark = local();
    if (mark?.prop === key) {
      stage?.motion(key); sfx('take');
      return inspect({key,title:mark.stamp,line:mark.detail});
    }
    if (nodes.has(key)) return crewTalk(key);
    if (key === 'cab') return board();
    if (key==='rock' && s.room==='rover-bay' && s.field) return journal();
    if (s.room === 'office' && key === 'board') {
      sfx('take');
      return inspect({...observation(s,key),action:{label:t('look.map'),run:showMap}});
    }
    stage?.motion(key);
    sfx(objectTone[key] ?? 'rustle');
    const id=findsByRoom[s.room+'/'+key];
    const item=observation(s,key);
    if (id && !remembers(s,id)) return souvenir(id,item.line,key,item.reply);
    inspect(item);
  }
  function approach(b,key) {
    clearQuiet();
    const [x,y] = b._at || [parseFloat(b.style.left),parseFloat(b.style.top)];
    if (s.atTable && key==='pim') return interact(key);
    if (s.atTable) { s={...s,atTable:false}; save(); }
    if (scene || key === aftermath(s,clock())?.who || key === s.companion || (key === 'wick' && !s.sat)) return interact(key);
    walking=true;
    stage?.walk(x+(x > 50 ? -12 : 12),Math.max(74,y+4),() => {walking=false; interact(key);},key);
  }
  function visitHome() {
    if (scene?.finishing() || residence) return;
    if (mode) close();
    listening=false; scene?.dispose(); scene=null;
    root.classList.remove('in-scene');
    clearQuiet(); stage?.dispose(); stage=null; activeRoom=null;
    cued.length=0; live.textContent='';
    const {gathering,...rest}=s;
    s={...rest,inBunk:true,atTable:false,breakfast:false,listening:false}; save();
    mix?.room('bunker'); sfx('latch');
    residence=home(s,next=>{s=next;save();},destination=>{
      const bay=destination==='rover-bay';
      residence.dispose(); residence.remove(); residence=null;
      s={...travel(s,bay?'rover-bay':'office'),inBunk:false,pimWaiting:false};
      save(); sfx('latch'); draw(true);
      if (bay) board();
    },mix);
    world.style.setProperty('--place','url("img/rooms/bunker.jpg")');
    world.replaceChildren(residence);
  }
  // The staging reports each beat as it lands. Only then does the save change.
  function updatePrint() {
    if (s.room!=='kitchen' || !hangPrint(host,s)) return;
    const door=host.querySelector('[data-object=fridge]');
    door.setAttribute('aria-label',t('trace.print.title'));
    door.querySelector('.op-tag').textContent=t('trace.print.title');
  }
  function tableReport(beat) {
    if (beat==='saved') s=savePlace(s);
    if (beat==='cupTaken') s=seeCup(s);
    if (beat==='shared') s=sharePlace(s);
    if (beat==='habit') s={...s,habitSeen:true};
    if (['cupTaken','shared','habit'].includes(beat)) stage?.update(s);
    updatePrint();
    live.textContent=breakfastStatus[beat] ?? '';
    if (beat==='saved') assistant.hide();
    if (['shared','cupTaken'].includes(beat)) offer(beat==='shared'?3900:850);
    save();
  }
  // A written line gets time to be read. An empty one takes no time at all.
  function tableCue(id) {
    if (id==='lateCup.take' && !repairing(s)) id='lateCup.drives';
    id=greeting(s,id);
    const {who,mood,line}=breakfastLines[id];
    if (!line.trim() || !nodes.has(who)) return;
    // Only these lines are said to the player. The rest is the crew talking to each other.
    // Keep the line pending through a phone or map interruption. The actors wait for
    // the actual last syllable and reading pause, even after a script rewrite.
    return new Promise(done=>{
      cued.push({row:[who,line,mood,null,['company.beam','place.blink','habit.notice'].includes(id)],done});
      if (!saying && !mode && !walking && !glance.active) ambient();
    });
  }
  function offer(delay) {
    if (mode || scene || residence || walking || saying || cued.length || glance.active) return;
    const next=lead();
    if (next?.action==='file' && readSana) return;
    assistant.show(next,delay);
  }
  function focusGoal() {
    const next=lead();
    if (!next || scene) return;
    if (mode) close();
    if (next.room && next.room!==s.room) return go(next.room);
    if (next.action==='file') { readSana=true; return phone('sana'); }
    if (next.action==='home') return visitHome();
    if (next.action==='cab') return board();
    if (next.action==='sit') return savedSeat();
    if (next.action==='watch') return;
    const key=next.action;
    const node=nodes.get(key) ?? host.querySelector('[data-object="'+key+'"]');
    if (node) approach(node,key);
  }
  function clearQuiet() {
    glance.clear();
    assistant.hide();
    clearTimeout(talkTimer); stopVoice?.(); saying=false;
    world.querySelector('.op-exchange')?.remove();
    world.querySelector('[data-person=pim] .op-murmur')?.remove();
    host?.classList.remove('broadcasting');
    stage?.listen();
  }
  // A reaction and a passing conversation share the same voice, expression and timing.
  function roomLine([who,raw,mood='neutral',sound,addressed=false,remote=false]) {
    const line=fill(raw), quiet=mood==='quiet';
    saying=true;
    if (s.room==='meeting' && (who==='wick' || who==='marcus')) host.classList.add('broadcasting');
    api.log.push({room:s.room,who,line,mood,addressed});
    const words=text('span','',line);
    const slip=div('slip',coin(who,mood),div('copy',el('strong',{},crew[who][0]),words));
    slip.dataset.voice=who;
    if (quiet) slip.dataset.quiet='true';
    stopVoice=roomVoice(who,line,mood,mix,remote);
    if (!remote) {
      stage?.listen(who,line,mood,stopVoice);
      stage?.act(who,{face:mood});
    }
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
    return {slip,length};
  }
  function ambient() {
    clearQuiet();
    if (mode || scene || residence || walking) return;
    const first=!s.met && !s.sat && s.room==='office' && !s.greeted;
    const brief=s.room==='office' ? briefing(s) : null;
    if (first) {
      const greet=()=>{
        if (mode || !root.isConnected || !nodes.has('okafor')) return;
        if (document.hidden) { talkTimer=setTimeout(greet,600); return; }
        okaforTalk();
      };
      talkTimer=setTimeout(greet,1850);
      return;
    }
    const witness=aftermath(s,clock());
    const opening=brief && briefed!==brief ? inProgress(brief,s) : null;
    const radio=broadcast(s,roster(s,clock()));
    const tuneIn=radio && !witness && !spoken.has(radio[0]+'|'+radio[1]);
    const lines=opening?.lines ?? (brief ? [] : tuneIn ? [radio] : conversation(s,nodes));
    if (witness?.room===s.room && witness.words && nodes.has(witness.who)) lines.unshift([witness.who,witness.words]);
    function next() {
      if (mode || scene || residence || !host.isConnected) return;
      if (document.hidden) { talkTimer=setTimeout(next,800); return; }
      const cue=cued[0];
      const row=cue?.row ?? lines.find(([id,line])=>!spoken.has(id+'|'+line));
      if (!row) {
        if (opening && briefing(s)===brief) return briefTalk(brief,opening.step);
        offer();
        // Leave the invitation with the person, even after the subtitles go away.
        if (s.atTable && !remembers(s,'tiny')) {
          const pim=nodes.get('pim');
          if (pim && t('seat.murmur') && !pim.querySelector('.op-murmur')) pim.append(div('murmur',t('seat.murmur')));
        }
        return;
      }
      const [who,raw,mood='neutral',,addressed=false,remote=false]=row;
      const b=remote ? host : nodes.get(who);
      if (!b?.isConnected) return;
      // A call or a walk can interrupt the notice. Resume from the last fully heard line.
      if (!opening) spoken.add(who+'|'+raw);
      let exchange=world.querySelector('.op-exchange');
      if (!exchange) {
        exchange=div('exchange');
        exchange.setAttribute('aria-live','polite');
        world.append(exchange);
      }
      const quiet=mood==='quiet';
      if (exchange.dataset.audience !== String(addressed)) exchange.replaceChildren();
      exchange.dataset.audience=String(addressed);
      if (remote) exchange.dataset.station=t('trace.air'); else delete exchange.dataset.station;
      exchange.classList.toggle('quiet',quiet);
      const {slip,length}=roomLine(row);
      exchange.append(slip);
      while (exchange.childElementCount>4) exchange.firstElementChild.remove();
      for (const [index,child] of [...exchange.children].reverse().entries()) {
        child.style.setProperty('--age',index);
        if (index) child.setAttribute('aria-hidden','true');
      }
      const bounds=b.getBoundingClientRect();
      const side=bounds.left+bounds.width/2 < innerWidth/2;
      exchange.classList.toggle('right',!side);
      talkTimer=setTimeout(()=>{
        if (cue) {
          if (document.hidden) { next(); return; }
          cued.shift();
          cue.done();
        }
        if (opening) {
          if (document.hidden) { next(); return; }
          spoken.add(who+'|'+raw);
        }
        host.classList.remove('broadcasting');
        stage?.listen(); saying=false;
        exchange.classList.remove('quiet');
        if (s.atTable && who==='wick' && !quiet && s.inHand==='seat') {
          holdingCard=false;
          world.querySelector('.op-return')?.classList.remove('waiting');
        }
        if (!cued.length && !lines.some(([id,words])=>!spoken.has(id+'|'+words))) exchange.remove();
        next();
      },Math.max(2400,length+(quiet ? 1700 : 1250)));
    }
    talkTimer=setTimeout(next,s.atTable ? 1450 : 850);
  }
  function sounds() {
    if (saying || scene || cued.length || clock()<nextSound) return;
    const activity=stage?.lull();
    if (activity) {
      nextSound=clock()+(activity==='busy' ? 2200 : 12500+Math.random()*12000);
      return;
    }
    const effects=roomTone[s.room];
    nextSound=clock()+12000+Math.random()*16000;
    if (!effects || (s.room==='power' && remembers(s,'slot:marcus'))) return;
    sfx(effects[audioIndex++ % effects.length]);
  }
  function refresh() { draw(false); }
  function draw(enter) {
    if (enter) { holdingCard=false; walking=false; nextSound=clock()+(s.room==='power' ? 17500 : 4200+Math.random()*2300); audioIndex=0; }
    const slug = s.room, c = current(), here = c?.room === slug ? c : null;
    const place = (key,node) => { const [x,y] = ROOM_SPOTS[slug][key] ?? extraSpots[slug][key]; node.style.left = x+'%'; node.style.top = y+'%'; host.append(node); };
    seen = viewKey();
    mix?.room(slug);
    const previous=staff, fromRoom=activeRoom;
    staff = roster(s,clock());
    const inRoom = Object.keys(staff).filter(w => staff[w][0] === slug);
    if (enter || activeRoom !== slug || staged !== here?.id || inRoom.join() !== [...nodes.keys()].join()) {
      const position = !enter && stage?.position();
      const staying=!enter && !here && staged==null ? stage?.positions() : null;
      const arrivals=staying && previous ? Object.fromEntries(inRoom.filter(id=>!nodes.has(id)).map(id=>[id,previous[id]?.[0]])) : null;
      clearQuiet(); stage?.dispose();
      cued.length=0; live.textContent='';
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
        b.setAttribute('aria-label',t('ui.talk.to').replace('{who}',crew[who][0]));
        b.dataset.person = who;
        b.onpointerdown = e => b.setPointerCapture?.(e.pointerId);
        host.append(b); nodes.set(who,b);
      }
      world.style.setProperty('--place','url("img/rooms/'+slug+'.jpg")');
      const backdrop = div('scene',host);
      if (!enter) backdrop.classList.add('same-room');
      world.replaceChildren(backdrop);
      // Only the habit outlives the moment. A cup already taken is not set out again.
      const phase = slug==='kitchen' ? table(s) : null;
      const morning = phase && {phase,firstReturn:!s.habitSeen,settled:s.gathering===true && gathered(s),cue:tableCue,report:tableReport,sfx};
      stage = crewStage(host,s,nodes,position,{conflict:here,morning,fromRoom,arrivals,staying,habits,
        sound:sfx,blocked:()=>mode || scene || walking || glance.active || saying || cued.length});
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
        if (!(ROOM_SPOTS[slug][key] ?? extraSpots[slug]?.[key])) continue;
        const b = btn('object',() => approach(b,key),el('i'),text('span','op-tag',name));
        b.setAttribute('aria-label',here?.prop === key ? t('ui.replay') : local()?.prop === key ? t('ui.inspect').replace('{what}',local().stamp) : name); b.dataset.object = key;
        place(key,b);
      }
      if (slug==='meeting' && remembers(s,'news')) {
        const puck=host.querySelector('[data-object=puck]');
        place('screen',meetingScreen(s,()=>approach(puck,'puck')));
      }
      for (const [key,href] of Object.entries(DOORS[slug] || {})) {
        const dest = href.slice(2), b = btn('door',() => go(dest),icon(allowed(s,dest) ? 'door' : 'lock',16),text('span','op-tag',rooms[dest]));
        b.setAttribute('aria-label',rooms[dest]); place(key,b);
      }
    }
    host.querySelector('.op-exhibit')?.remove();
    if (slug==='rover-bay' && s.field) {
      const exhibit=btn('exhibit',journal,...s.field.case.map(stone));
      if (!s.field.case.length) exhibit.append(t('field.book'));
      exhibit.setAttribute('aria-label',t('field.book'));
      host.append(exhibit);
    }
    if (slug==='quarters' && remembers(s,'windows') && !host.querySelector('.op-glass-house')) {
      const house=btn('glass-house',()=>{
        sfx('paperHouse');
        inspect({...observation(s,'locker'),title:t('field.fitted')});
      },sticker('tiny'),el('i'),el('i'));
      house.setAttribute('aria-label',t('field.fitted'));
      host.append(house);
    }
    updatePrint();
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
    if (!mode && !glance.active) ambient();
  }
  function stopScene() {
    listening=false; s={...s,listening:false}; save();
    scene?.dispose(); scene=null; nextSound=clock()+15500; refresh();
  }
  function syncScene() {
    const c = current(), here = c?.room === s.room;
    root.classList.toggle('in-scene',!!here);
    if (here && !scene) {
      scene = conflictScene(sceneFor(s,c),{
        root,mix,nodes: () => nodes,stage: () => stage,getState: () => s,now: clock,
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
    const slug = s.room, goal = !scene && !s.sat && slug==='kitchen', hud = div('hud',
      btn('where',showMap,icon('compass',21),rooms[slug],el('kbd',{},'M')),
      btn('device',() => phone(),orb(),t('ui.perfect.ai'),el('kbd',{},'P')),
      btn('return',visitHome,icon('home',18),el('span',{},t('ui.bunker')),el('kbd',{},'H')),
      goal && btn('goal',focusGoal,face('wick'),div('copy',label(t('ui.wick.kitchen')),el('strong',{},t('ui.sit.with.wick'))),icon('arrow',20)));
    for (const [,dx,dy,dir] of directions) {
      const dest = neighbour(slug,[dx,dy],() => true);
      if (!dest) continue;
      const b = btn('edge',() => go(dest),icon(allowed(s,dest) ? 'arrow' : 'lock',16),text('span','op-tag',rooms[dest]));
      b.dataset.dir = dir; b.classList.toggle('locked-edge',!allowed(s,dest));
      b.setAttribute('aria-label',t('ui.walk.to').replace('{room}',rooms[dest])); hud.append(b);
    }
    const homeButton = hud.querySelector('.op-return');
    homeButton.setAttribute('aria-label',t('ui.my.bunker'));
    if (s.inHand) {
      homeButton.prepend(sticker(s.inHand));
      homeButton.title=keepsakes[s.inHand][0]+' · '+t('ui.see.it.at.home');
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
    if (glance.active && (k==='escape' || k==='e')) {
      e.preventDefault();
      const action=glance.dock.querySelector('button');
      if (k==='e' && action) action.click(); else ambient();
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
    if (!root.isConnected || residence || walking || glance.active || s.step !== 'open' || document.hidden || mode || scene || root.classList.contains('on-mars')) return;
    sounds();
    const time=clock(), currentStaff=roster(s,time);
    if (!saying && !cued.length) stage?.headingOut(roster(s,time+4200));
    if (viewKey() !== seen || Object.keys(currentStaff).some(who =>
      (currentStaff[who][0]===s.room)!==(staff[who]?.[0]===s.room))) refresh();
  },1000);
  root.dispose = () => { layer.firstElementChild?.dispose?.(); layer.querySelector('.speech')?.voice?.(); root.querySelector('.mr-root')?.dispose(); clearInterval(tick); residence?.dispose(); mix?.stop(); clearQuiet(); removeEventListener('keydown',keys,true); scene?.dispose(); stage?.dispose(); };
  if (s.inBunk) visitHome(); else draw(true);
  return root;
}
