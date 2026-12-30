import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { newGame, sleep, validGame, invite, arrive, creditPim, loadGame, guidedPlace, travel } from '../js/sim.js';
import { remember, person } from '../js/trust.js';
import { roverFixed } from '../js/story-rules.js';
import { PLACES } from '../js/mars-data.js';
import { detail } from '../js/threads.js';
import { t } from '../js/script.js';
import { available, collect, count, arrange, catalogued, nextSite, findAt, specimens } from '../js/fieldwork.js';

const start={...newGame({name:'Rae',who:'you3'}),sat:true,met:true,memories:['seat','coffee','tiny']};
const trip=invite(travel(remember(start,'torch'),'rover-bay'),'pim');
const first=guidedPlace(trip);
const glass=creditPim(collect(arrive(trip,first),first));
const tomorrow=s=>sleep({...s,inBunk:true});
const reload=s=>loadGame(JSON.stringify(s),start.movedIn).state;

test('one early wheel check opens the road without requiring a briefing',()=>{
  assert.equal(roverFixed(start),false);
  assert.ok(roverFixed(trip));
  assert.ok(roverFixed(tomorrow(tomorrow(start))));
  assert.ok(roverFixed({...start,found:[885]}));
  assert.ok(validGame(start));
  assert.equal(collect(trip,first),trip);
  assert.equal(findAt(first),'glass');
  assert.ok(glass.memories.includes('trip:pim'));
  assert.equal(count(reload(glass),'glass'),1);
  assert.equal(collect(glass,first),glass);
  assert.equal(available(glass,first),false);
  assert.ok(available(tomorrow(glass),first));
  assert.equal(count(collect(tomorrow(glass),first),'glass'),2);
});
test('the display borrows a piece and the gift uses it once',()=>{
  const home=arrange(glass,'glass','stand');
  assert.equal(arrange(home,'glass','gift'),home);
  assert.equal(arrange(home,'glass','case'),home);
  const next=reload(tomorrow(home));
  assert.equal(next.field.stand,'glass');
  const gift=reload(arrange(next,'glass','gift'));
  assert.ok(catalogued(gift,'glass'));
  assert.equal(count(gift,'glass'),0);
  assert.equal(gift.field.stand,undefined);
  assert.ok(detail({...gift,room:'quarters'},'locker').line===t('trace.glass'));
  assert.equal(person(gift,'pim').trust,person(next,'pim').trust+5);
  assert.equal(person(gift,'pim').messages[0].id,'windows');
  const again=collect(gift,first);
  assert.equal(arrange(again,'glass','gift'),again);
  const exhibit=reload(arrange(again,'glass','case'));
  assert.deepEqual(exhibit.field.case,['glass']);
  assert.equal(count(exhibit,'glass'),0);
  assert.equal(arrange(exhibit,'glass','stand'),exhibit);
  assert.equal(arrange(exhibit,'glass','case'),exhibit);
});
test('all fifteen landmarks have art, words and a once-per-sol search',()=>{
  let s=trip;
  const seen=new Set();
  for (const place of PLACES) {
    const id=findAt(place);
    assert.ok(existsSync(new URL('../img/finds/'+id+'.svg',import.meta.url)));
    for (const prefix of ['find.','notes.','field.hint.']) assert.doesNotMatch(t(prefix+id),/missing/);
    const suggested=nextSite(s);
    if (seen.size<specimens.length) assert.ok(!seen.has(findAt(suggested)));
    seen.add(findAt(suggested));
    s=reload(collect(arrive(s,suggested),suggested));
  }
  assert.equal(seen.size,specimens.length);
  assert.equal(nextSite(s),undefined);
  assert.ok(nextSite(tomorrow(s)));
  assert.equal(tomorrow(s).field.latest,undefined);
});
test('a corrupted journal does not turn into a broken room',()=>{
  for (const patch of [{picked:null},{bag:{glass:-1}},{case:['glass','glass']},{stand:'coil'},{latest:'unknown'},{picked:{885:12}}]) {
    assert.equal(validGame({...glass,field:{...glass.field,...patch}}),false);
  }
});
