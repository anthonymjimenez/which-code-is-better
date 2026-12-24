import test from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { openingMix, score, codeRoom, breakRoom } from '../js/opening-audio.js';
import { soundOn, setSound } from '../js/sfx.js';

// Simulate the Web Audio clock, source lifecycle and asynchronous decode.
// No device, timers, network or browser permissions needed.
const sources = [], gains = [], events = {};
const downloads = [];
let decode;
const param = () => ({value:0,setTargetAtTime(x){ this.value=x; }});
class Context {
  currentTime = 1;
  sampleRate = 48000;
  destination = {};
  state = 'running';
  async suspend(){ this.state='suspended'; }
  async resume(){ this.state='running'; }
  createGain(){ const g = {gain:param(),connect(){},disconnect(){}}; gains.push(g.gain); return g; }
  createDynamicsCompressor(){ return {connect(){}}; }
  createBuffer(){ return {getChannelData:()=>new Float32Array(8)}; }
  createBiquadFilter(){ return {frequency:param(),connect(){}}; }
  createBufferSource(){
    const s={connect(){},start(t,offset){this.playing=true;this.offset=offset;},stop(t){this.stopped=t;}};
    sources.push(s);
    return s;
  }
  decodeAudioData(){ return decode ? decode() : {duration:38.4}; }
}
globalThis.document = {hidden:false, addEventListener:(event,fn)=>{events[event]=fn;}};
globalThis.window = {AudioContext:Context};
globalThis.fetch = async url => {
  downloads.push(url);
  return {ok:true,arrayBuffer:async()=>new ArrayBuffer(8)};
};
test('badge plays once, shares mute, ducks for Wick and gives way to the office',async()=>{
  for (const asset of [score,codeRoom,breakRoom]) assert.ok(statSync(asset).size > 1000000);
  const mix=openingMix();
  setSound(false,false);
  await mix.start();
  assert.equal(downloads.length,0);
  assert.equal(soundOn(),false);
  setSound(true,false);
  await Promise.all([mix.start(),mix.start()]);
  const [master,air,music]=gains;
  assert.deepEqual(downloads,[score]);
  assert.equal(sources.length,2);
  assert.equal(sources[0].loop,true);
  assert.equal(sources[1].playing,true);
  assert.equal(sources[1].loop,false);
  setSound(false,false);
  assert.equal(master.value,0);
  setSound(true,false);
  const full=music.value;
  mix.room('wake');
  assert.ok(music.value < full/3 && air.value>0);
  const wake=music.value;
  mix.room('bunker');
  assert.ok(music.value>wake);
  await mix.room('office');
  assert.equal(music.value,0);
  assert.ok(sources[1].stopped>1);
  assert.equal(sources[2].loop,true);
  assert.deepEqual(downloads,[score,codeRoom]);
  mix.stop();
  mix.stop();
  assert.ok(sources[0].stopped && sources[2].stopped);
  await mix.start();
  assert.equal(downloads.length,2);
});

test('saved shifts start in the current room, follow doors and dip under dialogue',async()=>{
  const mix=openingMix();
  const before=downloads.length,n=sources.length;
  document.hidden=true;
  events.visibilitychange();
  mix.room('office');
  await mix.start(false);
  assert.equal(sources.length,n);
  document.hidden=false;
  events.visibilitychange();
  await mix.start(false);
  await mix.start();
  const office=sources.at(-1), music=gains.at(-1), full=music.value;
  mix.focus(true);
  assert.ok(music.value>0 && music.value<full/2);
  mix.focus(false);
  assert.equal(music.value,full);
  await mix.room('kitchen');
  const kitchen=sources.at(-1);
  assert.ok(office.stopped);
  assert.ok(kitchen.loop);
  await mix.room('lounge');
  assert.equal(sources.at(-1),kitchen);
  assert.ok(!kitchen.stopped);
  await mix.room('airlock');
  assert.ok(kitchen.stopped);
  await mix.room('office');
  assert.equal(sources.at(-1).buffer,office.buffer);
  assert.deepEqual(downloads.slice(before),[codeRoom,breakRoom]);
  mix.stop();
});

test('a late decode cannot replace a newer room or start after disposal',async()=>{
  for (const dispose of [false,true]) {
    const mix=openingMix();
    const n=sources.length;
    let finish;
    const started=new Promise(resolve=>{
      decode=()=>new Promise(done=>{finish=done;resolve();});
    });
    const playing=mix.start();
    await started;
    decode=null;
    if (dispose) mix.stop();
    else await mix.room('kitchen');
    finish({});
    await playing;
    assert.equal(sources.length,n+(dispose?1:2));
    if (!dispose) assert.ok(sources.at(-1).loop);
    mix.stop();
  }
});

test('air-only audition and muted room changes never request a track',async()=>{
  const before=downloads.length;
  const air=openingMix({airOnly:true});
  await air.start(false);
  await air.room('office');
  await air.room('kitchen');
  air.stop();
  const mix=openingMix();
  mix.room('wake');
  await mix.start(false);
  setSound(false,false);
  await mix.room('office');
  assert.equal(downloads.length,before);
  setSound(true,false);
  await mix.start(false);
  assert.deepEqual(downloads.slice(before),[codeRoom]);
  mix.stop();
});

test('a failed download leaves the air running without refetching on every click',async()=>{
  let requests=0;
  globalThis.fetch=async()=>{requests++; throw new Error('offline');};
  const mix=openingMix();
  await mix.start();
  await mix.start();
  assert.equal(requests,1);
  await mix.room('wake');
  assert.ok(gains.at(-1).value>0);
  mix.stop();
});
