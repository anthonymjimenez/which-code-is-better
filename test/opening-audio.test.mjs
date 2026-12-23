import test from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { openingMix, score } from '../js/opening-audio.js';
import { soundOn, setSound } from '../js/sfx.js';

// Simulate the Web Audio clock, source lifecycle and asynchronous decode.
// No device, timers, network or browser permissions needed.
const sources = [], gains = [], events = {};
let downloads = 0, decode;
const param = () => ({value:0,setTargetAtTime(x){ this.value=x; }});
class Context {
  currentTime = 1;
  sampleRate = 48000;
  destination = {};
  state = 'running';
  async suspend(){ this.state='suspended'; }
  async resume(){ this.state='running'; }
  createGain(){ const g = {gain:param(),connect(){}}; gains.push(g.gain); return g; }
  createDynamicsCompressor(){ return {connect(){}}; }
  createBuffer(){ return {getChannelData:()=>new Float32Array(8)}; }
  createBiquadFilter(){ return {frequency:param(),connect(){}}; }
  createBufferSource(){
    const s={connect(){},start(){this.playing=true;},stop(t){this.stopped=t;}};
    sources.push(s);
    return s;
  }
  decodeAudioData(){ return decode ? decode() : {}; }
}
globalThis.document = {hidden:false, addEventListener:(event,fn)=>{events[event]=fn;}};
globalThis.window = {AudioContext:Context};
globalThis.fetch = async url => {
  assert.equal(url,score);
  downloads++;
  return {ok:true,arrayBuffer:async()=>new ArrayBuffer(8)};
};
test('badge loads one short score, shares mute and ducks before ending at breakfast',async()=>{
  assert.ok(statSync(score).size > 1000000);
  const mix=openingMix();
  setSound(false,false);
  await mix.start();
  assert.equal(downloads,0);
  assert.equal(soundOn(),false);
  setSound(true,false);
  await Promise.all([mix.start(),mix.start()]);
  const [master,music,air]=gains;
  assert.equal(downloads,1);
  assert.equal(sources.length,2);
  assert.equal(sources[0].loop,true);
  assert.equal(sources[1].playing,true);
  assert.ok(!sources[1].loop);
  setSound(false,false);
  assert.equal(master.value,0);
  setSound(true,false);
  const full=music.value;
  mix.room('wake');
  assert.ok(music.value < full/3 && air.value>0);
  const wake=music.value;
  mix.room('bunker');
  assert.ok(music.value>wake);
  mix.room('office');
  mix.room('kitchen');
  assert.equal(music.value,0);
  assert.ok(sources[1].stopped>1);
  mix.room('office');
  assert.equal(music.value,0);
  mix.stop();
  mix.stop();
  assert.ok(sources[0].stopped);
  await mix.start();
  assert.equal(downloads,1);
});
test('saved shifts and background tabs never trigger the opening music',async()=>{
  const mix=openingMix();
  const before=downloads, n=sources.length;
  document.hidden=true;
  events.visibilitychange();
  await mix.start();
  assert.equal(sources.length,n);
  document.hidden=false;
  events.visibilitychange();
  mix.room('office');
  await mix.start(false);
  await mix.start();
  assert.equal(downloads,before);
  assert.equal(sources.length,n+1);
  mix.stop();
});
test('a late decode cannot bring the score back in the kitchen or after disposal',async()=>{
  for (const end of [m=>m.room('kitchen'),m=>m.stop()]) {
    const mix=openingMix();
    const n=sources.length;
    let finish;
    const started=new Promise(resolve=>{
      decode=()=>new Promise(done=>{finish=done;resolve();});
    });
    const playing=mix.start();
    await started;
    end(mix);
    finish({});
    await playing;
    assert.equal(sources.length,n+1);
    mix.stop();
  }
  decode=null;
});
test('the room can continue if the music fails to download',async()=>{
  globalThis.fetch=async()=>{throw new Error('offline');};
  const mix=openingMix();
  await mix.start();
  mix.room('wake');
  assert.ok(gains.at(-1).value>0);
  mix.stop();
});
