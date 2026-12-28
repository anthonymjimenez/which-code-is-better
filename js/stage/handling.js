// Attach small props in world space after the skeleton has been evaluated.
// A wrist can turn independently of a full cup. Keep the handle at the glove.
import * as T from '../vendor/three.js';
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
