// A room that is lived in. The picture is still a still, but on top of it: the crew who are really in there (the same
// people the map and the cameras show), things that react when you press them, and things you can pick up and carry,
// which leave a gap behind. All of it is kept in `wcib.room` so it is the same when you come back.
import { el, text } from './ui.js';
import { actorsNow, faceOf, NAMES } from './living.js';
import { slotOf } from './activity.js';
import { ROOM_SPOTS } from './room-spots.js';
import { stage } from './fx.js';
import { sfx } from './sfx.js';
import { focusCrew } from './focus.js';
import { stageFor, has3d, mount as mountStage, bind as bindStage } from './stage/bridge.js';

const KEY = 'wcib.room';
const mem = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const save = m => { try { localStorage.setItem(KEY, JSON.stringify(m)); } catch { /* private mode */ } };
export const takenIn = slug => Object.keys(mem().taken || {}).filter(k => k.startsWith(`${slug}:`)).map(k => k.split(':')[1]);
export const carried = () => Object.keys(mem().taken || {}).map(k => k.split(':'));
const isTaken = (slug, key) => !!(mem().taken || {})[`${slug}:${key}`];
export function setTaken(slug, key, on) { const m = mem(); m.taken = m.taken || {}; if (on) m.taken[`${slug}:${key}`] = 1; else delete m.taken[`${slug}:${key}`]; save(m); }

// What each effect looks like: the way the pieces move, what they are, how many, and whether the whole room reacts.
const FX = { zap: { flash: 3 }, clang: { shake: 1 }, flicker: { flash: 5 }, glow: { flash: 1 }, rattle: { shake: 1 }, launch: { shake: 1 } };
// What pressing each thing does. `take` makes it something you can pick up.
export const R = {
  kitchen: { toaster: ['pop', 'Ding.', { glyph: '🍞' }], tin: ['dust', 0, 0, ['🍪', 'The biscuit tin']], mug: ['steam', 0, 0, ['☕', 'The mug']], fridge: ['frost', 'Hmmmmm.'], plant: ['sway', 'It leans toward you.'] },
  quarters: { cat: ['hearts', 'Mrrp.'], locker: ['clang', 'CLANG.'], diary: ['dust'], trunk: ['dust'], socks: ['sparkle', 0, 0, ['🧦', 'The odd sock']] },
  water: { duck: ['bubbles', 'Squeak.'], glove: ['dust', 0, 0, ['🧤', 'The glove']], valve: ['drip', 'Drip. Drip.'], toolbox: ['clang', 0, 0, ['🧰', 'The toolbox']] },
  medical: { skeleton: ['rattle', 'Rattle.'], monitor: ['beep', 'Beep.'], cabinet: ['dust'], clipboard: ['dust', 0, 0, ['📋', 'The clipboard']], sweets: ['sparkle', 0, 0, ['🍬', 'The sweets jar']] },
  'life-support': { priyanote: ['sparkle', 0, 0, ['📝', 'Priya’s note']], terminal: ['zap', 'Bzzt.'], fan: ['spin', 'Whirrrr.', { glyph: '🌀' }], tanks: ['hiss', 'Pssshhh.'], box: ['dust'] },
  oxygen: { algae: ['bubbles', 'Blub.'], yellow: ['glow'], suit: ['dust'], wheel: ['spin', 0, { glyph: '⚙️' }], manuals: ['dust', 0, 0, ['📚', 'The manuals']] },
  pressure: { record: ['notes', 'A crackly tune starts.'], rocket: ['launch', '3… 2… 1…'], gauge: ['hiss', 'The needle jumps.'], chamber: ['flicker', 'The lights dip.'], pencup: ['clang', 0, 0, ['✏️', 'The pencil cup']], beacon: ['flicker', 'Beep. Beep.'] },
  'cold-store': { snowman: ['frost', 'He does not melt.'], butter: ['dust', 0, 0, ['🧈', 'The butter']], vials: ['sparkle', 0, 0, ['🧪', 'The vials']], probe: ['beep', 'Beep.'], tomato: ['sparkle', 0, 0, ['🍅', 'The tomato']] },
  airlock: { noodles: ['steam', 'Still warm. How?'], log: ['dust'], window: ['glow', 'Red dust, going by.'], suits: ['dust'], wheel: ['spin', 'Clunk.', { glyph: '⚙️' }], boots: ['dust', 0, 0, ['🥾', 'The boots']] },
  power: { hamster: ['spin', 'The lights flicker in time.', { glyph: '🐹', flash: 2 }], core: ['zap', 'Hummmm.'], cells: ['zap', 'Click.'], breaker: ['flicker', 'The whole room blinks.'], board: ['beep', 'Beep.'] },
  fabrication: { print: ['pop', 'Prrrrint.', { glyph: '🎩' }], rejects: ['clang', 'Clatter.'], radio: ['notes', 'Static, then a song.'], spools: ['sparkle', 0, 0, ['🧵', 'The spool']], seals: ['dust', 0, 0, ['⭕', 'A spare seal']], vise: ['clang', 'Tight.'], tools: ['clang', 0, 0, ['🔧', 'The wrench']] },
  ship: { album: ['dust'], window: ['glow', 'Somewhere green, for a second.'], nest: ['sway', 'Something shifts.'], helm: ['notes', 'Three notes.'], jars: ['bubbles', 'They glow.'], stew: ['steam', 'It smells like home.'], feelers: ['hearts', 'It waves.'] },
  'rover-bay': { rock: ['dust', 'It is warm.'], map: ['sparkle', 0, 0, ['🗺️', 'The map']], crates: ['dust'], cab: ['beep', 'Beep.'], tyres: ['dust'], kit: ['sparkle', 0, 0, ['🧰', 'The repair kit']] },
};
export const takeOf = (slug, key) => (R[slug]?.[key] || [])[3] || null;
const SAY = {
  okafor: ['Please do not touch that.', 'Noted. In the log it goes.', 'That was loud.'], marcus: ['Was that you?', 'I swear that valve was fine.', 'Do not tell Okafor.'],
  jo: ['Ooh!', 'Do that again!', 'Careful, it is shy.'], priya: ['I wrote a comment about that.', 'Logged.'], hab: ['Systems nominal. Mostly.', 'I saw that.'],
  sana: ['Wash your hands after.', 'Fascinating.'], pim: ['What does it do?!', 'Again!'], wick: ['*thumbs up*', '*delighted purple noise*'], biscuit: ['Mrrp.', 'Prrr.']
};
const pick = (list, n) => list[n % list.length];
const mix = n => { n = Math.imul(n ^ (n >>> 15), 2246822519); n = Math.imul(n ^ (n >>> 13), 3266489917); return (n ^ (n >>> 16)) >>> 0; };
const salt = s => [...String(s)].reduce((a, c) => a * 31 + c.charCodeAt(0), 7);

let queued = null, lastPos = new Map(), slugNow = '';
export const queueFx = (slug, key, kind = 'press') => { queued = { slug, key, kind }; };

// Floor spots, in percent of the picture: crew stand low, where the room is open.
// the little machines pick a new spot about every 48 s, not every 12
const floorOf = (key, slot) => { const h = mix((key.startsWith('bot.') ? slot >> 2 : slot) * 131 + salt(key)); return [14 + (h % 7200) / 100, 66 + ((h >>> 12) % 1300) / 100]; };

const bubble = (layer, x, y, words, cls = '') => {
  const b = el('span', { className: `lsay ${cls}`, textContent: words, style: `left:${Math.min(86, Math.max(14, x))}%;top:${y}%` });
  layer.append(b); setTimeout(() => b.remove(), 2600);
};

// Plays what a press does. `view` is the .room-view; spot centre comes from the same table the buttons use.
export function playFx(view, slug, key, kind, ctx) {
  const layer = view.querySelector('.live-fx'); if (!layer) return;
  const fx = view._fx ||= stage(layer.querySelector('canvas'));
  const [cx, cy] = ROOM_SPOTS[slug][key];
  if (kind === 'take') { fx.play('sparkle', cx, cy); sfx('take'); bubble(layer, cx, cy - 8, 'Taken.', 'self'); return; }
  if (kind === 'back') { fx.play('sparkle', cx, cy); sfx('back'); bubble(layer, cx, cy - 8, 'Back where it was.', 'self'); return; }
  const [name, say, opt = {}] = R[slug]?.[key] || ['sparkle'];
  const def = FX[name] || {};
  const combo = slug === 'kitchen' && key === 'toaster' && isTaken('cold-store', 'butter');
  fx.play(name, cx, cy, opt); sfx(name);
  if (slug === 'kitchen' && key === 'fridge') view._stage?.fridge?.toggle();
  const words = combo ? 'Ding. Buttered toast. Jo would approve.' : say;
  if (words) bubble(layer, cx, cy - 9, words);
  const flash = opt.flash || def.flash;
  if (flash) { view.style.setProperty('--blinks', flash); view.classList.remove('blink'); void view.offsetWidth; view.classList.add('blink'); setTimeout(() => view.classList.remove('blink'), 1500); }
  if (def.shake) { view.classList.remove('shake'); void view.offsetWidth; view.classList.add('shake'); setTimeout(() => view.classList.remove('shake'), 600); }
  // Whoever is closest looks round.
  const near = [...reg.nodes].map(([k, n]) => ({ k, n, at: posOf(n, view) })).filter(o => o.n.dataset.who).sort((p, q) => Math.abs(p.at[0] - cx) - Math.abs(q.at[0] - cx))[0];
  if (near) setTimeout(() => { const line = pick(SAY[near.n.dataset.who] || ['Hm.'], mix(Date.now() >> 8)); bubble(layer, near.at[0], near.at[1] - 14, line, 'crew'); near.n._actor?.say(line); }, 700);
  if (def.shake || def.flash >= 3) for (const [, n] of reg.nodes) n._actor?.react('startle');
}

// The people. One node per person, kept for as long as the room is on screen: when the clock moves on they walk to where they
// now are (in from the door if they are new, out of it if they are leaving), never rebuilt, so nothing jumps.
const reg = { view: null, nodes: new Map() };
const DOORS = [-9, 109];
const posOf = (node, view) => { const v = (view.querySelector('.rv-stage') || view).getBoundingClientRect(), r = node.getBoundingClientRect(); return [(r.left + r.width / 2 - v.left) / v.width * 100, (r.bottom - r.height * .12 - v.top) / v.height * 100]; };
const scaleAt = y => (.72 + Math.max(0, Math.min(1, (y - 62) / 34)) * .5).toFixed(3);

function place(node, [x, y], instant) {
  if (node._actor) { node._at = [x, y]; return; }
  node.style.left = `${x}%`; node.style.top = `${y}%`; node.style.zIndex = String(Math.round(y * 10));
  node.querySelector('.fig').style.transform = `scale(${scaleAt(y)})`;
  if (instant) { node.style.transitionDuration = '0s'; node.querySelector('.fig').style.transitionDuration = '0s'; }
}
function walkTo(node, to, then) {
  if (node._actor) { node._at = to; node._actor.walkTo(node._actor.room.floorAt(to), then); return; }
  const from = node._at || to, dx = to[0] - from[0], dy = to[1] - from[1], dist = Math.hypot(dx, dy * 1.6);
  if (dist < .8) { node._at = to; return then?.(); }
  const calm = node.classList.contains('k-bot'), ms = calm ? Math.max(4200, Math.min(14000, dist * 300)) : Math.max(1600, Math.min(7000, dist * 120));   // the little machines glide, slowly
  node.style.transitionDuration = `${ms}ms`; node.querySelector('.fig').style.transitionDuration = `${ms}ms`;
  if (Math.abs(dx) > .8) node.classList.toggle('left', dx < 0);
  node.classList.add('walking'); node._img?.setAttribute('src', node._walk);
  place(node, to); node._at = to;
  clearTimeout(node._t);
  node._t = setTimeout(() => { node.classList.remove('walking'); node._img?.setAttribute('src', node._idle); then?.(); }, ms);
}
function sprite(a, view) {
  const small = a.who === 'biscuit', body3d = stageFor(slugNow) && (has3d(a.who) || a.kind === 'bot');
  const node = el('button', { type: 'button', className: `lsprite k-${a.kind}${small ? ' small' : ''}${body3d ? ' stage-wait' : ''}`, title: a.who ? NAMES[a.who] : a.name || '', 'aria-label': a.who ? `${NAMES[a.who]}, ${a.doing || ''}` : a.name ? `${a.name}, ${a.doing || ''}` : '' });
  node.dataset.who = a.who || ''; node.dataset.key = a.key;
  node._idle = `img/crew/${a.who}-idle.png`; node._walk = `img/crew/${a.who}-walk.png`;
  const img = a.who ? el('img', { className: 'body', src: node._idle, alt: '', width: 320, height: 384, onerror: ev => { ev.target.onerror = null; ev.target.className = ''; ev.target.src = faceOf(a.who); } }) : a.bot ? el('img', { className: 'rv bot', src: `img/roamers/${a.bot}.png`, alt: '', width: 320, height: 384, draggable: false }) : el('span');
  node._img = a.who ? img : null;
  node.append(el('span', { className: 'fig' }, el('i', { className: 'lshadow', 'aria-hidden': 'true' }), el('span', { className: 'bob' }, img),
    (a.who || a.name) && text('b', 'ltag', a.who ? NAMES[a.who] : a.name), a.bubble && text('em', 'lping', a.bubble)));
  node.onclick = e => { e.stopPropagation(); if (a.who && a.kind !== 'bot' && view.querySelector && view.querySelector('.rv-stage')) { focusCrew(view, e.currentTarget || node, a, { rerender: view._rerender }); return; } const own = { null: 'hamster', snowman: 'snowman' }[a.bot]; if (own && view.querySelector?.(`#spot-${own}`)) { view.querySelector(`#spot-${own}`).click(); return; } if (a.kind === 'bot') { sfx('beep'); node.classList.add('honk'); setTimeout(() => node.classList.remove('honk'), 700); } const layer = view.querySelector('.live-fx'), at = posOf(node, view), gone = takenIn(view.dataset.slug || '').length;
    const line = a.errand ? a.errand.ask : gone && a.who !== 'biscuit' ? `Has anyone seen the thing that was here? It was here a minute ago.` : a.doing ? `${NAMES[a.who] || a.name || ''} is ${a.doing}.` : '…';
    bubble(layer, at[0], at[1] - 15, line, 'crew'); node._actor?.say(line); };
  return node;
}

// The layers that go inside .room-view: light, gaps where things were taken, the people, and the effects.
export function layers({ system, slug, state, mood }) {
  slugNow = slug;
  // Remember where everyone is right now, even half-way across the floor, so a redraw carries on from there.
  if (reg.view?.isConnected) for (const [k, n] of reg.nodes) if (n.isConnected) lastPos.set(k, posOf(n, reg.view));
  const actors = actorsNow(state).filter(a => a.area === system);
  const gone = takenIn(slug);
  const gaps = gone.filter(k => ROOM_SPOTS[slug]?.[k]).map(k => { const [x, y, w, h] = ROOM_SPOTS[slug][k]; return el('span', { className: 'lgap', style: `left:${x}%;top:${y}%;width:${w * 1.15}%;height:${h * 1.15}%`, 'aria-hidden': 'true' }); });
  const slot = slotOf();
  reg.nodes = new Map();
  const nodes = actors.map(a => {
    const to = floorOf(a.key, slot);
    const node = sprite(a, { dataset: {}, querySelector: () => null });   // real view is attached below
    node._to = to; node._a = a; reg.nodes.set(a.key, node);
    return node;
  });
  return { actors, nodes: [el('div', { className: `live-tint ${mood}`, 'aria-hidden': 'true' }), ...gaps, ...nodes, el('div', { className: 'live-fx', 'aria-hidden': 'true' }, el('canvas', { className: 'live-canvas' }))], slug, system };
}

// Put the nodes on the floor (from where they were), then keep them moving as the clock does.
export function keepLive(view, ctx) {
  view.dataset.slug = ctx.slug; reg.view = view; view._ctx = ctx;
  const reposition = () => {
    for (const [k, n] of reg.nodes) {
      const to = n._to, was = lastPos.get(k);
      n.onclick = n.onclick; // handlers close over the real view below
      n._view = view;
      if (was) { n._at = was; place(n, was, true); void n.offsetWidth; n.style.transitionDuration = ''; n.querySelector('.fig').style.transitionDuration = ''; walkTo(n, to); }
      else { const door = DOORS[mix(salt(k)) % 2]; n._at = [door, to[1]]; place(n, n._at, true); void n.offsetWidth; walkTo(n, to); }
    }
  };
  requestAnimationFrame(() => requestAnimationFrame(reposition));
  // Re-bind clicks to the real view.
  for (const [, n] of reg.nodes) { const a = n._a, fresh = sprite(a, view); n.onclick = fresh.onclick; }
  const amb = () => { if (!view.isConnected) return; const fx = view._fx ||= stage(view.querySelector('.live-canvas')); fx.motes(8 + Math.random() * 84, 25 + Math.random() * 55, 1, 'rgba(255,236,214,1)', .014); setTimeout(amb, 900 + Math.random() * 1800); };
  setTimeout(amb, 900);
  mountStage(view, reg, ctx).then(S => { if (S) S.onTake = (f, [x, y]) => { bubble(view.querySelector('.live-fx'), x, y - 6, f.say, 'self'); sfx('take'); }; });
  let last = slotOf();
  const id = setInterval(() => {
    if (!view.isConnected) return clearInterval(id);
    if (slotOf() === last) return; last = slotOf();
    const now = actorsNow(ctx.state).filter(a => a.area === ctx.system), keep = new Set(now.map(a => a.key));
    for (const a of now) {
      const to = floorOf(a.key, last), have = reg.nodes.get(a.key);
      if (have) { have._to = to; walkTo(have, to); continue; }
      const n = sprite(a, view); n._a = a; n._to = to; reg.nodes.set(a.key, n);
      (view.querySelector('.rv-stage') || view).insertBefore(n, view.querySelector('.live-fx')); n._at = [DOORS[mix(salt(a.key) + last) % 2], to[1]]; place(n, n._at, true); void n.offsetWidth; walkTo(n, to); bindStage(view, n, ctx);
    }
    for (const [k, n] of [...reg.nodes]) if (!keep.has(k)) { reg.nodes.delete(k); walkTo(n, [DOORS[mix(salt(k) + last) % 2], n._at?.[1] ?? 80], () => { if (n._actor) n._actor.dead = true; n.remove(); }); }
  }, 1500);
}
export function flushFx(view, ctx) {
  if (!queued) return; const q = queued; queued = null;
  requestAnimationFrame(() => playFx(view, q.slug, q.key, q.kind, ctx));
}
export const pocket = slug => carried().map(([s, k]) => ({ slug: s, key: k, home: s === slug, item: takeOf(s, k) })).filter(p => p.item);

// A close-up of one thing, cut from the room picture itself, for the pocket.
export function thumb(slug, key, size = 46) {
  const [cx, cy, w, h] = ROOM_SPOTS[slug]?.[key] || [50, 50, 10, 10];
  const region = Math.max(w * 1.7, h * 1.7 * 9 / 16, 8), px = size * 100 / region, py = px * 9 / 16;
  return el('span', { className: 'thumb', style: `width:${size}px;height:${size}px;background-image:url(img/rooms/${slug}.jpg);background-size:${px}px ${py}px;background-position:${size / 2 - cx / 100 * px}px ${size / 2 - cy / 100 * py}px` });
}
