import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {portraitPath} from '../js/bubble.js';
import {STAGE_CREW} from '../js/stage/rooms.js';
import {PLACES, SIGHTS} from '../js/mars-data.js';
import {conversation} from '../js/mornings.js';

const cast = [...STAGE_CREW,'you1','you2','you3','you4'];
const art = path => assert.ok(existsSync(path),path);

test('printed crew portraits and live facial controls cover the whole cast',()=>{
  for (const who of cast) {
    const buf=readFileSync('img/crew3/'+who+'.glb');
    const packed=readFileSync('img/crew3/packed/'+who+'.bin');
    assert.ok(packed.length<buf.length && gunzipSync(packed).equals(buf),who+' needs node render/pack_cast.mjs');
    const glb=JSON.parse(buf.subarray(20,20+buf.readUInt32LE(12)).toString());
    assert.equal(glb.skins.length,1);
    assert.equal(glb.animations.length,15);
    const targets=glb.meshes.flatMap(mesh=>mesh.extras?.targetNames ?? []);
    for (const key of ['open','smile','frown','oh','wide','blink','browUp','browDown','tilt','glanceL','glanceR']) {
      assert.ok(targets.includes(key),who+' lacks '+key);
    }
    for (const mood of ['neutral','quiet','happy','thinking','tired','annoyed','surprised','worried']) {
      art(portraitPath(who,mood));
      art('img/crew-'+who+'-'+mood+'.jpg');
    }
    assert.equal(portraitPath(who,'angry'),portraitPath(who,'annoyed'));
    assert.equal(portraitPath(who,'unknown'),portraitPath(who));
  }
});
test('field prints cover each landmark, roadside sight and badge',()=>{
  for (const p of PLACES) art('img/prints/'+p.id+'.webp');
  for (const p of SIGHTS) art('img/spotted/sight-'+p.i+'.jpg');
  for (const id of ['station','seal','orb']) art('img/prints/'+id+'.webp');
  for (const [,file] of readFileSync('field.css','utf8').matchAll(/url\((fonts\/[^)]+)\)/g)) art(file);
});
test('Wick addresses the player when the breakfast banter turns personal',()=>{
  const state={room:'kitchen',memories:[]};
  const crew=new Set(['wick','pim','jo','marcus']);
  const kitchen=conversation(state,crew);
  for (const [who,,,,toYou] of kitchen) assert.equal(!!toYou,who==='wick');
  assert.ok(conversation({...state,sat:true,atTable:true},crew).every(row=>row[4]));
});
