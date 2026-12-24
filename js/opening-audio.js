import { soundBus, soundOn } from './sfx.js';

export const score = new URL('../audio/ares-intro.mp3', import.meta.url);
export const codeRoom = new URL('../audio/code-room.mp3', import.meta.url);
export const breakRoom = new URL('../audio/break-room.mp3', import.meta.url);

// Only the title plays once. Room music follows the door, independent of quest progress.
const rooms = {
  badge:   {track:score,     music:.78, air:0,    hz:300},
  wake:    {track:score,     music:.22, air:.09,  hz:320},
  bunker:  {track:score,     music:.49, air:.12,  hz:320},
  office:  {track:codeRoom,  music:.42, air:.095, hz:510},
  kitchen: {track:breakRoom, music:.38, air:.085, hz:740},
  lounge:  {track:breakRoom, music:.46, air:.08,  hz:550},
  station: {track:null,      music:0,   air:.075, hz:410},
};

export function openingMix({airOnly=false}={}) {
  let scene = 'badge', bus, air, filter, vent, active, loading;
  let introPlayed = false, disposed = false, foreground = false, attempted = false;
  const buffers = new Map(), offsets = new Map();
  function level() {
    return rooms[scene].music * (foreground ? .38 : 1);
  }
  function balance() {
    if (active) active.gain.gain.setTargetAtTime(level(),bus.context.currentTime,
      foreground || scene==='wake' ? .065 : .3);
  }
  function focus(on) {
    if (on === foreground || disposed) return;
    foreground = on;
    balance();
  }
  function fade(seconds) {
    if (!active) return;
    const {source,gain,track,origin} = active;
    const now = bus.context.currentTime;
    if (source.loop) offsets.set(track,(now-origin) % source.buffer.duration);
    gain.gain.setTargetAtTime(0,now,seconds/6);
    source.stop(now+seconds);
    active = null;
  }
  function play(track,buffer) {
    const c = bus.context, now = c.currentTime;
    const source = c.createBufferSource(), gain = c.createGain();
    source.buffer = buffer;
    source.loop = track !== score;
    if (!source.loop) introPlayed = true;
    gain.gain.value = 0;
    gain.gain.setTargetAtTime(level(),now,source.loop ? .32 : .04);
    source.connect(gain);
    gain.connect(bus.master);
    source.onended = () => {
      gain.disconnect();
      if (active?.source === source) active = null;
    };
    const offset = offsets.get(track) || 0;
    active = {source,gain,track,origin:now-offset};
    source.start(now,offset);
  }
  async function sync() {
    if (!bus || disposed || airOnly) return;
    const {track} = rooms[scene];
    if (loading && loading.track !== track) {
      loading.controller.abort();
      loading = null;
    }
    if (active?.track === track) return balance();
    fade(1.65);
    if (!track || loading || !soundOn() || (track === score && introPlayed)) return;
    if (buffers.has(track)) {
      play(track,buffers.get(track));
      return true;
    }
    attempted = true;
    const request = loading = {track,controller:new AbortController()};
    const context = bus.context;
    try {
      const response = await fetch(track,{signal:request.controller.signal});
      if (!response.ok) return;
      const buffer = await context.decodeAudioData(await response.arrayBuffer());
      // Decode itself cannot be aborted. A late result must never reclaim the room.
      if (disposed || request !== loading) return;
      if (track !== score) buffers.set(track,buffer);
      if (!soundOn()) { attempted = false; return; }
      play(track,buffer);
      return true;
    } catch { /* Music is optional. Leave the room and its voices running. */ }
    finally { if (loading === request) loading = null; }
  }
  function room(next) {
    if (!Object.hasOwn(rooms,next)) next = 'station';
    if (disposed || next === scene) return;
    attempted = false;
    scene = next;
    if (!bus) return;
    const t = bus.context.currentTime;
    filter.frequency.setTargetAtTime(rooms[scene].hz,t,.36);
    vent.gain.setTargetAtTime(rooms[scene].air,t,.35);
    return sync();
  }
  function start(withIntro = true) {
    if (disposed) return;
    if (bus) {
      if (!active && !loading && !attempted) return sync();
      return;
    }
    bus = soundBus();
    if (!bus) return;
    introPlayed = !withIntro;
    const {context:c, master, noiseBuf} = bus;
    air = c.createBufferSource();
    air.buffer = noiseBuf;
    air.loop = true;
    filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = rooms[scene].hz;
    vent = c.createGain();
    vent.gain.value = 0;
    vent.gain.setTargetAtTime(rooms[scene].air,c.currentTime,.35);
    air.connect(filter); filter.connect(vent); vent.connect(master);
    air.start();
    return sync();
  }
  function stop() {
    if (disposed) return;
    disposed = true;
    loading?.controller.abort();
    buffers.clear();
    if (!bus) return;
    fade(.3);
    const t = bus.context.currentTime;
    vent.gain.setTargetAtTime(0,t,.05);
    air.onended = () => vent.disconnect();
    air.stop(t+.3);
    bus = null;
  }
  return {start,room,focus,stop};
}
