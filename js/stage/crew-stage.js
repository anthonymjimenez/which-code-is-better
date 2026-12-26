// Who stands where in a room, in real time. Falls back to the sprites if there is no 3D stage.
import { allResolved } from '../conflicts.js';
import { person } from '../trust.js';
import { stageFor } from './bridge.js';
import { prop, raisePhone } from './bunker.js';
import { POSTS, SEAT_LIFT } from '../codebase-data.js';
import { el } from '../ui.js';

const places = {
  office:{ jo:[16,74], sana:[10,88], okafor:[37,72], wick:[81,73], marcus:[61,70], hab:[71,64], pim:[63,84] },
  kitchen:{ wick:[88,74], jo:[28,75], marcus:[50,76], pim:[17,84], okafor:[10,71], sana:[81,88], hab:[90,83] },
  quarters:{ okafor:[38,70], marcus:[25,74], pim:[62,77], wick:[11,79], sana:[90,69], jo:[75,85] },
  lounge:{jo:[55,75],marcus:[26,75],sana:[72,83],wick:[40,82]},
  medical:{ sana:[51,78] },
  power:{ jo:[30,76], marcus:[66,78], sana:[14,82], hab:[85,75] },
  meeting:{ okafor:[42,72], marcus:[28,73], jo:[55,72], sana:[15,82], wick:[69,72], pim:[84,81], hab:[8,68] },
};
export function crewStage(host,s,nodes,entry,{conflict} = {}) {
  const slug = s.room;
  const supper = slug === 'kitchen' && (s.resident || allResolved(s)) && (!s.sat || s.atTable || s.breakfast);
  let joining = !!s.atTable;
  const stool = (x,yaw) => ({x,z:x > 1 ? 1.02 : .9,yaw,lift:SEAT_LIFT+(x > 1 ? .12 : 0),stand:[x,1.58]});
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const flat = el('img',{className:'op-player',src:'img/avatar/'+s.who+'.png',alt:''});
  host.append(flat);
  let stage, me, handset, pending, phone = false, speaking, overheard, three;
  let at = entry || (supper ? [41,92] : slug === 'kitchen' && s.step === 'kitchen' ? [40,87] : slug === 'office' && !s.met ? [24,88] : [50,88]);
  const actors = new Map();
  const pair = conflict?.parties ?? [];
  const others = [...nodes.keys()].filter(w => !pair.includes(w));
  // The kitchen table occupies the right half of the floor. Leave the aisle open.
  const cast = {hab:[8,84],jo:[27,74],marcus:[50,76],pim:[17,87],wick:[87,82],sana:[9,73],okafor:[91,71]};
  const point = who => supper && who === 'wick' ? [76,84] :
    supper && who === 'pim' ? [66,67] : supper && who === 'jo' ? [17,76] : supper && who==='marcus' ? [32,72] : conflict?.opening ? cast[who] : pair.includes(who) ? [[35,77],[65,77]][pair.indexOf(who)] :
    conflict ? [[14,78],[86,76],[21,90],[79,90],[8,89]][others.indexOf(who)] :
    who === s.companion ? [Math.min(92,at[0]+12),Math.max(70,at[1]-3)] : places[slug]?.[who] ?? [22+others.indexOf(who)*14,78];
  const position = (node,[x,y]) => { node.style.left = x+'%'; node.style.top = y+'%'; };
  function routines() {
    for (const [id,a] of actors) a.player = !!speaking || !!conflict || supper || id === 'hab' || id === s.companion || s.step !== 'open';
  }
  function update(next) { s = next; if (stage) routines(); }
  position(flat,at);
  for (const [who,node] of nodes) position(node,point(who));
  function stop() { pending = null; if (me) { me.path = me.then = null; me.play('idle'); } }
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
        if (supper && id==='wick') {
          if (!s.sat) a.react('wave',950);
          else a.lookAt=me.root.position.clone().setY(.98);
        }
      }
      else if (a.talk) { a.talk = null; if (!a.pose && !a.path) a.play('idle'); }
    }
  }
  function speak(who,line,mood = 'happy',voice) {
    overheard=null;
    if (me) me.lookAt=null;
    speaking = who ? [who,line,mood,voice] : null;
    routines();
    for (const a of actors.values()) { a.lookAt = null; a.talk = null; a.face = 'neutral'; if (!a.path && !a.pose) a.play('idle'); }
    const a = actors.get(who);
    if (!a || !me) return;
    const p = a.root.position, q = me.root.position, side = Math.sign(q.x-p.x) || 1;
    a.lookAt = p.clone().set(p.x+side*.54,1.2,p.z+1.9);        // cheat toward the camera so the face stays visible
    a.face = mood; a.say(line,32,voice);
    if (mood === 'surprised' || mood === 'angry') a.react(mood === 'angry' ? 'point' : 'startle',850);
    for (const [id,other] of actors) if (other !== a) { other.face = person(s,id).mood; other.lookAt = p.clone().setY(1.2); }
    me.lookAt=p.clone().setY(1.15);
    if (!me.seated) me.goalYaw = me.faceYaw = Math.atan2(p.x-q.x,p.z-q.z);
    if (!a.seated) a.goalYaw = a.faceYaw = side*.35;
  }
  async function mount() {
    const [{acquire,trimStages},T] = await Promise.all([import('./stage.js'),import('../vendor/three.js')]);
    if (!host.isConnected) return;
    const room = await acquire(slug);
    if (!host.isConnected) return;
    trimStages(slug);
    room.unmount();
    const add = (who,p,node) => room.addActor('deck.'+who,who,p,null,node);
    const [player,...people] = await Promise.all([add(s.who,at),...Array.from(nodes,([who,node]) => add(who,point(who),node))]);
    const cat = slug === 'lounge' ? await add('biscuit',[78,84]) : null;
    if (!host.isConnected) return;
    if (cat) cat.place(...room.floorAt([78,84]));
    for (const [key,actor] of room.actors) if (actor !== player && actor !== cat && !people.includes(actor)) { room.scene.remove(actor.root); room.actors.delete(key); }
    stage = room; three = T; me = player; me.player = true;
    handset = prop(T,me,true); handset.visible = false;
    me.place(...stage.floorAt(at));
    for (const a of people) {
      a.place(...stage.floorAt(point(a.who)));
      a.node = nodes.get(a.who);
      actors.set(a.who,a);
      const post = POSTS[slug]?.[a.who];
      a.post = null;
      if (supper && a.who === 'wick') {
        a.seatNow(stool(2.3,-.84)); a.mug(true); a.sip(true);
      } else if (!conflict && post?.sit && a.who !== s.companion && !(!s.met && a.who === 'okafor')) {
        a.seatNow({x:post.x,z:-post.y,yaw:post.face*Math.PI/2,stand:[post.x,-post.y+.72],lift:SEAT_LIFT});
        a.post = {...post,z:-post.y,yaw:post.face*Math.PI/2,lift:SEAT_LIFT,roam:post.roam && s.step === 'open'};
        a.typing = 5;
      } else a.yaw = a.faceYaw = a.goalYaw = point(a.who)[0] > 50 ? -.5 : .5;
    }
    if (joining) { me.seatNow(stool(.5,.84)); position(flat,[56,84]); }
    stage.setLights({mood:'day'});
    stage.mount(host);
    routines();
    if (!s.met && slug === 'office') {
      const o = actors.get('okafor');
      o?.mug(true); o?.sip(true);
      o?.walkTo(stage.floorAt([40,83]),() => { if (host.isConnected) o.react('wave',850); });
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
      room.unmount(); me = stage = null; actors.clear();
      for (const [who,node] of nodes) position(node,point(who));
      pending?.();
    };
  }
  if (stageFor(slug)) requestAnimationFrame(() => mount().catch(e => console.warn('Using crew sprites',e)));
  return {
    stop, speak, listen, update, position:() => me ? stage.screenOf(me.root.position) : at,
    takeSeat() {
      joining = true; at = [56,84]; position(flat,at);
      if (!me) return;
      const post = stool(.5,.84);
      me.walkTo(post.stand,() => {
        if (joining && me) me.setPose({kind:'sit',to:[post.x,post.z],lift:post.lift,yaw:post.yaw});
      });
    },
    phone(on) { phone = on; if (me) raisePhone(me,handset,on); },
    walk(x,y,then) {
      joining = false; stop();
      at = [Math.max(5,Math.min(95,x)),Math.max(68,Math.min(94,y))];
      position(flat,at);
      const done = () => { if (pending !== done || !host.isConnected) return; pending = null; then?.(); };
      pending = done;
      const friend = !conflict && s.companion ? actors.get(s.companion) : null;
      const follow = [at[0]+(at[0] < 20 ? 13 : -13),at[1]-3];
      if (me) { me.walkTo(stage.floorAt(at),done); friend?.walkTo(stage.floorAt(follow)); }
      else {
        if (!conflict && s.companion && nodes.has(s.companion)) position(nodes.get(s.companion),follow);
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
      stop();
      if (stage?.host === host) {
        for (const a of actors.values()) a.cancelPlan?.();
        stage.onSlow = null; stage.fridge?.close(); stage.unmount();
        for (const piece of handset.children) { piece.geometry.dispose(); piece.material.dispose(); }
      }
    },
  };
}
