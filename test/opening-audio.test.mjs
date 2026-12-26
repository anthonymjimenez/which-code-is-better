import test from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { openingMix, score, codeRoom, breakRoom, meetingRoom, ship, prepareLoop, cursor } from '../js/opening-audio.js';
import { soundOn, setSound } from '../js/sfx.js';

// Simulate the Web Audio clock, source lifecycle and asynchronous decode.
// No device, timers, network or browser permissions needed.
const sources = [], gains = [], events = {};
const downloads = [];
let decode;
const param = () => ({
  value:0,targets:[],
  cancelScheduledValues(t){ this.targets=this.targets.filter(e=>e.t<t); },
  setTargetAtTime(x,t,speed){ this.targets.push({x,t,speed}); this.value=x; },
});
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
  decodeAudioData(){ return decode ? decode() : {duration:115.2,sampleRate:48000,numberOfChannels:0}; }
}
globalThis.document = {hidden:false, addEventListener:(event,fn)=>{events[event]=fn;}};
globalThis.window = {AudioContext:Context};
globalThis.fetch = async url => {
  downloads.push(url);
  return {ok:true,arrayBuffer:async()=>new ArrayBuffer(8)};
};
test('badge plays once, shares mute, ducks for Wick and gives way to the office',async()=>{
  for (const asset of [score,codeRoom,breakRoom,meetingRoom,ship]) assert.ok(statSync(asset).size > 1000000);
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

test('the meeting score follows the room, recovers between lines and never swells through a phone call',async()=>{
  const mix=openingMix(), before=downloads.length;
  mix.room('meeting');
  await mix.start(false);
  const source=sources.at(-1), gain=gains.at(-1), full=gain.value;
  assert.equal(source.loopStart,7.84);
  assert.equal(source.loopEnd,113.44);
  mix.speak(1.2);
  assert.ok(gain.targets[0].x<full);
  assert.equal(gain.targets.at(-1).x,full);
  assert.equal(gain.targets.at(-1).t,2.2);
  mix.focus(true);
  assert.ok(gain.targets.every(e=>e.x<full*.5));
  mix.focus(false);
  await mix.room('power');
  assert.equal(gain.targets.at(-1).x,0);
  assert.equal(gain.targets.length,1);
  await mix.room('meeting');
  assert.equal(sources.at(-1).buffer,source.buffer);
  assert.deepEqual(downloads.slice(before),[meetingRoom]);
  mix.stop();
});

test('the loop join preserves both channels and sample alignment at device sample rates',()=>{
  for (const [track,span] of [[breakRoom,36],[codeRoom,36],[meetingRoom,105.6],[ship,19.2]]) {
    for (const sampleRate of [44100,48000]) {
      const channels=[new Map(),new Map()];
      const mock = {duration:116,sampleRate,numberOfChannels:2,getChannelData:c=>new Proxy({},{
        get:(_,k)=>channels[c].get(+k) ?? (+k/sampleRate+c),
        set:(_,k,v)=>{channels[c].set(+k,v);return true;},
      })};
      const {start,end}=prepareLoop(track,mock);
      assert.ok(Math.abs(end-start-span)<1e-8);
      channels.forEach((pcm,c)=>{
        assert.equal(pcm.size,Math.round(.08*sampleRate));
        assert.ok(Math.abs(pcm.get(Math.round(end*sampleRate)-1)-(start-1/sampleRate+c))<1e-8);
      });
      assert.equal(cursor(0,{start,end}),0);
      assert.equal(cursor(end,{start,end}),start);
      assert.ok(Math.abs(cursor(end+span*5+.75,{start,end})-start-.75)<1e-8);
    }
  }
  assert.equal(prepareLoop(score,{}),null);
});

test('Ship follows the rover without restarting and leaves crew quarters quiet',async()=>{
  const mix=openingMix(), before=downloads.length;
  mix.room('rover-bay');
  await mix.start(false);
  const source=sources.at(-1), gain=gains.at(-1), inBay=gain.value;
  assert.equal(source.loopStart,13.85);
  assert.equal(source.loopEnd,33.05);
  await mix.room('rover');
  assert.ok(gain.value>inBay);
  mix.speak(1);
  assert.ok(gain.targets.at(-2).x<inBay);
  await mix.room('rover-bay');
  assert.equal(sources.at(-1),source);
  assert.ok(!source.stopped);
  await mix.room('quarters');
  assert.ok(source.stopped);
  await mix.room('ship');
  assert.equal(sources.at(-1).buffer,source.buffer);
  assert.deepEqual(downloads.slice(before),[ship]);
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

test('sound bench starts six seconds before the same seam the game uses',async()=>{
  globalThis.fetch=async url => ({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)});
  const mix=openingMix({previewJoin:true});
  mix.room('meeting');
  await mix.start(false);
  const music=sources.at(-1);
  assert.equal(music.offset,music.loopEnd-6);
  assert.ok(music.loopStart>0);
  mix.stop();
});
