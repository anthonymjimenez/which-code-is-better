import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../js/vendor/three.js';
import {riseAt,gait,heelContact,conversationFrame} from '../js/stage/contact.js';
import {reach,coffeePass,paperHouse,showHouse,releaseProp} from '../js/stage/handling.js';

test('wake up at the pillow, sit on the edge and step down onto the floor',()=>{
  const sample=t=>riseAt(t,-2.45,-.64,.66);
  const start=sample(0), seated=sample(1.1), done=sample(2);
  assert.equal(start.tuck,1);
  assert.equal(start.shadow,0);
  assert.ok(start.x-.55 < -3.5);
  assert.ok(seated.z > -1.2 && seated.y>=.99 && seated.pitch<.1);
  assert.equal(seated.tuck,0);
  assert.ok(done.done && Math.abs(done.z+.64)<.001);
  assert.equal(done.shadow,1);
  assert.ok(Math.abs(done.y-.66)<.001 && done.pitch<.001);
});

test('two footfalls per stride at different frame rates, no sound when stationary',()=>{
  for (const frames of [10,24,30,60,144]) {
    const feet=[];
    for (let i=0;i<frames;i++) {
      const side=heelContact(i/frames,1/frames);
      if(side!==null) feet.push(side);
    }
    assert.deepEqual(feet,[0,1]);
  }
  assert.equal(heelContact(.25,0),null);
  assert.ok(gait(.25,1,0,true).shift > 0 && gait(.75,1,0,true).shift < 0);
});

test('the portrait camera fits both sides of a conversation',()=>{
  for(const pair of [[34,76],[25,39],[44,54],[8,93],[69,76]]) {
    const {scale,origin}=conversationFrame(...pair);
    for(const mark of pair) {
      const screen=origin+(mark-origin)*scale;
      assert.ok(screen>=4 && screen<=96);
    }
  }
});

const pos=o=>o.getWorldPosition(new T.Vector3());
function actor(x,yaw) {
  const root=new T.Group(), bones={};
  root.position.x=x; root.rotation.y=yaw;
  for(const side of ['L','R']) {
    const arm=bones['upper_arm'+side]=new T.Bone();
    const elbow=bones['forearm'+side]=new T.Bone();
    const wrist=bones['hand'+side]=new T.Bone();
    root.add(arm); arm.add(elbow); elbow.add(wrist);
    arm.position.set(side==='L' ? .16 : -.16,1,0);
    elbow.position.y=-.2; wrist.position.y=-.16;
  }
  return {root,bones,rot(name,q) {
    const b=bones[name];
    const w=b.getWorldQuaternion(new T.Quaternion()).premultiply(q);
    b.quaternion.copy(b.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(w));
  }};
}

test('a turned actor can reach for a cup without stretching the arm',()=>{
  const a=actor(-1,.67), {upper_armL:arm,forearmL:elbow,handL:hand}=a.bones;
  const goal=pos(arm).add(new T.Vector3(.21,-.12,.15));
  reach(a,'L',goal,1);
  assert.ok(goal.distanceTo(pos(hand))<.0001);
  reach(a,'L',new T.Vector3(9,4,3),1);
  assert.ok(Math.abs(pos(arm).distanceTo(pos(elbow))-.2)<.0001);
  assert.ok(Math.abs(pos(elbow).distanceTo(pos(hand))-.16)<.0001);
});

test('one upright cup moves from commander to player and all temporary props leave the scene',()=>{
  const room={scene:new T.Scene(),t:0}, a=actor(.49,-.35), b=actor(-.49,.87);
  const pass=coffeePass(room,a,b);
  pass.offer(); room.t=1.5; pass.update();
  const cup=room.scene.children[0];
  const before=cup.position.x;
  let contacts=0;
  pass.accept(()=>contacts++);
  room.t=1.7; pass.update();
  assert.equal(contacts,0);
  room.t=2; pass.update();
  room.t=3; pass.update();
  assert.equal(contacts,1);
  assert.equal(room.scene.children.length,1);
  assert.ok(cup.position.x<before);
  assert.equal(cup.rotation.x,0);
  pass.dispose();
  const model=paperHouse();
  room.scene.add(model); showHouse(a,model,0);
  assert.equal(model.visible,false);
  showHouse(a,model,1.6);
  assert.ok(model.visible && model.userData.lid.rotation.x<-.5);
  releaseProp(model);
  assert.equal(room.scene.children.length,0);
});
