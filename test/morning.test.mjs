import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {newGame,moveIn,loadGame,travel,settle,rooms,allowed,roster,invite,validGame,sleep,answerPim} from '../js/sim.js';
import {conversation,keepsakes,pins,display,discover} from '../js/mornings.js';
import {upcoming,active,hear} from '../js/conflicts.js';
import {person,remember,yourStyle} from '../js/trust.js';
import {cadence} from '../js/bubble.js';
import {t} from '../js/script.js';

const now=1e9;
const start=()=>newGame({name:'Ari',who:'you2'},now);
const reload=s=>loadGame(JSON.stringify(s),now).state;
const local=s=>new Set(Object.entries(roster(s,now)).filter(([,v])=>v[0]===s.room).map(([id])=>id));
test('the first morning can be spent exploring every room without a verdict',()=>{
  let s=start();
  for (const room of Object.keys(rooms)) {
    assert.ok(allowed(s,room));
    s=reload(travel(s,room));
    assert.equal(s.room,room);
    assert.equal(s.ended,undefined);
    assert.deepEqual(s.memories,[]);
    assert.ok(conversation(s,local(s)).every(([who])=>local(s).has(who)));
  }
});
test('the first seat changes trust and what Wick says, once',()=>{
  const s=travel(start(),'kitchen');
  assert.deepEqual([...local(s)].sort(),['jo','marcus','pim','wick']);
  assert.equal(active(s,now),null);
  const sat=discover(remember({...s,sat:true,atTable:true,breakfast:true},'seat'),'seat');
  assert.equal(yourStyle(sat),t('summary.seat'));
  assert.equal(person(sat,'wick').trust,person(s,'wick').trust+7);
  assert.equal(remember(sat,'seat'),sat);
  if (t('seat.aside.0')) assert.ok(conversation(sat,local(sat)).some(([who,,mood])=>who==='wick' && mood==='quiet'));
  assert.deepEqual(local({...sat,atTable:false}),local(sat));
  const walk=travel(invite(sat,'pim'),'quarters');
  assert.ok(local(walk).has('pim'));
  assert.ok(!walk.atTable && !walk.breakfast);
  assert.equal(roster(walk,now).wick[0],'meeting');
});
test('a private collection and a smaller wall survive reload independently',()=>{
  let s=start();
  for(const id of Object.keys(keepsakes)){
    assert.ok(existsSync('img/prints/'+id+'.webp'));
    s=reload(discover(remember(s,id),id));
    assert.equal(s.inHand,id);
    assert.ok(!s.wall.includes(id));
    s=display(s,id);
    assert.equal(s.inHand,undefined);
  }
  assert.deepEqual(pins(s),s.wall);
  s=reload({...display(s,'duck'),inBunk:true});
  assert.ok(s.inBunk && !s.wall.includes('duck') && pins(s).includes('duck'));
  assert.equal(display(s,'fake'),s);
  assert.ok(!validGame({...s,wall:['fake']}));
  assert.deepEqual(reload(s),s);
});
test('a legacy shift keeps its trust, exploration and earlier decisions',()=>{
  const old={v:4,name:'Ari',who:'you1',step:'open',memories:['breakfast:both','trip:pim'],room:'quarters',found:[885]};
  const s=moveIn(reload(old),now);
  assert.deepEqual(person(s,'pim'),person(old,'pim'));
  assert.deepEqual(reload(s).found,[885]);
  assert.equal(upcoming(s).id,'slot');
  assert.equal(moveIn(s,now+1000),s);
});
test('only Power has an optional debate, and leaving carries no penalty',()=>{
  const s=travel(start(),'power'),c=upcoming(s);
  assert.equal(c.id,'slot');
  assert.ok(!s.listening);
  const listening={...s,listening:true};
  assert.ok(c.parties.every(w=>local(listening).has(w)));
  const away=reload(travel(listening,'meeting'));
  assert.equal(active(away,now),null);
  assert.ok(!away.listening && !away.ended);
  assert.deepEqual(away.memories,s.memories);
  const tested=settle(hear(listening,c,'marcus'),c,'marcus',now);
  assert.equal(upcoming(tested),null);
  assert.equal(tested.ended.slot,now);
});
test('speakers have distinct rhythms across the same sentence',()=>{
  const beats=id=>cadence('Filter three rattles. Listen.',id,'thinking').filter(x=>x.vowel).map(b=>b.at);
  const voices=Object.keys(roster(start(),now)).map(beats);
  assert.ok(voices.every(v=>v.length>=3));
  assert.equal(new Set(voices.map(v=>v.join())).size,7);
  assert.ok(beats('pim').at(-1)<beats('sana').at(-1));
});

test('sleep is deliberate and an old resident keeps their board and companion',()=>{
  const old=display(remember(start(),'seat'),'seat');
  delete old.sol;
  const current=moveIn(reload(old),now+5e9);
  assert.equal(current.sol,1);
  assert.equal(sleep(current),current);
  assert.deepEqual(current.wall,['seat']);
  const home={...current,inBunk:true,companion:'wick'};
  const next=reload(sleep(home));
  assert.equal(next.sol,2);
  assert.equal(next.companion,'wick');
  assert.ok(next.inBunk && next.pimWaiting);
  assert.deepEqual(next.wall,home.wall);
  assert.equal(answerPim(home),home);
  const missed=reload({...next,pimWaiting:false,lastKnock:2});
  assert.equal(answerPim(missed),missed);
  assert.equal(sleep(missed).lastKnock,2);
  assert.ok(!validGame({...missed,lastKnock:3}));
  assert.equal(sleep({...next,pimWaiting:false}).pimWaiting,true);
  for(const patch of [{inHand:'seat'},{inHand:'tiny'},{sol:0},{sol:1.5},{inBunk:false}])
    assert.ok(!validGame({...next,...patch}));
});

test('Pim sees the actual room on answering and remembers it once',()=>{
  for(const [find,shown,seen] of [['tiny',true,'house'],['tiny',false,'window'],['seat',true,'sun'],[null,false,'door']]){
    let s={...start(),inBunk:true,companion:'pim'};
    if(find) s=discover(remember(s,find),find);
    s=reload(sleep(s));
    assert.equal(s.companion,undefined);
    assert.equal(s.inHand,undefined);
    if(shown) s=display(s,find);
    const answered=reload(answerPim(s));
    assert.ok(answered.memories.includes('visit:'+seen));
    assert.equal(person(answered,'pim').trust,person(s,'pim').trust+4);
    assert.equal(answerPim(answered),answered);
    assert.equal(remember(answered,'visit:door'),answered);
    const later=reload(sleep(find ? display(answered,find) : answered));
    assert.equal(later.pimWaiting,false);
    assert.deepEqual(later.memories,answered.memories);
    assert.deepEqual(person(later,'pim').messages,person(answered,'pim').messages);
  }
});
