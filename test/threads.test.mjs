import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,travel,roster,sleep,loadGame,validGame,answerPim} from '../js/sim.js';
import {remember,person} from '../js/trust.js';
import {suggestion} from '../js/guidance.js';
import {conversation,display} from '../js/mornings.js';
import {seeCup,savePlace,sharePlace} from '../js/breakfast.js';
import {observation} from '../js/inspection.js';
import {broadcast,notice,picture,visit} from '../js/threads.js';
import {t} from '../js/script.js';

const now=1e9;
const start=newGame({name:'Sam',who:'you4'},now);
const first=remember({...start,met:true,sat:true,room:'kitchen'},'seat');
const next=s=>travel({...sleep({...s,inBunk:true}),inBunk:false,pimWaiting:false},'office');
const reload=s=>loadGame(JSON.stringify(s),now).state;
const news=remember(next(first),'news');
const cup=seeCup(travel(news,'kitchen'));
const third=remember(next(cup),'honest');
const saved=savePlace(travel(third,'kitchen'));
const done=sharePlace(saved);
const after={...done,habitSeen:true};
const at=(s,room,key)=>observation(travel(s,room),key);
const cast=s=>new Set(Object.keys(roster(s,now)).filter(id=>roster(s,now)[id][0]===s.room));

test('badge pictures follow actual seats and tea, including a late or missed breakfast',()=>{
  assert.equal(picture({...start,sol:7}),null);
  for(const [s,phase] of [[first,'pair'],[news,'pair'],[cup,'tea'],[saved,'saved'],[done,'together']]) {
    const print=at(reload(s),'kitchen','fridge');
    assert.equal(print.photo,phase);
    assert.equal(print.who,start.who);
    assert.equal(print.line,t('trace.print.'+phase));
    assert.doesNotMatch(print.line,/\[missing/);
  }
  assert.equal(picture({...third,cupSeen:undefined}),'pair');
  assert.equal(picture(next(after)),'together');
  assert.deepEqual(done.wall,first.wall);
});

test('Pim builds from the room he visited, even after the wall changes',()=>{
  for(const [id,pinned,kind] of [['tiny',true,'house'],['tiny',false,'window'],['seat',true,'sun'],['seat',false,'door']]) {
    const found=remember(first,id);
    const guest=answerPim(sleep({...(pinned ? display(found,id) : found),inBunk:true}));
    const later=reload(remember(display(guest,id),'tiny'));
    assert.equal(visit(later),kind);
    for(const [room,key,branch] of [['quarters','locker','model'],['fabrication','rejects','rejects']]) {
      const item=at(later,room,key);
      assert.equal(item.line,t('trace.'+branch+'.'+kind));
      assert.equal(item.reply[0],'pim');
      assert.doesNotMatch(item.line+item.reply[1],/\[missing/);
    }
    const quarters=travel({...later,inBunk:false},'quarters');
    assert.equal(conversation(quarters,cast(quarters))[0][1],t('trace.visit.'+kind));
  }
});

test('reading Priya’s note affects the coffee pot only once the notice is public',()=>{
  const read=notice(travel(first,'life-support'),'priyanote');
  assert.equal(at(read,'office','coffee').line,at(first,'office','coffee').line);
  const informed=remember(next(read),'news');
  assert.equal(at(reload(informed),'office','coffee').line,t('trace.number'));
  assert.equal(at(remember(next(informed),'honest'),'office','coffee').line,t('trace.call'));
  assert.equal(at(third,'office','coffee').line,t('look.coffee.tea'));
});

test('either end of the radio story can be found first, without a score or a task',()=>{
  assert.equal(notice(travel(first,'meeting'),'puck').details,undefined);
  const log=notice(travel(news,'rover-bay'),'cbradio');
  const meeting=travel(log,'meeting');
  assert.equal(at(meeting,'meeting','puck').line,t('trace.copy'));
  assert.equal(conversation(meeting,cast(meeting))[0][1],t('trace.proof.a'));
  assert.equal(at(news,'meeting','puck').line,t('trace.dates'));
  const speaker=notice(travel(news,'meeting'),'puck');
  assert.equal(at(speaker,'rover-bay','cbradio').line,t('trace.amended'));
  const both=reload(notice(meeting,'puck'));
  assert.equal(notice(both,'puck'),both);
  assert.deepEqual(person(both,'wick'),person(news,'wick'));
  assert.deepEqual(both.memories,news.memories);
  assert.equal(suggestion(both,roster(both,now)).action,'kitchen');
  assert.ok(!validGame({...both,details:['log','log']}));
  assert.ok(!validGame({...both,details:['bogus']}));
});

test('the radio partners yield to the table and travelling companions',()=>{
  const meeting=travel(cup,'meeting');
  assert.deepEqual(conversation(meeting,new Set(['wick'])),[]);
  assert.deepEqual(conversation(meeting,new Set(['marcus'])),[]);
  const pair=conversation(meeting,cast(meeting));
  assert.deepEqual(pair.map(([id])=>id),['marcus','wick']);
  assert.equal(roster(cup,now).wick[0],'kitchen');
  const bay=remember(travel(cup,'rover-bay'),'torch');
  assert.equal(suggestion(bay,roster(bay,now)).line,t('trace.guide'));
  const away={...bay,companion:'wick'};
  assert.equal(suggestion(away,roster(away,now)).line,t('guide.tomorrow'));
  assert.equal(broadcast(travel(done,'office'),roster(done,now)),null);
  for(const room of ['medical','meeting','kitchen','office','lounge']) {
    const s=travel(after,room);
    const radio=broadcast(s,roster(s,now));
    assert.equal(!!radio,['office','lounge'].includes(room));
    if (radio) assert.equal(radio[1],t('trace.broadcast'));
  }
  const missing={...travel(after,'office'),companion:'marcus'};
  assert.equal(broadcast(missing,roster(missing,now)),null);
});

test('side trips change distant rooms without needing to complete breakfast',()=>{
  for(const [memory,room,key] of [['rally','lounge','table'],['herbs','kitchen','tin'],['herbs','cold-store','butter']]) {
    const before=at(start,room,key), later=at(remember(start,memory),room,key);
    assert.notEqual(before.line,later.line);
    assert.doesNotMatch(later.line+later.reply[1],/\[missing/);
  }
  assert.equal(at(remember(done,'quietHour'),'medical','sweets').line,t('trace.sweets'));
  assert.equal(at(remember(done,'rally'),'lounge','table').line,t('trace.doubles'));
});
