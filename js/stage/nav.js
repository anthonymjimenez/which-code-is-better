// Where crew can walk in a room. The floor is a grid (Blender x, y: x across the picture, y into it); the footprints of props are blocked,
// and a taken prop unblocks its own footprint. Pure functions, so the tests can run them in Node.
export function makeNav({ floor, foot = [], cell = .3, margin = .32, wing = 6, keep = null }) {
  const [x0, x1] = [floor.x[0] - wing, floor.x[1] + wing], [y0, y1] = floor.y;
  const W = Math.ceil((x1 - x0) / cell), H = Math.ceil((y1 - y0) / cell);
  const off = new Set();                                   // prop ids that are gone
  const rects = foot.filter(f => f.rect).map(f => ({ id: f.prop, r: f.rect }));
  let grid = null;
  const build = () => {
    grid = new Uint8Array(W * H);
    if (keep) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (!keep([x0 + (i + .5) * cell, y0 + (j + .5) * cell])) grid[j * W + i] = 1;
    for (const { id, r } of rects) {
      if (id && off.has(id)) continue;
      const a = Math.max(0, Math.floor((r[0] - margin - x0) / cell)), b = Math.min(W - 1, Math.floor((r[1] + margin - x0) / cell));
      const c = Math.max(0, Math.floor((r[2] - margin - y0) / cell)), d = Math.min(H - 1, Math.floor((r[3] + margin - y0) / cell));
      for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) grid[j * W + i] = 1;
    }
  };
  build();
  const cellOf = ([x, y]) => [Math.max(0, Math.min(W - 1, Math.floor((x - x0) / cell))), Math.max(0, Math.min(H - 1, Math.floor((y - y0) / cell)))];
  const pointOf = (i, j) => [x0 + (i + .5) * cell, y0 + (j + .5) * cell];
  const free = (i, j) => i >= 0 && j >= 0 && i < W && j < H && !grid[j * W + i];
  // The nearest free cell to a point that may sit inside a prop's footprint.
  const nearest = ([i, j]) => {
    if (free(i, j)) return [i, j];
    for (let r = 1; r < 40; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) if (Math.max(Math.abs(di), Math.abs(dj)) === r && free(i + di, j + dj)) return [i + di, j + dj];
    return [i, j];
  };
  const seen = (a, b) => {                                  // straight line between two points stays on free cells
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (cell * .5));
    for (let k = 0; k <= n; k++) { const t = n ? k / n : 0, [i, j] = cellOf([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); if (!free(i, j)) return false; }
    return true;
  };
  function route(from, to) {
    const s = nearest(cellOf(from)), g = nearest(cellOf(to)), key = (i, j) => j * W + i;
    const open = [[0, s[0], s[1]]], cost = new Map([[key(...s), 0]]), prev = new Map(), done = new Set();
    const h = (i, j) => { const dx = Math.abs(i - g[0]), dy = Math.abs(j - g[1]); return Math.max(dx, dy) + .414 * Math.min(dx, dy); };
    while (open.length) {
      open.sort((p, q) => p[0] - q[0]); const [, i, j] = open.shift(), k = key(i, j);
      if (done.has(k)) continue; done.add(k);
      if (i === g[0] && j === g[1]) break;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue; const ni = i + di, nj = j + dj; if (!free(ni, nj)) continue;
        if (di && dj && (!free(i + di, j) || !free(i, j + dj))) continue;
        const nk = key(ni, nj), c = cost.get(k) + (di && dj ? 1.414 : 1);
        if (c < (cost.get(nk) ?? 1e9)) { cost.set(nk, c); prev.set(nk, k); open.push([c + h(ni, nj), ni, nj]); }
      }
    }
    const cells = []; let k = key(...g);
    if (!prev.has(k) && (g[0] !== s[0] || g[1] !== s[1])) return [from, to];            // nowhere to go: walk straight
    while (k !== undefined) { cells.push(pointOf(k % W, Math.floor(k / W))); k = prev.get(k); }
    cells.reverse(); const pts = [from, ...cells.slice(1, -1), to], out = [pts[0]];
    let at = 0;
    while (at < pts.length - 1) { let far = pts.length - 1; while (far > at + 1 && !seen(pts[at], pts[far])) far--; out.push(pts[far]); at = far; }
    return out;
  }
  // Treat bodies as temporary obstacles while planning, never as permanent
  // scenery. Keep the start and end clear for hand-offs and narrow aisles.
  function find(from,to,people=[]) {
    if (!people.length) return route(from,to);
    const fixed=grid;
    grid=grid.slice();
    try {
      for (const [x,y] of people) {
        const radius=Math.min(.74,Math.hypot(from[0]-x,from[1]-y)-.09,Math.hypot(to[0]-x,to[1]-y)-.09);
        if (radius<.3) continue;
        const [l,b]=cellOf([x-radius,y-radius]), [r,t]=cellOf([x+radius,y+radius]);
        for(let i=l;i<=r;i++) for(let j=b;j<=t;j++) {
          const p=pointOf(i,j);
          if (Math.hypot(p[0]-x,p[1]-y)<radius) grid[j*W+i]=1;
        }
      }
      const detour=route(from,to);
      if (detour.length>2 || seen(from,to)) return detour;
    } finally { grid=fixed; }
    return route(from,to);
  }
  return { find, setOpen(id, open) { open ? off.add(id) : off.delete(id); build(); }, bounds: { x: [x0, x1], y: [y0, y1] }, free: p => { const [i, j] = cellOf(p); return free(i, j); },
    snap: p => { const c = cellOf(p); if (free(c[0], c[1])) return p; const [i, j] = nearest(c); return pointOf(i, j); } };   // a point that is not inside a prop
}
export const pathLength = path => path.reduce((s, p, i) => s + (i ? Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]) : 0), 0);
