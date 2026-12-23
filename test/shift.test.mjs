import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { ROOM_SPOTS } from '../js/room-spots.js';
import { INSIDE } from '../js/inside-spots.js';
import { rooms, passes, task, newShift, advance, validShift, roster, travel, allowed, logbook, favour } from '../js/shift.js';
import { remember } from '../js/relationships.js';
import { objects } from '../js/shift-room.js';

const start = () => newShift({name:'Ari',who:'you4'});
test('every clearance and interactive object belongs to a real room',() => {
  assert.deepEqual(passes.flatMap(([,ids]) => ids).sort(),Object.keys(rooms).sort());
  for (const id of Object.keys(rooms)) {
    assert(INSIDE[id] && existsSync('img/rooms/'+id+'.jpg'));
    for (const k of Object.keys(objects[id])) assert(ROOM_SPOTS[id][k],id+'/'+k);
  }
});
test('locked rooms, invalid saves and premature actions cannot skip the morning',() => {
  const s = start();
  assert(!validShift(null));
  assert(!validShift({...s,room:'ship'}));
  assert(!validShift({...s,step:'hire'}));
  assert.equal(travel(s,'quarters'),s);
  assert.equal(advance(s,'serve'),s);
  const recruit = advance(s,'accept');
  assert.equal(advance(recruit,'hear'),recruit);
  assert(!allowed(recruit,'kitchen'));
  const kitchen = travel(advance(recruit,'bring'),'kitchen');
  const together = travel(advance(remember(advance(kitchen,'introduce'),'listenMarcus'),'checkIn'),'office');
  for (const room of ['office','meeting','lounge','kitchen']) {
    assert.equal(roster(travel(together,room)).wick[0],room);
  }
  assert.equal(advance(together,'release'),together);
});
for (const cover of ['manual','trace']) for (const partner of ['mentor','delegate']) for (const space of ['move','stay']) {
  test('a reload between every action · '+[cover,partner,space].join(', '),() => {
    let s = start();
    for (const action of ['accept','bring','introduce','checkIn','release','hear',cover,cover==='manual'?'savePlate':'back','pull','knock','listen','trial','invite','snap',partner,...(partner==='mentor'?['repair']:[]),'sign','serve','ask','book',space,...(space==='stay'?['ready']:[]),'finish','floor','publish','collect','return']) {
      s = JSON.parse(JSON.stringify(s));
      assert(validShift(s));
      const {room,target} = task(s);
      assert(allowed(s,room),action+' is locked');
      assert(objects[room][target] || roster(s)[target]?.[0] === room,action+' missing target '+target);
      if (s.step === 'count') {
        assert.equal(roster(s).jo[0],cover === 'manual' ? 'lounge':'kitchen');
        assert(!roster(s).pim);
      }
      if (s.step === 'round') assert.equal(roster(s).marcus[0] === 'quarters',partner === 'delegate');
      if (s.step === 'check') assert.equal(roster(s).sana[0],space === 'move' ? 'meeting':'lounge');
      s = travel(s,room);
      if (s.step==='huddle') s=remember(s,'listenJo');
      const next = advance(s,action);
      assert.notEqual(next,s,action);
      assert.equal(advance(next,action),next);
      s = next;
    }
    assert.equal(task(s).room,null);
    assert.equal(logbook(s).length,10);
    for (const room of Object.keys(rooms)) assert(allowed(s,room));
  });
}

test('a favour can happen between jobs without changing the active case',() => {
  const s = travel(advance(advance(start(),'accept'),'bring'),'kitchen');
  const picked = favour(s,'pickUpMug');
  assert.equal(picked.mug,'carrying');
  assert.equal(favour(picked,'shelveMug'),picked);
  const back = favour(travel(picked,'lounge'),'shelveMug');
  assert.equal(back.mug,'returned');
  assert.deepEqual(task(s),task(back));
  assert.equal(favour(back,'shelveMug'),back);
});

import { cadence } from '../js/bubble.js';
test('speech preserves names, pauses at punctuation and spaces out the syllables',() => {
  const line = 'Hey, Zoë 🧑🏾‍🚀! Good morning.';
  const beats = cadence(line);
  assert.equal(beats.map(b => b.char).join(''),line);
  assert.equal(beats.filter(b => b.char.includes('🧑')).length,1);
  const voices = beats.filter(b => b.vowel);
  assert(voices.length > 2);
  for (let n=1;n<voices.length;n++) assert(voices[n].at-voices[n-1].at >= 110);
  assert(beats[4].at-beats[3].at > beats[1].at);
});

test('speech timing changes by character, urgency and pauses',()=>{
  const duration=(...args)=>cadence(...args).at(-1).at;
  assert(duration('All right.','wick')<duration('All right.','okafor'));
  assert(duration('Hold on!','jo','angry')<duration('Hold on!','jo','tired'));
  assert(duration('So… yes')>duration('So, yes'));
});

import { time } from '../js/shift-ui.js';
test('training changes the work you do and both routes lead to a seat for Pim',()=>{
  const hire={...start(),step:'hire',cover:'manual'};
  const delegated=advance(hire,'delegate');
  assert.equal(delegated.step,'report');
  assert.equal(task(delegated).target,'mine');
  assert.equal(task(delegated).room,delegated.room);
  assert.equal(roster(delegated).marcus[0],'quarters');
  assert.equal(roster(delegated).pim[0],'quarters');
  const together=advance(travel(advance(hire,'mentor'),'quarters'),'repair');
  assert.equal(task(together).room,'quarters');
  assert.equal(task(together).target,'pim');
  for (const report of [delegated,together]) {
    assert(validShift(report));
    const breakfast=advance(report,'sign');
    assert.equal(task(breakfast).target,'pim');
    assert.equal(roster(breakfast).pim[0],'kitchen');
    assert.equal(task(advance(travel(breakfast,'kitchen'),'serve')).target,'sana');
  }
});
test('moving the meeting frees the room and advances the clock after Sana gets ten minutes',()=>{
  const plan={...start(),step:'plan',room:'meeting',partner:'mentor',cover:'manual'};
  const check=advance(plan,'move');
  assert.equal(check.step,'check');
  assert.equal(roster(check).sana[0],check.room);
  assert.equal(time(check),'06:18');
  const briefing=advance(check,'finish');
  assert.equal(time(briefing),'06:28');
  assert.equal(time(advance(travel(briefing,'office'),'shield')),time(briefing));
});
test('older saves partway through a delegated check or a conference call can finish',()=>{
  const old={...start(),room:'quarters',step:'round',cover:'trace',partner:'delegate'};
  assert(validShift(old));
  assert.equal(task(old).target,'trunk');
  assert.equal(advance(old,'repair').step,'report');
  const call={...old,room:'meeting',step:'prepare',space:'move'};
  assert(validShift(call));
  assert.equal(task(call).target,'puck');
  assert.equal(advance(call,'ready').step,'check');
});
