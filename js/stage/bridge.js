// The seam between the old room page (live.js, explore.js) and the Stage. The page still builds its people as DOM buttons and still decides where
// they are from the clock; this gives each one a body in the canvas, keeps the button over it for the keyboard and the tooltip, and passes on
// what the page knows (taken props, mood, an alarm in the room). If anything fails, the old picture and sprites carry on. See design/STAGE-PLAN.md 4.1.
import { STAGE_ROOMS, STAGE_CREW } from './rooms.js';

let fallback = false;                                  // set when the machine cannot keep up: every later room uses the old pictures
const ok = (() => { let v; return () => v ??= (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })(); })();
export const stageFor = slug => !fallback && STAGE_ROOMS.includes(slug) && ok() && !matchMedia('(prefers-reduced-motion: reduce)').matches;
export const has3d = who => STAGE_CREW.includes(who);

// Called once the room view is on the page. `reg` is live.js's table of people; `ctx` has { slug, mood, alarm }.
export async function mount(view, reg, ctx) {
  const fin = r => { for (const n of reg.nodes.values()) if (!n._actor) n.classList.remove('stage-wait'); return r; };
  if (!stageFor(ctx.slug)) return fin(null);
  let S; try { S = await (await import('./stage.js')).acquire(ctx.slug); } catch (err) { console.warn('Stage unavailable, using pictures:', err); fallback = true; return fin(null); }
  const host = view.querySelector('.rv-stage'); if (!host?.isConnected) return fin(null);
  const gone = ctx.gone || [];
  view._stage = S; S.mount(host, gone); S.setLights({ mood: ctx.mood, alarm: ctx.alarm });
  S.onSlow = () => { fallback = true; host.classList.remove('stage-on'); S.canvas.remove(); for (const n of reg.nodes.values()) { n._actor = null; n.classList.remove('stage-3d'); } view._stage = null; };
  view.addEventListener('pointermove', e => { const r = host.getBoundingClientRect(); S.setPointer((e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100); });
  view.addEventListener('pointerleave', () => S.setPointer(null));
  for (const node of reg.nodes.values()) await bind(view, node, ctx).catch(err => { console.warn('No body for', node.dataset.who, err); node.classList.remove('stage-wait'); });
  // anyone who was in this room before and is not now has left
  for (const [k, a] of S.actors) if (!reg.nodes.has(k) && !a.player) a.dead = true;
  view._ready = true;
  if (view.closest('.explore')) import('../walk.js').then(w => w.walkable(S, view, host));
  return fin(S);
}

// Give one person a body (or find the one they already have, so a redraw never makes anyone jump).
export async function bind(view, node, ctx) {
  const S = view._stage, who = node.dataset.who, prop = node._a?.kind === 'bot'; if (!S || !(prop || has3d(who)) || node._actor) return;
  const key = node.dataset.key, DOORS = [-9, 109], to = node._to || [50, 80], had = S.actors.get(key);
  const arrives = view._ready || [...key].reduce((h, c) => h * 31 + c.charCodeAt(0), 7) % 6 === 0;   // when you open a room about one in six walks in and the rest are already there; anyone who turns up while you watch always walks in through a door
  const from = had ? null : arrives ? [DOORS[(key.length + (node._at?.[0] > 50 ? 1 : 0)) % 2], to[1]] : to;
  const a = had || (prop ? await S.addProp(key, node._a.bot, `img/roamers/${node._a.bot}.png`, from, node) : await S.addActor(key, who, from, null, node)); if (!a || !node.isConnected && !had) return;
  a.node = node; node._actor = a; node.classList.add('stage-3d'); a.syncNode();
  a.home = S.floorAt(to); a.walkTo(a.home);
}
