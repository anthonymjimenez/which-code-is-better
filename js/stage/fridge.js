// The kitchen fridge as a real object in the Stage: a door that swings on its right hinge, a lit inside with four shelves, and food you can take.
// The baked picture shows a closed fridge; while it is open this draws over it (frame, inside, door). The crew use it too: the Director sends someone
// to open it, take something and eat it on a stool. Measures are the room's own (render/rooms.py: the fridge is x 3.25..4.55, front at y 1.97).
import * as T from '../vendor/three.js';

const X0 = 3.25, X1 = 4.55, FRONT = -2.0, DEEP = -2.78, H = 2.6, WALL = .1;
// What is in there. `take` ones can be picked up by anyone; the rest is scenery. kind = what it looks like in a hand.
export const FOOD = [
  { id: 'milk', kind: 'milk', shelf: 0, x: 3.55, say: 'Milk. Mostly.', name: 'a carton of milk' },
  { id: 'leftovers', kind: 'leftovers', shelf: 0, x: 3.98, say: 'The lid says MARCUS in capitals. You eat it anyway.', name: 'Marcus’s leftovers' },
  { id: 'jar', kind: 'jar', shelf: 0, x: 4.33, say: 'It is green. It was green when it went in.', name: 'a jar of something green' },
  { id: 'tomato', kind: 'tomato', shelf: 1, x: 3.5, say: 'A tomato, which on Mars counts as a luxury.', name: 'the last tomato' },
  { id: 'butter', kind: 'butter', shelf: 1, x: 3.92, say: 'Butter. There is a queue for this.', name: 'a slab of butter' },
  { id: 'pickle', kind: 'jar', shelf: 1, x: 4.3, say: 'One pickle. It has been waiting a long time.', name: 'the pickle' },
];
const SHELF_Y = [.52, 1.0, 1.48, 1.96];
const mk = (geo, color, o = {}) => new T.Mesh(geo, new T.MeshLambertMaterial({ color, emissive: o.glow ?? 0x20262a, ...o.mat }));
const box = (w, h, d, color, o) => mk(new T.BoxGeometry(w, h, d), color, o);

export function foodMesh(kind) {
  const g = new T.Group();
  if (kind === 'milk') { const b = box(.16, .26, .12, 0xf6f8fb, { glow: 0x333a44 }); const t = box(.16, .08, .12, 0x5a8fd6); t.position.y = .17; g.add(b, t); }
  else if (kind === 'leftovers') { const b = box(.3, .13, .2, 0xe9f0e3, { glow: 0x333a30 }); const l = box(.31, .035, .21, 0x3aa17e); l.position.y = .085; g.add(b, l); }
  else if (kind === 'jar') { const b = mk(new T.CylinderGeometry(.075, .075, .2, 16), 0x7fcf6a, { glow: 0x1d3a18 }); const l = mk(new T.CylinderGeometry(.08, .08, .035, 16), 0xd9d9d9); l.position.y = .115; g.add(b, l); }
  else if (kind === 'tomato') { const b = mk(new T.SphereGeometry(.085, 16, 12), 0xe0402c, { glow: 0x3a1410 }); b.position.y = .085; const s = mk(new T.CylinderGeometry(.02, .02, .025, 8), 0x3f8f3a); s.position.y = .17; g.add(b, s); }
  else if (kind === 'butter') { const b = box(.24, .09, .14, 0xf4d66b, { glow: 0x3a3010 }); b.position.y = .045; const w = box(.245, .01, .145, 0xdcdcdc); w.position.y = .092; g.add(b, w); }
  else { const b = mk(new T.SphereGeometry(.07, 12, 10), 0xdddddd); g.add(b); }
  g.traverse(o => { if (o.isMesh) o.castShadow = false; });
  return g;
}

export class Fridge {
  constructor(room) {
    this.room = room; this.k = 0; this.goal = 0; this.busy = null; this.root = new T.Group(); this.root.visible = false; this.hot = new Map(); this.back = new Map();
    const white = 0xeceee9, wall = 0x7d949c, cx = (X0 + X1) / 2, w = X1 - X0, depth = FRONT - DEEP;
    // the frame that covers the baked door while the inside shows
    const frame = [[X0 + WALL / 2, H / 2, WALL, H], [X1 - WALL / 2, H / 2, WALL, H], [cx, H - WALL / 2, w, WALL], [cx, .1, w, .2]];
    for (const [x, y, fw, fh] of frame) { const m = box(fw, fh, .06, white, { glow: 0x2a2d2a }); m.position.set(x, y, FRONT + .03); this.root.add(m); }
    // the inside: back, sides, top and a floor, brighter towards the middle like a bulb
    const iw = w - 2 * WALL, ih = H - WALL - .2;
    const back = box(iw, ih, .03, wall, { glow: 0x0e1a20 }); back.position.set(cx, .2 + ih / 2, DEEP); this.root.add(back);
    for (const sx of [-1, 1]) { const s = box(.03, ih, depth, wall, { glow: 0x0a1418 }); s.position.set(cx + sx * (iw / 2), .2 + ih / 2, FRONT - depth / 2); this.root.add(s); }
    const top = box(iw, .03, depth, wall, { glow: 0x0a1418 }); top.position.set(cx, H - WALL, FRONT - depth / 2); this.root.add(top);
    const bot = box(iw, .03, depth, wall, { glow: 0x0a1418 }); bot.position.set(cx, .2, FRONT - depth / 2); this.root.add(bot);
    for (const y of SHELF_Y) { const s = box(iw, .025, depth * .92, 0xcfe9f2, { glow: 0x7a9aa4, mat: { transparent: true, opacity: .8 } }); s.position.set(cx, y, FRONT - depth * .46); this.root.add(s); }
    // food: the takeable things first, then scenery on the upper shelves
    for (const f of FOOD) { const m = foodMesh(f.kind); m.position.set(f.x, SHELF_Y[f.shelf] + .015, FRONT - .45); m.userData.food = f.id; this.root.add(m); this.hot.set(f.id, m); }
    const eggs = box(.4, .09, .2, 0xe8d9b5); eggs.position.set(3.6, SHELF_Y[2] + .06, FRONT - .45); this.root.add(eggs);
    for (let i = 0; i < 6; i++) { const e = mk(new T.SphereGeometry(.04, 10, 8), 0xf3e6c8); e.position.set(3.46 + (i % 3) * .13, SHELF_Y[2] + .13 + (i > 2 ? .0 : 0), FRONT - .5 + (i > 2 ? .07 : -.03)); this.root.add(e); }
    const cheese = mk(new T.ConeGeometry(.14, .12, 3), 0xf3c64a); cheese.rotation.set(0, .6, Math.PI / 2); cheese.position.set(4.1, SHELF_Y[2] + .1, FRONT - .45); this.root.add(cheese);
    for (const [x, c] of [[3.5, 0xb1262b], [3.72, 0x2f6fb3], [3.95, 0xd9a21e], [4.2, 0x3a8a4f], [4.38, 0x7a3b8a]]) { const b = mk(new T.CylinderGeometry(.05, .05, .24, 12), c); b.position.set(x, SHELF_Y[3] + .13, FRONT - .45); this.root.add(b); }
    // the door, hinged on the right-hand edge
    this.hinge = new T.Group(); this.hinge.position.set(X1, 0, FRONT + .05);
    const door = box(w, H, .1, white, { glow: 0x2a2d2a }); door.position.set(-w / 2, H / 2, 0); this.hinge.add(door);
    const handle = mk(new T.CylinderGeometry(.025, .025, .8, 10), 0xaab2b8, { mat: { emissive: 0x30353a } }); handle.position.set(-w + .16, H * .55, .09); this.hinge.add(handle);
    const note = new T.Mesh(new T.PlaneGeometry(.48, .36), new T.MeshBasicMaterial({ map: this.noteTex() })); note.position.set(-w * .38, H * .68, .056); note.rotation.z = -.04; this.hinge.add(note);
    this.root.add(this.hinge); room.scene.add(this.root);
  }
  noteTex() {
    const c = document.createElement('canvas'); c.width = 128; c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#f7efd8'; g.fillRect(0, 0, 128, 96); g.fillStyle = '#c23a2a'; g.beginPath(); g.arc(64, 10, 6, 0, 7); g.fill();
    g.fillStyle = '#2b2b2b'; g.font = 'bold 18px sans-serif'; g.textAlign = 'center'; ['COFFEE', 'IS A', 'PRIVILEGE'].forEach((t, i) => g.fillText(t, 64, 38 + i * 24)); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  }
  get isOpen() { return this.goal === 1; }
  open() { this.goal = 1; this.room.onSound?.('open'); }
  close() { this.goal = 0; }
  toggle() { this.goal ? this.close() : this.open(); }
  // the floor point to stand on to use it, and what is left
  stand() { return [3.65, -1.2]; }
  missing() { return FOOD.filter(f => this.back.has(f.id)); }
  left() { return FOOD.filter(f => this.hot.get(f.id)?.visible !== false && !this.back.has(f.id)); }
  // take one thing out (a named one, or whatever is there); it comes back after a while
  take(id) {
    const f = id ? FOOD.find(x => x.id === id) : this.left()[0]; if (!f || this.back.has(f.id)) return null;
    this.hot.get(f.id).visible = false; this.back.set(f.id, 40); return f;
  }
  // the depth-only box that stands in for the closed fridge would hide the inside, so it goes while the door is open
  findProxy() {
    this.room.scene.traverse(o => { if (this.proxy || !o.isMesh || !/^fix_/.test(o.name)) return; o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); if (Math.abs(b.min.x - X0) < .05 && Math.abs(b.max.x - X1) < .05 && b.max.y > 2) this.proxy = o; });
  }
  update(dt) {
    if (!this.proxy) this.findProxy(); if (this.proxy) this.proxy.visible = !(this.k > .02 || this.goal === 1);
    const previous=this.k;
    this.k += (this.goal - this.k) * Math.min(1, dt * 4.2); if (Math.abs(this.k - this.goal) < .004) this.k = this.goal;
    this.root.visible = this.k > .01 || this.goal === 1; this.hinge.rotation.y = this.k * 1.4;
    // A photo fixed to the closed door turns out of sight with the hinge.
    if (this.layer && previous!==this.k)
      this.layer.style.setProperty('--fridge-turn',this.k);
    for (const [id, t] of this.back) { if (t - dt <= 0) { this.back.delete(id); this.hot.get(id).visible = true; } else this.back.set(id, t - dt); }
    // the buttons the player can press: one over each thing that is in there, while the door is open
    if (this.layer) for (const [id, b] of this.btn) { const m = this.hot.get(id), on = this.k > .85 && m.visible; b.hidden = !on; if (on) { const p = this.room.screenOf(m.getWorldPosition(new T.Vector3()).setY(m.position.y + .1)); b.style.left = `${p[0]}%`; b.style.top = `${p[1]}%`; } }
  }
  attach(host) {
    this.detach(); this.layer = host; host.style.setProperty('--fridge-turn',this.k); this.btn = new Map();
    for (const f of FOOD) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'fr-item'; b.hidden = true; b.setAttribute('aria-label', `Take ${f.name}`); b.title = f.name;
      b.onclick = e => { e.stopPropagation(); const got = this.take(f.id); if (!got) return; const p = [parseFloat(b.style.left), parseFloat(b.style.top)]; this.room.onTake?.(got, p); };
      host.append(b); this.btn.set(f.id, b);
    }
  }
  detach() { this.layer?.style.removeProperty('--fridge-turn'); if (this.btn) for (const b of this.btn.values()) b.remove(); this.btn = null; this.layer = null; }
}
