// The shared breakfast, Sols 2 and 3, without a browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, loadGame, travel, roster, sleep, validGame, SAVE_VERSION } from '../js/sim.js';
import { table, unfinished, gathered, seeCup, savePlace, sharePlace } from '../js/breakfast.js';
import { lines, message, greeting } from '../js/breakfast-script.js';
import { conversation } from '../js/mornings.js';
import { person, remember } from '../js/trust.js';
import { frameStep } from '../js/stage/contact.js';

const now = 1e9;
const reload = s => loadGame(JSON.stringify(s),now).state;
const cast = (s,at=now) => Object.entries(roster(s,at)).filter(([,v]) => v[0]==='kitchen').map(([id]) => id).sort();
const sat = (sol=1) => ({...remember(newGame({name:'Ari',who:'you2'},now),'seat'),sat:true,sol});
const morning = sol => {
  if (sol===1) return sat(1);
  const news = remember(sat(2),'news');
  return sol===2 ? news : remember({...news,sol},'honest');
};
const kitchen = sol => travel(morning(sol),'kitchen');

test('Sol 1 is untouched, Sol 2 has the late cup, Sol 3 has the place',() => {
  assert.deepEqual([1,2,3,9].map(sol => table(morning(sol))),[null,'cup','place','place']);
});
test('Wick always welcomes you before you can welcome anyone',() => {
  const s = {...kitchen(3),sat:false};
  assert.equal(table(s),null);
  assert.equal(savePlace(s),s);
  const justSat = {...s,sat:true,breakfast:true};
  assert.equal(table(justSat),null,'not during the visit where you first sit');
  assert.equal(table(travel(travel(justSat,'office'),'kitchen')),'place','on the next visit');
});
test('the cast holds still through every shift change',() => {
  for (const sol of [2,3]) for (let slot=0;slot<80;slot++)
    assert.deepEqual(cast(kitchen(sol),now+slot*240000),['jo','sana','wick']);
  assert.ok(!gathered({...kitchen(3),inBunk:true}));
  assert.ok(!gathered(travel(kitchen(3),'medical')));
});
test('a companion is a witness, and a featured guest is never shown twice',() => {
  assert.deepEqual(cast({...kitchen(3),companion:'pim'}),['jo','pim','sana','wick']);
  assert.deepEqual(cast({...kitchen(3),companion:'sana'}),['jo','sana','wick']);
});
test('the cup is seen once, and missing it never blocks the third morning',() => {
  const seen = reload(seeCup(kitchen(2)));
  assert.ok(seen.cupSeen && gathered(seen));
  assert.equal(table(seen),null);
  const out = travel(seen,'office');
  assert.ok(!out.gathering);
  assert.equal(table(travel(out,'kitchen')),null);
  assert.equal(table(morning(3)),'place');
});
test('Wick’s signal survives walking out',() => {
  const saved = reload(savePlace(kitchen(3)));
  assert.equal(saved.place,'saved');
  const back = reload(travel(travel(saved,'power'),'kitchen'));
  assert.equal(table(back),'company');
  assert.ok(unfinished(back));
  assert.deepEqual(cast(back),['jo','sana','wick']);
});
test('sharing counts once, and the habit outlasts it',() => {
  const before = savePlace(kitchen(3)), done = reload(sharePlace(before));
  assert.equal(person(done,'sana').trust,person(before,'sana').trust+4);
  assert.equal(sharePlace(done),done);
  assert.equal(savePlace(done),done);
  assert.deepEqual(done.wall,before.wall,'the wall belongs to the player');
  const later = reload(sleep({...travel(done,'office'),inBunk:true}));
  assert.equal(table(later),'habit');
  assert.ok(!unfinished(later) && !later.gathering);
});
test('nothing happens from another room',() => {
  for (const [f,s] of [[seeCup,kitchen(2)],[savePlace,kitchen(3)],[sharePlace,savePlace(kitchen(3))]]) {
    const away = travel(s,'office');
    assert.equal(f(away),away);
  }
});
test('ordinary kitchen chatter steps aside',() => {
  for (const sol of [2,3]) assert.deepEqual(conversation(kitchen(sol),new Set(['jo','wick','pim','sana'])),[]);
});
test('an empty script still plays, and an unwritten message is never shown blank',() => {
  const done = sharePlace(savePlace(kitchen(3))), sent = person(done,'sana').messages;
  assert.ok(sent.every(m => m.line.trim()));
  assert.equal(sent.some(m => m.id==='company'),!!message.said);
  // Length is the writer's call: node tools/script.mjs notes it, and nothing fails over it.
  for (const [id,{who}] of Object.entries(lines)) assert.ok(['jo','sana','wick'].includes(who),id);
});
test('a version 4 save loads, keeps everything and can reach breakfast',() => {
  const old = {...sat(3),v:4,wall:['seat'],room:'kitchen'};
  const loaded = reload(old);
  assert.deepEqual(loaded,{...old,v:SAVE_VERSION});
  assert.equal(table(loaded),null,'no ending before the news');
  const news = reload(remember(loaded,'news'));
  assert.equal(table(news),'cup');
  const tomorrow = reload(sleep({...travel(news,'office'),inBunk:true}));
  assert.equal(table(tomorrow),null,'wait for the follow-up');
  assert.equal(table(remember(tomorrow,'honest')),'place');
});
test('an impossible breakfast is rejected',() => {
  const s = kitchen(3);
  for (const patch of [{place:'x'},{place:'shared'},{place:'saved',sat:false},{place:'saved',sol:2},{cupSeen:1},{gathering:'yes'}])
    assert.ok(!validGame({...s,...patch}),JSON.stringify(patch));
});
test('a frame that starts before the stage mounted cannot run time backwards',() => {
  assert.deepEqual([-1.5,-.028,0,.016,2].map(frameStep),[0,0,0,.016,.05]);
});

test('a late first breakfast still gets the notice, a night and a place in order',() => {
  const before = {...sat(6),sat:false,memories:[]};
  const oldShift = roster(before,now+3600000);
  for (const id of ['wick','jo','pim','marcus']) assert.equal(oldShift[id][0],'kitchen');
  const seated = {...sat(6),room:'kitchen',breakfast:true};
  assert.equal(table(seated),null);
  const office = travel(seated,'office');
  assert.equal(table(office),null);
  const news = reload(remember(office,'news'));
  assert.equal(news.noticeSol,6);
  assert.equal(table(news),'cup');
  const rested = reload(sleep({...news,inBunk:true}));
  assert.equal(table(rested),null);
  assert.equal(table(remember(rested,'honest')),'place');
  assert.equal(validGame({...rested,noticeSol:9}),false);
  assert.equal(validGame({...rested,noticeSol:2.5}),false);
});

test('Jo and Wick are both present to set the table without a second invitation',()=>{
  const shared=sharePlace(savePlace(kitchen(3)));
  const again=travel(travel(shared,'office'),'kitchen');
  assert.equal(again.gathering,undefined);
  for (const state of [again,reload({...again,habitSeen:true})]) {
    for (let slot=0;slot<25;slot++) {
      const here=cast(state,now+slot*240000);
      assert.ok(here.includes('jo') && here.includes('wick'));
    }
    assert.equal(state.memories.filter(id=>id==='company').length,1);
    assert.equal(savePlace(state),state);
  }
});

test('night signals and repair credit carry over independently and never gate breakfast',()=>{
  for (const signalled of [undefined,true]) for (const helped of [true,false]) {
    const start={...kitchen(3),signalled,photoOffered:true,wall:['seat']};
    const s=reload(helped ? remember(start,'torch') : start);
    assert.equal(greeting(s,'place.saved'),signalled ? 'place.blink' : 'place.saved');
    assert.equal(greeting(s,'company.pause'),helped ? 'company.beam' : 'company.pause');
    const shared=reload(sharePlace(savePlace(s)));
    assert.equal(shared.place,'shared');
    assert.deepEqual(shared.wall,['seat']);
    assert.equal(shared.memories.includes('torch'),helped);
  }
});
