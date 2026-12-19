// What a prop does when you press it, as numbers the Stage can play (the page used CSS keyframes; the room is a canvas now). Pure, tested in Node.
// A spec: { d: duration in ms, k: [[t, { r: degrees clockwise, sx, sy, x: percent of width, y: percent of height, up is positive }], ...] }, eased between keys.
const ease = t => 1 - Math.pow(1 - t, 3);
const bounce = t => { const c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
export const MOTIONS = {
  valve: { d: 1500, k: [[0, { r: 0 }], [.5, { r: 100 }], [.7, { r: 100 }], [1, { r: 0 }]] },
  duck: { d: 640, e: bounce, k: [[0, {}], [.2, { sx: 1.1, sy: .86 }], [.5, { sx: .94, sy: 1.1, y: 3 }], [1, {}]] },
  glove: { d: 700, e: bounce, k: [[0, {}], [.5, { y: 4, r: -7 }], [1, {}]] },
  toolbox: { d: 420, e: t => t, k: [[0, {}], [.25, { x: -.8 }], [.5, { x: .8 }], [.75, { x: -.5 }], [1, {}]] },
  nudge: { d: 520, e: bounce, k: [[0, {}], [.5, { y: 2 }], [1, {}]] },
};
const base = { r: 0, sx: 1, sy: 1, x: 0, y: 0 };
export function motionAt(spec, ms) {
  if (ms >= spec.d) return null;
  const t = ms / spec.d, ks = spec.k; let i = 0; while (i < ks.length - 2 && t > ks[i + 1][0]) i++;
  const [t0, a] = ks[i], [t1, b] = ks[i + 1], u = (spec.e || ease)(Math.max(0, Math.min(1, (t - t0) / (t1 - t0)))), A = { ...base, ...a }, B = { ...base, ...b }, out = {};
  for (const k in base) out[k] = A[k] + (B[k] - A[k]) * u; return out;
}
