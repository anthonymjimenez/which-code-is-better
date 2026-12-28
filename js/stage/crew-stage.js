// Who stands where in a room, in real time. Falls back to the sprites if there is no 3D stage.
import { allResolved } from '../conflicts.js';
import { person } from '../trust.js';
import { stageFor } from './bridge.js';
import { prop, raisePhone } from './bunker.js';
import { POSTS, SEAT_LIFT } from '../codebase-data.js';
import { el } from '../ui.js';
import { breakfastStage, tableMark, TABLE_ENTRY } from './breakfast.js';
import { repairing } from '../story-rules.js';

const places = {
  office:{ jo:[16,74], sana:[10,88], okafor:[37,72], wick:[81,73], marcus:[61,70], hab:[71,64], pim:[63,84] },
  kitchen:{ wick:[88,74], jo:[28,75], marcus:[50,76], pim:[17,84], okafor:[10,71], sana:[81,88], hab:[90,83] },
  quarters:{ okafor:[38,70], marcus:[25,74], pim:[62,77], wick:[11,79], sana:[90,69], jo:[75,85] },
  lounge:{jo:[55,75],marcus:[26,75],sana:[90,86],wick:[14,87]},
  medical:{ sana:[51,78] },
  power:{ jo:[30,76], marcus:[66,78], sana:[14,82], hab:[85,75] },
  meeting:{ okafor:[42,72], marcus:[28,73], jo:[55,72], sana:[15,82], wick:[69,72], pim:[84,81], hab:[8,68] },
};
const REPAIR = [52,81];
export function crewStage(host,s,nodes,entry,{conflict,morning} = {}) {
  const slug = s.room;
  const supper = slug === 'kitchen' && (s.resident || allResolved(s)) && (!s.sat || s.atTable || s.breakfast);
  let joining = !!s.atTable;
  const stool = (x,yaw) => ({x:x>1 ? x-.08 : x,z:x>1 ? .99 : .9,yaw,lift:x>1 ? .496 : .285,stand:[x,1.5]});
  const coffeeScene=slug==='office' && !s.met;
  let coffee,accepted=false,house,houseTime,handling,disposed=false;
  function release() {
    coffee?.dispose(); coffee=null;
    if (house) handling.releaseProp(house);
    house=null;
  }
  function afterActors() {
    setting?.frame();
    coffee?.update();
    if (house && houseTime!=null) handling.showHouse(actors.get('pim'),house,stage.t-houseTime);
  }
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const flat = el('img',{className:'op-player',src:'img/avatar/'+s.who+'.png',alt:''});
  host.append(flat);
  let stage, me, handset, pending, phone = false, speaking, overheard;
  const underRover = slug==='rover-bay' && repairing(s) && nodes.has('sana');
  let at = entry || (underRover ? [27,90] : morning ? TABLE_ENTRY : supper ? [34,92] : slug === 'kitchen' && s.step === 'kitchen' ? [40,87] : slug === 'office' && !s.met ? [24,88] : [50,88]);
  const actors = new Map();
  const pair = conflict?.parties ?? [];
  const others = [...nodes.keys()].filter(w => !pair.includes(w));
  // The kitchen table occupies the right half of the floor. Leave the aisle open.
  const cast = {hab:[8,84],jo:[27,74],marcus:[50,76],pim:[17,87],wick:[87,82],sana:[9,73],okafor:[91,71]};
  const point = who => underRover && who === 'sana' ? REPAIR : morning && tableMark(who) ? tableMark(who) : supper && who === 'wick' ? [76,84] :
    supper && who === 'pim' ? [43,77] : supper && who === 'jo' ? [17,76] : supper && who==='marcus' ? [32,72] : conflict?.opening ? cast[who] : pair.includes(who) ? [[35,77],[65,77]][pair.indexOf(who)] :
    conflict ? [[14,78],[86,76],[21,90],[79,90],[8,89]][others.indexOf(who)] :
    who === s.companion ? [Math.min(92,at[0]+12),Math.max(70,at[1]-3)] : places[slug]?.[who] ?? [22+others.indexOf(who)*14,78];
  const position = (node,[x,y]) => { node.style.left = x+'%'; node.style.top = y+'%'; };
  function routines() {
    for (const [id,a] of actors) a.player = !!speaking || !!conflict || supper || !!morning || (underRover && id === 'sana') || id === 'hab' || id === s.companion || s.step !== 'open';
  }
  function update(next) { s = next; if (stage) routines(); }
  position(flat,at);
  for (const [who,node] of nodes) position(node,point(who));
  const setting = morning && breakfastStage({...morning,host,nodes,still,withSana:s.companion==='sana'});
  function stop() { pending = null; if (me) { me.path = me.then = null; me.play('idle'); } }
  // Everyday gestures return to rest by themselves, even if the next line
  // is skipped. The limb offsets are blended over the seated and walking clips.
  function beat(a,kind) {
    const start=stage.t;
    a.task=t=>{
      const time=t-start;
      if(time>2.35) { a.task=null; return {}; }
      const arc=(at,span)=>Math.exp(-(((time-at)/span)**2));
      switch (kind) {
        case 'defend': return {arm:.93*arc(.42,.3),tilt:-.12*arc(.48,.35),nod:-.12*arc(.76,.32)};
        case 'insist': return {bend:.17*arc(.38,.25),arm:.76*arc(.37,.32),nod:.13*arc(.83,.24)};
        case 'shim': return {bend:.73*arc(.66,.37),tilt:.18*arc(.46,.34),nod:.21*arc(.49,.32),arm:.7*arc(.65,.27)};
        case 'invite': return {tilt:.16*arc(.44,.35),arm:.88*arc(.48,.33)};
        case 'aside': return {bend:.2*arc(.64,.53),nod:.27*arc(.43,.33),tilt:.085*arc(.78,.35)};
        case 'nod': return {nod:.17*arc(.54,.16)-.052*arc(.75,.16)};
        case 'curious': return {bend:.15*arc(.72,.52),tilt:-.13*arc(.55,.38),nod:.14*arc(.8,.38)};
      }
      return {};
    };
  }
  function listen(who,line,mood,voice) {
    if (speaking) return;
    overheard = who ? [who,line,mood,voice] : null;
    const source = actors.get(who);
    if (me) me.lookAt=source ? source.root.position.clone().setY(1.15) : null;
    for (const [id,a] of actors) {
      a.face = pair.includes(id) && !source ? 'angry' : person(s,id).mood;
      a.lookAt = source && source !== a ? source.root.position.clone().setY(1.2) : null;
      if (a === source) {
        a.face=mood || a.face;
        a.say(line,32,voice);
        if (slug==='office' && (id==='okafor' || id==='hab')) {
          const other=actors.get(id==='okafor' ? 'hab' : 'okafor');
          if (other) a.lookAt=other.root.position.clone().setY(1.2);
          if (id==='okafor') beat(a,mood==='happy' ? 'insist' : 'aside');
        }
        if (slug==='meeting' && s.memories.includes('news') && (id==='marcus' || id==='wick')) {
          const other=actors.get(id==='marcus' ? 'wick' : 'marcus');
          if (other) {
            a.lookAt=other.root.position.clone().setY(1.16);
            beat(a,id==='marcus' ? 'aside' : 'invite');
            beat(other,'nod');
          }
        }
        if (supper && !s.sat) {
          const partner=actors.get(id==='jo' ? 'marcus' : 'jo');
          if ((id==='jo' || id==='marcus') && partner) {
            a.faceYaw=a.goalYaw=id==='jo' ? .79 : -.67;
            a.lookAt=partner.root.position.clone().setY(1.18);
            beat(a,id==='jo' ? 'insist' : 'defend');
          }
          if (id==='pim') {
            a.goalYaw=a.faceYaw=.76;
            a.lookAt=a.root.position.clone().set(.31,.22,.91);
            beat(a,'shim');
          }
        }
        if (supper && id==='wick') {
          if (!s.sat) a.react('wave',950);
          else {
            a.lookAt=me.root.position.clone().setY(.99);
            beat(a,mood==='quiet' ? 'aside' : 'invite');
            beat(me,'nod');
          }
        }
      }
      else if (supper && source && s.sat && who==='wick' && (id==='jo'||id==='marcus')) {
        // The aside is private. Jo and Marcus go back to their own conversation.
        const other=actors.get(id==='jo' ? 'marcus' : 'jo');
        a.lookAt=other?.root.position.clone().setY(1.1);
      }
      else if (a.talk) { a.talk = null; if (!a.pose && !a.path) a.play('idle'); }
    }
  }
  function speak(who,line,mood = 'happy',voice) {
    overheard=null;
    if (me) me.lookAt=null;
    speaking = who ? [who,line,mood,voice] : null;
    routines();
    if (!who && !accepted) coffee?.withdraw();
    if (!who && house) { handling.releaseProp(house); house=null; houseTime=null; }
    for (const a of actors.values()) { a.lookAt = null; a.talk = null; a.face = 'neutral'; if (!a.path && !a.pose) a.play('idle'); }
    const a = actors.get(who);
    if (!a || !me) return;
    const p = a.root.position, q = me.root.position, side = Math.sign(q.x-p.x) || 1;
    a.lookAt = p.clone().set(p.x+side*.54,1.2,p.z+1.9);        // cheat toward the camera so the face stays visible
    a.face = mood; a.say(line,32,voice);
    if (coffee && who==='okafor' && !accepted) {
      coffee.offer();
      a.lookAt=me.root.position.clone().setY(1.14);
    }
    if (supper && who==='wick') {
      beat(a,'invite');
      a.lookAt=a.root.position.clone().add({x:-.99,y:.59,z:.95});
    }
    if (who==='pim') {
      beat(me,'curious');
      if (slug==='quarters' && s.showingModel) {
        house ??= handling.paperHouse();
        if (!house.parent) stage.scene.add(house);
        houseTime=stage.t;
        a.lookAt=a.root.position.clone().add({x:-.085,y:.47,z:.72});
      } else beat(a,'invite');
    }
    if (!coffee && (mood === 'surprised' || mood === 'angry')) a.react(mood === 'angry' ? 'point' : 'startle',850);
    for (const [id,other] of actors) if (other !== a) { other.face = person(s,id).mood; other.lookAt = p.clone().setY(1.2); }
    me.lookAt=p.clone().setY(1.15);
    if (!me.seated) me.goalYaw = me.faceYaw = coffee && who==='okafor' ? .87 : Math.atan2(p.x-q.x,p.z-q.z);
    if (!a.seated) a.goalYaw = a.faceYaw = side*.35;
  }
  async function mount() {
    const [{acquire,trimStages},T,props] = await Promise.all([import('./stage.js'),import('../vendor/three.js'),import('./handling.js')]);
    handling=props;
    if (disposed || !host.isConnected) return;
    const room = await acquire(slug);
    if (disposed || !host.isConnected) return;
    trimStages(slug);
    room.unmount();
    const add = (who,p,node) => room.addActor('deck.'+who,who,p,null,node);
    const [player,...people] = await Promise.all([add(s.who,at),...Array.from(nodes,([who,node]) => add(who,point(who),node))]);
    const cat = slug === 'lounge' ? await add('biscuit',[78,84]) : null;
    if (disposed || !host.isConnected) return;
    if (cat) cat.place(...room.floorAt([78,84]));
    for (const [key,actor] of room.actors) if (actor !== player && actor !== cat && !people.includes(actor)) { room.scene.remove(actor.root); room.actors.delete(key); }
    stage = room; me = player; me.player = true;
    handset = prop(T,me,true); handset.visible = false;
    me.place(...stage.floorAt(at));
    for (const a of people) {
      a.place(...stage.floorAt(point(a.who)));
      a.node = nodes.get(a.who);
      actors.set(a.who,a);
      const post = POSTS[slug]?.[a.who];
      a.post = null;
      if ((supper || morning) && a.who === 'wick') {
        a.seatNow(stool(2.3,-.84)); a.mug(true); a.sip(true);
      } else if (!conflict && post?.sit && a.who !== s.companion && !(!s.met && a.who === 'okafor')) {
        a.seatNow({x:post.x,z:-post.y,yaw:post.face*Math.PI/2,stand:[post.x,-post.y+.72],lift:SEAT_LIFT});
        a.post = {...post,z:-post.y,yaw:post.face*Math.PI/2,lift:SEAT_LIFT,roam:post.roam && s.step === 'open'};
        a.typing = 5;
      } else if (underRover && a.who === 'sana') {
        // Bent over the front wheel, working. She stops for a moment when someone talks to her.
        a.yaw = a.faceYaw = a.goalYaw = -1.75;
        a.task = time => speaking ? {} : {bend:.78+.05*Math.sin(time*1.7),nod:.3,arm:.55+.3*Math.sin(time*6.5)};
      } else a.yaw = a.faceYaw = a.goalYaw = point(a.who)[0] > 50 ? -.5 : .5;
    }
    if (supper) {
      // Keep the mug hotspot off Wick's eyes while he's on the right stool.
      const mug=host.querySelector('[data-object="mug"]');
      if (mug) { mug.style.top='52%'; mug.style.left='72%'; }
      const pim=actors.get('pim');
      // Work beside the near leg, clear of the table's depth mask.
      if (pim) { pim.place(-.8,-.35); pim.faceYaw=pim.goalYaw=.46;
        pim.walkTo([-.23,.28],()=>{ pim.face='thinking'; }); }
    }
    if (setting) {
      const mug=host.querySelector('[data-object="mug"]');
      if (mug) { mug.style.top='52%'; mug.style.left='72%'; }
      setting.attach({stage,me,actors,props,seat:stool(.5,.84)});
    }
    if (joining) { me.seatNow(stool(.5,.84)); position(flat,[56,84]); }
    stage.setLights({mood:'day'});
    stage.mount(host);
    routines();
    setting?.start();
    room.afterActors=afterActors;
    if (coffeeScene) {
      const o = actors.get('okafor');
      if (o) {
        coffee=handling.coffeePass(room,o,me);
        o.faceYaw=-.48;
        o.walkTo([me.root.position.x+.96,me.root.position.z-.12]);
        if (accepted) coffee.accept();
      }
    }
    if (slug==='quarters' && s.showingModel && actors.has('pim')) {
      const pim=actors.get('pim');
      pim.faceYaw=-.62;
      pim.walkTo([.49,-1.64],()=>{ if (!speaking) pim.react('point',800); });
    }
    if (slug === 'kitchen' && !s.sat) {
      actors.get('jo')?.carry('butter'); actors.get('sana')?.mug(true);
    }
    if (phone) raisePhone(me,handset,true);
    if (speaking) speak(...speaking);
    else if (overheard && !overheard[3]?.cancelled) listen(...overheard);
    else listen();
    room.onSlow = () => {
      for (const a of actors.values()) a.cancelPlan?.();
      for (const [who,node] of nodes) {
        delete node._at;
        node.style.removeProperty('--sh'); node.style.removeProperty('--sw');
        position(node,point(who));
      }
      setting?.detach(); release(); room.unmount(); me = stage = null; actors.clear();
      pending?.();
    };
  }
  if (stageFor(slug)) requestAnimationFrame(() => mount().catch(e => { console.warn('Using crew sprites',e); setting?.start(); }));
  else setting?.start();
  return {
    receiveCoffee(contact) {
      accepted=true;
      if (coffee) coffee.accept(contact);
      else contact();
      if (me) beat(me,'nod');
    },
    stop, speak, listen, update, position:() => me ? stage.screenOf(me.root.position) : at,
    savePlace() { setting?.save(); },
    takeSeat(contact) {
      joining = true; at = [56,84]; position(flat,at);
      if (!me) return contact();
      const post = stool(.5,.84);
      me.walkTo(post.stand,() => {
        if (!joining || !me || disposed) return;
        me.setPose({kind:'sit',to:[post.x,post.z],lift:post.lift,yaw:post.yaw});
        contact();
      });
    },
    phone(on) { phone = on; if (me) raisePhone(me,handset,on); },
    walk(x,y,then,key) {
      joining = false; stop();
      at = [Math.max(5,Math.min(95,x)),Math.max(68,Math.min(94,y))];
      position(flat,at);
      const done = () => { if (pending !== done || !host.isConnected) return; pending = null; then?.(); };
      pending = done;
      const friend = !conflict && s.companion && !(morning && tableMark(s.companion)) ? actors.get(s.companion) : null;
      const locker=slug==='quarters' && key==='locker';
      if (locker) at=[44,70];
      const follow = locker ? [54,65] : [at[0]+(at[0] < 20 ? 13 : -13),at[1]-3];
      if (me) { me.walkTo(stage.floorAt(at),done); friend?.walkTo(stage.floorAt(follow)); }
      else {
        if (!conflict && s.companion && nodes.has(s.companion) && !(morning && tableMark(s.companion))) position(nodes.get(s.companion),follow);
        setTimeout(done,still ? 0 : 300);
      }
      setTimeout(done,2800);
    },
    // A scene's acting: a face, a gesture, someone leaving the room.
    act(who,{face,react,leave} = {}) {
      const a = actors.get(who);
      if (!a) return;
      if (face) a.face = face;
      if (react) a.react(react,850);
      if (leave && stage) a.walkTo(stage.floorAt([leave,76]));
    },
    motion(key) { stage?.moveProp(key); if (key === 'fridge') stage?.fridge?.toggle(); },
    dispose() {
      disposed=true;
      setting?.dispose();
      release();
      stop();
      if (stage?.host === host) {
        for (const a of actors.values()) a.cancelPlan?.();
        stage.onSlow = null; stage.fridge?.close(); stage.unmount();
        for (const piece of handset.children) { piece.geometry.dispose(); piece.material.dispose(); }
      }
    },
  };
}
