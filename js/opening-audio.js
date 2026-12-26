import { soundBus, soundOn } from './sfx.js';

export const score = new URL('../audio/ares-intro.mp3', import.meta.url);
export const codeRoom = new URL('../audio/code-room.mp3', import.meta.url);
export const breakRoom = new URL('../audio/break-room.mp3', import.meta.url);
export const ship = new URL('../audio/ship.mp3', import.meta.url);
export const meetingRoom = new URL('../audio/meeting-room.mp3', import.meta.url);

// The first pass keeps the opening. Subsequent passes join matching phrases
// inside each recording, clear of the MP3 padding and hard file boundaries.
const joins = new Map([
  [codeRoom,    [1.78,37.78]],
  [breakRoom,   [2.12,38.12]],
  [ship,        [13.85,33.05]],
  [meetingRoom, [7.84,113.44]],
]);

// Prepare once per decoded buffer, in place. Both channels use the same
// raised-cosine blend so the final sample leads into loopStart in phase.
export function prepareLoop(track,buffer) {
  const pair = joins.get(track);
  if (!pair || !(buffer.sampleRate > 0) || buffer.duration < pair[1]) return null;
  const rate = buffer.sampleRate, [start,end] = pair.map(t => Math.round(t*rate));
  const count = Math.round(.08*rate);
  for (let channel=0; channel<buffer.numberOfChannels; channel++) {
    const pcm = buffer.getChannelData(channel);
    for (let j=0; j<count; j++) {
      const amount = .5-.5*Math.cos(Math.PI*j/(count-1));
      const to = end-count+j;
      pcm[to] += (pcm[start-count+j]-pcm[to])*amount;
    }
  }
  return {start:start/rate,end:end/rate};
}

const rooms = {
  badge:   {track:score,       music:.76, air:0,    hz:300},
  wake:    {track:score,       music:.24, air:.065, hz:320},
  bunker:  {track:score,       music:.51, air:.09,  hz:320},
  office:  {track:codeRoom,    music:.48, air:.075, hz:510},
  kitchen: {track:breakRoom,   music:.49, air:.065, hz:740},
  lounge:  {track:breakRoom,   music:.52, air:.06,  hz:550},
  meeting: {track:meetingRoom, music:.395, air:.055, hz:450},
  // Keep the same transport running from the bay onto the surface.
  ship:    {track:ship,        music:.44, air:.045, hz:280},
  'rover-bay':{track:ship,     music:.31, air:.09,  hz:410},
  rover:   {track:ship,        music:.40, air:.055, hz:240},
  quarters:{track:null,        music:0,   air:.06,  hz:310},
  power:   {track:null,        music:0,   air:.085, hz:530},
  station: {track:null,        music:0,   air:.065, hz:410},
};

// The first pass starts at zero. A return visit resumes in the actual loop,
// including any part of the fade-out that the player has already heard.
export function cursor(elapsed,loop) {
  return elapsed < loop.end ? elapsed : loop.start + (elapsed-loop.end) % (loop.end-loop.start);
}

export function openingMix({airOnly=false,previewJoin=false}={}) {
  let scene = 'badge', bus, air, filter, vent, active, loading;
  let introPlayed = false, disposed = false, foreground = false, attempted = false, quietUntil = 0, depth = .67;
  const buffers = new Map(), offsets = new Map();

  // Hold the score under a panel, or briefly ease back for a spoken line.
  // Schedule recovery on the audio clock so pausing a tab also pauses the release.
  function balance(fresh=false) {
    if (!active) return;
    const t = bus.context.currentTime, level = rooms[scene].music;
    const volume = active.gain.gain;
    volume.cancelScheduledValues(t);
    const dip = quietUntil > t;
    const floor = foreground ? .48 : 1;
    const target = level * (dip ? Math.min(floor,depth) : floor);
    const speed = fresh ? (active.source.loop ? .26 : .045) :
      foreground || dip || scene === 'wake' ? .055 : .31;
    volume.setTargetAtTime(target,t,speed);
    if (dip) volume.setTargetAtTime(level*floor,quietUntil,.33);
  }
  function focus(on) {
    if (on === foreground || disposed) return;
    foreground = on;
    balance();
  }
  function speak(seconds,intimate=false) {
    if (!bus || disposed) return;
    depth = intimate ? .31 : scene==='office' ? .36 : rooms[scene].track===ship ? .39 : .53;
    quietUntil = bus.context.currentTime + seconds;
    balance();
  }
  function fade(seconds) {
    if (!active) return;
    const {source,gain,track,origin,loop} = active;
    const now = bus.context.currentTime;
    if (loop) offsets.set(track,{origin,until:now+seconds});
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(0,now,seconds/6);
    source.stop(now+seconds);
    active = null;
  }
  function play(track,{buffer,loop}) {
    const c = bus.context, now = c.currentTime;
    const source = c.createBufferSource(), gain = c.createGain();
    source.buffer = buffer;
    source.loop = !!loop;
    if (loop) {
      source.loopStart = loop.start;
      source.loopEnd = loop.end;
    } else introPlayed = true;
    gain.gain.value = 0;
    source.connect(gain);
    gain.connect(bus.master);
    source.onended = () => {
      gain.disconnect();
      if (active?.source === source) active = null;
    };
    const saved = offsets.get(track);
    const offset = saved ? cursor(Math.min(saved.until,now)-saved.origin,loop) :
      previewJoin && loop ? loop.end-6 : 0;
    active = {source,gain,track,loop,origin:now-offset};
    balance(true);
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
    fade(1.55);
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
      if (disposed || request !== loading) return;
      const cue = {buffer,loop:prepareLoop(track,buffer)};
      if (track !== score) buffers.set(track,cue);
      if (!soundOn()) { attempted = false; return; }
      play(track,cue);
      return true;
    } catch { /* A missing recording must never block the room. */ }
    finally { if (loading === request) loading = null; }
  }
  function room(next) {
    if (!Object.hasOwn(rooms,next)) next = 'station';
    if (disposed || next === scene) return;
    attempted = false;
    quietUntil = 0;
    scene = next;
    if (!bus) return;
    const t = bus.context.currentTime;
    filter.frequency.setTargetAtTime(rooms[scene].hz,t,.36);
    vent.gain.setTargetAtTime(rooms[scene].air,t,.35);
    return sync();
  }
  function start(withIntro = true) {
    if (disposed || !soundOn()) return;
    if (bus) {
      if (bus.context.state !== 'running') soundBus();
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
  return {start,room,focus,speak,stop};
}
