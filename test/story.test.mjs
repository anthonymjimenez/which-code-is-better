// The story and the script file. These must pass whatever the lines say, so none of them quotes a line.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, loadGame, roster, travel, willCome } from '../js/sim.js';
import { briefing, briefings, inProgress, learnedAt, repairing, roverFixed } from '../js/story.js';
import { person, remember } from '../js/trust.js';
import { parseCsv, decode, wordsOf, t } from '../js/script.js';
import { audit } from '../tools/script.mjs';

const now = 1e9;
const at = (sol,...memories) => ({...memories.reduce(remember,{...newGame({name:'Ari',who:'you1'},now),sol:2}),sat:true,met:true,sol});

test('Sana fixes the rover until the night before Sol 3',() => {
  for (const sol of [1,2]) {
    assert.ok(repairing(at(sol)));
    assert.equal(roster(at(sol),now).sana[0],'rover-bay');
    assert.ok(!willCome(at(sol),'sana'),'she is busy');
  }
  assert.ok(roverFixed(at(3)));
  assert.notEqual(roster({...at(3),movedIn:now},now).sana[1],'Fixing the rover');
});
test('a save that has already driven keeps its rover',() => {
  assert.ok(roverFixed({...at(1),found:[885]}));
});
test('Sana is reliable from the start, whichever photo you chose',() => {
  for (const who of ['you1','you2','you3','you4']) {
    const s = {...newGame({name:'Ari',who},now),sol:3};
    assert.ok(!person(s,'sana').wary && willCome(s,'sana'),who);
  }
});
test('the late cup still gets Sana out from under the rover',() => {
  const s = travel({...remember(at(2,'news'),'seat'),sat:true},'kitchen');
  assert.equal(roster(s,now).sana[0],'kitchen');
});
test('each morning has its conversation, once, and in order',() => {
  assert.equal(briefing(at(1)),null);
  assert.equal(briefing(at(2)),'news');
  assert.equal(briefing(at(2,'news')),null);
  assert.equal(briefing(at(3)),'news','a skipped notice comes first');
  assert.equal(briefing(at(3,'news')),'honest');
  assert.equal(briefing(at(9,'news','honest')),null);
  assert.equal(briefing({...at(2),sat:false}),null,'Wick comes first');
  const late = remember(at(6),'news');
  assert.equal(briefing(late),null,'no second briefing on the same morning');
  assert.equal(briefing({...late,sol:7}),'honest');
});
test('whoever has to speak is in the room to say it',() => {
  for (const sol of [2,3]) for (let slot=0;slot<40;slot++) {
    const on = roster(at(sol),now+slot*240000);
    assert.deepEqual([on.okafor[0],on.hab[0]],['office','office']);
  }
});
test('the extension counts as known at the proof',() => {
  assert.equal(briefings.news[learnedAt('news')][1],'news.proof');
});
test('what happened survives a reload',() => {
  const s = at(3,'news','honest','torch');
  assert.deepEqual(loadGame(JSON.stringify(s),now).state.memories,s.memories);
});
test('the script has a row for every line the game asks for',() => {
  assert.deepEqual(audit().broken,[]);
  for (const steps of Object.values(briefings)) for (const [,line,,reply] of steps)
    for (const id of [line,reply]) assert.ok(!t(id).startsWith('[missing'),id);
});
test('the writer’s column wins, empty keeps the placeholder, (silent) cuts',() => {
  const row = {kind:'spoken',placeholder:'Old.',YOUR_LINE:''};
  assert.equal(wordsOf(row),'Old.');
  assert.equal(wordsOf({...row,YOUR_LINE:' New. '}),'New.');
  assert.equal(wordsOf({...row,YOUR_LINE:'(silent)'}),'');
  assert.equal(wordsOf({...row,kind:'reply',YOUR_LINE:'(silent)'}),'…','a button keeps something to press');
});
test('the file can come back from Excel, Numbers or a European spreadsheet',() => {
  assert.deepEqual(parseCsv('﻿id,line\r\na,"One, ""two""\nthree"\r\n,\r\n'),[{id:'a',line:'One, "two"\nthree'},{id:'',line:''}].slice(0,1));
  assert.deepEqual(parseCsv('id;line\na;One, two'),[{id:'a',line:'One, two'}]);
  assert.equal(decode(new Uint8Array([0x93,0x48,0x69,0x94])),'“Hi”');
});

test('walking in on the briefing leaves the proof and the promise to the player',()=>{
  const before=at(2);
  const news=inProgress('news',before);
  assert.equal(news.step,learnedAt('news'));
  assert.equal(briefings.honest[inProgress('honest',at(3,'news')).step][1],'honest.stop');
  assert.equal(briefing(before),'news');
  assert.equal(before.memories.includes('news'),false);
  for (const helped of [true,false]) {
    const state=at(3,'news',...(helped ? ['torch'] : []));
    const {lines}=inProgress('honest',state);
    const report=t(helped ? 'honest.torch' : 'honest.tea');
    assert.equal(lines.some(([who,line])=>who==='hab' && line===report),!!report);
  }
});
