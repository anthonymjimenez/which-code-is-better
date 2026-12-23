import test from 'node:test';
import assert from 'node:assert/strict';
import { AVATARS } from '../js/avatar.js';
import { crew, task, roster, validShift, advance, travel, newShift, allowed } from '../js/shift.js';
import { person, remembers, remember, ties, candid, crewRead, recall } from '../js/relationships.js';
import { cue, aside, overheard, invitation } from '../js/crew-scenes.js';
import { available } from '../js/trust-view.js';
import { FACES } from '../js/stage/speech.js';

const start = (who='you1') => newShift({name:'Kit',who,greeting:'late'});
const reload = s => JSON.parse(JSON.stringify(s));
const act = (s,id) => {
  const job=task(s);
  assert(allowed(s,job.room),id);
  const here = travel(s,job.room);
  const next=advance(here,id);
  assert.notEqual(here,next,id);
  assert(validShift(reload(next)),id);
  return reload(next);
};
test('the former intern meets only Okafor in Codebase, then inherits Perfect AI at breakfast',()=>{
  const s=start();
  assert.deepEqual(Object.keys(roster(s)).filter(k=>roster(s)[k][0]==='office'),['okafor']);
  assert(remembers(s,'late'));
  const crowd=['accept','bring'].reduce(act,s);
  assert(!available(crowd));
  assert(Object.values(roster(crowd)).every(([room])=>room==='kitchen'));
  assert(available(act(crowd,'introduce')));
  assert(!roster(crowd).pim);
});
test('each uniform has two different first impressions; hearing people out can reverse them',()=>{
  const comments=new Set();
  for (const who of AVATARS) {
    const s=start(who);
    for (const id of ['jo','marcus']) comments.add(person(s,id).messages[0].line);
    const friend=['listenJo','listenMarcus','bridge','manual','sign'].reduce(remember,s);
    assert(candid(friend));
    assert(person(friend,'jo').trust>person(s,'jo').trust);
    assert(!candid(['order','trace','delegate','sign'].reduce(remember,s)));
    assert.equal(cue(friend,'silenceOrSpeak').who,'marcus');
    assert.equal(cue(remember(s,'order'),'silenceOrSpeak').who,'jo');
  }
  assert.equal(comments.size,8);
});
test('private evidence, disclosure, and repair are separate; repeated chats cannot farm points',()=>{
  const s=start();
  const canQuote=x=>cue(x,'initials').options.some(([,next])=>next==='leak');
  assert(!canQuote(s)); assert(canQuote({...s,seenDM:true}));
  const q=remember(s,'quote');
  assert.equal(aside(q,'marcus'),'apologise');
  assert.equal(remember(q,'quote'),q);
  assert.equal(remember(q,'listenMarcus'),q);
  const repaired=remember(q,'apology');
  assert.notDeepEqual(ties(q),ties(repaired));
  assert(person(repaired,'marcus').trust<person(s,'marcus').trust);
  assert(person(repaired,'marcus').trust>person(q,'marcus').trust);
  assert.deepEqual(person(reload(repaired),'marcus'),person(repaired,'marcus'));
  assert(!validShift({...s,memories:['manual','trace']}));
  assert(!validShift({...s,memories:['constructor']}));
});
test('accurate team averages and evidence stay in sync with each choice',()=>{
  const s=['direct','listenJo','screw','manual','mentor','sign','returnNote'].reduce(remember,start());
  const read=crewRead(s,Object.keys(crew));
  assert.equal(read.trust,Math.round(read.people.reduce((sum,p)=>sum+p.trust,0)/read.people.length));
  assert(read.messages.every(m=>crew[m.who] && crew[m.to] && m.line && m.read));
  assert.equal(read.messages[0].id,'returnNote');
  for (const p of read.people) assert.equal(p.trust,p.base+p.messages.reduce((sum,m)=>sum+m.trust,0));
  assert.deepEqual(crewRead(reload(s),Object.keys(crew)),read);
});
test('older shift saves keep their choices and do not acquire conversations retroactively',()=>{
  const old={name:'Kit',who:'you1',room:'quarters',step:'round',cover:'trace',partner:'mentor'};
  assert(validShift(old));
  const next=recall(old);
  assert.deepEqual(next.memories,['trace','mentor']);
  assert.deepEqual(recall(next),next);
  assert(!remembers(next,'order'));
});
test('all briefing locations, sponsors and responses work, including shared cleanup',()=>{
  for (const cover of ['manual','trace']) for (const partner of ['mentor','delegate'])
  for (const space of ['stay','move']) for (const testimony of ['floor','shield'])
  for (const decision of ['review','publish']) for (const style of ['bridge','order','neutral']) {
    let s=['accept','bring','introduce'].reduce(act,start());
    s=['checkIn','release'].reduce(act,remember(s,'listenJo'));
    if (style==='bridge') s=['listenJo','listenMarcus','bridge','screw'].reduce(remember,s);
    if (style==='order') s=remember(s,'order');
    s=['hear',cover,cover==='manual'?'savePlate':'back','pull','knock','listen','trial','invite','snap',partner,...(partner==='mentor'?['repair']:[]),'sign','serve','ask'].reduce(act,s);
    if (style==='bridge') {
      assert(remembers(s,'returnNote'));
      assert.equal(roster(s).jo[0],roster(s).marcus[0]);
    }
    s=['book',space].reduce(act,s);
    if (style==='bridge' || space==='move') assert.equal(s.step,'check');
    else s=act(s,'ready');
    s=act(s,'finish');
    const place=space==='move'?'office':'meeting';
    assert.equal(task(s).room,place);
    assert(Object.values(roster(s)).every(([room])=>room===place));
    for (const who of Object.keys(crew)) {
      if (who!=='okafor') assert(cue(s,aside(s,who)).line,who);
    }
    s=act(s,testimony);
    assert.equal(roster(s).pim[0]===place,testimony==='floor');
    assert.equal(cue(s,'minutes').who,testimony==='floor'?'pim':'sana');
    s=act(s,decision);
    assert.equal(s.step,'clear');
    assert.equal(task(s).target,'goggles');
    assert(remembers(s,decision));
    for (const who of Object.keys(crew)) assert(cue(s,aside(s,who)).line);
  }
});
test('all cue branches lead to a reply or a room, with known faces and speakers',()=>{
  const walk=(s,id,trail=[])=>{
    assert(!trail.includes(id),id);
    const c=cue(s,id);
    assert(crew[c.who] && c.line && FACES[c.mood],id);
    for (const [label,next,key] of c.options) {
      assert(label);
      const after=remember(s,key);
      if (key) assert(remembers(after,key),key);
      if (next) walk(after,next,[...trail,id]);
    }
  };
  const s={...start(),seenDM:true};
  for (const key of ['welcome','recruit','argument','vent','audit','priya','heel','tin','plate','toastGift','initials','pencil','privacy','receipt','quiet','crewHelp','circle','minutes']) walk(s,key);
  walk(['listenMarcus','listenJo'].reduce(remember,s),'receipt');
  walk(remember(s,'floor'),'minutes');
  walk(remember(s,'quote'),'apologise');
  assert.deepEqual(overheard(s),[['okafor','Morning, Kit!']]);
});

test('the whole queue stays for the dispute. A real conversation unlocks the lever',()=>{
  const s=['accept','bring','introduce'].reduce(act,start());
  assert.equal(s.step,'huddle');
  assert.equal(advance(s,'checkIn'),s);
  assert.equal(advance(s,'release'),s);
  assert.equal(aside(s,'jo'),'heel');
  assert.equal(aside(s,'marcus'),'initials');
  for (const [question,memory] of [['heel','listenJo'],['initials','listenMarcus'],['initials','quote']]) {
    const option=cue({...s,seenDM:true},question).options.find(o=>o[2]===memory);
    let a=remember(s,option[2]);
    let c=cue(a,option[1]);
    if (memory==='quote') c=cue(a,c.options[0][1]);
    assert.equal(c.options[0][3],'checkIn');
    for (const action of ['checkIn','release','hear']) {
      a=act(a,action);
      assert.equal(Object.values(roster(a)).filter(([room])=>room==='kitchen').length,6);
    }
  }
});
test('each breakfast assignment sends you to its own crew and saves a distinct consequence',()=>{
  const intro=['accept','bring','introduce'].reduce(act,start());
  const choice=['checkIn','release','hear'].reduce(act,remember(intro,'listenJo'));
  for (const [path,room,key,personId] of [['manual','lounge','bowl','sana'],['trace','quarters','trace','marcus']]) {
    const s=act(choice,path);
    assert.equal(task(s).room,room);
    assert.equal(roster(s)[personId][0],room);
    assert.equal(advance(travel(s,room),path==='manual'?'back':'savePlate').step,'handoff');
    const scene=cue(s,key);
    assert.equal(scene.who,personId);
    for (const [,,,action] of scene.options) {
      const a=act(s,action);
      assert.equal(person(a,personId).messages[0].id,action);
      assert.equal(task(a).target,'locker');
    }
  }
});
test('the handover leaves the flight errand optional until picked up',()=>{
  const s=recall({name:'Sam',who:'you2',step:'clear',space:'stay',cover:'manual',partner:'mentor',room:'meeting'});
  assert(validShift(s));
  assert(task(s).optional);
  assert(!task(act(s,'collect')).optional);
});

test('asking for the other side keeps mediation in the kitchen and honours a promised signature',()=>{
  for (const first of ['listenJo','listenMarcus']) {
    const second = first==='listenJo'?'listenMarcus':'listenJo';
    const s=['checkIn','release'].reduce(act,remember(['accept','bring','introduce'].reduce(act,start()),first));
    const option=cue(s,'options').options.find(o=>o[2]===second);
    assert(option);
    const heard=reload(remember(s,option[2]));
    const other=cue(heard,option[1]);
    assert.equal(other.who,first==='listenJo'?'marcus':'jo');
    const resume=other.options[0][1];
    assert.equal(resume,'options');
    assert(cue(heard,resume).options.some(o=>o[2]==='bridge'));
    const truce=['hear','trace'].reduce(act,remember(heard,'bridge'));
    const handoff=travel(truce,'quarters');
    assert.deepEqual(cue(handoff,'trace').options.map(o=>o[3]),['back']);
    assert.equal(advance(handoff,'solo'),handoff);
    assert(remembers(act(handoff,'back'),'back'));
  }
});

test('breakfast pays off the last bowl or the note before the invitation to Medical',()=>{
  const base={...start(),room:'kitchen',step:'toast',partner:'mentor',cover:'manual'};
  const split=remember(base,'savePlate'), full=remember(base,'serveAll');
  assert.notEqual(cue(split,'plate').line,cue(full,'plate').line);
  for (const [s,key] of [[split,'plate'],[full,'plate'],[remember(split,'screw'),'note']]) {
    const beat=cue(s,key);
    assert.equal(beat.who,'pim');
    assert.equal(roster(s).jo[0],s.room);
    const request=cue(s,beat.options[0][1]);
    assert.equal(request.who,'sana');
    assert.equal(roster(s).sana[0],s.room);
    const after=act(s,request.options[0][3]);
    assert.equal(task(after).room,'medical');
    assert.equal(remembers(after,'returnNote'),key==='note');
  }
});

test('crew start conversations once, in person, and respect a closed or paused exchange',()=>{
  const scenes=[
    ['brief','office','okafor'],['gather','kitchen','jo'],['breakfast','kitchen','wick'],
    ['handoff','lounge','sana','manual'],['handoff','quarters','marcus','trace'],
    ['photo','office','pim'],['toast','kitchen','pim'],['quiet','medical','sana'],
    ['listen','lounge','jo','manual'],['listen','lounge','marcus','trace'],
  ];
  for (const [step,room,who,cover='manual'] of scenes) {
    const s={...start(),step,room,cover,partner:'mentor'};
    const call=invitation(s);
    assert.equal(call.who,who);
    assert.equal(roster(s)[who][0],room,step);
    assert.equal(invitation(reload({...s,called:step})),undefined);
    assert.equal(invitation({...s,cursors:{[step+'-scene']:'next'}}),undefined);
    assert.equal(invitation({...s,room:'power'}),undefined);
    if (call.scene) assert.equal(cue(s,call.scene).who,who);
  }
  const photo=remember({...start(),step:'photo'},'pencil');
  assert(!invitation(photo));
  const b={...start(),room:'kitchen',step:'breakfast'};
  const lift=cue(b,invitation(b).scene).options[0][3];
  assert.equal(advance(b,lift).step,'safety');
});

test('who gets the floor first changes both private reactions and their next conversation',()=>{
  const s=['accept','bring'].reduce(act,start());
  const responses=cue(s,'argument').options;
  assert.deepEqual(responses.map(o=>o[2]),['foodFirst','logFirst']);
  for (const [,next,id] of responses) {
    const a=remember(s,id);
    const chosen=id==='foodFirst'?'jo':'marcus';
    assert.equal(cue(a,next).who,chosen);
    const huddle=act(a,'introduce');
    for (const who of ['jo','marcus']) {
      const p=person(huddle,who);
      assert.equal(p.messages[0].id,id);
      assert.equal(p.trust>p.base,who===chosen);
      assert.equal(p.messages.at(-1).id,'first');
    }
    const key=aside(huddle,chosen);
    assert.notEqual(cue(huddle,key).line,cue(s,key).line);
    assert.equal(remember(huddle,id==='foodFirst'?'logFirst':'foodFirst'),huddle);
  }
});
