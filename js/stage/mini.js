// A small live room for other pages (the station hub, the controls console): the same Stage, the same crew, no page machinery.
// `people` are { who, ... }; they walk in from the doors and take up spots. Returns { room, actors } or null (then the caller keeps its picture).
import { stageFor, has3d } from './bridge.js';

export async function miniStage(host, { slug, people = [], mood = 'day', alarm = false, span = [24, 76], row = 76 }) {
  if (!stageFor(slug)) return null;
  for (let i = 0; i < 90 && !host.isConnected; i++) await new Promise(r => requestAnimationFrame(r));
  if (!host.isConnected) return null;
  try {
    const S = await (await import('./stage.js')).acquire(slug);
    host._room && host._room !== S && host._room.unmount(); host._room = S;
    if (!host.isConnected) return null;
    S.mount(host, []); S.setLights({ mood, alarm });
    const actors = {}, list = people.filter(p => has3d(p.who));
    for (const [i, p] of list.entries()) {
      const key = `deck.${p.who}`, x = list.length === 1 ? span[1] - 3 : span[0] + i * ((span[1] - span[0]) / (list.length - 1)), to = [x, row + (i % 2) * 5];
      const a = await S.addActor(key, p.who, to, null); if (a) { a.home = S.floorAt(to); actors[p.who] = a; }
    }
    return { room: S, actors };
  } catch (e) { console.warn('Mini stage unavailable', e); return null; }
}
