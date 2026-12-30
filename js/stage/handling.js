// Attach small props in world space after the skeleton has been evaluated.
// A wrist can turn independently of a full cup. Keep the handle at the glove.
import * as T from '../vendor/three.js';
import { repairing } from '../story-rules.js';
import { eased } from './performance.js';
import { ease } from './contact.js';

const point=(bone)=>bone.getWorldPosition(new T.Vector3());
const local=(actor,x,y,z)=>new T.Vector3(x,y,z).applyQuaternion(actor.root.quaternion).add(actor.root.position);
const turn=(a,b)=>new T.Quaternion().setFromUnitVectors(a.normalize(),b.normalize());

// Two segments and a low elbow pole. Clamp unreachable goals to the arm's
// actual length so a different suit never stretches its sleeves.
export function reach(actor,side,goal,weight) {
  const arm='upper_arm'+side, elbow='forearm'+side, hand='hand'+side;
  const bones=actor.bones;
  if (!bones[hand] || !bones[elbow] || !bones[arm] || weight<=0) return;
  const a=point(bones[arm]), b=point(bones[elbow]), c=point(bones[hand]);
  const upper=b.distanceTo(a), lower=c.distanceTo(b);
  const axis=c.clone().lerp(goal,weight).sub(a);
  const dist=T.MathUtils.clamp(axis.length(),Math.abs(upper-lower)+.001,upper+lower-.001);
  axis.normalize();
  const along=(upper*upper-lower*lower+dist*dist)/(2*dist);
  const pole=new T.Vector3(side==='L' ? .55 : -.55,-1,-.28).applyQuaternion(actor.root.quaternion);
  pole.addScaledVector(axis,-pole.dot(axis)).normalize();
  const joint=axis.clone().multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,upper*upper-along*along)));
  actor.rot(arm,turn(b.sub(a),joint.clone()));
  actor.rot(elbow,turn(point(bones[hand]).sub(point(bones[elbow])),axis.multiplyScalar(dist).sub(joint)));
}
function ceramic(color) {
  return new T.MeshStandardMaterial({color,roughness:.53});
}
function piece(parent,shape,material,x,y,z) {
  const m=new T.Mesh(shape,material);
  m.position.set(x,y,z);
  parent.add(m);
  return m;
}
export function cupModel() {
  const cup=new T.Group(), ivory=ceramic('#ffedbb'), red=ceramic('#ce4b26');
  piece(cup,new T.CylinderGeometry(.078,.065,.152,20),ivory,0,0,0);
  piece(cup,new T.CylinderGeometry(.079,.077,.026,20),red,0,.049,0);
  piece(cup,new T.CircleGeometry(.069,20),ceramic('#482322'),0,.077,0).rotation.x=-Math.PI/2;
  piece(cup,new T.TorusGeometry(.046,.012,7,18),ivory,.082,.002,0);
  return cup;
}
export function releaseProp(prop) {
  if (!prop) return;
  prop.removeFromParent();
  prop.traverse(o=>{ if(o.isMesh){ o.geometry.dispose(); o.material.dispose(); } });
}
export function carryCup(a) {
  const hand=a.bones.handR;
  if (!hand) return;
  const small=a.who==='wick' || a.who==='pim';
  const cup=a.cup;
  const tilt=a.sipT>0 && !a.path ? Math.sin(Math.PI*Math.min(1,(2.5-a.sipT)/1.55)) : 0;
  const pos=point(hand).add(new T.Vector3(.05,.018,.09).applyQuaternion(a.root.quaternion));
  cup.scale.setScalar(small ? .77 : 1);
  cup.position.copy(a.root.worldToLocal(pos));
  cup.rotation.set(-tilt*.42,-1.45,0,'YXZ');
}

// The commander approaches with the mug, offers it, then lets go only
// after the player's hand makes contact. The same mesh changes hands.
export function coffeePass(room,commander,player) {
  const cup=cupModel();
  room.scene.add(cup);
  let offer,accepted,onContact;
  return {
    offer() { offer ??= room.t; },
    accept(contact) { accepted ??= room.t; onContact=contact; },
    withdraw() { offer=null; },
    dispose() { releaseProp(cup); },
    update() {
      const giving=offer==null ? 0 : ease(.26,1.09,room.t-offer);
      const elapsed=accepted==null ? 0 : room.t-accepted;
      if (onContact && elapsed>=.4) { onContact(); onContact=null; }
      const take=ease(0,.42,elapsed), lower=ease(.49,1.16,elapsed);
      const pass=Math.max(giving,take);
      const p=commander.root.position, q=player.root.position;
      const meet=p.clone().lerp(q,.51);
      meet.y=1.01; meet.z+=.105;
      const from=local(commander,-.236,.869,.345);
      const to=local(player,.13,.855,.305);
      const pos=from.lerp(meet,pass).lerp(to,lower);
      if (commander.path) pos.y+=.015*Math.sin(room.t*11);
      const right=pos.clone(); right.x+=.112; right.y-=.037;
      const left=pos.clone(); left.x-=.115; left.y-=.036;
      reach(commander,'R',right,1-ease(.45,1.04,elapsed));
      reach(player,'L',left,take);
      const glove=point(commander.bones.handR);
      const receive=point(player.bones.handL);
      // Keep the cup attached during an interrupted greeting or a long walk.
      glove.x-=.099; glove.y+=.04; receive.x+=.091; receive.y+=.04;
      cup.position.copy(glove.lerp(receive,ease(.37,.55,elapsed)));
      cup.rotation.y=-.34;
    },
  };
}

export function paperHouse() {
  const model=new T.Group(), card=ceramic('#ffd793'), paper=ceramic('#fff0c6'), roof=ceramic('#ed6539');
  piece(model,new T.BoxGeometry(.32,.026,.213),card,0,-.058,0);
  piece(model,new T.BoxGeometry(.249,.106,.153),paper,0,0,0);
  for (const x of [-.074,.074]) {
    piece(model,new T.BoxGeometry(.058,.045,.006),ceramic('#387986'),x,.005,.078);
  }
  piece(model,new T.BoxGeometry(.04,.075,.008),roof,0,-.013,.078);
  const lid=new T.Group(); model.add(lid);
  for (const side of [1,-1]) {
    piece(lid,new T.BoxGeometry(.293,.013,.119),roof,0,.026,.10+.05*side).rotation.x=side*.53;
  }
  lid.position.set(0,.05,-.1);
  model.userData.lid=lid;
  return model;
}
export function showHouse(a,model,t) {
  const up=ease(.1,.72,t);
  const pos=local(a,.02,.30+.13*up,.287);
  model.visible=up>0;
  if (!model.visible) return;
  model.position.copy(pos);
  model.quaternion.copy(a.root.quaternion);
  model.scale.setScalar(up);
  model.userData.lid.rotation.x=-.67*ease(.8,1.43,t);
  for (const [side,sign] of [['L',1],['R',-1]]) {
    reach(a,side,local(a,sign*.155,.24+.13*up,.229),up);
  }
}

// Wick keeps the printed face of the badge turned towards the new lead.
export function presentBadge(actor,badge,beat,t) {
  if (beat==='leave') {
    const gesture=ease(0,.32,t)*(1-ease(.82,1.3,t));
    reach(actor,'L',local(actor,.305,.58,.19),gesture);
    return;
  }
  if (!badge.visible) return;
  const lift=beat==='badge' ? ease(.05,.55,t) : 0;
  reach(actor,'R',local(actor,-.24-.06*lift,.28+.219*lift,.11+.1*lift),.6+.4*lift);
  const palm=point(actor.bones.handR);
  badge.position.copy(actor.root.worldToLocal(palm));
  badge.position.x-=.09; badge.position.y+=.034*lift-.032; badge.position.z+=.056;
  badge.rotation.set(-.09,.22,.13-.24*lift);
}

// Breakfast for whoever comes late: a cup that can steam, and a folded scrap with Wick's sun copied onto it.
export function tableSetting() {
  const group=new T.Group(), cup=cupModel(), card=new T.Group(), puffs=[];
  cup.scale.setScalar(1.2);
  const ink=new T.TextureLoader().load(new URL('../../img/prints/seat.webp',import.meta.url).href);
  ink.colorSpace=T.SRGBColorSpace;
  const sun=piece(card,new T.PlaneGeometry(.3,.3),new T.MeshBasicMaterial({map:ink,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false}),0,.07,0);
  sun.rotation.z=-.13;                                   // slightly worse than Wick's
  card.rotation.x=-.2;
  for (let i=0;i<4;i++) {
    const puff=piece(cup,new T.SphereGeometry(.032,8,6),new T.MeshBasicMaterial({color:'#fff5de',transparent:true,opacity:0,depthWrite:false}),0,.1,0);
    puffs.push(puff);
  }
  group.add(cup,card);
  let warmAt, flipAt, warming=false, flipping=false;
  return {
    group,cup,card,
    warm(){ warming=true; warmAt=null; },
    flip(){ flipping=true; flipAt=null; },
    tick(t) {
      if (warming) {
        warmAt??=t;
        puffs.forEach((puff,i)=>{
          const k=((t-warmAt)*.55+i/4)%1;
          puff.position.set(.035*Math.sin(k*7+i),.1+.3*k,0);
          puff.scale.setScalar(.6+k);
          puff.material.opacity=.3*Math.sin(Math.PI*k);
        });
      }
      if (flipping) {
        flipAt??=t;
        const k=ease(0,.65,t-flipAt);
        card.rotation.y=Math.PI*(1-k);
        if (k>=1) flipping=false;
      }
    },
    dispose(){ ink.dispose(); releaseProp(group); },
  };
}

// A few shared, rig-sized props. Only the rooms that need them pay for them.
// The glove is solved first so even an interrupted reach keeps hold of the object.
export function workProps(stage,cast,me,s) {
  const group=new T.Group(), tasks=[];
  let last=stage.t,blend=0;
  const paint=color=>ceramic(color);
  const block=(g,c,w,h,d,x,y,z)=>piece(g,new T.BoxGeometry(w,h,d),paint(c),x,y,z);
  const light=(g,c,r,x,y,z)=>piece(g,new T.SphereGeometry(r,8,6),new T.MeshBasicMaterial({color:c}),x,y,z);
  const make=()=>{ const g=new T.Group(); group.add(g); return g; };
  const attach=(a,g,goal)=>{
    reach(a,'R',goal,1);
    g.position.copy(point(a.bones.handR));
    g.quaternion.copy(a.root.quaternion);
  };
  const marcus=cast.get('marcus'), wick=cast.get('wick'), sana=cast.get('sana');
  if (s.room==='quarters' && cast.has('pim') && cast.has('marcus')) {
    const house=paperHouse();
    group.add(house);
    tasks.push((state,speaker,phone,moment)=>{
      house.visible=moment?.name==='roof';
      if (house.visible) showHouse(moment.a,house,Math.min(moment.elapsed,(moment.delay+2.55-moment.elapsed)*1.4));
    });
  }
  if (s.room==='kitchen' && marcus?.bones.handR && (!s.sat || s.breakfast)) {
    const set=make();
    block(set,'#21303d',.152,.245,.105,0,.083,.065);
    block(set,'#e17932',.165,.044,.115,0,.137,.065);
    block(set,'#302938',.021,.205,.021,-.054,.295,.067);
    for (let i=0;i<3;i++) block(set,'#708688',.092,.012,.007,0,.099-i*.027,.12);
    const lamp=light(set,0x83ffb1,.018,.042,.178,.12);
    let up=0;
    tasks.push((state,speaker,phone,moment)=>{
      const call=speaker==='marcus' || moment?.name==='static';
      up+=((call?1:0)-up)*blend;
      attach(marcus,set,local(marcus,-.285,.82+.36*up,.29-.22*up));
      set.rotateZ(.13+up*.18);
      lamp.visible=!call || Math.sin(stage.t*18)>0;
    });
  }
  if (s.room==='meeting' && s.memories.includes('news') && wick?.seated && marcus?.seated) {
    const mic=make(), desk=make();
    mic.position.set(1.31,.69,-.75);
    piece(mic,new T.CylinderGeometry(.12,.16,.055,16),paint('#28333f'),0,.03,0);
    block(mic,'#3a4151',.033,.24,.033,0,.14,0);
    piece(mic,new T.CapsuleGeometry(.071,.081,5,12),paint('#273345'),0,.3,0).rotation.x=-.42;
    const led=light(mic,0xff4e28,.027,0,.234,.052);
    desk.position.set(-1.52,.692,-.82);
    block(desk,'#26414b',.48,.11,.27,0,.055,0);
    for (let i=0;i<4;i++) block(desk,'#f8b563',.046,.033,.09,.02+i*.054,.12,0);
    const dial=light(desk,0x89f7cc,.033,-.13,.124,.022);
    let on=0;
    tasks.push((state,speaker,phone,moment)=>{
      const live=speaker==='wick' || moment?.name==='mic' || (moment?.name==='level' && moment.elapsed>=moment.delay);
      led.visible=live;
      dial.visible=!live || Math.sin(stage.t*22)>.2;
      on+=((live?1:0)-on)*blend;
      if (wick.seated) reach(wick,'R',mic.position.clone().add({x:0,y:.09,z:-.04}),.25+.74*on);
      if (marcus.seated) reach(marcus,'L',desk.position.clone().add({x:.11,y:.15,z:0}),.91-.2*on);
    });
  }
  const commander=cast.get('okafor');
  if (s.room==='office' && commander?.seated && s.sat && s.sol>=2) {
    commander.typing=0;
    const notice=make();
    const tea=s.memories.includes('news') && s.sol>(s.noticeSol ?? 2);
    if (tea) notice.add(cupModel());
    else {
      block(notice,'#ffefc9',.35,.41,.009,.154,.13,0);
      block(notice,'#b14f35',.29,.06,.012,.154,.275,0);
      for (let i=0;i<4;i++) block(notice,'#7f7772',.26-i*.018,.013,.014,.154,.2-i*.049,0);
    }
    let raise=0;
    tasks.push((state,speaker,phone,moment)=>{
      notice.visible=commander.seated;
      if (!notice.visible) return;
      raise+=((speaker==='okafor' || moment?.name==='notice' ? 1 : 0)-raise)*blend;
      commander.typing=0;
      attach(commander,notice,local(commander,-.22,.63+.12*raise,.36));
      notice.rotateX(tea?0:.56-.4*raise);
      if (!tea) reach(commander,'L',notice.position.clone().add({x:.3,y:.02,z:0}),.94);
    });
  }
  if (s.room==='rover-bay' && sana?.bones.handR && repairing(s)) {
    const wrench=make();
    block(wrench,'#f6b648',.054,.25,.052,0,.049,.017);
    block(wrench,'#576275',.135,.075,.066,0,.18,.017);
    for (const sign of [-1,1]) block(wrench,'#a6b1bf',.039,.08,.055,.05*sign,.235,.017);
    const torch=make();
    block(torch,'#393449',.085,.09,.23,0,0,.035);
    block(torch,'#ef8b3a',.132,.13,.1,0,0,.149);
    light(torch,0xfff2c5,.057,0,0,.201);
    const pool=new T.Mesh(new T.CircleGeometry(.48,24),new T.MeshBasicMaterial({
      color:0xffd98a,transparent:true,opacity:.3,depthWrite:false,blending:T.AdditiveBlending}));
    pool.rotation.x=-Math.PI/2; group.add(pool);
    tasks.push((state,speaker,phone,moment)=>{
      const work=!sana.path && !speaker && sana.task?.kind==='repair';
      attach(sana,wrench,local(sana,-.22,work ? .51 : .77,work ? .55 : .22));
      wrench.rotateX(work ? 1.19+.4*Math.sin(stage.t*11) : .45);
      torch.visible=pool.visible=state.memories.includes('torch') && !me.path && !phone && !!me.bones.handR;
      if (!torch.visible) return;
      attach(me,torch,local(me,-.19,.87,.35));
      pool.position.set(sana.root.position.x,.021,sana.root.position.z-.39);
      pool.scale.set(1,.65,1);
      torch.lookAt(pool.position);
    });
  }
  if (tasks.length) stage.scene.add(group);
  return {
    frame(state,speaker,phone,moment) {
      blend=eased(stage.t-last,8);
      last=stage.t;
      for (const task of tasks) task(state,speaker,phone,moment);
    },
    dispose(){ releaseProp(group); },
  };
}

// Guide a single cup between the table and a hand. The hand travels out
// before the cup lifts, and remains on the handle until it has landed.
export function teaInHand(actor,cup,table,lift,grip) {
  const rest=new T.Vector3(...table);
  const palm=local(actor,-.2,actor.seated ? .68 : .86,.32);
  const goal=rest.clone().lerp(palm,lift);
  goal.y+=.12*Math.sin(lift*Math.PI);
  const offset=new T.Vector3(-.08,0,.035).applyQuaternion(actor.root.quaternion);
  reach(actor,'R',goal.clone().sub(offset),grip);
  const hand=actor.bones.handR;
  if (hand) goal.lerp(point(hand).add(offset),ease(0,.52,lift));
  cup.position.copy(goal);
  cup.rotation.y=-1.45*lift+actor.yaw*lift;
}
