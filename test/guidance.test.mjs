import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, roster, travel, sleep, answerPim, loadGame } from '../js/sim.js';
import { introduction, atHome, suggestion } from '../js/guidance.js';
import { seeCup, savePlace, sharePlace, validTable } from '../js/breakfast.js';
import { remember, person } from '../js/trust.js';
import { display, discover } from '../js/mornings.js';

const now=1e9;
const start=newGame({name:'Inez',who:'you3'},now);
const lead=(s,opts)=>suggestion(s,roster(s,now),opts);
const home=s=>({...s,inBunk:true,breakfast:false,gathering:undefined});
const leave=s=>travel({...s,inBunk:false,pimWaiting:false},'office');
const office={...remember(start,'coffee'),met:true};
const sat={...remember(travel(office,'kitchen'),'seat'),sat:true,breakfast:true,atTable:true};
const next=leave(sleep(home(sat)));
const news=remember(next,'news');
const cup=seeCup(travel(news,'kitchen'));
const final=remember(leave(sleep(home(cup))),'honest');
const place=travel(final,'kitchen');

test('the assistant connects coffee, breakfast and the real note Wick sent',()=>{
  assert.equal(introduction().action,'meet');
  assert.equal(lead(start).action,'okafor');
  assert.equal(lead(travel(start,'water')).room,'office');
  assert.equal(lead(office).room,'kitchen');
  assert.equal(lead(travel(office,'kitchen')).quiet,true);
  assert.equal(lead(sat).action,'pim');
  assert.deepEqual(lead(sat).message,person(sat,'wick').messages.find(m=>m.id==='seat'));
  assert.equal(lead(travel(sat,'lounge')).room,'quarters');
  assert.equal(lead(travel(sat,'quarters')).action,'locker');
  assert.equal(lead(travel({...sat,companion:'pim'},'quarters')).id,'together');
});
test('the wall, knock and sleep keep their own pace',()=>{
  const gift=discover(remember(sat,'tiny'),'tiny');
  assert.equal(lead(gift).action,'bay');
  assert.equal(lead(gift,{passed:true}).action,'home');
  assert.equal(atHome(home(gift)),null);
  const pinned=display(home(gift),'tiny');
  assert.equal(atHome(pinned).action,'sleep');
  const morning=sleep(pinned);
  assert.equal(atHome(morning),null);
  assert.equal(atHome(answerPim(morning)).id,'news');
  assert.equal(atHome(home(start)).action,'enter');
});
test('a detour or reload keeps the lead, including on a late morning',()=>{
  for (const room of ['power','lounge','medical','quarters','rover-bay']) {
    assert.equal(lead(travel(next,room)).room,'office');
    assert.equal(lead(travel(news,room)).room,'kitchen');
    assert.equal(lead(travel(final,room)).room,'kitchen');
  }
  const late=remember({...next,sol:7},'news');
  const restored=loadGame(JSON.stringify(late),now).state;
  assert.equal(lead(restored).id,'cup');
  assert.equal(lead(leave(sleep(home(restored)))).id,'honest');
});
test('breakfast gets the room to itself and the repair remains optional',()=>{
  assert.equal(lead(travel(news,'kitchen')).quiet,true);
  assert.equal(lead(cup).room,'rover-bay');
  const bay=travel(cup,'rover-bay');
  assert.equal(lead(bay).action,'sana');
  assert.equal(lead(bay,{passed:true}).action,'home');
  assert.equal(lead(remember(bay,'torch')).message.id,'torch');
  assert.equal(lead({...bay,sol:2,found:[885]}).action,'home');
  assert.equal(lead(leave(sleep(home(cup)))).id,'honest');
});
test('a second outing is offered once, after breakfast, and can be skipped',()=>{
  const field={bag:{glass:1},picked:{885:1},case:[]};
  const morning={...remember(cup,'torch'),field};
  assert.equal(lead({...news,field}).id,'cup');
  assert.equal(lead(morning).id,'outside');
  assert.equal(lead(morning,{passed:true}).action,'home');
  const bay=travel(morning,'rover-bay');
  assert.equal(lead(bay).action,'cab');
  const second={...field,bag:{glass:1,rose:1},picked:{885:1,890:2}};
  assert.equal(lead({...bay,field:{...second,latest:'rose'}}).id,'unpack');
  assert.equal(lead({...bay,field:second}).id,'tomorrow');
});
test('Wick calls Sana over without a prompt, and the last message waits for Jo',()=>{
  assert.equal(lead(place).quiet,true);
  assert.equal(lead(place).action,'watch');
  const saved=savePlace(place);
  assert.equal(lead(saved).quiet,true);
  assert.equal(lead(travel(saved,'power')).id,'waiting');
  const done=sharePlace(saved);
  assert.equal(lead(done).message.id,'company');
  assert.equal(lead(done).action,'file');
  assert.equal(atHome(home(done)),null);
  assert.equal(lead(leave(home(done))).id,'again');
  const returned={...done,habitSeen:true};
  assert.equal(lead(returned),null);
  assert.equal(validTable(returned),true);
  assert.equal(validTable({...place,habitSeen:true}),false);
  assert.equal(validTable({...done,habitSeen:'no'}),false);
});
test('asking again never awards trust and every cue has an editable line',()=>{
  const homeward=remember(sat,'tiny');
  const third=leave(sleep(home(cup)));
  for (const s of [start,office,sat,{...sat,companion:'pim'},homeward,remember(homeward,'visit:house'),
    next,news,cup,remember(cup,'torch'),third,final,place,savePlace(place),sharePlace(savePlace(place))]) {
    const before=JSON.stringify(s);
    for (const state of [s,...['quarters','power','kitchen','rover-bay'].map(room=>travel(s,room))]) {
      for (const item of [introduction(),lead(state),lead(state,{passed:true}),atHome(home(state))].filter(Boolean)) {
        assert.doesNotMatch(item.line,/\[missing/);
        assert.doesNotMatch(item.label,/\[missing/);
      }
    }
    assert.equal(JSON.stringify(s),before);
  }
});

test('only the two distant searches lead through the map',()=>{
  assert.ok(lead(cup).onMap);
  assert.ok(lead(travel(sat,'water')).onMap);
  for (const state of [office,sat,travel(sat,'quarters'),travel(cup,'rover-bay'),place])
    assert.equal(lead(state).onMap,false);
});
