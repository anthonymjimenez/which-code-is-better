import { person, remembers } from '../relationships.js';
import { atBriefing, inQueue, task } from '../shift.js';
import { dressShift } from './shift-props.js';
import { stageFor } from './bridge.js';
import { prop, raisePhone } from './bunker.js';
import { POSTS, SEAT_LIFT } from '../codebase-data.js';
import { el } from '../ui.js';

const places = {
  office:{ jo:[16,74], sana:[10,88], okafor:[37,72], wick:[81,73], marcus:[61,70], hab:[71,64], pim:[63,84] },
  kitchen:{ wick:[16,76], jo:[46,78], marcus:[66,82], pim:[19,81], okafor:[28,70], sana:[82,75], hab:[90,83] },
  quarters:{ okafor:[68,76], marcus:[17,80], pim:[53,78] },
  lounge:{jo:[55,75],marcus:[26,75],sana:[72,83]},
  medical:{ sana:[51,78] },
  meeting:{ okafor:[42,72], marcus:[28,73], jo:[55,72], sana:[15,82], wick:[69,72], pim:[84,81], hab:[8,68] },
};
export function shiftStage(host,s,nodes,positionAtEntry) {
  const slug = s.room;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const flat = el('img',{className:'op-player',src:'img/avatar/'+s.who+'.png',alt:''});
  host.append(flat);
  let stage, me, handset, pending, phone = false, seated = false, speaking, at = positionAtEntry || (slug === 'lounge' ? (s.step==='handoff'?[39,88]:[52,86]) : slug==='kitchen' && inQueue(s) ? [36,92] : slug === 'kitchen' ? [32,85] : [28,86]);
  let three, removeProps;
  const actors = new Map();
  let stagedStep;
  // The room director can run desk work, breaks and visits while the player
  // is elsewhere on the shift. Keep scene partners free for their entrance.
  function routines() {
    const job=task(s);
    const busy=job.room===slug && !job.optional;
    for (const [id,a] of actors) {
      const deskWork = slug==='office' && a.post?.work && !atBriefing(s);
      const available = !busy || deskWork;
      a.player = !!speaking || !available || id==='hab' || (id==='wick' && s.step==='breakfast');
    }
  }
  // Each entrance starts at a work post. Walk the actual navigation mesh to
  // the conversation, keeping enough space for the player to turn and reply.
  function takePlaces() {
    if (stagedStep===s.step || !stage) return;
    stagedStep=s.step;
    const walk=(id,x,y,gesture)=>{
      const a=actors.get(id);
      if (!a) return;
      const step=s.step;
      a.walkTo(stage.floorAt([x,y]),()=>{
        if (!host.isConnected || step!==s.step || !me) return;
        a.faceYaw=a.goalYaw=me.root.position.x<a.root.position.x ? -.65:.65;
        if (!speaking && gesture) a.react(gesture,850);
      });
    };
    const mug=(id)=>{const a=actors.get(id); if (a) { a.mug(true); a.sip(true); }};
    if (s.room==='office') {
      if (s.step==='brief') { mug('okafor'); walk('okafor',40,83,'wave'); }
      if (s.step==='photo') walk('pim',40,81,'wave');
    }
    if (s.room==='kitchen') {
      if (s.step==='huddle') {
        walk('jo',50,76); walk('marcus',64,79);
        actors.get('sana')?.sip(true);
      }
      if (s.step==='gather') {
        walk('jo',51,76,'point'); walk('marcus',65,79);
        mug('sana'); actors.get('jo')?.carry('butter');
      }
      if (s.step==='breakfast') walk('wick',20,79,'wave');
      if (s.step==='decide' && remembers(s,'bridge')) {
        walk('jo',44,78); walk('marcus',56,79);
      }
      if (s.step==='decide' && remembers(s,'order')) walk('marcus',70,74);
      if (s.step==='toast') { walk('pim',17,80,'wave'); walk('sana',60,82); }
    }
    if (s.room==='lounge' && s.step==='handoff') {
      actors.get('jo')?.carry('milk'); walk('sana',67,87,'wave');
    }
    if (s.room==='lounge' && s.step==='listen') {
      if (s.cover==='manual' || remembers(s,'bridge')) walk('jo',66,82);
      if (s.cover==='trace' || remembers(s,'bridge')) walk('marcus',37,83);
    }
    if (s.room==='quarters') {
      if (s.step==='handoff') walk('marcus',42,83,'point');
      if (s.step==='round' && s.partner==='mentor') walk('pim',42,80);
    }
    if (s.room==='medical' && s.step==='quiet') walk('sana',43,85,'wave');
  }
  const point = who => atBriefing(s) && who==='hab' && slug==='meeting' ? [9,72] : who === 'wick' && slug !== 'kitchen' && s.step === 'breakfast' ? [18,79] : places[slug]?.[who] ?? [64,80];
  function update(next) {
    s = next;
    if (!stage) return;
    routines();
    takePlaces();
    removeProps?.();
    removeProps = dressShift(three,stage,s);
    const wick = actors.get('wick');
    if (s.step === 'breakfast' && wick?.seated) wick.walkTo(stage.floorAt([65,83]));
  }
  function position(node,[x,y]) {
    node.style.left = x+'%'; node.style.top = y+'%';
  }
  position(flat,at);
  for (const [who,node] of nodes) position(node,point(who));
  function stop() {
    pending = null;
    if (me) { me.path = me.then = null; me.play('idle'); }
  }
  // Background chatter uses the same eyes and lips, without taking camera control.
  function listen(who,line) {
    if (speaking) return;
    const source=actors.get(who);
    for (const [id,a] of actors) {
      const mood=person(s,id).mood;
      a.face=['gather','huddle'].includes(s.step) && ['jo','marcus'].includes(id) ? 'angry' : mood;
      a.lookAt = source && source!==a ? source.root.position.clone().setY(1.2) : null;
      if (a===source) a.say(line,22);
      else if (a.talk) { a.talk=null; if (!a.pose && !a.path) a.play('idle'); }
    }
  }
  function speak(who,line,mood = 'happy',react) {
    speaking = who ? [who,line,mood,react] : null;
    routines();
    for (const a of actors.values()) { a.lookAt = null; a.talk = null; a.face = 'neutral'; if (!a.path && !a.pose) a.play('idle'); }
    const a = actors.get(who);
    if (!a || !me) return;
    if (s.step==='toast' && who==='sana') a.react('wave',650);
    if (s.step==='gather' && who==='okafor') actors.get('sana')?.sip(true);
    const p = a.root.position, q = me.root.position;
    // Cheat the speaking body toward the camera so the eyes and mouth stay visible.
    const side = Math.sign(q.x - p.x) || 1;
    a.lookAt = p.clone().set(p.x + side * 1.25,1.2,p.z + 1.38);
    a.face = mood; a.say(line,({wick:39,pim:37,sana:25,marcus:29})[who] || 32);
    if (mood === 'surprised' || mood === 'angry') a.react(mood === 'angry' ? 'point' : 'startle',850);
    for (const [id,other] of actors) if (other !== a) {
      other.face = react?.[id] || person(s,id).mood;
      const avoiding = id==='marcus' && (remembers(s,'order') || (remembers(s,'quote') && !remembers(s,'apology')));
      other.lookAt = avoiding ? other.root.position.clone().add(new three.Vector3(-.4,.25,1)) : p.clone().setY(1.2);
      if (react?.[id]==='surprised') other.react('startle',650);
    }
    if (!seated) me.goalYaw = me.faceYaw = Math.atan2(p.x-q.x,p.z-q.z);
    if (!a.seated) a.goalYaw = a.faceYaw = side*.57;
  }
  function sit(on) {
    seated = on;
    if (!me) return;
    if (on) {
      me.setPose({kind:'sit',to:[0,2.32],lift:SEAT_LIFT,yaw:Math.PI});
      me.typing = 60;
    } else if (me.pose) { me.endPose(); me.typing = 0; }
  }
  async function mount() {
    const [{acquire,trimStages},T] = await Promise.all([import('./stage.js'),import('../vendor/three.js')]);
    const room = await acquire(slug);
    if (!host.isConnected) return;
    trimStages(slug);
    room.unmount();
    const add = (who,p,node) => room.addActor('deck.'+who,who,p,null,node);
    const [player,...people] = await Promise.all([add(s.who,at), ...Array.from(nodes,([who,node]) => add(who,point(who),node))]);
    if (!host.isConnected) return;
    // A quick out-and-back can finish a previous model load after this visit began.
    for (const [key,actor] of room.actors) {
      if (actor !== player && !people.includes(actor)) {
        room.scene.remove(actor.root); room.actors.delete(key);
      }
    }
    stage = room; three = T; me = player; me.player = true;
    handset = prop(T,me,true); handset.visible = false;
    me.place(...stage.floorAt(at));
    for (const a of people) {
      const start = slug==='office' && s.step==='brief' ? [54,72] :
        slug==='kitchen' && s.step==='gather' && a.who==='jo' ? [39,72] :
        slug==='kitchen' && s.step==='gather' && a.who==='marcus' ? [73,75] :
        slug==='kitchen' && s.step==='toast' && a.who==='pim' ? [10,74] :
        slug==='lounge' && s.step==='handoff' && a.who==='sana' ? [82,72] : point(a.who);
      a.place(...stage.floorAt(start));
      a.player = true; a.node = nodes.get(a.who);
      actors.set(a.who,a);
      const post = POSTS[slug]?.[a.who];
      if (post?.sit && !(slug==='lounge' && ['handoff','listen'].includes(s.step)) && !(a.who === 'wick' && s.step === 'breakfast') && !(slug === 'office' && !atBriefing(s) && ['pim','okafor'].includes(a.who))) {
        a.seatNow({x:post.x,z:-post.y,yaw:post.face*Math.PI/2,stand:[post.x,-post.y+.72],lift:SEAT_LIFT});
        a.post={...post,z:-post.y,yaw:post.face*Math.PI/2,lift:SEAT_LIFT,roam:post.roam && s.step==='clear'};
        a.typing = atBriefing(s) ? 0 : 5;
      } else {
        a.yaw = a.faceYaw = a.goalYaw = point(a.who)[0] > 50 ? -.5 : .5;
        if (s.step === 'meet' && a.who === 'pim') a.react('wave',1450);
      }
    }
    stage.setLights({mood:'day'});
    stage.mount(host);
    update(s);
    if (!pending && s.step === 'brief' && slug === 'office' && !phone) {
      me.place(...stage.floorAt([16,84])); me.walkTo(stage.floorAt(at));
    }
    if (phone) raisePhone(me,handset,true);
    if (seated) sit(true);
    if (speaking) speak(...speaking); else listen();
    room.onSlow = () => {
      for (const a of actors.values()) a.cancelPlan?.();
      removeProps?.(); room.unmount(); me = stage = null; actors.clear();
      for (const [who,node] of nodes) position(node,point(who));
      pending?.();
    };
  }
  if (stageFor(slug)) requestAnimationFrame(() => mount().catch(e => console.warn('Using crew sprites',e)));
  return {
    stop, speak, listen, sit, update, position:() => me ? stage.screenOf(me.root.position) : at,
    phone(on) {
      phone = on;
      if (me) raisePhone(me,handset,on);
    },
    walk(x,y,then) {
      stop();
      at = [Math.max(5,Math.min(95,x)),Math.max(68,Math.min(94,y))];
      position(flat,at);
      const done = () => {
        if (pending !== done || !host.isConnected) return;
        pending = null;
        then?.();
      };
      pending = done;
      if (me) {
        me.walkTo(stage.floorAt(at),done);
        if (s.step === 'breakfast') {
          const friend = actors.get('wick');
          const side = at[0] < 20 ? 13 : -14;
          friend?.walkTo(stage.floorAt([at[0]+side,at[1]-3]));
        }
      }
      else {
        if (s.step === 'breakfast' && nodes.has('wick')) position(nodes.get('wick'),[at[0]+(at[0]<20?13:-14),at[1]-3]);
        setTimeout(done,still ? 0 : 300);
      }
      setTimeout(done,2800);
    },
    motion(key) {
      stage?.moveProp(key);
      if (key === 'fridge') stage?.fridge?.toggle();
    },
    dispose() {
      stop();
      removeProps?.();
      if (stage?.host === host) {
        for (const a of actors.values()) a.cancelPlan?.();
        stage.onSlow = null; stage.fridge?.close(); stage.unmount();
        for (const piece of handset.children) { piece.geometry.dispose(); piece.material.dispose(); }
      }
    },
  };
}
