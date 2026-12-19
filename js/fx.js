// A small particle engine for the rooms: soft additive light, steam that curls, sparks that fall, ripples. One canvas per picture,
// drawn only while something is alive. Coordinates in and out are percent of the picture; sizes are fractions of its height.
const TAU = Math.PI * 2;
const cache = new Map();
function soft(color) {                       // a glowing disc, drawn once and reused
  if (cache.has(color)) return cache.get(color);
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, color); r.addColorStop(.35, color.replace(/[\d.]+\)$/, '.45)')); r.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'));
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); cache.set(color, c); return c;
}
const rgba = (r, g, b, a = 1) => `rgba(${r},${g},${b},${a})`;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];

export function stage(canvas) {
  const g = canvas.getContext('2d'); let list = [], raf = 0, last = 0, W = 0, H = 0;
  const fit = () => { const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = Math.max(2, r.width); H = Math.max(2, r.height); canvas.width = W * d; canvas.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); };
  fit(); if (window.ResizeObserver) new ResizeObserver(fit).observe(canvas);
  const add = p => { list.push({ age: 0, life: 1, vx: 0, vy: 0, ax: 0, ay: 0, drag: 0, s0: .03, s1: .03, a0: 1, a1: 0, color: rgba(255, 255, 255, 1), blend: 'lighter', shape: 'soft', rot: 0, vr: 0, wob: 0, ...p }); if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const X = p => p / 100 * W, Y = p => p / 100 * H;
  function tick(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    g.clearRect(0, 0, W, H);
    for (const p of list) {
      p.age += dt; const t = p.age / p.life; if (t >= 1) { p.dead = true; p.done?.(p); continue; }
      p.vx += p.ax * dt; p.vy += p.ay * dt; const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k;
      p.x += p.vx * dt * 100 * H / W + (p.wob ? Math.sin(p.age * 5 + p.seed) * p.wob * dt * 100 / W * H : 0); p.y += p.vy * dt * 100; p.rot += p.vr * dt;
      const a = (p.a0 + (p.a1 - p.a0) * t) * (p.fade === 'bell' ? Math.sin(Math.PI * Math.min(1, t * 1.15)) : t < .12 ? t / .12 : 1) * (p.fade === 'bell' ? 1 : 1);
      const s = (p.s0 + (p.s1 - p.s0) * t) * H, x = X(p.x), y = Y(p.y);
      g.globalAlpha = Math.max(0, Math.min(1, a)); g.globalCompositeOperation = p.blend;
      if (p.shape === 'soft') g.drawImage(soft(p.color), x - s, y - s * (p.squash || 1), s * 2, s * 2 * (p.squash || 1));
      else if (p.shape === 'streak') { const sp = Math.hypot(p.vx * H / W, p.vy) || 1, l = s * 2.2, nx = p.vx * H / W / sp, ny = p.vy / sp; g.strokeStyle = p.color; g.lineWidth = Math.max(1, s * .22); g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x - nx * l, y - ny * l); g.stroke(); g.shadowBlur = 0; g.drawImage(soft(p.glow || p.color), x - s * .8, y - s * .8, s * 1.6, s * 1.6); }
      else if (p.shape === 'ring') { g.strokeStyle = p.color; g.lineWidth = Math.max(1, H * .004 * (1 - t) + 1); g.beginPath(); g.ellipse(x, y, s, s * (p.squash || 1), 0, 0, TAU); g.stroke(); }
      else if (p.shape === 'star') { g.save(); g.translate(x, y); g.rotate(p.rot); g.fillStyle = p.color; g.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? s * .12 : s; g.lineTo(Math.cos(i * Math.PI / 4) * r, Math.sin(i * Math.PI / 4) * r); } g.closePath(); g.fill(); g.restore(); g.drawImage(soft(p.color), x - s, y - s, s * 2, s * 2); }
      else if (p.shape === 'bubble') { g.strokeStyle = p.color; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, s, 0, TAU); g.stroke(); g.fillStyle = rgba(255, 255, 255, .5); g.beginPath(); g.arc(x - s * .35, y - s * .35, s * .22, 0, TAU); g.fill(); }
      else if (p.shape === 'toast') { g.save(); g.translate(x, y); g.rotate(p.rot); const w = s * 1.5, h = s * 1.6; g.fillStyle = '#e2b274'; g.strokeStyle = '#a56a30'; g.lineWidth = 2; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, [s * .6, s * .6, s * .2, s * .2]); g.fill(); g.stroke(); g.fillStyle = '#f2cf9a'; g.beginPath(); g.roundRect(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8, [s * .4, s * .4, s * .1, s * .1]); g.fill(); g.restore(); }
      else if (p.shape === 'leaf') { g.save(); g.translate(x, y); g.rotate(p.rot); g.fillStyle = p.color; g.beginPath(); g.ellipse(0, 0, s, s * .45, 0, 0, TAU); g.fill(); g.restore(); }
      else if (p.shape === 'bolt') { g.strokeStyle = p.color; g.lineWidth = 2; g.shadowColor = '#9fd8ff'; g.shadowBlur = 16; g.beginPath(); p.pts.forEach(([bx, by], i) => i ? g.lineTo(X(bx), Y(by)) : g.moveTo(X(bx), Y(by))); g.stroke(); g.shadowBlur = 0; }
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    list = list.filter(p => !p.dead);
    raf = list.length ? requestAnimationFrame(tick) : (g.clearRect(0, 0, W, H), 0);
  }
  const steam = (x, y, n = 12, c = [235, 235, 240]) => { for (let i = 0; i < n; i++) add({ x: x + rnd(-1.2, 1.2), y, vx: rnd(-.02, .02), vy: -rnd(.07, .13), ay: 0, drag: .7, wob: rnd(.01, .03), seed: rnd(0, 6), s0: .02, s1: rnd(.06, .1), a0: rnd(.22, .34), life: rnd(1.4, 2.2), color: rgba(...c, 1), blend: 'source-over', squash: 1 }); };
  const sparks = (x, y, n = 26, power = 1) => { for (let i = 0; i < n; i++) { const a = rnd(-Math.PI, 0) + rnd(-.4, .4), v = rnd(.25, .8) * power; add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ay: 1.1, drag: .6, s0: .012, s1: .004, a0: 1, life: rnd(.5, 1), color: pick([rgba(255, 214, 130, 1), rgba(255, 170, 70, 1), rgba(255, 244, 200, 1)]), glow: rgba(255, 150, 60, 1), shape: 'streak' }); } };
  const puffs = (x, y, n = 10, c = [190, 140, 100], spread = .2) => { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(.03, spread); add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .6 - .02, drag: 2, s0: .015, s1: rnd(.05, .09), a0: rnd(.2, .34), life: rnd(.9, 1.5), color: rgba(...c, 1), blend: 'source-over' }); } };
  const ring = (x, y, color = rgba(200, 235, 255, 1), size = .14, life = 1.1, squash = .35, delay = 0) => setTimeout(() => add({ x, y, shape: 'ring', s0: .01, s1: size, a0: .9, life, color, squash }), delay);
  const glow = (x, y, color = rgba(255, 220, 150, 1), size = .26, life = 1.6, a = .7) => add({ x, y, s0: size * .4, s1: size, a0: a, a1: 0, life, color, fade: 'bell' });
  const motes = (x, y, n, color, up = .05) => { for (let i = 0; i < n; i++) add({ x: x + rnd(-3, 3), y: y + rnd(-1, 2), vx: rnd(-.015, .015), vy: -rnd(up * .5, up * 1.4), wob: rnd(.01, .03), seed: rnd(0, 6), s0: rnd(.008, .016), s1: .004, a0: .9, life: rnd(1.4, 2.6), color, fade: 'bell' }); };

  const RECIPES = {
    steam: (x, y) => steam(x, y), hiss: (x, y) => { for (let i = 0; i < 14; i++) add({ x, y, vx: rnd(.12, .3), vy: rnd(-.05, .02), drag: 1.4, s0: .01, s1: rnd(.04, .07), a0: .35, life: rnd(.6, 1.1), color: rgba(235, 240, 245, 1), blend: 'source-over' }); },
    sparkle: (x, y) => { for (let i = 0; i < 6; i++) add({ x: x + rnd(-4, 4), y: y + rnd(-5, 4), s0: 0, s1: rnd(.02, .04), a0: 1, life: rnd(.7, 1.3), shape: 'star', rot: rnd(0, 1), vr: rnd(-1, 1), color: rgba(255, 244, 210, 1), fade: 'bell' }); glow(x, y, rgba(255, 230, 170, 1), .12, 1, .45); },
    zap: (x, y) => { for (let b = 0; b < 3; b++) setTimeout(() => { const pts = [[x, y]]; let px = x, py = y; for (let i = 0; i < 7; i++) { px += rnd(-4, 4); py += rnd(-3.5, 4.5) - 1; pts.push([px, py]); } add({ x, y, shape: 'bolt', pts, life: .18, a0: 1, color: rgba(210, 238, 255, 1), s0: .01, s1: .01 }); }, b * 90); sparks(x, y, 18, .8); glow(x, y, rgba(150, 205, 255, 1), .3, .5, .8); },
    clang: (x, y) => { sparks(x, y, 22, 1); ring(x, y, rgba(255, 240, 210, 1), .12, .6, .6); puffs(x, y, 6, [200, 190, 180], .12); },
    dust: (x, y) => puffs(x, y + 1, 12), rattle: (x, y) => { puffs(x, y, 8); sparks(x, y, 5, .3); },
    drip: (x, y) => { const fall = .16, floor = Math.min(94, y + 9); add({ x, y: y - 3, vy: .02, ay: .7, s0: .01, s1: .01, a0: 1, life: .5, shape: 'streak', color: rgba(190, 230, 255, 1), glow: rgba(160, 215, 255, 1), done: () => { ring(x, floor, rgba(200, 235, 255, 1), .06, .9, .3); ring(x, floor, rgba(200, 235, 255, 1), .035, .7, .3, 120); for (let i = 0; i < 5; i++) add({ x, y: floor, vx: rnd(-.12, .12), vy: -rnd(.08, .18), ay: 1.2, s0: .006, s1: .003, a0: 1, life: .45, shape: 'streak', color: rgba(210, 238, 255, 1), glow: rgba(170, 220, 255, 1) }); } }); },
    frost: (x, y) => { motes(x, y - 4, 14, rgba(215, 240, 255, 1), -.03); RECIPES.sparkle(x, y); },
    glow: (x, y) => { glow(x, y, rgba(190, 235, 255, 1), .36, 2, .8); ring(x, y, rgba(210, 240, 255, 1), .2, 1.6, .5); motes(x, y, 8, rgba(220, 245, 255, 1), .04); },
    notes: (x, y) => { [0, 220, 440].forEach((d, i) => ring(x, y, rgba(235, 230, 255, 1), .1 + i * .035, 1.5, .4, d)); glow(x, y, rgba(220, 210, 255, 1), .2, 1.4, .5); motes(x, y, 6, rgba(235, 225, 255, 1)); },
    hearts: (x, y) => { motes(x, y, 14, rgba(255, 170, 190, 1), .07); glow(x, y, rgba(255, 190, 200, 1), .18, 1.4, .45); },
    bubbles: (x, y) => { for (let i = 0; i < 9; i++) add({ x: x + rnd(-2, 2), y, vx: 0, vy: -rnd(.06, .12), wob: rnd(.01, .035), seed: rnd(0, 6), s0: rnd(.006, .014), s1: rnd(.012, .022), a0: .8, life: rnd(1.4, 2.2), shape: 'bubble', color: rgba(210, 240, 255, 1), blend: 'source-over', fade: 'bell' }); },
    spin: (x, y) => { for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = rnd(2, 4.2); add({ x: x + Math.cos(a) * r * .6, y: y + Math.sin(a) * r, vx: -Math.sin(a) * .55, vy: Math.cos(a) * .55 * .7, s0: .012, s1: .005, a0: .9, life: .6, shape: 'streak', color: rgba(240, 248, 255, 1), glow: rgba(200, 225, 255, 1) }); } [0, 140, 280].forEach((d, i) => ring(x, y, rgba(230, 242, 255, 1), .08 + i * .04, 1, .6, d)); glow(x, y, rgba(220, 235, 255, 1), .22, 1.3, .5); },
    pop: (x, y, o = {}) => { puffs(x, y + 1, 6, [255, 240, 220], .1); ring(x, y, rgba(255, 245, 220, 1), .08, .5, .5); if (o.glyph !== '🍞') { glow(x, y, rgba(255, 235, 190, 1), .2, .8, .6); return; } add({ x, y: y - 2, vy: -.75, ay: 1.9, vx: rnd(-.02, .04), s0: .03, s1: .03, a0: 1, a1: 1, life: 1.2, shape: 'toast', vr: 4, blend: 'source-over', color: rgba(240, 170, 90, 1) }); },
    launch: (x, y) => { for (let i = 0; i < 26; i++) setTimeout(() => { add({ x: x + rnd(-.4, .4), y: y - i * 1.9, vy: .03, s0: .02, s1: .08, a0: .5, life: 1.5, color: rgba(235, 235, 235, 1), blend: 'source-over' }); }, i * 32); add({ x, y, vy: -.95, ay: -.5, s0: .02, s1: .02, a0: 1, a1: 1, life: .9, shape: 'streak', color: rgba(255, 220, 160, 1), glow: rgba(255, 140, 60, 1) }); glow(x, y, rgba(255, 170, 90, 1), .35, .9, .9); },
    flicker: (x, y) => { glow(x, y, rgba(255, 235, 190, 1), .3, .6, .8); },
    beep: (x, y) => { [0, 170, 340].forEach(d => ring(x, y, rgba(130, 255, 190, 1), .06, .7, .5, d)); glow(x, y, rgba(120, 255, 180, 1), .14, 1.2, .6); },
    sway: (x, y) => { for (let i = 0; i < 7; i++) add({ x: x + rnd(-3, 3), y: y + rnd(-5, 2), vx: rnd(-.05, .05), vy: rnd(.03, .08), wob: rnd(.02, .05), seed: rnd(0, 6), s0: .012, s1: .012, a0: .95, a1: .7, life: rnd(1.6, 2.4), shape: 'leaf', rot: rnd(0, 3), vr: rnd(-2, 2), color: pick(['#7fcf74', '#5fb25a', '#97d98a']), blend: 'source-over', fade: 'bell' }); },
  };
  const play = (kind, x, y, o) => (RECIPES[kind] || RECIPES.sparkle)(x, y, o);
  return { add, play, steam, sparks, glow, ring, motes, puffs };
}
