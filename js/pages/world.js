// Explorable Mars: the whole planet-side map. Drag to pan. The station sits in the middle; the rest is fog until the
// rover has driven through it. To visit a place you pick it from the leads, get in the rover and drive there.
import { el, text, button } from '../ui.js';
import { storyState } from '../story.js';
import { BUILDINGS, svg, homeMark } from './station.js';
import { roomStates, STATE } from './map.js';
import { visitorsNow } from '../secrets.js';
import { PEOPLE } from '../story-data.js';
import { AREAS } from '../explore-data.js';
import { ticketHref } from './shared.js';
import { areasIn } from '../explore-data.js';
import { lockedBy } from '../controls.js';
import { moodNow, actorsNow, NAMES } from '../living.js';
import { roomHref } from './explore.js';
import { icon, iconG } from '../icons.js';
import { probeNode } from './probe.js';
import { placeKey, sightKey, solvedCount, probeFor, probeState, PROBES, PROBE_BOOST, unsolved } from '../probes.js';
import { sfx, setSound, soundOn } from '../sfx.js';
import { W, H, CELL, STATION, HOME, placesIn, LAYERS, eventNow, surveyed, survey, cellOf, layersOn, setLayers, clearedShare, seedFog, roverAt, parkRover, bearing, compass, km, SIGHTS, sightsSeen, markSight, CACHES, CACHE_BOOST, cachesTaken, takeCache } from '../world.js';

const ZOOM = .6;           // one fixed zoom: close enough to see the rover, wide enough to see where you are going
let view = null;          // { x, y, k }: kept across redraws
let openPlace = null, target = null, driving = false, roomOpen = null;
let boarding = false;
export const boardRover = () => { boarding = true; };          // you walked to it in the rover bay, so you arrive already in it
const keys = new Set();

export function world({ evals, store }) {
  const state = storyState(evals, store.storyAttempts());
  const act = state.act.id, mood = moodNow(state);
  seedFog();
  const rooms = roomStates(state);
  const there = Object.entries(BUILDINGS).filter(([key]) => areasIn(act).some(([k]) => k === key));
  const at = key => [STATION.x + BUILDINGS[key].x, STATION.y + BUILDINGS[key].y - BUILDINGS[key].top * .4];
  const places = placesIn(act);
  // The rover runs on the code you have shipped: every ticket decided and every review or manual section merged lifts its charge limit.
  const shipped = state.log.length + [...state.written.values()].filter(r => r.merged).length + [...state.manual.values()].filter(r => r.merged).length;
  const capNow = () => Math.min(100, 30 + shipped * 3 + solvedCount() * PROBE_BOOST);
  let cap = capNow();
  const rv = { ...roverAt() }; rv.b = Math.min(cap, rv.b ?? cap); rv.v = 0;
  const hereNow = () => places.find(p => (!state.found.has(p.id) || p.visit) && Math.hypot(p.x - rv.x, p.y - rv.y) < 170);

  // ---------------------------------------------------------------- the picture, then the fog, then what sits on top of the fog
  const defs = svg('defs', {});
  const pipes = svg('g', { id: 'w-pipes' });
  const drawPipes = () => {
    pipes.replaceChildren();
    for (const key of layersOn()) {
      const L = LAYERS[key];
      L.links.filter(([a, b]) => there.some(([k]) => k === a) && there.some(([k]) => k === b)).forEach(([a, b], i) => {
        const [x1, y1] = at(a), [x2, y2] = at(b), id = `pp-${key}-${i}`, mx = (x1 + x2) / 2, my = Math.max(y1, y2) + 36;
        const d = `M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}`;
        pipes.append(svg('path', { id, d, fill: 'none', stroke: L.colour, 'stroke-width': 7, opacity: .55, 'stroke-linecap': 'round' }), svg('path', { d, fill: 'none', stroke: '#fff', 'stroke-width': 2, opacity: .5, 'stroke-dasharray': '2 14' }));
        for (let n = 0; n < 3; n++) pipes.append(svg('circle', { r: 7, fill: L.colour, stroke: '#fff', 'stroke-width': 2 }, svg('animateMotion', { dur: `${6 + i}s`, begin: `-${n * 2}s`, repeatCount: 'indefinite', path: d })));
      });
    }
  };
  const bld = svg('g', { id: 'w-station', transform: `translate(${STATION.x} ${STATION.y})` });
  for (const [key, b] of there) {
    const locked = lockedBy(state.found, key);
    const rs = rooms[key], glyph = STATE[rs.state][0], live = rs.items.filter(i => i.kind !== 'ok').length;
    bld.append(svg('polygon', { points: b.hit, class: `w-hit${locked ? ' locked' : ''}`, tabindex: 0, role: 'button', 'aria-label': `${b.name}: ${STATE[rs.state][1]}${locked ? ' (locked)' : ''}`, onclick: e => { e.stopPropagation(); chooseRoom(key); },
      onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); chooseRoom(key); } } }, svg('title', {}, `${b.name} · ${STATE[rs.state][1]}${locked ? ' · locked' : ''}`)));
    bld.append(svg('text', { x: b.x, y: b.y + 20, class: 'w-name', 'text-anchor': 'middle' }, b.name));
    if (glyph) bld.append(svg('g', { class: `w-rpin ${rs.state}`, transform: `translate(${b.x} ${b.y - b.top - 14})` }, svg('circle', { r: 17, cy: -8 }), svg('path', { d: 'M0 16C-6 6-18 2-18-8a18 18 0 0 1 36 0C18 2 6 6 0 16z' }), svg('text', { y: -2, 'text-anchor': 'middle' }, live > 1 ? String(live) : glyph)));
  }
  bld.append(homeMark('w-hit'));                                 // the middle of the station is where you work
  const crew = svg('g', { id: 'w-crew' });
  const drawCrew = () => { crew.replaceChildren(); for (const a of actorsNow(state).filter(a => a.who && BUILDINGS[a.area])) { const [x, y] = at(a.area); crew.append(svg('image', { href: `img/crew/${a.who}-idle.png`, x: x - 6, y: y - 40, width: 60, height: 72, class: 'w-crew', tabindex: 0, role: 'button', 'aria-label': NAMES[a.who] ?? a.who, onclick: e => { e.stopPropagation(); peopleCard(a); } }));
    if (a.bubble) crew.append(svg('g', { class: 'w-bubble', transform: `translate(${x + 44} ${y - 36})` }, svg('circle', { r: 11 }), svg('text', { y: 5, 'text-anchor': 'middle' }, a.bubble))); } };
  const base = svg('svg', { class: 'w-svg', viewBox: `0 0 ${W} ${H}`, width: W, height: H }, defs, svg('image', { href: 'img/world.jpg', width: W, height: H, preserveAspectRatio: 'none' }), bld, pipes, crew);

  // The fog is a small canvas stretched over the world: one soft hole per surveyed cell.
  const fogC = el('canvas', { className: 'w-fog', width: W / 10, height: H / 10 });
  const fx = fogC.getContext('2d');
  // Uncharted ground is not a flat curtain: dusk-dark with survey contours, a faint grid and grain, so the edge of what you know reads as a map.
  { const w = fogC.width, h = fogC.height, g = fx.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(30,14,20,.95)'); g.addColorStop(.5, 'rgba(22,12,22,.95)'); g.addColorStop(1, 'rgba(18,12,26,.96)');
    fx.fillStyle = g; fx.fillRect(0, 0, w, h); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    fx.lineWidth = 1; fx.strokeStyle = 'rgba(255,196,150,.07)';
    for (let k = 0; k < 26; k++) { fx.beginPath(); for (let x = 0; x <= w; x += 8) { const y = k * 16 + Math.sin(x * .021 + k * .9) * 14 + Math.sin(x * .007 + k * 2.3) * 22; x ? fx.lineTo(x, y) : fx.moveTo(x, y); } fx.stroke(); }
    fx.strokeStyle = 'rgba(125,211,252,.06)'; for (let x = 0; x < w; x += 32) { fx.beginPath(); fx.moveTo(x, 0); fx.lineTo(x, h); fx.stroke(); } for (let y = 0; y < h; y += 32) { fx.beginPath(); fx.moveTo(0, y); fx.lineTo(w, y); fx.stroke(); }
    for (let i = 0; i < 2600; i++) { fx.fillStyle = `rgba(255,220,190,${.02 + rnd() * .05})`; fx.fillRect(rnd() * w, rnd() * h, 1, 1); } }
  const drawn = new Set();
  const paintFog = () => {
    fx.globalCompositeOperation = 'destination-out';
    for (const c of surveyed()) if (!drawn.has(c)) {
      drawn.add(c); const [i, j] = c.split(',').map(Number), cx = (i + .5) * CELL / 10, cy = (j + .5) * CELL / 10, r = CELL * 1.05 / 10;
      const g = fx.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.6, 'rgba(0,0,0,.9)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      fx.fillStyle = g; fx.beginPath(); fx.arc(cx, cy, r, 0, 6.3); fx.fill();
    }
    fx.globalCompositeOperation = 'source-over';
  };

  const pins = svg('g', { id: 'w-pins' }), event = svg('g', { id: 'w-event' }), nav = svg('g', { id: 'w-nav' }), roverG = svg('g', { id: 'w-rover' }), trail = svg('g', { id: 'w-trail' });
  const odefs = svg('defs', {}, svg('radialGradient', { id: 'w-dust' }, svg('stop', { offset: 0, 'stop-color': '#f1d4b4', 'stop-opacity': .0 }), svg('stop', { offset: .6, 'stop-color': '#e2b88e', 'stop-opacity': .28 }), svg('stop', { offset: 1, 'stop-color': '#c89468', 'stop-opacity': 0 })),
    svg('linearGradient', { id: 'w-streak', x1: 0, y1: 0, x2: 1, y2: 0 }, svg('stop', { offset: 0, 'stop-color': '#fff', 'stop-opacity': .95 }), svg('stop', { offset: 1, 'stop-color': '#ffd9a0', 'stop-opacity': 0 })),
    svg('filter', { id: 'w-bloom', x: '-300%', y: '-300%', width: '700%', height: '700%' }, svg('feGaussianBlur', { stdDeviation: 9, result: 'b' }), svg('feMerge', {}, svg('feMergeNode', { in: 'b' }), svg('feMergeNode', { in: 'SourceGraphic' }))));
  const cachesG = svg('g', { id: 'w-caches' }), pulseG = svg('g', { id: 'w-pulse' });
  const hintsG = svg('g', { id: 'w-hints' });
  const over = svg('svg', { class: 'w-svg w-over', viewBox: `0 0 ${W} ${H}`, width: W, height: H }, odefs, nav, event, trail, cachesG, hintsG, pins, pulseG, roverG);
  const drawCaches = () => {
    cachesG.replaceChildren(); const seen = surveyed(), got = cachesTaken();
    for (const c of CACHES) if (!got.has(c.i) && seen.has(cellOf(c.x, c.y))) cachesG.append(svg('g', { class: 'w-cache', style: `transform: translate(${c.x}px, ${c.y}px)` }, svg('circle', { r: 70, class: 'w-cache-glow' }), svg('rect', { x: -22, y: -22, width: 44, height: 44, rx: 8, class: 'w-cache-box', transform: 'rotate(45)' }), svg('path', { d: 'M-9 2 L0 -12 L9 2 L2 2 L2 12 L-2 12 L-2 2z', class: 'w-cache-bolt' })));
  };
  const DROP = 'M0 0 C-12 -14 -21 -25 -21 -37 a21 21 0 1 1 42 0 C21 -25 12 -14 0 0z';
  const drawPins = () => {
    pins.replaceChildren();
    const seen = surveyed();
    for (const p of places) {
      const known = state.found.has(p.id), near = seen.has(cellOf(p.x, p.y));
      if (!near && !known) continue;
      const g = svg('g', { class: `w-pin${known ? ' known' : ''}${target === p.id ? ' target' : ''}${p.visit ? ' visit' : ''}`, style: `transform: translate(${p.x}px, ${p.y}px) scale(calc(1 / var(--k, 1)))`, tabindex: 0, role: 'button', 'aria-label': known ? p.name : 'Something out there',
        onclick: e => { e.stopPropagation(); sfx('open'); openPlace = p.id; refresh(); } },
        svg('ellipse', { class: 'w-ground', cx: 0, cy: 0, rx: 16, ry: 6 }),
        svg('g', { class: 'w-mark' }, svg('path', { d: DROP, class: 'w-drop' }), svg('circle', { cx: 0, cy: -37, r: 15, class: 'w-disc' })));
      const mark = g.querySelector('.w-mark');
      if (known) { const ic = iconG(p.icon, 20); ic.setAttribute('transform', `translate(-10 -47) scale(${20 / 24})`); ic.setAttribute('class', 'w-icon'); mark.append(ic); }
      else mark.append(svg('text', { x: 0, y: -31, 'text-anchor': 'middle', class: 'w-q' }, '?'));
      if (known) g.append(svg('g', { class: 'w-tag' }, svg('rect', { x: -66, y: 8, width: 132, height: 22, rx: 11 }), svg('text', { x: 0, y: 23, 'text-anchor': 'middle' }, p.name.length > 20 ? p.name.slice(0, 19) + '…' : p.name)));
      pins.append(g);
    }
  };
  // What the station's sensors only half make out: a rumour somewhere in the fog, not a position. The rover has to go and look.
  const drawHints = () => {
    hintsG.replaceChildren(); const seen = surveyed();
    for (const p of places) {
      if (state.found.has(p.id) || seen.has(cellOf(p.x, p.y)) || (p.at > state.shift)) continue;
      const ox = ((p.id * 53) % 160) - 80, oy = ((p.id * 29) % 120) - 60, x = p.x + ox, y = p.y + oy;
      hintsG.append(svg('g', { class: 'w-hint', style: `transform: translate(${x}px, ${y}px)`, tabindex: 0, role: 'button', 'aria-label': 'Something out there', onclick: e => { e.stopPropagation(); sfx('open'); openPlace = p.id; refresh(); } },
        svg('circle', { r: 210, class: 'w-hint-zone' }), svg('circle', { r: 26, class: 'w-hint-core' }), svg('text', { y: 11, 'text-anchor': 'middle', class: 'w-hint-q' }, '?')));
    }
  };
  const sprite = () => `img/rover/r${(((Math.round(-rv.h / (Math.PI / 4)) % 8) + 8) % 8)}.png`;
  const puff = () => { const c = svg('circle', { cx: rv.x - Math.cos(rv.h) * 46 + (Math.random() - .5) * 18, cy: rv.y + 8 - Math.sin(rv.h) * 24 + (Math.random() - .5) * 10, r: 10 + Math.random() * 10, class: 'w-puff' }); trail.append(c); setTimeout(() => c.remove(), 1500); };
  const drawRover = () => {
    roverG.replaceChildren();
    roverG.append(svg('ellipse', { cx: rv.x, cy: rv.y + 6, rx: 52, ry: 16, fill: '#0006' }), svg('image', { href: sprite(), x: rv.x - 80, y: rv.y - 112, width: 160, height: 160, class: `w-rover${driving ? ' on' : ''}`, tabindex: driving ? -1 : 0, role: driving ? null : 'button', 'aria-label': 'Rover', onclick: e => { if (driving) return; e.stopPropagation(); sfx('open'); roverCard(); } }));
    if (!driving) roverG.append(svg('g', { class: 'w-rtag', transform: `translate(${rv.x} ${rv.y + 44})` }, svg('rect', { x: -52, y: 0, width: 104, height: 26, rx: 13 }), svg('text', { y: 18, 'text-anchor': 'middle' }, 'ROVER · ' + Math.round(rv.b) + '%')));
    nav.replaceChildren();
    if (driving) {                                               // how far you can go and still make it back: an ellipse with the rover and the bay as its foci
      const L = rv.b / .0165, d = Math.hypot(rv.x - HOME.x, rv.y - HOME.y), a = L / 2, c = d / 2;
      if (a > c + 20) nav.append(svg('ellipse', { cx: (rv.x + HOME.x) / 2, cy: (rv.y + HOME.y) / 2, rx: a, ry: Math.sqrt(a * a - c * c), transform: `rotate(${Math.atan2(HOME.y - rv.y, HOME.x - rv.x) * 180 / Math.PI} ${(rv.x + HOME.x) / 2} ${(rv.y + HOME.y) / 2})`, class: `w-range${rv.b < 25 ? ' low' : ''}` }));
    }
    const t = places.find(p => p.id === target);
    if (t && !state.found.has(t.id)) nav.append(svg('line', { x1: rv.x, y1: rv.y, x2: t.x, y2: t.y, class: 'w-line' }), svg('circle', { cx: t.x, cy: t.y, r: 90, class: 'w-dest' }));
  };

  const drawEvent = () => {
    event.replaceChildren();
    const e = eventNow(), seen = surveyed();
    if (e.kind === 'devil') {
      const d = `M${e.from[0]} ${e.from[1]} L${e.to[0]} ${e.to[1]}`;
      event.append(svg('g', { class: 'w-devil' }, ...[0, 1, 2, 3, 4, 5].map(i => svg('ellipse', { rx: 34 + i * 22, ry: 11 + i * 5, cy: -i * 40, fill: 'url(#w-dust)', class: 'w-whirl', style: `animation-delay:${-i * .35}s;animation-duration:${2.4 + i * .2}s` })),
        svg('ellipse', { rx: 70, ry: 18, cy: 6, fill: 'url(#w-dust)', opacity: .5 }), svg('animateMotion', { dur: '60s', begin: `-${e.into}s`, path: d, fill: 'freeze' })));
    } else if (e.kind === 'meteor') {
      event.append(svg('g', {}, svg('path', { d: 'M0 0 L-420 -210', stroke: 'url(#w-streak)', 'stroke-width': 14, 'stroke-linecap': 'round' }), svg('circle', { r: 20, fill: '#fff', filter: 'url(#w-bloom)' }),
        svg('animateMotion', { dur: '7s', begin: `-${e.into % 7}s`, repeatCount: 'indefinite', path: `M${e.x + 900} ${e.y + 450} L${e.x - 500} ${e.y - 250}` })));
    } else if (!seen.has(cellOf(e.x, e.y))) {
      const g = svg('g', { class: 'w-ping', style: `transform: translate(${e.x}px, ${e.y}px) scale(calc(1 / var(--k, 1)))`, tabindex: 0, role: 'button', 'aria-label': 'A signal from the fog', onclick: ev => { ev.stopPropagation(); target = null; goTo = { x: e.x, y: e.y, signal: true }; sfx('beep'); if (!driving) { toast('A signal in the fog. Get in the rover to answer it.'); return; } toast('Signal logged. Heading for it.'); } },
        ...[0, 1, 2].map(i => svg('circle', { r: 20, class: 'w-wave', style: `animation-delay:${i * .8}s` })), svg('circle', { r: 17, class: 'w-core' }));
      const ic = iconG('signal', 18); ic.setAttribute('class', 'w-icon'); g.append(ic); event.append(g);
    }
    note.textContent = e.kind === 'ping' && !seen.has(cellOf(e.x, e.y)) ? `Signal in the fog · ${Math.round(e.ends)}s` : e.kind === 'devil' ? 'Dust devil crossing the plain' : e.kind === 'meteor' ? 'Meteor overhead' : '';
  };

  const pan = el('div', { className: `w-pan mood-${mood}` }, base, fogC, over);
  const note = el('span', { className: 'w-note' });
  const toastBox = el('div', { className: 'w-toast', role: 'status' });
  const toast = msg => { toastBox.textContent = msg; toastBox.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => toastBox.classList.remove('on'), 2800); };
  const stage = el('div', { className: 'w-stage' }, pan);
  const card = el('div', { className: 'w-card', hidden: true });
  // Field notes arrive over the rover's radio as you pass things, so you can read one while it drives itself.
  const radioBox = el('div', { className: 'w-radio', hidden: true }), later = new Set();
  let radio = null, radioT = 0;
  const sealedAt = new Set();     // caches whose lock is on screen; cleared once you drive away
  const openCache = i => { takeCache(i); rv.b = Math.min(cap, rv.b + CACHE_BOOST); drawCaches(); sfx('arrive'); toast(`Crate open · battery +${CACHE_BOOST}% · ${cachesTaken().size}/${CACHES.length}`); stats(); };
  const lockNote = () => { const seen = sightsSeen(), ok = unsolved(); return ok.find(k => k.startsWith('sight:') ? seen.has(Number(k.slice(6))) : state.found.has(Number(k.slice(6)))) ?? ok[0] ?? null; };
  const hideRadio = () => { clearTimeout(radioT); radio = null; stage.classList.remove('has-radio'); radioBox.hidden = true; radioBox.replaceChildren(); requestAnimationFrame(reanchor); };
  const showRadio = (key, cacheI = null) => {
    if (!probeFor(key)) return;
    clearTimeout(radioT); radio = key; stage.classList.add('has-radio'); radioBox.hidden = false; card.hidden = true; roomOpen = null; stage.classList.remove('has-card'); openPlace = null; sfx('beep'); requestAnimationFrame(reanchor);
    const p = probeFor(key), solved = probeState(key).right;
    radioBox.replaceChildren(
      el('div', { className: 'rd-head' }, text('span', '', 'Rover radio'), text('em', '', cacheI != null ? 'Sealed supply crate: its lock is this question' : key.startsWith('sight:') ? `Passing: ${SIGHTS[Number(key.slice(6))].name}` : 'At the place'),
        el('button', { type: 'button', className: 'rd-x', 'aria-label': solved ? 'Close' : 'Read it later', textContent: solved ? 'Close' : 'Later', onclick: () => { later.add(key); hideRadio(); drawLeads(); } })),
      cacheI != null && !solved && text('p', 'rd-seal', 'Answer right and the crate opens. Wrong picks cost nothing: read the code again.'),
      probeNode(key, () => { cap = capNow(); if (cacheI != null) openCache(cacheI); hud(); drawLeads(); showRadio(key); radioT = setTimeout(hideRadio, 14000); }));
  };
  const offer = key => { if (!radio && !later.has(key) && !probeState(key).right) showRadio(key); };
  const meter = text('b', '', ''), cacheMeter = text('b', '', '');
  const stats = () => { cacheMeter.textContent = `${cachesTaken().size}/${CACHES.length}`; };

  // ---------------------------------------------------------------- view
  const apply = () => { pan.style.setProperty('--k', view.k); pan.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.k})`; };
  const size = () => { const r = stage.getBoundingClientRect(); return [r.width || 1000, r.height || 560]; };
  const clamp = () => { const [vw, vh] = size(); view.x = Math.min(0, Math.max(vw - W * view.k, view.x)); view.y = Math.min(0, Math.max(vh - H * view.k, view.y)); };
  const centre = () => { const [vw, vh] = size(); return [(vw / 2 - view.x) / view.k, (vh / 2 - view.y) / view.k]; };
  // The rover sits in the clear band between the top bar and whatever is stacked at the bottom (drive bar, radio, card), so nothing covers it.
  const anchorY = () => {
    const sr = stage.getBoundingClientRect(), vh = sr.height || 560, top = (stage.querySelector('.w-hud')?.getBoundingClientRect().bottom ?? sr.top) - sr.top + 10;
    const tops = [drive, radioBox, card].filter(n => n && !n.hidden && n.offsetParent).map(n => n.getBoundingClientRect().top - sr.top);
    const bottom = Math.min(vh - 20, ...tops) - 40;
    return Math.max(top + 40, Math.min(vh - 120, (top + bottom) / 2 + 30));
  };
  const anchorX = () => {
    const sr = stage.getBoundingClientRect(), vw = sr.width || 1000, box = stage.querySelector('.w-scanres');
    const left = box && !box.hidden && box.offsetParent ? box.getBoundingClientRect().right - sr.left : 0;
    return left ? Math.min(vw - 90, (left + vw) / 2) : vw / 2;      // the scan list is on the left: the rover sits in the clear part to its right
  };
  let lastA = [0, 0];
  const focus = (x, y) => { lastA = [anchorX(), anchorY()]; view.x = lastA[0] - x * view.k; view.y = lastA[1] - y * view.k; clamp(); apply(); };
  // When a card or note opens, whatever you were looking at moves with the clear band instead of snapping back to the rover.
  const reanchor = () => { if (!view) return; const [ax, ay] = [anchorX(), anchorY()]; view.x += ax - lastA[0]; view.y += ay - lastA[1]; lastA = [ax, ay]; clamp(); apply(); };
  const tally = () => { meter.textContent = `${Math.round(clearedShare() * 100)}% `; };
  const sweep = () => { const [cx, cy] = centre(); if (survey(cx, cy, 380)) { paintFog(); drawPins(); drawCaches(); drawHints(); } tally(); };
  const ZMIN = .4, ZMAX = .95;
  const zoomTo = (k, px, py) => { const [vw, vh] = size(); px ??= vw / 2; py ??= vh / 2; const nk = Math.min(ZMAX, Math.max(Math.max(vw / W, vh / H, ZMIN), k)); view.x = px - (px - view.x) * nk / view.k; view.y = py - (py - view.y) * nk / view.k; view.k = nk; clamp(); apply(); if (!driving) sweep(); };
  let drag = null, goTo = null;
  stage.addEventListener('pointerdown', e => { if (e.target.closest('.w-hud, .w-card, .w-drive, .w-leads, .w-radio')) return; drag = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y, moved: false }; });
  window.addEventListener('pointermove', function mv(e) { if (!stage.isConnected) return window.removeEventListener('pointermove', mv); if (!drag || driving) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 4) { drag.moved = true; stage.classList.add('drag'); } view.x = drag.vx + dx; view.y = drag.vy + dy; clamp(); apply(); });
  window.addEventListener('pointerup', function up(e) { if (!stage.isConnected) return window.removeEventListener('pointerup', up);
    if (drag && !drag.moved && driving && e.target.closest?.('.w-stage') && !e.target.closest('.w-hud, .w-card, .w-drive, .w-leads, .w-radio, .w-pin, .w-ping')) {
      const r = stage.getBoundingClientRect(); goTo = { x: (e.clientX - r.left - view.x) / view.k, y: (e.clientY - r.top - view.y) / view.k };
    }
    if (drag?.moved && !driving) sweep(); drag = null; stage.classList.remove('drag'); });
  window.addEventListener('keydown', function kd(e) { if (!stage.isConnected) return window.removeEventListener('keydown', kd); if (!driving || e.key !== ' ' || e.target.matches?.('input,textarea,button')) return; e.preventDefault(); if (!e.repeat) scan(); });

  // ---------------------------------------------------------------- the rover
  const drive = el('div', { className: 'w-drive', hidden: true });
  const needle = svg('line', { x1: 60, y1: 60, x2: 60, y2: 20, class: 'needle' }), arc = svg('path', { d: 'M12 60 A48 48 0 0 1 108 60', class: 'arc' }), arcOn = svg('path', { d: 'M12 60 A48 48 0 0 1 108 60', class: 'arc on', pathLength: 100, 'stroke-dasharray': '0 100' });
  const gauge = svg('svg', { viewBox: '0 0 120 70', class: 'gauge' }, arc, arcOn, needle, svg('circle', { cx: 60, cy: 60, r: 5, class: 'hub' }));
  const speed = text('b', '', '0'), dest = text('span', 'dest', ''), where = text('small', 'where', ''), arrow = el('span', { className: 'arrow' }), segs = Array.from({ length: 10 }, () => el('i')), limit = el('small', { className: 'lim' });
  arrow.append(icon('arrow', 30));
  let bat;
  drive.append(
    el('div', { className: 'dr-speed' }, gauge, el('div', { className: 'num' }, speed, text('small', '', 'km/h'))),
    bat = el('div', { className: 'dr-bat', title: 'Battery' }, icon('battery', 16), el('span', { className: 'segs' }, ...segs), limit),
    el('div', { className: 'dr-nav' }, arrow, el('div', {}, dest, where)),
    el('div', { className: 'dr-act' },
      el('button', { type: 'button', className: 'dr-scan', title: 'Scan (Space): clears the fog around you and shows caches. Costs 3% battery.', onclick: () => scan() }, 'Scan', el('kbd', {}, 'Space'))),
    el('div', { className: 'dr-btns' }, button('Drive me home', () => { goTo = { x: HOME.x, y: HOME.y, home: true }; target = null; sfx('beep'); }, 'ghost'), button('Get out', () => stopDrive(), 'primary')));
  let seenHere = null, raf = 0, last = 0, since = 0, tow = false, warned = 0, scanAt = 0;
  const scan = () => {
    const now = performance.now();
    if (!driving || now - scanAt < 3500) return;
    if (rv.b < 4) { toast('Not enough power to scan.'); return; }
    scanAt = now; rv.b -= 3; sfx('notes');
    const ring = svg('circle', { cx: rv.x, cy: rv.y, r: 40, class: 'w-scan' }); pulseG.append(ring); setTimeout(() => ring.remove(), 1400);
    const before = surveyed().size; survey(rv.x, rv.y, 900); paintFog(); drawPins(); drawCaches(); drawHints();
    const near = CACHES.filter(c => !cachesTaken().has(c.i) && Math.hypot(c.x - rv.x, c.y - rv.y) < 900).length, found = places.filter(p => !state.found.has(p.id) && Math.hypot(p.x - rv.x, p.y - rv.y) < 900).length;
    toast(found || near ? `Scan: ${found ? found + ' place' + (found > 1 ? 's' : '') : ''}${found && near ? ' and ' : ''}${near ? near + ' supply cache' + (near > 1 ? 's' : '') : ''} nearby` : surveyed().size > before ? 'Scan: nothing close, but the map is clearer.' : 'Scan: nothing new here.');
    showScan(); tally(); hud();
  };
  // What a scan turned up, each with a way to drive there if the charge will take you.
  const scanBox = el('div', { className: 'w-scanres', hidden: true });
  let scanned = [], scanT = 0;
  const costOf = t => Math.hypot(t.x - rv.x, t.y - rv.y) * .0165, backOf = t => Math.hypot(t.x - HOME.x, t.y - HOME.y) * .0165;
  let scanSig = '';
  const drawScan = () => {
    scanned = scanned.filter(t => t.cache ? !cachesTaken().has(t.i) : !state.found.has(t.id));
    scanBox.hidden = !driving || scanned.length === 0;
    if (scanBox.hidden) { scanSig = ''; return; }
    const sig = scanned.map(t => `${t.cache ? 'c' : 'p'}${t.i ?? t.id}:${Math.round(costOf(t))}:${rv.b >= costOf(t) + 1}`).join('|');
    if (sig === scanSig) return;      // only redraw when something changed, so a click is never lost to a rebuild
    scanSig = sig;
    scanBox.replaceChildren(el('div', { className: 'sr-head' }, text('strong', '', 'Scan'), el('button', { type: 'button', className: 'x', 'aria-label': 'Close scan results', onclick: () => { scanned = []; drawScan(); } }, '×')),
      ...scanned.map(t => { const need = Math.ceil(costOf(t)), oneWay = rv.b < costOf(t) + backOf(t), can = rv.b >= costOf(t) + 1;
        return el('div', { className: 'sr-row' }, el('span', { className: 'ic' }, icon(t.cache ? 'box' : 'help', 16)),
          el('span', { className: 'tx' }, text('b', '', t.cache ? 'Supply cache' : 'Something out there'), text('small', '', `${km(Math.hypot(t.x - rv.x, t.y - rv.y))} km ${compass(rv.x, rv.y, t.x, t.y)} · ${need}% charge${can && oneWay ? ' · one way' : ''}`)),
          el('button', { type: 'button', disabled: !can, title: can ? '' : `Needs about ${need}% charge, you have ${Math.floor(rv.b)}%`, onclick: () => { if (t.cache) { goTo = { x: t.x, y: t.y }; target = null; } else { target = t.id; goTo = null; } sfx('beep'); hud(); } }, can ? 'Drive' : 'Too far'));
      }));
  };
  const showScan = () => {
    const seen = new Set(), list = [];
    for (const c of CACHES) if (!cachesTaken().has(c.i) && Math.hypot(c.x - rv.x, c.y - rv.y) < 900) list.push({ ...c, cache: true });
    for (const p of places) if (!state.found.has(p.id) && Math.hypot(p.x - rv.x, p.y - rv.y) < 900) list.push(p);
    clearTimeout(scanT); scanT = setTimeout(() => { scanned = []; drawScan(); }, 14000);
    scanned = list.sort((a, b) => Math.hypot(a.x - rv.x, a.y - rv.y) - Math.hypot(b.x - rv.x, b.y - rv.y)).slice(0, 3);
    drawScan();
  };
  // Getting in is a clear change of state: the station falls away, the cockpit comes up, the camera drops onto the rover.
  const mode = () => { stage.classList.toggle('driving', driving); ttl.textContent = driving ? 'Rover ARES-1' : 'Map'; sub.textContent = driving ? 'Field mode · outside the station' : 'Station & Mars'; };
  function startDrive() {
    if (driving) return;
    driving = true; drive.hidden = false; closeCard(); hideRadio(); mode(); refreshBtn(); leads.hidden = true;
    stage.classList.add('boarding'); setTimeout(() => stage.classList.remove('boarding'), 900); sfx('engine');
    view.k = Math.max(view.k, .7); focus(rv.x, rv.y); drawRover(); toast('Rover online. Click the map and it drives itself. Space scans.');
    seenHere = hereNow()?.id ?? null;
    last = performance.now(); raf = requestAnimationFrame(loop);
  }
  if (boarding) { boarding = false; setTimeout(() => { if (stage.isConnected) startDrive(); }, 250); }
  function stopDrive(keep) { driving = false; drive.hidden = true; scanBox.hidden = true; hideRadio(); mode(); keys.clear(); cancelAnimationFrame(raf); parkRover({ x: rv.x, y: rv.y, h: rv.h, b: rv.b }); goTo = null; refreshBtn(); refresh(); if (!keep) { view.k = ZOOM; focus(STATION.x + 500, STATION.y + 330); sweep(); toast('Back at the station. The rover waits where you left it.'); } }
  function loop(now) {
    if (!stage.isConnected) { if (driving) { parkRover({ x: rv.x, y: rv.y, h: rv.h, b: rv.b }); driving = false; keys.clear(); } return; }
    if (!driving) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const e = eventNow(); let throttle = 0, steer = 0;
    const t = places.find(p => p.id === target);
    const goal = goTo || (t && !state.found.has(t.id) || t?.visit ? t : null);   // the rover drives itself: to a clicked spot, or to the destination you set
    if (goal && !(!goTo && Math.hypot(goal.x - rv.x, goal.y - rv.y) < 120)) {
      const d = Math.hypot(goal.x - rv.x, goal.y - rv.y); let da = bearing(rv.x, rv.y, goal.x, goal.y) - rv.h; da = Math.atan2(Math.sin(da), Math.cos(da));
      steer = Math.max(-1, Math.min(1, da * 2.2)); throttle = Math.abs(da) > 1.2 ? .2 : Math.min(1, d / 260);
      if (d < 36) { goTo = goTo.home ? (toast('Back at the bay. Recharging.'), null) : null; }
    }
    if (rv.b <= 0) { throttle = 0; if (!tow) { tow = true; toast('Out of power. Okafor tows you home. More merged code means a bigger charge limit.'); setTimeout(() => { rv.x = HOME.x; rv.y = HOME.y; rv.b = Math.min(cap, 35); rv.v = 0; tow = false; goTo = null; }, 2200); } }
    const boost = false, max = 340; rv.v += (throttle * (throttle > 0 ? (boost ? 620 : 380) : 260) - (throttle ? 0 : rv.v * 2.4)) * dt; rv.v = Math.max(-120, rv.v > max ? Math.max(max, rv.v - 500 * dt) : rv.v); stage.classList.toggle('boosting', boost);
    rv.h += steer * (.8 + 1.5 * Math.min(1, Math.abs(rv.v) / 200)) * dt * (rv.v < 0 ? -1 : 1) * (Math.abs(rv.v) > 8 || steer ? 1 : 0);
    let dx = Math.cos(rv.h) * rv.v * dt, dy = Math.sin(rv.h) * rv.v * dt;
    if (e.kind === 'devil') {                                    // a dust devil shoves you around
      const f = e.into / 60, gx = e.from[0] + (e.to[0] - e.from[0]) * f, gy = e.from[1] + (e.to[1] - e.from[1]) * f, d = Math.hypot(gx - rv.x, gy - rv.y);
      if (d < 260) { dx += (rv.x - gx) / d * 70 * dt + Math.sin(now / 90) * 40 * dt; dy += (rv.y - gy) / d * 70 * dt; rv.b -= 3 * dt; if (!loop.warned || now - loop.warned > 8000) { loop.warned = now; toast('Dust devil! Steer clear.'); } }
    }
    rv.x = Math.max(80, Math.min(W - 80, rv.x + dx)); rv.y = Math.max(120, Math.min(H - 60, rv.y + dy));
    if (Math.abs(rv.v) > 40 && now - (loop.puff || 0) > 110) { loop.puff = now; puff(); }
    rv.b = Math.max(0, Math.min(Math.max(cap, rv.b), rv.b - Math.hypot(dx, dy) * .0165 * (boost ? 2.2 : 1) + (Math.hypot(rv.x - HOME.x, rv.y - HOME.y) < 260 ? 12 * dt : 0)));
    focus(rv.x, rv.y); drawRover();
    for (const i of [...sealedAt]) { const c = CACHES[i]; if (Math.hypot(c.x - rv.x, c.y - rv.y) > 420) sealedAt.delete(i); }
    const cg = CACHES.find(c => !cachesTaken().has(c.i) && Math.hypot(c.x - rv.x, c.y - rv.y) < 110);
    if (cg && !sealedAt.has(cg.i)) {
      const key = lockNote();
      sealedAt.add(cg.i);
      if (!key) openCache(cg.i);                    // nothing left to read: the lock is open
      else { later.delete(key); showRadio(key, cg.i); toast('A sealed supply crate. Its lock is a question.'); }
    }
    if (rv.b < 30 && warned < 1) { warned = 1; toast('Battery under 30%. Check the green ring: that is how far you can still get home.'); }
    else if (rv.b < 15 && warned < 2) { warned = 2; toast('Battery critical. Head for the bay.'); }
    else if (rv.b > 45) warned = 0;
    const sg = SIGHTS.find(q => Math.hypot(q.x - rv.x, q.y - rv.y) < 230 && !sightsSeen().has(q.i));
    if (sg) { markSight(sg.i); toast(`${sg.name} · ${sg.line}`); sfx('notes'); setTimeout(() => offer(sightKey(sg.i)), 1200); drawLeads(); }
    since += dt; if (since > .25) { since = 0; parkRover({ x: rv.x, y: rv.y, h: rv.h, b: rv.b }); if (survey(rv.x, rv.y, 420)) { paintFog(); drawPins(); drawCaches(); drawHints(); } tally(); hud(); const p = hereNow(); if (!p) seenHere = null; else if (seenHere !== p.id) { seenHere = p.id; openPlace = p.id; refresh(); } }
    raf = requestAnimationFrame(loop);
  }
  function hud() {
    if (scanned.length) drawScan();
    const sp = Math.min(100, Math.abs(rv.v) / 340 * 100), lvl = Math.ceil(rv.b / 10), lim = Math.ceil(cap / 10);
    arcOn.setAttribute('stroke-dasharray', `${sp * .98} 100`); needle.setAttribute('transform', `rotate(${-90 + sp * 1.8} 60 60)`); speed.textContent = Math.round(Math.abs(rv.v) / 5);
    segs.forEach((n, i) => { n.className = i < lvl ? (rv.b < 25 ? 'low' : 'on') : i >= lim ? 'lock' : ''; });
    bat.title = `Charge limit ${cap}%. Review and merge more code to raise it.`; limit.textContent = cap < 100 ? `limit ${cap}%` : 'full';
    const t = places.find(p => p.id === target) || (goTo && { x: goTo.x, y: goTo.y, name: goTo.home ? 'the station' : goTo.signal ? 'the signal' : 'that spot', soft: true });
    if (t) { const d = Math.hypot(t.x - rv.x, t.y - rv.y); dest.textContent = t.soft ? `Heading for ${t.name}` : state.found.has(t.id) ? t.name : 'Destination set'; where.textContent = `${km(d)} km ${compass(rv.x, rv.y, t.x, t.y)}`; arrow.style.transform = `rotate(${bearing(rv.x, rv.y, t.x, t.y)}rad)`; arrow.classList.remove('idle'); }
    else { dest.textContent = 'Parked'; where.textContent = 'Pick a lead, tap a pin, or click the map and the rover drives itself'; arrow.classList.add('idle'); }
  }

  // ---------------------------------------------------------------- leads, the card, the HUD
  const roverBtn = button('Get in rover', () => startDrive(), 'primary');
  roverBtn.prepend(icon('car', 16));
  const refreshBtn = () => { roverBtn.hidden = driving; };
  const roverCard = () => { const far = Math.hypot(rv.x - HOME.x, rv.y - HOME.y) > 260; showCard(text('div', 'eyebrow', 'Rover ARES-1'), el('h3', { textContent: far ? 'Parked in the field' : 'In the bay' }), text('p', '', `${far ? `${km(Math.hypot(rv.x - HOME.x, rv.y - HOME.y))} km ${compass(HOME.x, HOME.y, rv.x, rv.y)} of the station. ` : ''}Battery ${Math.round(rv.b)}%, limit ${cap}%. Ship more code to raise the limit.`), el('div', { className: 'actions' }, button('Get in rover', () => startDrive(), 'primary'), button('Close', closeCard, 'ghost'))); };
  const leads = el('div', { className: 'w-leads', hidden: true });
  const drawLeads = () => {
    const open = places.filter(p => p.at <= state.shift || state.found.has(p.id)), seen = surveyed();
    leads.replaceChildren(el('div', { className: 'ld-head' }, el('div', {}, text('strong', '', 'Leads'), text('small', '', 'What the crew have heard')), el('button', { type: 'button', className: 'x', 'aria-label': 'Close', onclick: () => { leads.hidden = true; } }, icon('close', 16))),
      ...open.map(p => { const d = Math.hypot(p.x - rv.x, p.y - rv.y), done = state.found.has(p.id), spotted = seen.has(cellOf(p.x, p.y));
        return el('button', { type: 'button', className: `lead${target === p.id ? ' on' : ''}${done ? ' done' : ''}`, onclick: () => { target = p.id; goTo = null; leads.hidden = true; if (!driving) startDrive(); drawRover(); drawLeads(); hud(); sfx('beep'); toast(`Destination set · ${km(d)} km ${compass(rv.x, rv.y, p.x, p.y)}`); } },
          el('span', { className: 'ic' }, icon(done ? p.icon : spotted ? 'help' : 'pin', 20)), el('span', { className: 'tx' }, text('b', '', done ? p.name : spotted ? 'Something out there' : 'A lead'), text('small', '', done ? 'Visited' : p.lead)), text('span', 'where', `${km(d)} km\n${compass(rv.x, rv.y, p.x, p.y)}`)); }),
      // Notes you passed without answering wait here.
      ...(() => {
        const waiting = [...SIGHTS.filter(q => sightsSeen().has(q.i)).map(q => [sightKey(q.i), q.name]), ...places.filter(p => state.found.has(p.id)).map(p => [placeKey(p.id), p.name])].filter(([k]) => PROBES[k] && !probeState(k).right);
        return waiting.length ? [el('div', { className: 'ld-head ld-log' }, el('div', {}, text('strong', '', 'Field notes'), text('small', '', `${waiting.length} unread · ${solvedCount()} read`))),
          ...waiting.map(([k, name]) => el('button', { type: 'button', className: 'lead', onclick: () => { later.delete(k); leads.hidden = true; showRadio(k); } },
            el('span', { className: 'ic' }, icon('help', 20)), el('span', { className: 'tx' }, text('b', '', name), text('small', '', PROBES[k].tag))))] : [];
      })(),
      // Once the log control is fixed, the rover keeps a list of what you drove past.
      ...(state.found.has(828) ? [el('div', { className: 'ld-head ld-log' }, el('div', {}, text('strong', '', 'Rover log'), text('small', '', `${sightsSeen().size} of ${SIGHTS.length} things seen on the way`))),
        ...SIGHTS.filter(q => sightsSeen().has(q.i)).map(q => el('div', { className: 'lead logged' }, el('span', { className: 'ic' }, icon('flag', 18)), el('span', { className: 'tx' }, text('b', '', q.name), text('small', '', q.line)))) ] : []));
  };
  // A building or a person on the map: what they need, and a way in. A quiet building is simply a door.
  const closeCard = () => { roomOpen = null; openPlace = null; card.hidden = true; stage.classList.remove('has-card'); requestAnimationFrame(reanchor); };
  const showCard = (...body) => { roomOpen = true; openPlace = null; hideRadio(); card.hidden = false; card.replaceChildren(el('div', { className: 'body' }, ...body)); stage.classList.add('has-card'); requestAnimationFrame(reanchor); };
  const chooseRoom = key => {
    const rs = rooms[key], b = BUILDINGS[key], out = visitorsNow(state).filter(v => v.area === key), locked = lockedBy(state.found, key);
    if (!rs.items.some(i => i.kind !== 'ok') && !out.length && !locked) { location.hash = roomHref(key); return; }
    showCard(text('div', 'eyebrow', STATE[rs.state][1]), el('h3', { textContent: b.name }),
      ...out.map(v => text('p', '', `${PEOPLE[v.who][0]} is out here.`)),
      locked && text('p', '', 'The door is locked. Fix the code on its panel.'),
      ...rs.items.filter(i => i.kind !== 'ok').map(i => el('p', {}, el('strong', { textContent: i.ticket.title }), ' ', i.kind === 'ask' ? el('a', { href: '#/', textContent: `${PEOPLE[i.ticket.from][0]} is asking →` }) : el('a', { href: ticketHref(i.ticket, i.incident), textContent: i.incident ? 'Fix it →' : 'Open ticket →' }))),
      el('div', { className: 'actions' }, button('Go inside', () => { location.hash = roomHref(key); }, 'primary'), button('Close', closeCard, 'ghost')));
  };
  const peopleCard = a => {
    const name = NAMES[a.who] ?? 'Someone', e = a.errand;
    showCard(text('div', 'eyebrow', a.kind === 'errand' ? 'Wants a hand' : a.kind === 'visitor' ? 'Out and about' : 'Crew'), el('h3', { textContent: name }),
      text('p', '', e?.ask ?? (a.kind === 'visitor' ? `${name} is out here, away from the feed. They look like they want a word.` : a.doing ?? '')),
      el('div', { className: 'actions' }, button(a.bubble ? 'Go and see' : 'Go inside', () => { location.hash = roomHref(a.area); }, 'primary'), button('Close', closeCard, 'ghost')));
  };
  const refresh = () => {
    drawPins(); drawHints(); drawRover(); drawLeads();
    const p = places.find(q => q.id === openPlace);
    card.hidden = !p && !roomOpen; stage.classList.toggle('has-card', !!p || !!roomOpen); requestAnimationFrame(reanchor);
    if (!p) return;
    roomOpen = null;
    const known = state.found.has(p.id), close = driving && Math.hypot(p.x - rv.x, p.y - rv.y) < 190, z = .34;
    if (known && close) offer(placeKey(p.id));
    const go = () => { parkRover({ x: rv.x, y: rv.y, h: rv.h, b: rv.b }); sfx('arrive'); if (p.visit) { stopDrive(true); location.hash = `#/station/site/${p.id}`; } else { store.recordStory(p.id, '1', true); } };
    card.replaceChildren(
      el('div', { className: 'w-crop', style: `background-image:url(img/world.jpg);background-size:${W * z}px ${H * z}px;background-position:${-(p.x * z - 150)}px ${-(p.y * z - 95 + 30)}px` }, known && el('span', { className: 'badge' }, icon(p.icon, 22))),
      el('div', { className: 'body' }, text('div', 'eyebrow', known ? (p.visit ? 'Place you can enter' : 'Landmark') : 'Unidentified signal'), el('h3', { textContent: known ? p.name : 'Something is out there' }),
        text('p', '', known ? p.text : driving ? 'A shape in the dust, too regular to be a rock. You will have to go and look.' : 'The station sensors only catch a trace out here, nothing you can make out. Get in the rover and find it.'),
        el('div', { className: 'actions' },
          close && !known && button(p.visit ? 'Get out and go in' : 'Get out and look', go, 'primary'),
          known && p.visit && driving && button(close ? 'Go back inside' : 'Go inside', go, 'primary'),
          !close && button(driving ? 'Set destination' : 'Get in rover and go', () => { target = p.id; openPlace = null; sfx('beep'); if (!driving) startDrive(); refresh(); toast(`Destination set · ${km(Math.hypot(p.x - rv.x, p.y - rv.y))} km ${compass(rv.x, rv.y, p.x, p.y)}`); }, 'primary'),
          button('Close', () => { openPlace = null; refresh(); }, 'ghost'))));
  };
  const chipsFor = () => Object.entries(LAYERS).map(([key, L]) => el('button', { type: 'button', className: `w-chip${layersOn().includes(key) ? ' on' : ''}`, style: `--c:${L.colour}`, 'aria-pressed': String(layersOn().includes(key)),
    onclick: ev => { const on = new Set(layersOn()); on.has(key) ? on.delete(key) : on.add(key); setLayers([...on]); ev.currentTarget.classList.toggle('on'); ev.currentTarget.setAttribute('aria-pressed', String(on.has(key))); drawPipes(); sfx('beep'); } }, el('i'), L.name));
  const found = places.filter(p => state.found.has(p.id)).length;
  const back = el('a', { className: 'back', href: '#/station/rover-bay', title: 'Back in through the rover bay' }, icon('home', 16), 'Back inside');
  const ttl = text('strong', '', 'Map'), sub = text('small', '', 'Station & Mars');
  const hud0 = el('div', { className: 'w-hud' }, back, el('div', { className: 'title' }, ttl, sub), el('div', { className: 'stats' }, el('span', {}, text('b', '', `${found}/${places.length}`), 'places'), el('span', {}, meter), el('span', { title: 'Supply caches collected' }, cacheMeter, 'caches'), el('a', { href: '#/secrets', title: 'Hidden things found in the station rooms' }, text('b', '', `${areasIn(act).flatMap(([, a]) => Object.values(a.spots)).filter(x => state.found.has(x.id)).length}/${areasIn(act).flatMap(([, a]) => Object.values(a.spots)).length}`), 'found')),
    el('div', { className: 'seg' }, ...chipsFor()), el('div', { className: 'acts' }, button('Leads', () => { leads.hidden = !leads.hidden; drawLeads(); }, 'ghost'), roverBtn, el('button', { type: 'button', className: 'w-sound', title: 'Sound', 'aria-label': soundOn() ? 'Sound on' : 'Sound off', onclick: e => { setSound(!soundOn()); e.currentTarget.classList.toggle('off', !soundOn()); e.currentTarget.setAttribute('aria-label', soundOn() ? 'Sound on' : 'Sound off'); sfx('beep'); } }, icon('signal', 16))), note);
  hud0.querySelector('.w-sound').classList.toggle('off', !soundOn());
  hud0.querySelector('.acts button.ghost').prepend(icon('list', 16));
  const zoom = el('div', { className: 'w-zoom' },
    el('button', { type: 'button', 'aria-label': 'Zoom in', title: 'Zoom in', onclick: () => zoomTo(view.k * 1.25) }, icon('plus', 18)),
    el('button', { type: 'button', 'aria-label': 'Zoom out', title: 'Zoom out', onclick: () => zoomTo(view.k / 1.25) }, icon('minus', 18)),
    el('button', { type: 'button', 'aria-label': 'Centre the view', title: 'Centre the view', onclick: () => { driving ? focus(rv.x, rv.y) : focus(STATION.x + 500, STATION.y + 330); } }, icon('car', 18)));
  stage.addEventListener('wheel', e => { if (e.target.closest('.w-card, .w-leads, .w-radio, .w-scanres')) return; e.preventDefault(); const r = stage.getBoundingClientRect(); zoomTo(view.k * (e.deltaY < 0 ? 1.12 : 1 / 1.12), driving ? undefined : e.clientX - r.left, driving ? undefined : e.clientY - r.top); }, { passive: false });

  function init() {
    const [vw, vh] = size();
    if (!view) { view = { k: ZOOM, x: 0, y: 0 }; driving ? focus(rv.x, rv.y) : focus(STATION.x + 500, STATION.y + 330); }
    clamp(); apply(); tally(); lastA = [anchorX(), anchorY()];
  }
  stats(); drawPipes(); paintFog(); drawCaches(); drawCrew(); drawEvent(); refresh(); refreshBtn(); hud();
  stage.append(hud0, zoom, leads, scanBox, drive, card, radioBox, toastBox);
  requestAnimationFrame(() => { init(); mode(); if (driving) { last = performance.now(); raf = requestAnimationFrame(loop); drive.hidden = false; } });
  const id = setInterval(() => { if (!stage.isConnected) return clearInterval(id); drawEvent(); drawCrew(); }, 4000);
  return el('div', { className: 'world-page' }, stage);
}
