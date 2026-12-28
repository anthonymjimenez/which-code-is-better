import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../js/vendor/three.js';
import { chooseStop, errands, routeFor } from '../js/stage/business.js';
import { idleScenes, opportunities } from '../js/stage/idle.js';

const studio=Object.freeze({room:'meeting',sol:3,resident:true,memories:['news','company']});
const kitchen={room:'kitchen',sol:1,resident:true,sat:false,memories:[]};
function person(who,x,z) {
  const root=new T.Group();
  root.position.set(x,0,z);
  return {who,root,face:'neutral',faceYaw:0,player:false,
    place(u,v){root.position.set(u,0,v);},
    walkTo([u,v],arrive){this.place(u,v);arrive();}};
}
function rehearsal(memory=new Map()) {
  const room={t:0,actors:new Map()}, heard=[], gestures=[], leaving=new Set();
  const marcus=person('marcus',-1,0), wick=person('wick',1,0);
  const cast=new Map([['marcus',marcus],['wick',wick]]);
  const actions=idleScenes(room,cast,memory,(a,action)=>gestures.push([a.who,action]),fx=>heard.push(fx),()=>0);
  function frame(t,blocked=false) {
    room.t=t;
    return actions.frame(studio,blocked,leaving);
  }
  return {frame,heard,gestures,leaving,marcus,wick,actions,start:()=>actions.start(studio,leaving)};
}

test('an idle exchange has a lead, one audible contact and a delayed response',()=>{
  const r=rehearsal();
  assert.ok(r.start());
  assert.equal(r.start(),false);
  assert.deepEqual(r.gestures,[['marcus','tune']]);
  r.frame(.4);
  assert.deepEqual(r.heard,[]);
  r.frame(.6);
  r.frame(.7);
  assert.deepEqual(r.heard,['keys']);
  assert.equal(r.gestures.length,1);
  r.frame(1.2);
  assert.deepEqual(r.gestures[1],['wick','invite']);
  r.frame(5);
  assert.equal(r.actions.active,null);
  assert.equal(r.wick.player,false);
  assert.equal(r.marcus.lookAt,undefined);
});

test('the next visit gets the other side of the exchange, a new game starts fresh',()=>{
  const memory=new Map();
  const first=rehearsal(memory);
  first.start();
  first.frame(5);
  const second=rehearsal(memory);
  second.start();
  assert.equal(second.actions.active.name,'mic');
  const fresh=rehearsal();
  fresh.start();
  assert.equal(fresh.actions.active.name,'level');
});

test('a phone, a conversation or a departure can interrupt without a late reply',()=>{
  for (const event of ['phone','talk','leave']) {
    const r=rehearsal();
    r.start();
    if (event==='talk') r.wick.talk={};
    if (event==='leave') r.leaving.add('marcus');
    r.frame(.2,event==='phone');
    r.frame(1.2);
    assert.equal(r.gestures.length,1);
    assert.deepEqual(r.heard,[]);
    assert.equal(r.marcus.player,false);
    assert.equal(r.actions.active,null);
  }
});

test('an absent, hidden, busy or travelling partner is left alone',()=>{
  for (const patch of [{dead:true},{path:[[0,1]]},{plan:[{}]},{root:{visible:false}}]) {
    const r=rehearsal();
    Object.assign(r.marcus,patch);
    assert.equal(r.start(),false);
  }
  assert.equal(rehearsal().actions.start({...studio,companion:'wick'},new Set()),false);
});

test('Jo leaves the cup scenes alone and can get back to the kettle afterwards',()=>{
  const morning={...kitchen,sol:3,sat:true,memories:['news','honest']};
  for (const place of [undefined,'saved','shared']) {
    assert.equal(opportunities({...morning,place}),undefined);
    assert.equal(routeFor({...morning,place},'jo'),undefined);
  }
  assert.ok(routeFor({...morning,place:'shared',gathering:true},'jo'));
  assert.ok(opportunities({...morning,place:'shared',habitSeen:true}));
  assert.equal(opportunities({...morning,room:'rover-bay'}),undefined);
});

test('the crew avoid occupied marks and missing partners and vary their stops',()=>{
  const jo=person('jo',0,0), me=person('you',4,0);
  const cast=new Map([['jo',jo]]);
  const route=routeFor(kitchen,'jo');
  const pick=(last,roll)=>chooseStop(route,last,cast,me,jo,()=>roll);
  assert.equal(pick(null,0),route[0]);
  assert.equal(pick(route[0],0),route[2]);
  me.place(...route[2][0]);
  assert.equal(pick(route[0],0),undefined);
  cast.set('marcus',person('marcus',2,0));
  assert.equal(pick(route[0],0),route[1]);
  me.place(4,0);
  assert.equal(pick(route[0],0),route[2]);
  assert.equal(pick(route[0],.6),route[2]);
  cast.set('wick',person('wick',3,0));
  assert.equal(pick(route[0],.97),route[3]);
});

test('a return visit can start mid-task without moving the player or changing the save',()=>{
  const memory=new Map(), me=person('you',2,2), jo=person('jo',0,0);
  const room={t:0,nav:{snap:point=>point}};
  const cast=new Map([['jo',jo]]);
  const visit=()=>errands(room,cast,me,kitchen,()=>{},memory,()=>0);
  const first=visit();
  room.t=1;
  first.frame(kitchen,false,null,new Set());
  const position=jo.root.position.clone();
  assert.ok(position.x<0);
  jo.place(0,0);
  visit().resume();
  assert.deepEqual(jo.root.position,position);
  me.root.position.copy(position);
  jo.place(0,0);
  visit().resume();
  assert.equal(jo.root.position.x,0);
  assert.deepEqual(me.root.position,position);
  assert.deepEqual(kitchen.memories,[]);
});

test('Wick can respond after his sip finishes, including a frame that ran long',()=>{
  const r=rehearsal();
  r.wick.sipT=1;
  assert.equal(r.start(),false);
  assert.ok(r.actions.waiting);
  r.wick.sipT=-.012;
  assert.equal(r.start(),true);
  r.frame(1.2);
  assert.equal(r.wick.face,'thinking');
  r.actions.stop();
  assert.equal(r.wick.face,'neutral');
});

test('a passing crewmate gets one glance and keeps moving, then Jo returns to her counter',()=>{
  const jo=person('jo',-2,0), passer=person('sana',3,0), me=person('you',2,1);
  const cast=new Map([['jo',jo],['sana',passer]]);
  const room={t:0}, gestures=[];
  const jobs=errands(room,cast,me,kitchen,(a,action)=>gestures.push(action),new Map(),()=>.8);
  function tick(t) {
    room.t=t;
    jobs.frame(kitchen,false,null,new Set());
  }
  tick(1);
  passer.place(-2,-.56);
  passer.path=[[-3,1]];
  tick(2.6);
  assert.equal(jo.lookAt.x,-2);
  passer.place(-2.2,-.3);
  tick(2.8);
  assert.equal(jo.lookAt.x,-2.2);
  assert.deepEqual(gestures,['prepare','nod']);
  tick(4);
  assert.equal(jo.lookAt.z,-2.25);
  assert.deepEqual(passer.path,[[-3,1]]);
});

test('off-duty crew keep their individual rhythm when a room rebuilds the cast',async()=>{
  const {Director}=await import('../js/stage/director.js');
  const director=new Director({slug:'water'});
  const first=director.habits('deck.marcus');
  const sequence=[first.wait,first.r()];
  director.habits('deck.hab');
  const second=director.habits('deck.marcus');
  assert.notEqual(first.wait,second.wait);
  const replay=new Director({slug:'water'}).habits('deck.marcus');
  assert.deepEqual(sequence,[replay.wait,replay.r()]);
});
