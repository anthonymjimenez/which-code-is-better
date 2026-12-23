import { soundBus } from './sfx.js';

export const score = new URL('../audio/ares-intro.mp3', import.meta.url);

// Mix by scene, never by reading speed. The air is filtered noise from the
// effects bus. Move its cutoff instead of starting a new loop at each door.
const rooms = {
  badge:   { music: .78, air: 0,    hz: 300 },
  wake:    { music: .22, air: .09,  hz: 320 },
  bunker:  { music: .49, air: .12,  hz: 320 },
  office:  { music: .28, air: .095, hz: 510 },
  kitchen: { music: 0,   air: .085, hz: 740 },
};

export function openingMix() {
  let scene = 'badge', bus, air, filter, vent, gain, player, loading;
  let finished = false, disposed = false;
  function room(next) {
    if (disposed || next === scene) return;
    scene = next;
    if (!rooms[next].music) {
      finished = true;
      loading?.abort();
    }
    if (!bus) return;
    const t = bus.context.currentTime;
    const {music,hz,air:level} = rooms[next];
    filter.frequency.setTargetAtTime(hz,t,.36);
    vent.gain.setTargetAtTime(level,t,.35);
    gain.gain.setTargetAtTime(finished ? 0 : music,t,next==='wake' ? .07 : .34);
    if (finished && player) player.stop(t+1.8);
  }
  async function start(withScore = true) {
    if (disposed || bus) return;
    bus = soundBus();
    if (!bus) return; // Muted on the first gesture. A later gesture may enable it.
    const {context:c, master, noiseBuf} = bus;
    gain = c.createGain();
    gain.gain.value = rooms[scene].music;
    gain.connect(master);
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
    if (!withScore || finished) return;
    loading = new AbortController();
    try {
      const result = await fetch(score,{signal:loading.signal});
      if (!result.ok) return;
      const buffer = await c.decodeAudioData(await result.arrayBuffer());
      if (disposed || finished) return;
      player = c.createBufferSource();
      player.buffer = buffer;
      player.connect(gain);
      player.onended = () => { player = null; };
      player.start();
      return true;
    } catch { /* A failed download must never block the shift. */ }
    finally { loading = null; }
  }
  function stop() {
    if (disposed) return;
    disposed = true;
    loading?.abort();
    if (!bus) return;
    const t = bus.context.currentTime;
    for (const node of [gain,vent]) node.gain.setTargetAtTime(0,t,.05);
    air.stop(t+.3);
    player?.stop(t+.3);
    bus = null;
  }
  return {start,room,stop};
}
