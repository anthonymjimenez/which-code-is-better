// Block the first conversation. Flat stand-ins keep the same interactions on devices without WebGL.
import { stageFor } from './bridge.js';
import { bedding } from './bedding.js';
import { el } from '../ui.js';

export function prop(T, actor, phone) {
  const group = new T.Group();
  function slab(w, h, depth, color, y, z) {
    const mesh = new T.Mesh(new T.BoxGeometry(w, h, depth), new T.MeshBasicMaterial({ color }));
    mesh.position.set(0, y, z);
    group.add(mesh);
  }
  if (phone) {
    slab(.17, .29, .044, '#ed7b32', 0, 0);
    slab(.14, .21, .05, '#183336', .01, 0);
  } else {
    slab(.35, .23, .02, '#fff4db', 0, 0);
    slab(.35, .05, .024, '#de5724', -.09, 0);
    slab(.25, .03, .024, '#2c414d', .035, 0);
  }
  group.position.set(0, .13, .085);
  group.rotation.x = phone ? Math.PI / 2 : .38;
  group.scale.setScalar(1.18);
  (actor.bones.handR || actor.bones.forearmR).add(group);
  return group;
}

export function bunkerStage(host, who, initial) {
  const flat = el('img', { className: 'sol-standin', src: 'img/avatar/' + who + '.png', alt: '' });
  const guide = el('img', { className: 'sol-guide', src: 'img/crew/wick-idle.png', alt: '' });
  host.append(flat);
  if (initial!=='free') host.append(guide);
  let room, me, wick, badge, handset, line, mood, voice, cueTime, key = initial, walking, pending, open = false;
  const awake = () => key !== 'wake';
  let visitor, pim, guestLine, guestVoice;
  const standin = el('img',{className:'sol-visitor',src:'img/crew/pim-idle.png',alt:''});

  // Bring Pim to the threshold before he looks across the room. His first
  // target stays fixed even if the board changes after the visit.
  function turnToHost() {
    // Open up toward the camera after the first look at the wall.
    pim.face='happy';
    pim.faceYaw=pim.goalYaw=-.58;
    pim.lookAt=pim.root.position.clone().add({x:-1.65,y:1.25,z:1.4});
  }
  async function bringPim() {
    const S=room;
    if (!S || !visitor) return;
    const actor=await S.addActor('deck.visitor','pim',[76,68]);
    if (!visitor || room!==S || !host.isConnected) { actor.dead=true; return; }
    pim=actor;
    pim.player=true;
    pim.yaw=pim.faceYaw=pim.goalYaw=-1.12;
    pim.face='thinking';
    me.lookAt=pim.root.position.clone().setY(.87);
    me.goalYaw=me.faceYaw=1.12;
    const look=()=>{
      if (actor!==pim) return;
      if (guestLine) return turnToHost();
      const sky=visitor==='window', door=visitor==='door';
      pim.lookAt=door ? me.root.position.clone().setY(1.18) :
        pim.root.position.clone().set(sky ? .5 : -2.7,sky ? 2.65 : 1.63,-2.95);
      pim.faceYaw=pim.goalYaw=sky ? -1.66 : -1.14;
      pim.react(door ? 'wave' : 'point',1050);
    };
    pim.walkTo([1.6,-.58],look);
    if (guestVoice && !guestVoice.cancelled) {
      turnToHost();
      pim.say(guestLine,32,guestVoice);
    }
  }
  function startVisit() {
    bringPim().catch(error=>{ host.classList.add('visitor-flat'); console.warn('Using Pim’s stand-in',error); });
  }


  function direct() {
    if (!me) return;
    me.face = awake() ? 'happy' : 'asleep';
    if (!awake() && !me.pose) {
      me.setPose({ kind:'bunk', to:[-3.017,-1.83], yaw:Math.PI/2, elapsed:0 });
      me.pose.from=[-2.45,-.64];
      me.blobMesh.visible=false;
      me.pose.k = 1;
      me.yaw = Math.PI / 2;
    } else if (awake() && me.pose) me.setPose(null);
    me.faceYaw = me.goalYaw = !awake() ? Math.PI / 2 : key === 'free' ? .14 : .96;
    if (wick) {
      if (awake()) me.lookAt=wick.root.position.clone().setY(.83);
      wick.face = mood;
      wick.lookAt = wick.root.position.clone().add({x:-1.35,y:1.08,z:1.58});
      wick.goalYaw=wick.faceYaw=key==='wake' ? -.51 : -.32;
      cueTime=room.t;
      badge.visible = key !== 'leave' && key !== 'free';
      if (line && !voice?.cancelled) wick.say(line,32,voice);
      if (key === 'leave') {
        wick.lookAt = wick.root.position.clone().add({x:1.35,y:1.1,z:1.5});
        wick.goalYaw=wick.faceYaw=.43;
        wick.react('point', 1800);
      }
      if (key === 'free') {
        me.lookAt=null;
        wick.lookAt = null;
        wick.react('wave', 600);
        const leaving = wick;
        setTimeout(() => {
          if (host.isConnected && room) leaving.walkTo([3.42,-2.43], () => { leaving.dead = true; });
        }, 560);
        wick = null;
      }
    }
  }

  async function mount() {
    const [{ acquire }, T, {presentBadge}] = await Promise.all([
      import('./stage.js'), import('../vendor/three.js'), import('./handling.js'),
    ]);
    const S = await acquire('bunker');
    if (!host.isConnected || walking) return;
    S.unmount();
    const [player, hr] = await Promise.all([
      S.addActor('deck.player', who, [31,76]),
      key !== 'free' && S.addActor('deck.hr', 'wick', [44,78]),
    ]);
    if (!host.isConnected || walking) return;
    me = player;
    me.player = true;
    if (!awake()) me.bedding=bedding(T,me);
    me.place(-2.45,-.64);
    handset = prop(T, me, true);
    handset.visible = open;
    if (hr) {
      wick = hr;
      wick.player = true; // scripted, so the ambient director can't send him on an errand
      wick.yaw = wick.goalYaw = wick.faceYaw = -.41;
      badge = prop(T, wick, false);
      wick.root.add(badge);
      badge.scale.setScalar(.9);
      S.afterActors=()=>{ if(wick) presentBadge(wick,badge,key,S.t-cueTime); };
    }
    room = S;
    S.setLights({ mood: 'dawn' });
    direct();
    S.mount(host);
    if (visitor) startVisit();
    S.onSlow = () => {
      me?.bedding?.dispose();
      S.unmount();
      S.running = false;
      me = room = wick = pim = null;
      pending?.();
    };
  }
  if (stageFor('bunker')) requestAnimationFrame(() => mount().catch(e => console.warn('Using the still room', e)));

  return {
    dispose() {
      voice?.();
      me?.bedding?.dispose();
      pending=null;
      if (room?.host===host) { room.onSlow=null; room.unmount(); }
      for (const item of [handset,badge]) for (const piece of item?.children ?? []) {
        piece.geometry.dispose(); piece.material.dispose();
      }
      room=me=wick=pim=visitor=null;
    },
    play(k, words, expression, track) {
      voice=track;
      key = k; line = words; mood = expression;
      direct();
    },
    pin() {
      if (!me) return;
      pending=null;
      me.path=me.then=null;
      me.faceYaw=me.goalYaw=-.7;
      me.lookAt=me.root.position.clone().set(-2.8,1.85,-2.88);
      me.react('point',650);
      const player=me;
      setTimeout(()=>{
        if (me!==player || visitor || me.path) return;
        me.lookAt=null;
        me.faceYaw=me.goalYaw=.14;
      },850);
    },
    lightsOut() {
      pending=null;
      room?.setLights({mood:'dusk'});
    },
    morning() {
      room?.setLights({mood:'dawn'});
      flat.style.left='31%'; flat.style.top='76%';
      if (!me) return;
      me.path=me.then=me.lookAt=null;
      me.place(-2.45,-.64);
      me.faceYaw=me.goalYaw=.14;
      me.play('idle');
    },
    welcome(target) {
      pending=null;
      visitor=target;
      if (me) { me.path=me.then=null; me.play('idle'); }
      host.append(standin);
      startVisit();
    },
    chat(words,track) {
      guestLine=words;
      guestVoice=track;
      if (pim) {
        turnToHost();
        pim.say(words,32,track);
      }
    },
    goodbye() {
      visitor=guestLine=guestVoice=null;
      standin.remove();
      if (me) { me.lookAt=null; me.faceYaw=me.goalYaw=.14; }
      if (!pim) return;
      const guest=pim;
      pim=null;
      guest.lookAt=guest.talk=null;
      guest.walkTo([3.42,-2.43],()=>{ guest.dead=true; });
    },
    phone(on) {
      open = on;
      if (!me) return;
      raisePhone(me, handset, on);
    },
    walk(x, y, after) {
      const done = () => {
        if (pending !== done || !host.isConnected) return;
        pending = null;
        after?.();
      };
      pending = done;
      if (me) {
        me.lookAt=null;
        me.endPose();
        // A new destination cancels the old interaction even if the new target is right underfoot.
        me.path = null; me.then = null; me.play('idle');
        me.walkTo(room.floorAt([x, y]), done);
        // Wick can be walking through the same doorway. Match the station’s
        // timeout so a blocked path never eats the click. Only the latest
        // destination can fire, even if the animation finishes later.
        if (after) setTimeout(done, 2800);
      } else {
        walking = true;
        flat.style.left = x + '%';
        flat.style.top = y + '%';
        setTimeout(done, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 360);
      }
    },
  };
}

export function raisePhone(me, handset, on) {
  handset.visible = on;
  me.face = on ? 'thinking' : 'happy';
  me.faceYaw = me.goalYaw = .17;
  // Pause on the raised forearm of the existing pickup gesture.
  const hand = me.clips.sip;
  if (!hand) return;
  hand.paused = false;
  if (on) {
    me.sipT = Infinity;
    me.play('sip', .18);
    hand.time = hand.getClip().duration * .13;
    hand.paused = true;
  } else {
    me.sipT = 0;
    me.play('idle', .22);
  }
}
