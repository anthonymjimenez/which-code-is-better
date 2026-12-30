// The Stage: a room drawn by one WebGL canvas. The picture of the room is the sum of light-group passes rendered in Blender (so lights can be turned
// down, flicker or change colour), props are their own layers lit by the same sums, and the crew are real skinned characters that walk the room's
// floor and stand behind its props (depth-only proxies). Loaded lazily: nothing here runs until a room asks for it.
import { riseAt, ease, gait, heelContact, frameStep } from './contact.js';
import { cupModel, carryCup, releaseProp } from './handling.js';
import { footfall } from '../sfx.js';
import { Director } from './director.js';
import { Fridge, foodMesh } from './fridge.js';
import * as T from '../vendor/three.js';
import { ROOM_SPOTS } from '../room-spots.js';
import { ROOM_LAYERS } from '../room-layers.js';
import { makeNav, pathLength } from './nav.js';
import { actingPose, performanceFor, eased } from './performance.js';
import { voiceMouth, visemes, mouthAt, faceFor } from './speech.js';
import { MOTIONS, motionAt } from './motions.js';

const HUMAN = .8;                        // room units per metre of character: the station is built a little under half scale
const ROOT = new URL('../../', import.meta.url).href.replace(/\?.*$/, '');       // the site root, wherever the page that asked is
const asset = (slug, f) => `${ROOT}img/rooms/${slug}/${f}`;
const norm = n => n.replace(/[.\s]/g, '');
const jget = u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); });
const tex = (u, srgb) => new Promise((ok, no) => new T.TextureLoader().load(u, t => { t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.minFilter = T.LinearFilter; t.generateMipmaps = false; ok(t); }, undefined, no));
const loader = new T.GLTFLoader(); loader.setMeshoptDecoder(T.MeshoptDecoder);
const gltf = u => loader.loadAsync(u);
// Keep the rig sources usable in Blender and send smaller, lossless copies over the wire.
const crewCache = new Map();
async function loadCrew(who) {
  const base = ROOT + 'img/crew3/';
  if (typeof DecompressionStream === 'function') {
    try {
      const file = await fetch(base+'packed/'+who+'.bin');
      if (file.ok && file.body) {
        const decoded = file.body.pipeThrough(new DecompressionStream('gzip'));
        return await loader.parseAsync(await new Response(decoded).arrayBuffer(), base);
      }
    } catch {
      // A partial install or an older browser can still use the standard rig.
    }
  }
  return gltf(base+who+'.glb');
}
function crewGlb(who) {
  if (!crewCache.has(who)) {
    crewCache.set(who,loadCrew(who).catch(error => {
      crewCache.delete(who);
      throw error;
    }));
  }
  return crewCache.get(who);
}
export const warmCrew = who => crewGlb(who).catch(() => {});

// ---------------------------------------------------------------- shaders
const TONE_FN = `
vec3 tone(vec3 v){ vec3 x = clamp((log2(max(v, vec3(1e-4))) - uLR.x) / (uLR.y - uLR.x), 0., 1.); vec3 u = (x * 63. + .5) / 64.;
  return vec3(texture2D(uLut, vec2(u.r, .5)).r, texture2D(uLut, vec2(u.g, .5)).g, texture2D(uLut, vec2(u.b, .5)).b); }`;
const TONE = `uniform sampler2D uLut; uniform vec2 uLR;${TONE_FN}`;
const PASSES = `
uniform sampler2D uP0, uP1, uP2, uP3, uP4, uP5, uP6, uP7; uniform vec3 uW[8]; uniform float uOn[8];
vec3 sumPasses(vec2 uv, bool lit){
  vec3 s = vec3(0.);
  s += texture2D(uP0, uv).rgb * (lit ? uW[0] : vec3(uOn[0])); s += texture2D(uP1, uv).rgb * (lit ? uW[1] : vec3(uOn[1]));
  s += texture2D(uP2, uv).rgb * (lit ? uW[2] : vec3(uOn[2])); s += texture2D(uP3, uv).rgb * (lit ? uW[3] : vec3(uOn[3]));
  s += texture2D(uP4, uv).rgb * (lit ? uW[4] : vec3(uOn[4])); s += texture2D(uP5, uv).rgb * (lit ? uW[5] : vec3(uOn[5]));
  s += texture2D(uP6, uv).rgb * (lit ? uW[6] : vec3(uOn[6])); s += texture2D(uP7, uv).rgb * (lit ? uW[7] : vec3(uOn[7]));
  return s * 8.; }`;
const BG_V = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const BG_F = `precision highp float; varying vec2 vUv; ${PASSES} ${TONE}
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){ vec3 c = tone(sumPasses(vUv, true)); c += (hash(gl_FragCoord.xy) - .5) / 255.; gl_FragColor = vec4(c, 1.); }`;
const PROP_V = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const PROP_F = `precision highp float; varying vec2 vUv; uniform sampler2D uMap; uniform vec2 uRes; ${PASSES} ${TONE}
void main(){ vec4 c = texture2D(uMap, vUv); vec2 s = gl_FragCoord.xy / uRes; vec3 r = clamp(tone(sumPasses(s, true)) / max(tone(sumPasses(s, false)), vec3(.03)), 0., 3.);
  gl_FragColor = vec4(c.rgb * r, c.a); }`;
const GLOW_F = `precision highp float; varying vec2 vUv; uniform sampler2D uMap; uniform vec2 uPx; uniform float uHot;
void main(){ float a = texture2D(uMap, vUv).a, m = 0.;
  for (int i = 0; i < 12; i++){ float t = float(i) * .5236; m = max(m, texture2D(uMap, vUv + vec2(cos(t), sin(t)) * uPx * 3.5).a); m = max(m, texture2D(uMap, vUv + vec2(cos(t), sin(t)) * uPx * 7.).a * .6); }
  gl_FragColor = vec4(1., .93, .7, clamp(m - a, 0., 1.) * uHot * .95); }`;

// ---------------------------------------------------------------- one room
class Room {
  constructor(slug, cfg, passes, props, proxy) {
    this.slug = slug; this.director = new Director(this); this.cfg = cfg; this.actors = new Map(); this.nodes = new Map(); this.gone = new Set(); this.hotKey = null; this.hotLevel = 0; this.motion = new Map();
    this.weights = {}; this.target = {}; this.tint = {}; this.t = 0; this.alarm = 0; this.flicker = 0; this.mood = 'day';
    const [w, h] = cfg.size; this.aspect = w / h;
    const r = this.renderer = new T.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    r.autoClear = false; r.outputColorSpace = T.LinearSRGBColorSpace; r.toneMapping = T.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
    this.canvas = r.domElement; this.canvas.className = 'stage-canvas'; this.canvas.setAttribute('aria-hidden', 'true');
    // the lookup that turns summed light into the same look as the Cycles render
    const n = 64, data = new Uint8Array(n * 4); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) data[i * 4 + c] = Math.round(cfg.lut.rgb[c][i] * 255), data[i * 4 + 3] = 255;
    this.lut = new T.DataTexture(data, n, 1, T.RGBAFormat); this.lut.needsUpdate = true; this.lut.minFilter = this.lut.magFilter = T.LinearFilter; this.lut.colorSpace = T.NoColorSpace;
    // pass textures and weights
    const black = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;
    this.groups = cfg.groups; this.shared = { uLut: { value: this.lut }, uLR: { value: new T.Vector2(cfg.lut.lo, cfg.lut.hi) }, uW: { value: Array.from({ length: 8 }, () => new T.Vector3(1, 1, 1)) }, uOn: { value: Array.from({ length: 8 }, (_, i) => i < passes.length ? 1 : 0) } };
    for (let i = 0; i < 8; i++) this.shared[`uP${i}`] = { value: passes[i] || black };
    this.groups.forEach(g => { this.weights[g] = new T.Vector3(1, 1, 1); this.target[g] = new T.Vector3(1, 1, 1); });
    // backdrop: the room and its props, flat
    this.back = new T.Scene(); this.ortho = new T.OrthographicCamera(-this.aspect, this.aspect, 1, -1, -1, 1);
    const bg = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ vertexShader: BG_V, fragmentShader: BG_F, uniforms: this.shared, depthTest: false, depthWrite: false })); bg.frustumCulled = false; this.back.add(bg);
    this.props = new Map(); this.uRes = { value: new T.Vector2(1, 1) };
    for (const [key, map] of props) {
      const [cx, cy] = ROOM_SPOTS[slug][key], px = (cx / 100 * 2 - 1) * this.aspect, py = 1 - cy / 100 * 2;
      const g = new T.PlaneGeometry(2 * this.aspect, 2).translate(-px, -py, 0);
      const m = new T.Mesh(g, new T.ShaderMaterial({ vertexShader: PROP_V, fragmentShader: PROP_F, uniforms: { ...this.shared, uMap: { value: map }, uRes: this.uRes }, transparent: true, depthTest: false, depthWrite: false }));
      const glow = new T.ShaderMaterial({ vertexShader: PROP_V, fragmentShader: GLOW_F, uniforms: { uMap: { value: map }, uPx: { value: new T.Vector2(1 / 1600, 1 / 900) }, uHot: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false });
      const gm = new T.Mesh(g, glow); gm.visible = false; m.position.set(px, py, 0); gm.position.copy(m.position); m.renderOrder = 1; gm.renderOrder = 2; m.frustumCulled = gm.frustumCulled = false;
      this.back.add(m, gm); this.props.set(key, { m, gm, glow, px, py });
    }
    // the room in 3D: depth-only proxies, a floor that catches shadows, lights
    // stage.json holds the angle for a 36 x 24 sensor; the pictures were rendered 36 wide, so the vertical angle is smaller (33.2 degrees, not 38.9). With the old angle every prop sat 18% away from where it is drawn
    const c = cfg.cam; this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(2 * Math.atan(Math.tan(c.fov * Math.PI / 360) * 1.5 / (c.aspect || 16 / 9)) * 180 / Math.PI, this.aspect, .1, 120); this.cam.position.fromArray(c.pos); this.cam.up.fromArray(c.up); this.cam.lookAt(...c.target); this.cam.updateMatrixWorld(true); this.cam.updateProjectionMatrix();
    this.fridge = slug === 'kitchen' ? new Fridge(this) : null;
    this.proxies = new Map(); const depthMat = new T.MeshBasicMaterial({ colorWrite: false });
    proxy.scene.traverse(o => { if (!o.isMesh) return;
      if (o.name === 'floor') { o.material = new T.ShadowMaterial({ opacity: .42, depthWrite: false }); o.receiveShadow = true; o.renderOrder = 1; this.floor = o; }
      else { o.material = depthMat; o.renderOrder = -2; const m = /^prop_(.+)_\d+$/.exec(o.name); if (m) (this.proxies.get(m[1]) || this.proxies.set(m[1], []).get(m[1])).push(o); } });
    this.scene.add(proxy.scene);
    const inView = ([x, y]) => { const [sx, sy] = this.screenOf(new T.Vector3(x, 0, -y)); return sx > 6 && sx < 94 && sy < 91; };     // nobody is ever sent where the frame would cut them off
    this.nav = makeNav({ floor: cfg.floor, foot: cfg.foot, keep: inView, ...NAV[slug] });
    const L = cfg.lights, key = L.find(l => l.group === 'key') || L[0], pos = p => new T.Vector3(...p);
    this.hemi = new T.HemisphereLight(0xffffff, 0x887766, 1); this.scene.add(this.hemi);
    this.sun = new T.DirectionalLight(0xffffff, 1); this.sun.position.copy(pos(key.pos)); this.sun.target.position.set(0, 0, 0); this.sun.castShadow = true; const shadowSize = innerWidth < 850 ? 1024 : 2048; this.sun.shadow.mapSize.set(shadowSize, shadowSize);
    Object.assign(this.sun.shadow.camera, { left: -14, right: 14, top: 10, bottom: -10, near: 1, far: 60 }); this.sun.shadow.bias = -.0004; this.sun.shadow.normalBias = .03; this.sun.shadow.radius = 5;
    this.scene.add(this.sun, this.sun.target);
    this.fills = L.filter(l => l !== key).map(l => { const p = new T.PointLight(new T.Color(...l.color), 1, 0, 0); p.position.copy(pos(l.pos)); p.userData.group = l.group; this.scene.add(p); return p; });
    this.setTaken([]);
    this.last = performance.now(); this.running = false; this.visible = true;
  }
  // ---- sizing and mounting
  mount(host, gone = []) {
    this.slow = 0; // Judge the current visit, not frames from the last breakfast.
    this.host = host; this.setTaken(gone); host.classList.add('stage-on'); host.prepend(this.canvas); this.fridge?.attach(host); this.size(); if (!this.running) { this.running = true; this.last = performance.now(); requestAnimationFrame(t => this.tick(t)); }
  }
  // let go of a host (a mini stage on the hub or controls page): take the canvas away and retire anyone who was only there for display
  unmount() { this.afterActors=null; this.host?.classList.remove('stage-on'); this.fridge?.detach(); this.canvas.remove(); this.host = null; for (const [k, a] of this.actors) if (k.startsWith('deck.')) { a.dead = true; releaseProp(a.cup); this.scene.remove(a.root); this.actors.delete(k); } }
  size() {
    const w = this.host.clientWidth || 800, h = Math.round(w / this.aspect), dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    this.renderer.setPixelRatio(dpr); this.renderer.setSize(w, h, false); this.canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
    this.uRes.value.set(w * dpr, h * dpr);
    for (const p of this.props.values()) p.glow.uniforms.uPx.value.set(1 / (w * dpr) * 1.4, 1 / (h * dpr) * 1.4);
  }
  setTaken(keys) {
    this.gone = new Set(keys);
    for (const [k, p] of this.props) { p.m.visible = !this.gone.has(k); }
    for (const [k, list] of this.proxies) for (const o of list) o.visible = !this.gone.has(k);
    for (const k of this.proxies.keys()) this.nav.setOpen(k, this.gone.has(k));
  }
  setPointer(x, y) { if (x == null) { this.pointerWorld = null; return; } const d = new T.Vector3(x / 50 - 1, 1 - y / 50, .5).unproject(this.cam).sub(this.cam.position).normalize(); this.pointerWorld = this.cam.position.clone().add(d.multiplyScalar(9)); }
  hot(key, on) { this.hotKey = on ? key : (this.hotKey === key ? null : this.hotKey); }
  moveProp(key) { if (this.props.has(key)) this.motion.set(key, { t0: this.t, spec: MOTIONS[key] || MOTIONS.nudge }); }
  // lights: mood word from the game and whether something in the room is wrong
  setLights({ mood = 'day', alarm = false, power = 1 } = {}) { this.mood = mood; this.alarm = alarm ? 1 : 0; this.power = power; this.director.setMood(mood, alarm); }
  // ---- coordinates. The game places people in percent of the picture; the stage works on the floor.
  floorAt([px, py]) {
    const ndc = new T.Vector3(px / 50 - 1, 1 - py / 50, .5).unproject(this.cam), dir = ndc.sub(this.cam.position).normalize();
    const t = -this.cam.position.y / dir.y; return t > 0 ? [this.cam.position.x + dir.x * t, this.cam.position.z + dir.z * t] : [0, 0];      // [x, z] in three space
  }
  screenOf(p) { const v = p.clone().project(this.cam); return [(v.x + 1) * 50, (1 - v.y) * 50]; }
  // ---- crew
  async addActor(key, who, from, to, node) {
    if (this.actors.has(key)) return this.actors.get(key);
    const g = await crewGlb(who); if (this.actors.has(key)) return this.actors.get(key);
    const a = new Actor(this, key, who, g); this.actors.set(key, a);
    const f = this.floorAt(from); a.place(f[0], f[1]); a.node = node; if (to) a.walkTo(this.floorAt(to)); return a;
  }
  // a little machine: a flat picture standing on the floor, in the same scene as the crew so people pass in front of it and behind it
  async addProp(key, id, url, from, node) {
    if (this.actors.has(key)) return this.actors.get(key);
    const tex = await tex2d(url); if (this.actors.has(key)) return this.actors.get(key);
    const a = new Prop(this, key, id, tex); this.actors.set(key, a); const f = this.floorAt(from); a.place(f[0], f[1]); a.node = node; return a;
  }
  tick(now) {
    if (!this.host?.isConnected) { this.running = false; return; }
    requestAnimationFrame(t => this.tick(t));
    if (document.hidden) { this.last = now; return; }
    // A frame's timestamp can be earlier than the performance.now() taken at mount. Never run time backwards.
    const raw = (now - this.last) / 1000, dt = frameStep(raw); this.last = now; this.t += dt;
    this.slow = raw > .055 ? (this.slow || 0) + 1 : Math.max(0, (this.slow || 0) - 2); if (this.slow > 120 && this.onSlow) { const f = this.onSlow; this.onSlow = null; f(); return; }
    if (this.canvas.clientWidth && Math.abs(this.canvas.width / this.renderer.getPixelRatio() - this.canvas.clientWidth) > 2) this.size();
    this.light(dt);
    for (const [k, mo] of this.motion) { const p = this.props.get(k), s = motionAt(mo.spec, (this.t - mo.t0) * 1000);
      if (!s) { this.motion.delete(k); p.m.position.set(p.px, p.py, 0); p.m.rotation.z = 0; p.m.scale.set(1, 1, 1); p.gm.position.copy(p.m.position); p.gm.rotation.z = 0; p.gm.scale.set(1, 1, 1); continue; }
      p.m.position.set(p.px + s.x / 100 * 2 * this.aspect, p.py + s.y / 100 * 2, 0); p.m.rotation.z = -s.r * Math.PI / 180; p.m.scale.set(s.sx, s.sy, 1); p.gm.position.copy(p.m.position); p.gm.rotation.z = p.m.rotation.z; p.gm.scale.copy(p.m.scale); }
    this.hotLevel += ((this.hotKey ? 1 : 0) - this.hotLevel) * Math.min(1, dt * 14);
    for (const [k, p] of this.props) { const on = this.hotKey === k; p.gm.visible = on && !this.gone.has(k) || (p.glow.uniforms.uHot.value > .02 && !on && false); p.glow.uniforms.uHot.value = on ? this.hotLevel : 0; }
    this.director.update(dt); this.fridge?.update(dt);
    for (const a of this.actors.values()) a.update(dt);
    this.separate(dt);
    this.afterActors?.();
    for (const [k, a] of [...this.actors]) if (a.dead) { this.scene.remove(a.root); this.actors.delete(k); }
    this.draw();
    for (const a of this.actors.values()) a.syncNode();
  }
  // nobody stands inside anybody else: overlapping people ease apart (never onto a blocked cell, never out of a bed or off a stool)
  separate(dt) {
    const A = [...this.actors.values()].filter(a => !a.dead && a.root.visible), k = Math.min(1, dt * 13);
    for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) {
      const R = (A[i].prop ? .3 : .39) + (A[j].prop ? .3 : .39), p = A[i].root.position, q = A[j].root.position; let dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d >= R) continue;
      if (d < 1e-3) { d=.001; dx=d*Math.cos(i*2.4+j); dz=d*Math.sin(i*2.4+j); }
      const pi = A[i].pose, pj = A[j].pose; if (pi && pj) continue;                                   // someone sitting or lying in a bed does not move: the other goes around
      // someone on their way somewhere has right of way: whoever is standing about steps aside, so a walker is never held up for good
      const wi = !!A[i].path, wj = !!A[j].path, one = wi !== wj && !pi && !pj;
      const push = (R - d) * (pi || pj || one ? 1 : .5) * k, ux = dx / d * push, uz = dz / d * push;
      if (!pi && !(one && wi) && this.nav.free([p.x - ux, -(p.z - uz)])) { p.x -= ux; p.z -= uz; } if (!pj && !(one && wj) && this.nav.free([q.x + ux, -(q.z + uz)])) { q.x += ux; q.z += uz; }
    }
  }
  // weights from the game state: flicker in a storm, red pulse in an alarm, warm and dim at dusk
  light(dt) {
    const m = this.mood, t = this.t, set = (g, r, gr, b) => this.target[g]?.set(r, gr, b);
    for (const g of this.groups) set(g, 1, 1, 1);
    if (m === 'dawn') set('window', 1.3, 1.05, .8); if (m === 'dusk') set('window', .6, .38, .25); if (m === 'storm') set('window', .55, .3, .22);
    if (m === 'dawn') { set('key', 1.05, .95, .85); set('warm', 1.1, 1, .85); }
    if (m === 'dusk') { set('key', .55, .42, .35); set('fill', .9, .95, 1.25); set('warm', 1.2, .9, .6); set('ceiling', .8, .7, .55); }
    if (m === 'storm') { const f = .55 + .45 * (Math.sin(t * 23) * Math.sin(t * 7.3) > .55 ? .25 : 1); set('key', .5 * f, .5 * f, .55 * f); set('ceiling', f, f, f); }
    if (this.alarm) { const p = .5 + .5 * Math.sin(t * 5.5); set('ceiling', .35 + .25 * p, .08, .06); set('warm', 1.1, .25 + .15 * p, .2); set('key', .5, .35, .35); }
    if (this.power !== undefined && this.power < 1) for (const g of ['ceiling', 'key', 'warm', 'fill', 'screens']) this.target[g]?.multiplyScalar(this.power);
    const k = Math.min(1, dt * 9); let sumL = 0;
    for (const g of this.groups) this.weights[g].lerp(this.target[g], k);
    this.groups.forEach((g, i) => this.shared.uW.value[i].copy(this.weights[g]));
    // the characters stand in the same light
    const means = this.cfg.means, E = g => { const w = this.weights[g], m = means[g] || [0, 0, 0]; return new T.Color(m[0] * w.x, m[1] * w.y, m[2] * w.z); };
    const amb = ['world', 'ceiling', 'screens', 'lamps'].filter(g => this.weights[g]).reduce((c, g) => c.add(E(g)), new T.Color(0, 0, 0));
    this.hemi.color.copy(amb).multiplyScalar(1); this.hemi.groundColor.copy(amb).multiplyScalar(.45); this.hemi.intensity = CHAR_LIGHT * 1.25;
    const kk = E('key'); this.sun.color.setRGB(Math.max(kk.r, .001), Math.max(kk.g, .001), Math.max(kk.b, .001)); const kl = Math.max(kk.r, kk.g, kk.b) || .001; this.sun.color.multiplyScalar(1 / kl); this.sun.intensity = kl * CHAR_LIGHT * 1.3;
    for (const p of this.fills) { const e = E(p.userData.group); const l = Math.max(e.r, e.g, e.b) || .001; p.color.copy(e).multiplyScalar(1 / l); p.intensity = Math.min(10, l * CHAR_LIGHT * 29); }
    const kShadow = Math.max(0, Math.min(1, kl / Math.max(.001, Math.max(...(means.key || [.1]))))); if (this.floor) this.floor.material.opacity = .42 * Math.min(1, kShadow);
  }
  draw() {
    const r = this.renderer; r.clear(); r.render(this.back, this.ortho); r.clearDepth(); r.render(this.scene, this.cam);
  }
}
const CHAR_LIGHT = 6;
// tighter walking rules for the furnished Codebase rooms: narrower gaps, and no detours off the sides of the picture
const NAV = { meeting: { margin: .2, wing: .3 }, office: { margin: .2, wing: .3 }, lounge: { margin: .2, wing: .3 } };
let BLOB = null;                           // the soft dark spot under every pair of feet, so nobody floats
const blob = () => { if (!BLOB) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 3, 32, 32, 32);
  r.addColorStop(0, 'rgba(0,0,0,.6)'); r.addColorStop(.55, 'rgba(0,0,0,.28)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); BLOB = new T.CanvasTexture(c); }
  const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: BLOB, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .015; m.scale.set(HUMAN * .8, HUMAN * .55, 1); m.renderOrder = 0; return m; };

// ---------------------------------------------------------------- one person
const Q = new T.Quaternion(), Q2 = new T.Quaternion(), V = new T.Vector3(), V2 = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
class Actor {
  constructor(room, key, who, g) {
    this.room = room; this.key = key; this.who = who; this.root = new T.Group(); this.model = T.cloneSkinned(g.scene); this.style = performanceFor(who); this.sc = HUMAN * this.style.size; this.model.scale.setScalar(this.sc); this.root.add(this.model); this.blobMesh = blob(); this.root.add(this.blobMesh); this.root.rotation.order = 'YXZ'; room.scene.add(this.root);
    this.bones = {}; this.model.traverse(o => { if (o.isBone) this.bones[norm(o.name)] = o; if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; if (o.name === 'mouth') this.mouth = o; this.skin(o); } });
    this.model.updateMatrixWorld(true); this.rest = {}; for (const [n, b] of Object.entries(this.bones)) { this.rest[n] = { q: b.getWorldQuaternion(new T.Quaternion()), p: b.position.clone() }; }
    this.mixer = new T.AnimationMixer(this.model); this.clips = {}; for (const c of g.animations) this.clips[c.name] = this.mixer.clipAction(c);
    for (const n of ['startle', 'sit_startle']) this.clips[n] && (this.clips[n].setLoop(T.LoopOnce, 1), this.clips[n].clampWhenFinished = true);
    this.touched = new Map(); this.yaw = 0; this.goalYaw = 0; this.path = null; this.state = null; this.play('idle');
    this.look = new T.Vector3(); this.lookAmt = { yaw: 0, pitch: 0 }; this.eyeJit = { x: 0, y: 0, t: 0 }; this.blink = { next: 1 + Math.random() * 3, t: -1 }; this.face = 'neutral'; this.faceNow = { smile: 0, frown: 0, brow: 0, tilt: 0, lid: .08 };
    this.talk = null; this.hat = 0; this.seed = Math.random() * 100;
    this.travelWeight=0; this.speed=0; this.attention=0; this.emphasis=0; this.speechTime=0;
    for (const name of ['talk','sit_talk','idle','sit']) {
      const action=this.clips[name];
      if (action) action.timeScale=this.style.rhythm;
    }
    if (this.clips.idle) this.clips.idle.time=this.seed%this.clips.idle.getClip().duration;
  }
  skin(o) {
    if (o.name === 'screen') { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const t = new T.CanvasTexture(c); t.flipY = false; t.colorSpace = T.SRGBColorSpace; this.scr = { c, t, last: '' }; o.material = new T.MeshBasicMaterial({ map: t }); o.castShadow = false; this.drawScreen('neutral'); return; }
    const gloss = /eye/.test(o.name), m = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: gloss ? .3 : .82, clearcoat: gloss ? .5 : .04, clearcoatRoughness: .3, sheen: 0 });
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uLut: this.room.shared.uLut, uLR: this.room.shared.uLR });
      sh.uniforms.uExposure = { value: 1 }; sh.fragmentShader = `uniform sampler2D uLut; uniform vec2 uLR; uniform float uExposure;${TONE_FN}\n` + sh.fragmentShader.replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = tone(min(gl_FragColor.rgb * uExposure, diffuseColor.rgb * 1.65 + 0.018));'); };
    o.material = m;
  }
  drawScreen(face) {
    const s = this.scr; if (!s || s.last === face) return; s.last = face; const g = s.c.getContext('2d'); g.fillStyle = '#06161c'; g.fillRect(0, 0, 128, 64); g.strokeStyle = g.fillStyle = '#5ff0d2'; g.lineWidth = 5; g.lineCap = 'round';
    const bad = /worried|angry|sad/.test(face), eye = x => { g.beginPath(); g.arc(x, 26, face === 'surprised' ? 12 : 9, 0, 7); g.fill(); };
    eye(40); eye(88); g.beginPath(); if (face === 'happy') g.arc(64, 40, 14, .15, Math.PI - .15); else if (bad) g.arc(64, 56, 14, Math.PI + .3, -.3); else { g.moveTo(52, 48); g.lineTo(76, 48); } g.stroke(); s.t.needsUpdate = true;
  }
  place(x, z) { this.root.position.set(x, 0, z); this.path = null; this.play('idle'); }
  // sitting at a post (a chair at the table or a desk). Everything they do there is done sitting down.
  get seated() { return this.pose?.kind === 'sit' && this.pose.on; }
  // straight into the chair, no walk: `post` is { x, z, yaw, lift, stand: [x, z] }, stand being where they get up to
  seatNow(post) {
    this.path = null; this.pose = { kind: 'sit', to: [post.x, post.z], lift: post.lift, yaw: post.yaw, from: [...post.stand], k: 1, on: true };
    this.faceYaw = this.goalYaw = this.yaw = post.yaw; this.root.position.set(post.x, post.lift, post.z); this.play('sit', 0);
  }
  walkTo(to, then, keep) {
    if (this.pose?.kind === 'sit') {                                     // get out of the chair first, then go
      this.afterPose = () => this.walkTo(to, then, true); this.setPose(null); return; }
    if (this.focused && !keep) { this.afterFocus = () => this.walkTo(to, then); return; }          // someone is talking to them: carry on afterwards
    if (!keep) this.cancelPlan?.();
    { const s = this.room.nav.snap([to[0], -to[1]]); to = [s[0], -s[1]]; }                  // never end up inside a prop
    const from = [this.root.position.x, this.root.position.z];
    if (Math.hypot(to[0]-from[0],to[1]-from[1]) < .11) {
      if (this.path) { this.path=null; this.then=null; this.play('idle'); }
      then?.(); return;
    }
    const people=[];
    for (const a of this.room.actors.values()) {
      if (a===this || a.dead || !a.root.visible || a.prop) continue;
      const p=a.root.position;
      people.push([p.x,-p.z]);
      if (a.path) { const [x,z]=a.path.at(-1); people.push([x,-z]); }
    }
    const pts = this.room.nav.find([from[0], -from[1]], [to[0], -to[1]],people).slice(1).map(p => [p[0], -p[1]]);
    this.path = pts.length ? pts : [to]; this.then = then; this.play('walk'); this.heading?.(this.path[0][0] - from[0]);
  }
  // a body pose that moves the root: sit on a stool, lie on a bunk. p = { kind, to: [x, z], lift, yaw } or null to get up.
  setPose(p) {
    if (p) { this.pose = { ...p, from: [this.root.position.x, this.root.position.z], k: 0, on: true }; if (p.yaw !== undefined) this.faceYaw = this.goalYaw = p.yaw; this.play(p.kind === 'sit' ? 'sit' : p.kind === 'loaf' && this.clips.loaf ? 'loaf' : 'idle', .5); if (p.kind === 'lie') this.blobMesh.visible = false; }
    else if (this.pose?.on) { this.pose.on = false; if (this.pose.kind!=='bunk') this.play('idle',.42); }
  }
  endPose() { const P = this.pose; if (!P) return; this.bedding?.draw(0); this.blobMesh.material.opacity=1; this.model.scale.setScalar(this.sc); this.root.position.set(P.from[0], 0, P.from[1]); this.root.rotation.x = 0; this.blobMesh.visible = true; this.pose = null; const go = this.afterPose; this.afterPose = null; go?.(); }
  // a mug in the right hand; `sip` plays the drinking clip once
  mug(on) {
    if (!on) { if (this.cup) this.cup.visible = false; this.sipT = 0; return; }
    if (!this.cup) {
      this.cup = cupModel();
      this.root.add(this.cup);
    }
    this.cup.visible = true;
  }
  // something to eat or hold, in the right hand (a kind from fridge.js `foodMesh`), or nothing
  carry(kind) {
    if (this.held) { this.held.visible = false; }
    if (!kind) { if (!this.cup?.visible) this.sipT = 0; return; }
    this.heldKind !== kind && (this.held?.parent?.remove(this.held), this.held = null);
    if (!this.held) { const g = foodMesh(kind); g.scale.setScalar(.55); g.position.set(0, .05, .03); (this.bones.handR || this.bones.forearmR || this.model).add(g); this.held = g; this.heldKind = kind; }
    this.held.visible = true;
  }
  sip(on) { if (on) this.sipT = 2.5; }                       // the clip brings the arm down by itself
  play(name, fade = .3) {
    const a = this.clips[name]; if (!a || this.clip === name) return; const old = this.clips[this.clip]; this.clip = name; a.reset().fadeIn(fade).play(); old && old.fadeOut(fade);
  }
  say(text,rate,voice) {
    if (voice?.cancelled) return;
    this.talk = { track: voice ? voiceMouth(voice.beats) : visemes(text,rate), voice, t: 0 };
    if (!this.path && !this.pose && !this.reacting) this.play('talk');
  }
  react(kind = 'startle', ms = 700) {
    if (this.pose) { this.gesture = { kind, t: 0, len: ms / 1000 }; return; }                  // in a chair: acting() picks the seated version
    if (this.clips[kind]) { this.reacting = kind; this.play(kind, .18); setTimeout(() => { this.reacting = null; if (this.clip === kind) this.play(this.talk ? 'talk' : 'idle'); }, ms); } }
  // which clip the arms are doing: in a chair everything has its own seated version
  acting(dt) {
    if (this.typing > 0) this.typing -= dt;
    if (this.gesture) { this.gesture.t += dt; if (this.gesture.t > this.gesture.len) this.gesture = null; }
    if (this.sipT > 0) this.sipT = Math.max(0,this.sipT-dt);
    if (this.path || this.who === 'biscuit') return;
    if (this.seated) { const k = this.gesture ? `sit_${this.gesture.kind}` : this.sipT > 0 ? 'sit_sip' : this.talk ? 'sit_talk' : this.typing > 0 ? 'sit_type' : 'sit'; this.play(this.clips[k] ? k : 'sit', .25); }
    else if (!this.pose) { if (this.sipT > 0) this.play('sip', .25); else if (this.clip === 'sip') this.play(this.talk ? 'talk' : 'idle'); }
  }
  update(dt) {
    // walking
    const walk=this.clips.walk;
    if (!this.path) this.speed=0;
    this.walked = this.path ? (this.walked || 0) + dt : 0;
    if (this.walked > 25) { const end = this.path.at(-1); this.root.position.set(end[0], 0, end[1]); this.path = [end]; this.walked = 0; }
    if (this.path) {
      const p=this.root.position, tgt=this.path[0], dx=tgt[0]-p.x, dz=tgt[1]-p.z, d=Math.hypot(dx,dz);
      this.goalYaw=Math.atan2(dx,dz);
      const turn=Math.atan2(Math.sin(this.goalYaw-this.yaw),Math.cos(this.goalYaw-this.yaw));
      this.turn=turn;
      const pace=this.who.startsWith('you') ? 2.27 : this.style.pace;
      const brake=this.path.length>1 ? 1 : Math.min(1,Math.sqrt(d/.34));
      this.speed+=(pace*brake-this.speed)*eased(dt,12);
      const step=Math.min(d,this.speed*dt*Math.max(.08,Math.cos(turn)));
      if (walk && dt>0) {
        const duration=walk.getClip().duration;
        const travel=step/this.style.stride;
        walk.timeScale=travel*duration/dt;
        // Cross a heel contact once per half-cycle, even on a slow frame.
        const phase=walk.time/duration;
        const foot=heelContact(phase,travel);
        if (foot!==null && this.speed>.36) {
          footfall(this.who,this.room.slug,foot);
        }
      }
      if (d-step<.012) {
        p.x=tgt[0]; p.z=tgt[1]; this.path.shift();
        if (!this.path.length) {
          this.path=null; this.speed=0; this.goalYaw=this.faceYaw ?? 0;
          this.play(this.talk ? 'talk' : 'idle',.17);
          const after=this.then; this.then=null; after?.();
        }
      } else { p.x+=dx/d*step; p.z+=dz/d*step; }
    }
    if (!this.pose && !this.path && !this.room.nav.free([this.root.position.x, -this.root.position.z])) { const s = this.room.nav.snap([this.root.position.x, -this.root.position.z]), k = Math.min(1, dt * 4); this.root.position.x += (s[0] - this.root.position.x) * k; this.root.position.z += (-s[1] - this.root.position.z) * k; }   // nobody stays inside a prop
    const delta=this.goalYaw-this.yaw;
    const dy=Math.atan2(Math.sin(delta),Math.cos(delta));
    this.yaw += dy*eased(dt,this.path?10:6); this.root.rotation.y = this.yaw;
    const P = this.pose;
    if (P?.kind==='bunk') {
      if (!P.on) P.elapsed+=dt;
      if (P.elapsed>.41) this.play(P.elapsed<1.1 ? 'sit' : 'idle',.44);
    } else if (P) {
      P.k=Math.max(0,Math.min(1,P.k+(P.on ? dt : -dt)/.56));
      if (!P.on && !P.k) this.endPose();
      else { const k=ease(0,1,P.k); this.root.position.set(P.from[0] + (P.to[0] - P.from[0]) * k, (P.lift || 0) * k, P.from[1] + (P.to[1] - P.from[1]) * k); this.root.rotation.x = P.kind === 'lie' ? -Math.PI / 2 * k : 0; } }
    if (this.pose && P.kind === 'loaf' && !this.clips.loaf) { const br = 1 + Math.sin(this.room.t * 2.2) * .012 * P.k; this.model.scale.set(this.sc * (1 + .1 * P.k), this.sc * (1 - .42 * P.k) * br, this.sc * (1 + .06 * P.k)); }
    // the mixer only writes a bone when its animated value changes, so give back what we bent last frame first
    for (const [n, o] of this.touched) { this.bones[n].quaternion.copy(o.q); this.bones[n].position.copy(o.p); } this.touched.clear();
    this.acting(dt);
    this.mixer.update(dt);
    if (this.talk) {
      const {voice,track}=this.talk;
      this.talk.t=voice ? voice.elapsed()/1000 : this.talk.t+dt;
      this.speechTime=this.talk.t;
      if (voice?.cancelled || this.talk.t>track.length+.18) {
        this.talk=null;
        if (!this.path && !this.pose && !this.reacting) this.play('idle');
      }
    }
    this.root.updateMatrixWorld(true);
    if (P?.kind==='bunk') {
      // Rotate about the current hip socket so the actor stays on the mattress
      // as the sit clip folds the knees, then transfer weight to the floor.
      const [x,z]=P.from;
      const frame=riseAt(P.elapsed,x,z,.66*this.style.size/.92);
      if (frame.done) {
        this.endPose(); this.root.rotation.y=this.yaw=this.goalYaw;
      } else {
        this.root.rotation.set(frame.pitch,frame.yaw,0,'YXZ');
        const hip=this.bones.hips.getWorldPosition(new T.Vector3()).sub(this.root.position);
        this.root.position.set(frame.x,frame.y,frame.z).sub(hip);
        this.bedding?.draw(frame.tuck,this.room.t);
        this.blobMesh.visible=frame.shadow>.01;
        this.blobMesh.material.opacity=frame.shadow;
        this.root.updateMatrixWorld(true);
        const roll=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),frame.curl*.93);
        this.rot('head',roll);
        this.rot('forearmR',new T.Quaternion().setFromAxisAngle(UP,frame.curl*.8));
      }
    }
    this.procedural(dt);
    if (this.cup?.visible) carryCup(this);
  }
  // rotate a bone by a rotation given in world space, about its own origin
  hold(n, b) { if (!this.touched.has(n)) this.touched.set(n, { q: b.quaternion.clone(), p: b.position.clone() }); }
  rot(name, qw) { const b = this.bones[name]; if (!b) return; this.hold(name, b); b.getWorldQuaternion(Q); b.parent.getWorldQuaternion(Q2).invert(); b.quaternion.copy(Q2.multiply(qw.clone().multiply(Q))); b.updateMatrixWorld(true); }
  move(name, v) { const b = this.bones[name]; if (!b) return; this.hold(name, b); b.parent.getWorldQuaternion(Q).invert(); b.position.add(V2.copy(v).applyQuaternion(Q).divideScalar(HUMAN)); b.updateMatrixWorld(true); }
  fromRest(name) { const b = this.bones[name]; return b.getWorldQuaternion(new T.Quaternion()).multiply(this.rest[name].q.clone().invert()); }
  procedural(dt) {
    const room = this.room, head = this.bones.head; if (!head) return;
    this.attention+=((this.lookAt?1:0)-this.attention)*eased(dt,5);
    this.emphasis+=((this.talk?1:0)-this.emphasis)*eased(dt,11);
    this.travelWeight+=((this.path ? Math.min(1,this.speed/this.style.pace) : 0)-(this.travelWeight || 0))*eased(dt,14);
    if (!this.pose || this.seated || this.pose.kind==='loaf') {
      const pose=actingPose(this.who,room.t,this.seed,this.speechTime,this.face,this.attention,this.emphasis);
      const facing=this.root.quaternion;
      const bend=(bone,x,z)=>{
        if (!this.bones[bone]) return;
        const turn=new T.Quaternion().setFromEuler(new T.Euler(x,0,z));
        this.rot(bone,turn.premultiply(facing).multiply(facing.clone().invert()));
      };
      if (this.who==='biscuit') {
        bend('tail1',0,pose.tail);
        bend('tail2',0,pose.tail*.65);
      } else {
        const walk=this.clips.walk;
        if (walk && this.travelWeight>.002 && !this.pose) {
          const step=gait(walk.time/walk.getClip().duration,this.travelWeight,this.turn || 0,['wick','pim'].includes(this.who));
          // Keep one boot grounded as the other swings. The short-legged crew
          // bounce on the passing stride and plant both feet on the downbeat.
          const l=this.bones.footL, r=this.bones.footR;
          const low=l && r ? Math.min(l.matrixWorld.elements[13],r.matrixWorld.elements[13]) : 0;
          const contact=low>0 && low<.28 ? Math.max(-.064,Math.min(.016,
            (this.who==='pim'||this.who==='wick' ? .024 : this.sc*.136)-low)) : 0;
          this.move('hips',V.set(step.shift,step.bob+contact*this.travelWeight,0).applyQuaternion(facing));
          bend('spine',step.lean,step.bank);
          this.rot('chest',new T.Quaternion().setFromAxisAngle(UP,step.twist));
          bend('head',-step.lean*.66,-step.bank*.65);
        }
        if (this.pose?.kind==='sit') {
          const weight=Math.sin(Math.PI*this.pose.k);
          if (this.who==='wick') {
            const swing=.22*Math.sin(5*room.t)*this.pose.k;
            bend('thighR',swing-.34,0);
            bend('thighL',-swing-.34,0);
          }
          bend('spine',weight*.34,0);
          bend('head',-weight*.18,0);
        }
        if (this.task) {
          const {bend:lean=0,nod=0,tilt=0,arm=0} = this.task(room.t);
          bend('spine',lean,tilt);
          bend('head',nod,0);
          bend('upper_armL',-arm*.65,arm*.54);
          bend('forearmL',-arm*.8,0);
        }
        bend('spine',pose.bend,pose.shift);
        if (pose.lift) this.move('chest',V.set(0,pose.lift,0));
        if (!this.path && !this.gesture && !this.reacting && !this.sipT && pose.hand>.0001) {
          bend('upper_armL',-pose.hand*.54,pose.hand);
          bend('forearmL',-pose.hand*.48,-pose.hand*.28);
        }
      }
      bend('head',pose.nod,pose.tilt);
    }
    // where to look: at the pointer if it is over the room, else at the player (the camera) with a slow wander
    const target = this.path ? new T.Vector3().set(0,1.4,3).applyQuaternion(this.root.quaternion).add(this.root.position) : this.lookAt || room.pointerWorld || room.cam.position, hp = head.getWorldPosition(V.clone());
    const inv = new T.Quaternion().copy(this.root.getWorldQuaternion(Q)).invert(), d = target.clone().sub(hp).applyQuaternion(inv);
    let yaw = Math.atan2(d.x, d.z), pitch = Math.atan2(d.y, Math.hypot(d.x, d.z)); const lim = (v, m) => Math.max(-m, Math.min(m, v));
    const lying = this.pose?.kind === 'bunk' ? ease(.48,1.14,this.pose.elapsed) : this.pose?.kind === 'lie' ? 0 : 1, want = { yaw: lim(yaw, .95) * (this.talk || this.lookAt || room.pointerWorld ? 1 : .55) * lying, pitch: lim(pitch, .4) * .8 * lying };
    this.lookAmt.yaw += (want.yaw - this.lookAmt.yaw) * Math.min(1, dt * 5); this.lookAmt.pitch += (want.pitch - this.lookAmt.pitch) * Math.min(1, dt * 5);
    const right = V2.set(1, 0, 0).applyQuaternion(this.root.getWorldQuaternion(Q2));
    const qy = new T.Quaternion().setFromAxisAngle(UP, this.lookAmt.yaw), qp = new T.Quaternion().setFromAxisAngle(right, -this.lookAmt.pitch);
    this.rot('head', qy.clone().multiply(qp).slerp(new T.Quaternion(), .35)); this.rot('neck', new T.Quaternion().slerp(qy, .3));
    // eyes: aim at the target inside the head, with small darts
    const jit = this.eyeJit; jit.t -= dt; if (jit.t < 0) { jit.t = .4 + Math.random() * 1.6; jit.x = (Math.random() - .5) * .08; jit.y = (Math.random() - .5) * .05; }
    for (const n of ['eyeL', 'eyeR']) { const b = this.bones[n]; if (!b) continue; const ep = b.getWorldPosition(V.clone()), want = target.clone().sub(ep).normalize();
      const fw = new T.Vector3(0, 0, 1).applyQuaternion(this.fromRest('head')), q = new T.Quaternion().setFromUnitVectors(fw, want), ang = 2 * Math.acos(Math.min(1, Math.abs(q.w)));
      if (ang > .45) q.slerp(new T.Quaternion(), 1 - .45 / ang); q.multiply(new T.Quaternion().setFromEuler(new T.Euler(jit.y, jit.x, 0))); this.rot(n, q); }
    // face
    const f = faceFor(this.face), fn = this.faceNow, k = Math.min(1, dt * 8); for (const key of ['smile', 'frown', 'brow', 'tilt', 'lid']) fn[key] += (f[key] - fn[key]) * k; this.drawScreen?.(this.face);
    const bl = this.blink; bl.next -= dt; if (bl.next < 0 && bl.t < 0) { bl.t = 0; bl.next = 2 + Math.random() * 4; } let closed = 0; if (bl.t >= 0) { bl.t += dt; closed = Math.sin(Math.min(1, bl.t / .16) * Math.PI); if (bl.t > .16) bl.t = -1; }
    const lid = Math.min(1, Math.max(fn.lid, closed)), axisX = new T.Vector3(1, 0, 0).applyQuaternion(this.fromRest('head')), axisZ = new T.Vector3(0, 0, 1).applyQuaternion(this.fromRest('head')), upW = new T.Vector3(0, 1, 0).applyQuaternion(this.fromRest('head'));
    for (const n of ['lidL', 'lidR']) this.rot(n, new T.Quaternion().setFromAxisAngle(axisX, lid * 1.72));
    for (const [n, s] of [['browL', 1], ['browR', -1]]) { this.move(n, upW.clone().multiplyScalar((fn.brow * .028) * 1)); this.rot(n, new T.Quaternion().setFromAxisAngle(axisZ, fn.tilt * .5 * s)); }
    if (this.mouth?.morphTargetInfluences) { const dict = this.mouth.morphTargetDictionary, inf = this.mouth.morphTargetInfluences, m = this.talk ? mouthAt(this.talk.track, this.talk.t) : { open: 0, oh: 0, wide: 0 };
      const set = (n, v) => { if (dict[n] !== undefined) inf[dict[n]] += (v - inf[dict[n]]) * eased(dt,42); };
      set('open', Math.max(m.open, f.open || 0)); set('oh', m.oh); set('wide', m.wide); set('smile', fn.smile * (1 - m.oh * .6)); set('frown', fn.frown);
      set('blink',Math.max(closed,Math.min(1,fn.lid*1.25-.16)));
      set('browUp',Math.max(0,fn.brow)); set('browDown',Math.max(0,-fn.brow));
      set('tilt',fn.tilt);
      const gaze=Math.max(-1, Math.min(1, this.lookAmt.yaw*1.6+jit.x));
      set('glanceL',Math.max(0,-gaze)); set('glanceR',Math.max(0,gaze));
    }
  }
  // the DOM button that sits over the person follows them
  syncNode() {
    const n = this.node; if (!n || !n.isConnected) return; const room = this.room, host = room.host; if (!host) return;
    const feet = this.root.position.clone(), top = this.bones.head ? this.bones.head.getWorldPosition(V.clone()) : feet.clone().setY(1.95 * HUMAN), a = room.screenOf(feet), b = room.screenOf(top.setY(top.y + (this.bones.head ? (this.who==='wick' || this.who==='pim' ? .79 : .56) * this.sc : 0))), hpx = Math.abs(a[1] - b[1]) / 100 * (host.clientHeight || 1);
    n.style.left = `${a[0]}%`; n.style.top = `${a[1]}%`; n.style.zIndex = String(Math.round(a[1] * 10)); n.style.setProperty('--sh', `${hpx.toFixed(0)}px`); n.style.setProperty('--sw', `${(hpx * .42).toFixed(0)}px`); n._at = a;
  }
}

// ---------------------------------------------------------------- a little machine
let GLOW = null;
const glowTex = () => GLOW ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.3, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
const tex2d = url => new Promise((ok, no) => new T.TextureLoader().load(url, t => { t.colorSpace = T.SRGBColorSpace; ok(t); }, undefined, no));
// where each one's lamps are in its picture (fractions of the frame) and how they behave
const LAMPS = { scrub: [[.37, .77, '#7fffe0', .07, 'on'], [.45, .76, '#7fffe0', .07, 'on'], [.615, .497, '#ffd23a', .08, 'blink']], trundle: [[.375, .725, '#ffe58a', .06, 'on'], [.458, .725, '#ffe58a', .06, 'on']], pip: [[.41, .69, '#8ff0ff', .1, 'pulse']] };
const PROP_H = 1.25, PROP_SPEED = .35, SPEED = { null: .6, snowman: .2 }, SIZE = { null: .95, snowman: 1.1 };
// roaming things that are also a find in the room: their clickable spot follows them (ROOM_SPOTS entry and button)
const FOLLOW = { null: ['power', 'hamster'], snowman: ['cold-store', 'snowman'] };                      // frame height in room units; a slow glide
class Prop {
  constructor(room, key, id, tex) {
    this.room = room; this.key = key; this.who = id; this.prop = true; this.root = new T.Group(); this.bb = new T.Group(); this.root.add(this.bb); this.path = null; this.t = Math.random() * 9;
    const W = PROP_H * tex.image.width / tex.image.height, m = new T.Mesh(new T.PlaneGeometry(W, PROP_H), new T.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: .03 }));
    m.scale.setScalar(SIZE[id] || 1); m.position.y = PROP_H * .38 * (SIZE[id] || 1); m.frustumCulled = false; this.bb.add(m); this.mat = m.material;               // the feet are 88% of the way down the frame
    this.lamps = (LAMPS[id] || []).map(([u, v, col, r, mode]) => { const g = new T.Mesh(new T.PlaneGeometry(r * W * 2, r * W * 2), new T.MeshBasicMaterial({ map: glowTex(), color: col, transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
      g.position.set((u - .5) * W, (.5 - v) * PROP_H, .01); m.add(g); return { g, mode, ph: Math.random() * 6 }; });
    this.facing = this.fx = 1; room.scene.add(this.root); this.clips = {}; this.dir = {}; this.face = 'neutral';
  }
  place(x, z) { this.root.position.set(x, 0, z); this.path = null; }
  play() {} say() {} react() {} endPose() {}
  // heading is set once when a move starts and kept, so it never flips back and forth
  heading(dx) { if (Math.abs(dx) > .5) this.facing = dx > 0 ? 1 : -1; }
  walkTo(to, then, keep) { return Actor.prototype.walkTo.call(this, to, then, keep); }
  update(dt) {
    this.t += dt;
    if (this.path) {
      const p = this.root.position, tgt = this.path[0], dx = tgt[0] - p.x, dz = tgt[1] - p.z, d = Math.hypot(dx, dz), step = (SPEED[this.who] || PROP_SPEED) * dt;
      if (d <= step) { p.x = tgt[0]; p.z = tgt[1]; this.path.shift(); if (!this.path.length) { this.path = null; const t = this.then; this.then = null; t?.(); } }
      else { p.x += dx / d * step; p.z += dz / d * step; }
    }
    if (this.who === 'null') { const mv = this.path ? 1 : 0; this.mw = (this.mw || 0) + (mv - (this.mw || 0)) * Math.min(1, dt * 4); this.bb.children[0].rotation.z = Math.sin(this.t * 7) * .09 * this.mw; this.bb.children[0].position.y = PROP_H * .38 * SIZE.null + Math.abs(Math.sin(this.t * 7)) * .03 * this.mw; }
    this.fx += (this.facing - this.fx) * Math.min(1, dt * 5); this.bb.scale.x = Math.abs(this.fx) < .05 ? .05 : this.fx; this.bb.quaternion.copy(this.room.cam.quaternion);
    const m = this.room.mood, k = m === 'dusk' ? .66 : m === 'storm' ? .58 : 1, al = this.room.alarm ? .72 : 1; this.mat.color.setRGB(k, k * al, k * al);
    for (const L of this.lamps) { const s = L.mode === 'blink' ? (Math.sin(this.t * 2.6 + L.ph) > .55 ? 1 : .08) : L.mode === 'pulse' ? .55 + .45 * Math.sin(this.t * 1.7 + L.ph) : .8 + .2 * Math.sin(this.t * .9 + L.ph); L.g.material.opacity = s * (k < 1 ? 1 : .85); }
  }
  syncNode() {
    const n = this.node; if (!n || !n.isConnected) return; const room = this.room, host = room.host; if (!host) return;
    const feet = this.root.position.clone(), top = feet.clone().setY(PROP_H * .42), a = room.screenOf(feet), b = room.screenOf(top.setY(top.y + (this.bones.head ? (this.who==='wick' || this.who==='pim' ? .79 : .56) * this.sc : 0))), hpx = Math.abs(a[1] - b[1]) / 100 * (host.clientHeight || 1);
    n.style.left = `${a[0]}%`; n.style.top = `${a[1]}%`; n.style.zIndex = String(Math.round(a[1] * 10)); n.style.setProperty('--sh', `${hpx.toFixed(0)}px`); n.style.setProperty('--sw', `${(hpx * 1.3).toFixed(0)}px`); n._at = a;
    const f = FOLLOW[this.who]; if (f && room.slug === f[0]) { const sz = SIZE[this.who] || 1, mid = [a[0], (a[1] + b[1]) / 2 - (a[1] - b[1]) * (.5 - sz * .5) * 0], hh = Math.abs(a[1] - b[1]) * sz * 1.7, ww = hh * (host.clientHeight || 1) / (host.clientWidth || 1) * .95;
      const rec = ROOM_SPOTS[f[0]]?.[f[1]]; if (rec) { rec[0] = a[0]; rec[1] = a[1] - hh * .42; rec[2] = ww; rec[3] = hh; const btn = host.closest('.room-view')?.querySelector(`#spot-${f[1]}`); if (btn) { btn.style.left = `${rec[0]}%`; btn.style.top = `${rec[1]}%`; btn.style.width = `${ww}%`; btn.style.height = `${hh}%`; } } }
  }
}

// ---------------------------------------------------------------- loading
const rooms = new Map();
// Retain a few recent rooms for quick backtracking without one GPU context per deck.
export function trimStages(current) {
  for (const [id,ready] of rooms) {
    if (rooms.size <= 4) break;
    if (id === current) continue;
    rooms.delete(id);
    ready.then(r => {
      if (r.host?.isConnected) return;
      r.unmount(); r.renderer.dispose(); r.renderer.forceContextLoss();
    }).catch(() => {});
  }
}
export async function acquire(slug) {
  if (!rooms.has(slug)) rooms.set(slug, (async () => {
    const cfg = await jget(asset(slug, 'stage/stage.json'));
    const [passes, proxy] = await Promise.all([Promise.all(cfg.groups.map(g => tex(asset(slug, `stage/pass-${g}.webp`), true))), gltf(asset(slug, 'stage/proxy.glb'))]);
    const keys = (ROOM_LAYERS[slug] || []), maps = await Promise.all(keys.map(k => tex(asset(slug, `${k}.png`), false)));
    const room = new Room(slug, cfg, passes, keys.map((k, i) => [k, maps[i]]), proxy);
    window.__stage = room; return room;
  })());
  return rooms.get(slug);
}
export { Room, HUMAN };
