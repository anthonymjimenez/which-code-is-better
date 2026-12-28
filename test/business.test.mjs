import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../js/vendor/three.js';
import { beside, doorway, errands, partner, routeFor } from '../js/stage/business.js';
import { teaInHand } from '../js/stage/handling.js';
import { makeNav } from '../js/stage/nav.js';

const breakfast={resident:true,sol:1,room:'kitchen',sat:false};
const floor={x:[-4,4],y:[-3,3]};
function person(who) {
  return {
    who,root:new T.Group(),bones:{},yaw:0,
    play(clip) { this.clip=clip; },
    walkTo(dest,done) { this.path=[dest]; this.then=done; },
    arrive() {
      const [x,z]=this.path[0];
      this.root.position.set(x,0,z);
      this.path=null;
      this.then();
    },
  };
}

test('routines respect story beats, companions, and the finished rover',()=>{
  assert.ok(routeFor(breakfast,'jo'));
  assert.equal(routeFor({...breakfast,sat:true,sol:2},'jo'),undefined);
  assert.equal(routeFor({...breakfast,listening:true},'marcus'),undefined);
  const tour={...breakfast,room:'quarters',companion:'pim',showingModel:true};
  assert.ok(routeFor(tour,'pim'));
  assert.equal(routeFor({...tour,memories:['tiny']},'pim'),undefined);
  const bay={...breakfast,room:'rover-bay',sol:2};
  assert.ok(routeFor(bay,'sana'));
  assert.equal(routeFor({...bay,found:['rock']},'sana'),undefined);
  assert.equal(routeFor({...bay,sol:3},'sana'),undefined);
});

test('a private exchange only involves its visible participants',()=>{
  const cast=new Map(['wick','sana','marcus'].map(id=>[id,person(id)]));
  cast.get('sana').root.visible=false;
  assert.equal(partner('kitchen','wick',cast),undefined);
  cast.get('sana').root.visible=true;
  assert.equal(partner('kitchen','wick',cast),'sana');
  assert.equal(partner('meeting','wick',cast),'marcus');
  cast.set('jo',person('jo'));
  assert.equal(partner('kitchen','sana',cast,'cup'),'jo');
  assert.equal(partner('kitchen','sana',cast,'company'),'wick');
});

test('work pauses for conversations, a nod gets an answer, inviting someone cancels only their errand',()=>{
  const jo=person('jo'), marcus=person('marcus'), room={t:0}, beats=[];
  const cast=new Map([['jo',jo],['marcus',marcus]]);
  const jobs=errands(room,cast,person('you'),breakfast,(a,kind)=>beats.push([a.who,kind]));
  function frame(time,busy=false,speaker) {
    room.t=time;
    jobs.frame(breakfast,busy,speaker,new Set());
  }
  frame(1,true);
  frame(2,false,'jo');
  assert.ok(!jo.path && !marcus.path);
  frame(3);
  jo.arrive();
  marcus.arrive();
  frame(3.5);
  assert.deepEqual(beats.at(-1),['jo','nod']);
  assert.equal(jo.lookAt.x,marcus.root.position.x);
  frame(5);
  assert.equal(jo.lookAt.z,-2.25);
  frame(12);
  const finish=jo.then;
  jobs.update({...breakfast,companion:'jo'});
  assert.equal(jo.path,null);
  assert.equal(jo.clip,'idle');
  assert.ok(marcus.path);
  assert.equal(jobs.owns('jo'),false);
  jobs.update(breakfast);
  finish();
  assert.equal(jo.lookAt,null);
  assert.ok(jobs.owns('jo'));
});

test('walkers route around people without leaving invisible obstacles or closing a narrow aisle',()=>{
  const nav=makeNav({floor,wing:0});
  const a=[-2,0],b=[2,0];
  assert.ok(nav.find(a,b,[[0,0]]).length>2);
  assert.deepEqual(nav.find(a,b),[a,b]);
  const aisle=makeNav({floor:{x:floor.x,y:[-.3,.3]},wing:0});
  assert.deepEqual(aisle.find(a,b,[[0,0]]),[a,b]);
});

test('a companion leaves space for the player, fixtures, and another person',()=>{
  const nav=makeNav({floor,wing:0,foot:[{rect:[-1.4,-.6,-1,1]}]});
  const [x,z]=beside(nav,[0,0],[-2,0],[[1,0]]);
  assert.ok(nav.free([x,-z]));
  assert.ok(Math.hypot(x,z)>=.8);
  assert.ok(Math.hypot(x-1,z)>=.83);
  assert.ok(doorway('office',-1)[0]<50);
  assert.ok(doorway('office',1)[0]>50);
});

test('the same cup moves from table to glove and back without drifting',()=>{
  const a=person('sana'), cup=new T.Group(), rest=[.315,.985,.27];
  a.root.position.set(.5,.496,.9);
  a.bones.handR=new T.Group();
  a.bones.handR.position.set(.39,1.12,1.1);
  teaInHand(a,cup,rest,1,1);
  assert.ok(cup.position.distanceTo(a.bones.handR.position)<.1);
  teaInHand(a,cup,rest,0,0);
  assert.deepEqual(cup.position.toArray(),rest);
  assert.equal(cup.rotation.y,0);
});
