// Explorable Mars: the whole planet-side map. Drag to pan. The station sits in the middle; the rest is fog until the
// rover has driven through it. To visit a place you pick it from the leads, get in the rover and drive there.
import { el, text, button } from '../ui.js';
import { storyState } from '../story.js';
import { BUILDINGS, svg } from './station.js';
import { areasIn } from '../explore-data.js';
import { lockedBy } from '../controls.js';
import { moodNow, actorsNow } from '../living.js';
import { roomHref } from './explore.js';
import { icon, iconG } from '../icons.js';
import { sfx, setSound, soundOn } from '../sfx.js';
import { W, H, CELL, STATION, HOME, placesIn, LAYERS, eventNow, surveyed, survey, cellOf, layersOn, setLayers, clearedShare, seedFog, roverAt, parkRover, bearing, compass, km, SIGHTS, sightsSeen, markSight } from '../world.js';

const ZOOM = .6;           // one fixed zoom: close enough to see the rover, wide enough to see where you are going
let view = null;          // { x, y, k }: kept across redraws
let openPlace = null, target = null, driving = false;
const keys = new Set();

export function world({ evals, store }) {
  const state = storyState(evals, store.storyAttempts());
  const act = state.act.id, mood = moodNow(state);
  seedFog();
  const there = Object.entries(BUILDINGS).filter(([key]) => areasIn(act).some(([k]) => k === key));
  const at = key => [STATION.x + BUILDINGS[key].x, STATION.y + BUILDINGS[key].y - BUILDINGS[key].top * .4];
  const places = placesIn(act);
  const rv = { ...roverAt() }; rv.b ??= 100; rv.v = 0;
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
    bld.append(svg('polygon', { points: b.hit, class: `w-hit${locked ? ' locked' : ''}`, tabindex: 0, role: 'link', 'aria-label': `${b.name}${locked ? ' (locked)' : ''}`, onclick: e => { e.stopPropagation(); location.hash = roomHref(key); } }));
    bld.append(svg('text', { x: b.x, y: b.y + 20, class: 'w-name', 'text-anchor': 'middle' }, b.name));
  }
  const crew = svg('g', { id: 'w-crew' });
  const drawCrew = () => { crew.replaceChildren(); for (const a of actorsNow(state).filter(a => a.who && BUILDINGS[a.area])) { const [x, y] = at(a.area); crew.append(svg('image', { href: `img/crew/${a.who}-idle.png`, x: x - 6, y: y - 40, width: 60, height: 72, class: 'w-crew' })); } };
  const base = svg('svg', { class: 'w-svg', viewBox: `0 0 ${W} ${H}`, width: W, height: H }, defs, svg('image', { href: 'img/world.jpg', width: W, height: H, preserveAspectRatio: 'none' }), bld, pipes, crew);

  // The fog is a small canvas stretched over the world: one soft hole per surveyed cell.
  const fogC = el('canvas', { className: 'w-fog', width: W / 10, height: H / 10 });
  const fx = fogC.getContext('2d'); fx.fillStyle = 'rgba(26,13,18,.94)'; fx.fillRect(0, 0, fogC.width, fogC.height);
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
  const over = svg('svg', { class: 'w-svg w-over', viewBox: `0 0 ${W} ${H}`, width: W, height: H }, odefs, nav, event, trail, pins, roverG);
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
  const sprite = () => `img/rover/r${(((Math.round(-rv.h / (Math.PI / 4)) % 8) + 8) % 8)}.png`;
  const puff = () => { const c = svg('circle', { cx: rv.x - Math.cos(rv.h) * 46 + (Math.random() - .5) * 18, cy: rv.y + 8 - Math.sin(rv.h) * 24 + (Math.random() - .5) * 10, r: 10 + Math.random() * 10, class: 'w-puff' }); trail.append(c); setTimeout(() => c.remove(), 1500); };
  const drawRover = () => {
    roverG.replaceChildren();
    roverG.append(svg('ellipse', { cx: rv.x, cy: rv.y + 6, rx: 52, ry: 16, fill: '#0006' }), svg('image', { href: sprite(), x: rv.x - 80, y: rv.y - 112, width: 160, height: 160, class: `w-rover${driving ? ' on' : ''}` }));
    nav.replaceChildren();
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
      const g = svg('g', { class: 'w-ping', style: `transform: translate(${e.x}px, ${e.y}px) scale(calc(1 / var(--k, 1)))`, tabindex: 0, role: 'button', 'aria-label': 'A signal from the fog', onclick: ev => { ev.stopPropagation(); target = null; goTo = { x: e.x, y: e.y, signal: true }; sfx('beep'); toast('Signal logged. Heading for it.'); if (!driving) startDrive(); } },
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
  const meter = text('b', '', '');

  // ---------------------------------------------------------------- view
  const apply = () => { pan.style.setProperty('--k', view.k); pan.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.k})`; };
  const size = () => { const r = stage.getBoundingClientRect(); return [r.width || 1000, r.height || 560]; };
  const clamp = () => { const [vw, vh] = size(); view.x = Math.min(0, Math.max(vw - W * view.k, view.x)); view.y = Math.min(0, Math.max(vh - H * view.k, view.y)); };
  const centre = () => { const [vw, vh] = size(); return [(vw / 2 - view.x) / view.k, (vh / 2 - view.y) / view.k]; };
  const focus = (x, y) => { const [vw, vh] = size(); view.x = vw / 2 - x * view.k; view.y = vh / 2 - y * view.k; clamp(); apply(); };
  const tally = () => { meter.textContent = `${Math.round(clearedShare() * 100)}% `; };
  const sweep = () => { const [cx, cy] = centre(); if (survey(cx, cy, 380)) { paintFog(); drawPins(); } tally(); };
  const zoomTo = (k, px, py) => { const [vw, vh] = size(); px ??= vw / 2; py ??= vh / 2; const nk = Math.min(1.6, Math.max(Math.max(vw / W, vh / H, .16), k)); view.x = px - (px - view.x) * nk / view.k; view.y = py - (py - view.y) * nk / view.k; view.k = nk; clamp(); apply(); if (!driving) sweep(); };
  let drag = null, goTo = null;
  stage.addEventListener('pointerdown', e => { if (e.target.closest('.w-hud, .w-card, .w-drive, .w-leads')) return; drag = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y, moved: false }; });
  window.addEventListener('pointermove', function mv(e) { if (!stage.isConnected) return window.removeEventListener('pointermove', mv); if (!drag || driving) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 4) { drag.moved = true; stage.classList.add('drag'); } view.x = drag.vx + dx; view.y = drag.vy + dy; clamp(); apply(); });
  window.addEventListener('pointerup', function up(e) { if (!stage.isConnected) return window.removeEventListener('pointerup', up);
    if (drag && !drag.moved && driving && e.target.closest?.('.w-stage') && !e.target.closest('.w-hud, .w-card, .w-drive, .w-leads, .w-pin, .w-ping')) {
      const r = stage.getBoundingClientRect(); goTo = { x: (e.clientX - r.left - view.x) / view.k, y: (e.clientY - r.top - view.y) / view.k };
    }
    if (drag?.moved && !driving) sweep(); drag = null; stage.classList.remove('drag'); });
  const KEYS = { ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down', ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right' };
  window.addEventListener('keydown', function kd(e) { if (!stage.isConnected) return window.removeEventListener('keydown', kd); if (!driving || !KEYS[e.key] || e.target.matches?.('input,textarea')) return; keys.add(KEYS[e.key]); goTo = null; e.preventDefault(); });
  window.addEventListener('keyup', function ku(e) { if (!stage.isConnected) return window.removeEventListener('keyup', ku); keys.delete(KEYS[e.key]); });

  // ---------------------------------------------------------------- the rover
  const drive = el('div', { className: 'w-drive', hidden: true });
  const needle = svg('line', { x1: 60, y1: 60, x2: 60, y2: 20, class: 'needle' }), arc = svg('path', { d: 'M12 60 A48 48 0 0 1 108 60', class: 'arc' }), arcOn = svg('path', { d: 'M12 60 A48 48 0 0 1 108 60', class: 'arc on', pathLength: 100, 'stroke-dasharray': '0 100' });
  const gauge = svg('svg', { viewBox: '0 0 120 70', class: 'gauge' }, arc, arcOn, needle, svg('circle', { cx: 60, cy: 60, r: 5, class: 'hub' }));
  const speed = text('b', '', '0'), dest = text('span', 'dest', ''), where = text('small', 'where', ''), arrow = el('span', { className: 'arrow' }), segs = Array.from({ length: 10 }, () => el('i'));
  arrow.append(icon('arrow', 30));
  const pad = d => el('button', { type: 'button', className: `pad ${d}`, 'aria-label': d, onpointerdown: e => { e.preventDefault(); goTo = null; keys.add(d); }, onpointerup: () => keys.delete(d), onpointerleave: () => keys.delete(d) }, { up: '▲', down: '▼', left: '◀', right: '▶' }[d]);
  drive.append(
    el('div', { className: 'dr-speed' }, gauge, el('div', { className: 'num' }, speed, text('small', '', 'km/h'))),
    el('div', { className: 'dr-bat', title: 'Battery' }, icon('battery', 16), el('span', { className: 'segs' }, ...segs)),
    el('div', { className: 'dr-nav' }, arrow, el('div', {}, dest, where)),
    el('div', { className: 'pads' }, pad('left'), el('div', {}, pad('up'), pad('down')), pad('right')),
    el('div', { className: 'dr-btns' }, button('Drive me home', () => { goTo = { x: HOME.x, y: HOME.y, home: true }; target = null; sfx('beep'); }, 'ghost'), button('Get out', () => stopDrive(), 'primary')));
  let raf = 0, last = 0, since = 0, tow = false;
  function startDrive() {
    driving = true; drive.hidden = false; stage.classList.add('driving'); card.hidden = true; refreshBtn();
    last = performance.now(); raf = requestAnimationFrame(loop);
  }
  function stopDrive() { driving = false; drive.hidden = true; stage.classList.remove('driving'); keys.clear(); cancelAnimationFrame(raf); parkRover({ x: rv.x, y: rv.y, h: rv.h, b: rv.b }); goTo = null; refreshBtn(); refresh(); }
  function loop(now) {
    if (!stage.isConnected) { if (driving) { parkRover({ x: rv.x, y: rv.y, h: rv.h, b: rv.b }); driving = false; keys.clear(); } return; }
    if (!driving) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const e = eventNow(); let throttle = (keys.has('up') ? 1 : 0) - (keys.has('down') ? .6 : 0), steer = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0);
    const t = places.find(p => p.id === target);
    if (goTo && !steer && !throttle) {                          // autopilot: turn toward it, ease off as it gets close
      const d = Math.hypot(goTo.x - rv.x, goTo.y - rv.y); let da = bearing(rv.x, rv.y, goTo.x, goTo.y) - rv.h; da = Math.atan2(Math.sin(da), Math.cos(da));
      steer = Math.max(-1, Math.min(1, da * 2.2)); throttle = Math.abs(da) > 1.2 ? .2 : Math.min(1, d / 260);
      if (d < 36) { goTo = goTo.home ? (toast('Back at the bay. Recharging.'), null) : null; }
    }
    if (rv.b <= 0) { throttle = 0; if (!tow) { tow = true; toast('Out of power. Okafor tows you home.'); setTimeout(() => { rv.x = HOME.x; rv.y = HOME.y; rv.b = 35; rv.v = 0; tow = false; goTo = null; }, 2200); } }
    const max = 340; rv.v += (throttle * (throttle > 0 ? 380 : 260) - (throttle ? 0 : rv.v * 2.4)) * dt; rv.v = Math.max(-120, Math.min(max, rv.v));
    rv.h += steer * (.8 + 1.5 * Math.min(1, Math.abs(rv.v) / 200)) * dt * (rv.v < 0 ? -1 : 1) * (Math.abs(rv.v) > 8 || steer ? 1 : 0);
    let dx = Math.cos(rv.h) * rv.v * dt, dy = Math.sin(rv.h) * rv.v * dt;
    if (e.kind === 'devil') {                                    // a dust devil shoves you around
      const f = e.into / 60, gx = e.from[0] + (e.to[0] - e.from[0]) * f, gy = e.from[1] + (e.to[1] - e.from[1]) * f, d = Math.hypot(gx - rv.x, gy - rv.y);
      if (d < 260) { dx += (rv.x - gx) / d * 70 * dt + Math.sin(now / 90) * 40 * dt; dy += (rv.y - gy) / d * 70 * dt; rv.b -= 3 * dt; if (!loop.warned || now - loop.warned > 8000) { loop.warned = now; toast('Dust devil! Steer clear.'); } }
    }
    rv.x = Math.max(80, Math.min(W - 80, rv.x + dx)); rv.y = Math.max(120, Math.min(H - 60, rv.y + dy));
    if (Math.abs(rv.v) > 40 && now - (loop.puff || 0) > 110) { loop.puff = now; puff(); }
    rv.b = Math.max(0, Math.min(100, rv.b - Math.hypot(dx, dy) * .0165 + (Math.hypot(rv.x - HOME.x, rv.y - HOME.y) < 260 ? 12 * dt : 0)));
    focus(rv.x, rv.y); drawRover();
    const sg = SIGHTS.find(q => Math.hypot(q.x - rv.x, q.y - rv.y) < 230 && !sightsSeen().has(q.i));
    if (sg) { markSight(sg.i); toast(`${sg.name} · ${sg.line}`); sfx('notes'); }
    since += dt; if (since > .25) { since = 0; parkRover({ x: rv.x, y: rv.y, h: rv.h, b: rv.b }); if (survey(rv.x, rv.y, 420)) { paintFog(); drawPins(); } tally(); hud(); const p = hereNow(); if (p && openPlace !== p.id) { openPlace = p.id; refresh(); } }
    raf = requestAnimationFrame(loop);
  }
  function hud() {
    const sp = Math.min(100, Math.abs(rv.v) / 340 * 100), lvl = Math.ceil(rv.b / 10);
    arcOn.setAttribute('stroke-dasharray', `${sp * .98} 100`); needle.setAttribute('transform', `rotate(${-90 + sp * 1.8} 60 60)`); speed.textContent = Math.round(Math.abs(rv.v) / 5);
    segs.forEach((n, i) => { n.className = i < lvl ? (rv.b < 25 ? 'low' : 'on') : ''; });
    const t = places.find(p => p.id === target) || (goTo && { x: goTo.x, y: goTo.y, name: goTo.home ? 'the station' : 'the signal', soft: true });
    if (t) { const d = Math.hypot(t.x - rv.x, t.y - rv.y); dest.textContent = t.soft ? `Heading for ${t.name}` : state.found.has(t.id) ? t.name : 'Destination set'; where.textContent = `${km(d)} km ${compass(rv.x, rv.y, t.x, t.y)}`; arrow.style.transform = `rotate(${bearing(rv.x, rv.y, t.x, t.y)}rad)`; arrow.classList.remove('idle'); }
    else { dest.textContent = 'No destination'; where.textContent = 'Open Leads, or click the map to drive there'; arrow.classList.add('idle'); }
  }

  // ---------------------------------------------------------------- leads, the card, the HUD
  const roverBtn = button('Take the rover', () => { startDrive(); sfx('engine'); }, 'primary');
  roverBtn.prepend(icon('car', 16));
  const refreshBtn = () => { roverBtn.hidden = driving; };
  const leads = el('div', { className: 'w-leads', hidden: true });
  const drawLeads = () => {
    const open = places.filter(p => p.at <= state.shift || state.found.has(p.id)), seen = surveyed();
    leads.replaceChildren(el('div', { className: 'ld-head' }, el('div', {}, text('strong', '', 'Leads'), text('small', '', 'What the crew have heard')), el('button', { type: 'button', className: 'x', 'aria-label': 'Close', onclick: () => { leads.hidden = true; } }, icon('close', 16))),
      ...open.map(p => { const d = Math.hypot(p.x - rv.x, p.y - rv.y), done = state.found.has(p.id), spotted = seen.has(cellOf(p.x, p.y));
        return el('button', { type: 'button', className: `lead${target === p.id ? ' on' : ''}${done ? ' done' : ''}`, onclick: () => { target = p.id; goTo = null; drawRover(); drawLeads(); hud(); sfx('beep'); toast(`Destination set · ${km(d)} km ${compass(rv.x, rv.y, p.x, p.y)}`); } },
          el('span', { className: 'ic' }, icon(done ? p.icon : spotted ? 'help' : 'pin', 20)), el('span', { className: 'tx' }, text('b', '', done ? p.name : spotted ? 'Something out there' : 'A lead'), text('small', '', done ? 'Visited' : p.lead)), text('span', 'where', `${km(d)} km\n${compass(rv.x, rv.y, p.x, p.y)}`)); }),
      // Once the log control is fixed, the rover keeps a list of what you drove past.
      ...(state.found.has(828) ? [el('div', { className: 'ld-head ld-log' }, el('div', {}, text('strong', '', 'Rover log'), text('small', '', `${sightsSeen().size} of ${SIGHTS.length} things seen on the way`))),
        ...SIGHTS.filter(q => sightsSeen().has(q.i)).map(q => el('div', { className: 'lead logged' }, el('span', { className: 'ic' }, icon('flag', 18)), el('span', { className: 'tx' }, text('b', '', q.name), text('small', '', q.line)))) ] : []));
  };
  const refresh = () => {
    drawPins(); drawRover(); drawLeads();
    const p = places.find(q => q.id === openPlace);
    card.hidden = !p;
    if (!p) return;
    const known = state.found.has(p.id), close = Math.hypot(p.x - rv.x, p.y - rv.y) < 190, z = .34;
    const go = () => { parkRover({ x: rv.x, y: rv.y, h: rv.h, b: rv.b }); sfx('arrive'); if (p.visit) { stopDrive(); location.hash = `#/station/site/${p.id}`; } else { store.recordStory(p.id, '1', true); } };
    card.replaceChildren(
      el('div', { className: 'w-crop', style: `background-image:url(img/world.jpg);background-size:${W * z}px ${H * z}px;background-position:${-(p.x * z - 150)}px ${-(p.y * z - 95 + 30)}px` }, known && el('span', { className: 'badge' }, icon(p.icon, 22))),
      el('div', { className: 'body' }, text('div', 'eyebrow', known ? (p.visit ? 'Place you can enter' : 'Landmark') : 'Unidentified'), el('h3', { textContent: known ? p.name : 'Something is out there' }),
        text('p', '', known ? p.text : 'A shape in the dust, too regular to be a rock. You will have to go and look.'),
        el('div', { className: 'actions' },
          close && !known && button(p.visit ? 'Get out and go in' : 'Get out and look', go, 'primary'),
          close && known && p.visit && button('Go back inside', go, 'primary'),
          !close && button('Set destination', () => { target = p.id; openPlace = null; refresh(); sfx('beep'); toast(`Destination set · ${km(Math.hypot(p.x - rv.x, p.y - rv.y))} km ${compass(rv.x, rv.y, p.x, p.y)}`); if (!driving) startDrive(); }, 'primary'),
          button('Close', () => { openPlace = null; refresh(); }, 'ghost'))));
  };
  const chipsFor = () => Object.entries(LAYERS).map(([key, L]) => el('button', { type: 'button', className: `w-chip${layersOn().includes(key) ? ' on' : ''}`, style: `--c:${L.colour}`, 'aria-pressed': String(layersOn().includes(key)),
    onclick: ev => { const on = new Set(layersOn()); on.has(key) ? on.delete(key) : on.add(key); setLayers([...on]); ev.currentTarget.classList.toggle('on'); ev.currentTarget.setAttribute('aria-pressed', String(on.has(key))); drawPipes(); sfx('beep'); } }, el('i'), L.name));
  const found = places.filter(p => state.found.has(p.id)).length;
  const back = el('a', { className: 'back', href: '#/station', title: 'Station map' }, icon('home', 16), 'Station');
  const hud0 = el('div', { className: 'w-hud' }, back, el('div', { className: 'title' }, text('strong', '', 'Mars'), text('small', '', 'Survey')), el('div', { className: 'stats' }, el('span', {}, text('b', '', `${found}/${places.length}`), 'places'), el('span', {}, meter)),
    el('div', { className: 'seg' }, ...chipsFor()), el('div', { className: 'acts' }, button('Leads', () => { leads.hidden = !leads.hidden; drawLeads(); }, 'ghost'), roverBtn, el('button', { type: 'button', className: 'w-sound', title: 'Sound', 'aria-label': soundOn() ? 'Sound on' : 'Sound off', onclick: e => { setSound(!soundOn()); e.currentTarget.classList.toggle('off', !soundOn()); e.currentTarget.setAttribute('aria-label', soundOn() ? 'Sound on' : 'Sound off'); sfx('beep'); } }, icon('signal', 16))), note);
  hud0.querySelector('.w-sound').classList.toggle('off', !soundOn());
  hud0.querySelector('.acts button.ghost').prepend(icon('list', 16));
  const zoom = el('div', { className: 'w-zoom' }, el('button', { type: 'button', 'aria-label': 'Centre on the rover', onclick: () => { focus(rv.x, rv.y); } }, icon('car', 18)));

  function init() {
    const [vw, vh] = size();
    if (!view) { view = { k: ZOOM, x: 0, y: 0 }; focus(rv.x, rv.y); }
    clamp(); apply(); tally();
  }
  drawPipes(); paintFog(); drawCrew(); drawEvent(); refresh(); refreshBtn(); hud();
  stage.append(hud0, zoom, leads, drive, card, toastBox);
  requestAnimationFrame(() => { init(); if (driving) { last = performance.now(); raf = requestAnimationFrame(loop); drive.hidden = false; stage.classList.add('driving'); } });
  const id = setInterval(() => { if (!stage.isConnected) return clearInterval(id); drawEvent(); drawCrew(); }, 4000);
  return el('div', { className: 'world-page' }, stage);
}
