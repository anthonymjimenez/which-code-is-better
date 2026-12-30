// The Director: small, deterministic life for the crew standing in a room.
// Each person has a seeded stream of choices, so a room never plays the same scene twice in a row but the same person always has the same habits.
// What people do: drift about their post, wave at a newcomer or at someone passing, walk over to a neighbour to talk, gather in threes,
// look closely at a thing in the room, and use the room (coffee and the stools in the kitchen, a bunk in quarters).
// Everything is a "plan": a list of steps (walk, face, hold, pose, say) that the loop below plays one at a time.
import { ROOM_SPOTS } from '../room-spots.js';
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const rng = seed => () => (seed = Math.imul(seed ^ (seed >>> 15), 2246822507) + 1013904223 >>> 0) / 4294967296;
const CHAT = ['mm, yeah, right', 'oh, did you see that', 'no, no, I think it was fine', 'okay, okay, okay', 'ha, that again', 'you first, I insist', 'is it Friday yet', 'I blame the cache', 'that was never in the spec', 'tell Okafor, not me', 'we should write that down', 'it works on my rover'];
const moodFace = (mood, alarm) => alarm || mood === 'storm' ? 'worried' : mood === 'dusk' ? 'tired' : mood === 'dawn' ? 'happy' : 'neutral';
const UP = Math.PI;                                  // facing into the picture (away from the player)

// Places a room offers, in percent of the picture (floor points in front of things). Rooms without an entry still get "look closely at something".
const SITES = {
  lounge: { cat: [{at:[78,84],lift:.018,key:'warm-floor'}] },
  kitchen: { coffee: [[58.5, 69], [45, 69]], seats: [[55.7, 85.3], [76.2, 85.3]], seatLift: .44, cat: [{ at: [55.7, 85.3], lift: .56, key: 'seat0', up: 1 }] },
  quarters: { beds: [{ at: [23, 64], lift: .94 }], seats: [[32.1, 79.7]], seatLift: .31, cat: [{ at: [48, 77], lift: .06, key: 'rug' }, { at: [23, 64], lift: .86, key: 'bed', up: 1 }] },
};
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);

export class Director {
  streams = new Map();
  constructor(room) { this.room = room; this.mood = 'neutral'; this.greeted = new Set(); this.t = 0; this.taken = new Map(); this.waved = new Map(); this.nextGroup = 18 + Math.random() * 20; }
  // The room is cached between visits, but its actors are rebuilt. Keep
  // the stream, never an old actor, so a return doesn't replay the same plan.
  habits(key) {
    if (!this.streams.has(key)) this.streams.set(key,rng(hash(this.room.slug+key)));
    const r=this.streams.get(key);
    return {r,wait:2+r()*4,hold:0,spoke:0};
  }
  setMood(mood, alarm) { this.mood = moodFace(mood, alarm); }
  pos(a) { return [a.root.position.x, a.root.position.z]; }
  free(a) { return !a.dead && !a.plan && !a.path && !a.reacting && !a.talk && !a.pose && !a.dhold; }
  clear(pt, but) { return this.room.nav.free([pt[0], -pt[1]]) && [...this.room.actors.values()].every(b => b === but || b.dead || !b.root.visible || dist(this.pos(b), pt) > .9 && !(b.path && dist(b.path.at(-1), pt) < .9)); }
  at(px, py) { const f = this.room.floorAt([px, py]), s = this.room.nav.snap([f[0], -f[1]]); return [s[0], -s[1]]; }       // a floor point, moved off any prop
  raw(px, py) { return this.room.floorAt([px, py]); }

  // ---- plans
  start(a, steps, occ) {
    const d = a.dir; a.plan = [...steps, { walk: a.home, face: null }]; a.planOcc = occ; if (occ) this.taken.set(occ, a);
    a.cancelPlan = () => { if (occ) this.taken.get(occ) === a && this.taken.delete(occ); a.plan = null; a.cancelPlan = null; a.endPose(); a.mug(false); a.carry?.(null); if (a.fridgeOpen) { a.fridgeOpen = false; this.room.fridge?.close(); } a.planFace = null; };
    d.wait = 6 + d.r() * 8;
  }
  run(a, dt) {
    const s = a.plan[0]; if (!s) { a.cancelPlan(); return; }
    if (!s.on) {
      s.on = 1; s.left = s.hold || 0; s.el = 0; a.planFace = s.face === undefined ? a.planFace : s.face;
      if (s.yaw !== undefined) a.faceYaw = a.goalYaw = s.yaw;
      if (s.do) s.do(a); if (s.clip) a.play(s.clip); if (s.mug !== undefined) a.mug(s.mug); if (s.sip !== undefined) a.sip(s.sip);
      if (s.pose !== undefined) a.setPose(s.pose); if (s.react) a.react(s.react, s.hold ? s.hold * 1000 : 900);
      if (s.walk) { a.walkTo(s.walk, null, true); s.walking = 1; }
      if (s.walk && !a.path) s.walking = 0;
    }
    if (a.path || a.afterPose) return;                                   // walking, or still getting out of a chair
    s.el += dt; for (const e of s.say || []) if (!e.done && s.el >= e[0]) { e.done = 1; a.say(e[1]); }
    for (const e of s.sips || []) if (!e.done && s.el >= e.t) { e.done = 1; a.sip(true); setTimeout(() => a.sip(false), 1500); }
    if (s.el >= s.left) { if (s.clip && s.clip !== 'idle' && !s.keep) a.play('idle'); a.plan.shift(); }
  }
  // a ring of floor points around c for n people, or null when one is blocked
  ring(c, n, r, a0 = 0) {
    const out = []; for (let i = 0; i < n; i++) { const t = a0 + i * 2 * Math.PI / n, p = [c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r * .8]; if (!this.room.nav.free([p[0], -p[1]])) return null; out.push(p); }
    return out;
  }
  talkPlan(a, ring, i, c, turns, r) {
    const n = ring.length, say = []; for (let k = i; k < turns; k += n) say.push([1.1 + k * 2.7, CHAT[Math.floor(r() * CHAT.length)]]);
    return [{ walk: ring[i] }, { yaw: Math.atan2(c[0] - ring[i][0], c[1] - ring[i][1]), hold: 1.4 + turns * 2.7, face: 'happy', say, react: i === 0 ? 'wave' : undefined }];
  }
  gather(folk, r) {
    const n = folk.length, cs = folk.map(a => this.pos(a)), c = [cs.reduce((s, p) => s + p[0], 0) / n, cs.reduce((s, p) => s + p[1], 0) / n], ring = this.ring(c, n, n === 2 ? .58 : .9, r() * 6);
    if (!ring || ring.some(p => !this.clear(p, null) && folk.every(f => dist(this.pos(f), p) > .6))) return false;
    const turns = n + 1 + Math.floor(r() * 3);
    folk.forEach((a, i) => this.start(a, this.talkPlan(a, ring, i, c, turns, r)));
    return true;
  }

  // ---- what a person can do in this room
  // Biscuit is a cat: she curls up in a warm or high place when there is one (a rug, a bunk, a stool), else loafs on a quiet bit of floor near her post
  catRoutine(a, d) {
    const site = SITES[this.room.slug], r = d.r, opts = (site?.cat || []).filter(c => !this.taken.has(c.key));
    const c = opts.length && r() < .75 ? opts[Math.floor(r() * opts.length)] : null;
    if (c) {
      const to = this.raw(...c.at), near = this.at(c.at[0] + (c.up ? 7 : 0), c.at[1] + (c.up ? 6 : 4));
      this.start(a, [{ walk: near }, { pose: { kind: 'loaf', to, lift: c.lift, yaw: UP }, hold: 16 + r() * 16, face: 'asleep' }, { pose: null, hold: 1.2, face: 'neutral' }], c.key); return true;
    }
    const pt = [a.home[0] + (r() - .5) * 2.2, a.home[1] + (r() - .5) * 1.4];
    if (!this.clear(pt, a)) return null;
    this.start(a, [{ walk: pt }, { pose: { kind: 'loaf', to: pt, lift: 0, yaw: r() * 6.28 }, hold: 10 + r() * 12, face: 'asleep' }, { pose: null, hold: 1, face: 'neutral' }]); return true;
  }
  routine(a, d) {
    if (a.who === 'biscuit') return this.catRoutine(a, d);
    const room = this.room, site = SITES[room.slug], r = d.r, plan = [];
    const fr = room.fridge;
    if (fr && !this.taken.has('fridge') && fr.left().length && r() < .4) {          // the fridge: open it, take something, close it, eat it on a stool
      const st = fr.stand(), s = room.nav.snap([st[0], -st[1]]), pt = [s[0], -s[1]];
      if (!this.clear(pt, a)) return null;
      plan.push({ walk: pt }, { yaw: UP, hold: .7, face: 'neutral', clip: 'idle' },
        { do: x => { fr.open(); x.fridgeOpen = true; }, hold: 1.5, face: 'thinking', clip: 'point' },
        { do: x => { const f = fr.take(); if (f) { x.carry(f.kind); x.say(f.say); } }, hold: 1.6, face: 'happy', clip: 'idle' },
        { do: x => { fr.close(); x.fridgeOpen = false; }, hold: .9 });
      const site2 = SITES.kitchen, seat = site2.seats.map((q, i) => [q, 'seat' + i]).filter(([, k]) => !this.taken.has(k))[0];
      if (seat && r() < .7) { const [pt2, k] = seat, to = this.raw(...pt2); plan.push({ walk: this.at(pt2[0], pt2[1] + 5) }, { pose: { kind: 'sit', to, lift: site2.seatLift, yaw: UP }, hold: 8 + r() * 4, face: 'happy', sips: [{ t: 2 }, { t: 4.5 }, { t: 7 }] }, { pose: null, hold: 1, face: 'neutral' }); this.start(a, [...plan, { do: x => x.carry(null) }], 'fridge'); return true; }
      plan.push({ hold: 5, face: 'happy', sips: [{ t: 1.5 }, { t: 3.5 }] }); this.start(a, [...plan, { do: x => x.carry(null) }], 'fridge'); return true;
    }
    if (site?.coffee && r() < .6) {                                   // coffee, then a stool if there is one, else lean and sip
      const pt = this.at(...site.coffee[Math.floor(r() * site.coffee.length)]);
      if (!this.clear(pt, a)) return null;
      plan.push({ walk: pt }, { yaw: UP, hold: 3, face: 'thinking', clip: 'point' }, { clip: 'idle', mug: true, hold: .8, face: 'happy' });
      const seat = site.seats.map((s, i) => [s, 'seat' + i]).filter(([, k]) => !this.taken.has(k))[0];
      if (seat && r() < .75) { const [pt2, k] = seat, to = this.raw(...pt2); plan.push({ walk: this.at(pt2[0], pt2[1] + 5) }, { pose: { kind: 'sit', to, lift: site.seatLift, yaw: UP }, hold: 7 + r() * 5, face: 'happy', sips: [{ t: 2 }, { t: 5.5 }, { t: 9 }] }, { pose: null, hold: 1, face: 'neutral' }); this.start(a, [...plan, { mug: false }], k); return true; }
      plan.push({ hold: 6, face: 'happy', sips: [{ t: 1.5 }, { t: 4 }] }); this.start(a, [...plan, { mug: false }]); return true;
    }
    if (site?.beds && !this.taken.has('bed') && r() < .6) {            // a lie down
      const b = site.beds[0], to = this.raw(...b.at); plan.push({ walk: this.at(b.at[0] + 10, b.at[1] + 6) }, { pose: { kind: 'lie', to, lift: b.lift, yaw: Math.PI / 2 }, hold: 14 + r() * 10, face: 'asleep' }, { pose: null, hold: 1.2, face: 'tired' });
      this.start(a, plan, 'bed'); return true;
    }
    if (site?.seats && r() < .5) { const k = 'seat0'; if (!this.taken.has(k)) { const [px, py] = site.seats[0], to = this.raw(px, py); this.start(a, [{ walk: this.at(px, py + 5) }, { pose: { kind: 'sit', to, lift: site.seatLift, yaw: UP }, hold: 8 + r() * 6, face: 'thinking' }, { pose: null, hold: 1 }], k); return true; } }
    const spots = Object.entries(ROOM_SPOTS[room.slug] || {});              // go and have a good look at something
    if (!spots.length) return null;
    const [, [cx, cy, , h]] = spots[Math.floor(r() * spots.length)], pt = this.at(Math.max(6, Math.min(94, cx)), Math.min(88, cy + h / 2 + 5));
    if (!this.clear(pt, a)) return null;
    this.start(a, [{ walk: pt }, { yaw: UP, hold: 1.2, face: 'thinking', clip: 'point' }, { hold: 2.5 + r() * 2, face: r() < .5 ? 'happy' : 'thinking', clip: 'idle' }]); return true;
  }

  // ---- people with a post (a chair at the meeting table or a desk). They stay there: type, sip, turn to talk to whoever is near,
  // and in a room that lets them, now and then get up for a coffee or to see a colleague, and come back.
  atPost(a, d, dt, all) {
    const p = a.post;
    if (p.loaf) { a.face = this.mood; return; }
    if (d.lookFor > 0) { d.lookFor -= dt; if (d.lookFor <= 0) a.lookAt = null; }
    if (a.plan) { this.run(a, dt); return; }
    if (a.path || a.afterPose) return;
    if (!p.sit) return this.standPost(a, d, dt, all);
    if (!a.pose) { a.setPose({ kind: 'sit', to: [p.x, p.z], lift: p.lift, yaw: p.yaw }); return; }
    if (a.scripted || a.talk) return;                             // the meeting is running: the page says what they do
    if (p.busy && !(a.typing > 0) && !(d.wait > 2)) a.typing = 0;
    d.wait -= dt; if (d.wait > 0) return; d.wait = 3.5 + d.r() * 7;
    const roll = d.r(), near = all.filter(b => b !== a && b.who !== 'biscuit' && !b.plan && !b.path && !b.talk && dist(this.pos(a), this.pos(b)) < 3);
    if (near.length && roll < .2) return this.exchange(a, near[Math.floor(d.r() * near.length)], d);
    if (p.work && roll < .68) { a.typing = 2.5 + d.r() * 5; d.scene = 'thinking'; d.hold = a.typing; return; }
    if (roll < .76) { a.mug(true); a.sip(true); setTimeout(() => { a.sip(false); setTimeout(() => a.mug(false), 700); }, 1500); return; }
    if (p.roam && roll < .86 && !this.taken.has('away')) return this.errandFrom(a, d, all);
    d.hold = 2.5; d.scene = d.r() < .5 ? 'thinking' : 'happy';
  }
  standPost(a, d, dt, all) {
    const p = a.post;
    if (dist(this.pos(a), [p.x, p.z]) > .25) { a.walkTo([p.x, p.z], () => { a.faceYaw = a.goalYaw = p.yaw; }, true); return; }
    if (a.scripted || a.talk) return;
    d.wait -= dt; if (d.wait > 0) return; d.wait = 5 + d.r() * 9;
    const near = all.filter(b => b !== a && b.who !== 'biscuit' && !b.plan && !b.talk && dist(this.pos(a), this.pos(b)) < 3.4);
    if (near.length && d.r() < .3) return this.exchange(a, near[Math.floor(d.r() * near.length)], d);
    d.hold = 2; d.scene = d.r() < .5 ? 'thinking' : 'happy';
  }
  // two people turn their heads to each other: one says a line, the other answers
  exchange(a, b, d) {
    const head = x => new x.root.position.constructor(x.root.position.x, 1, x.root.position.z), bd = b.dir;
    a.typing = 0; b.typing = 0; a.lookAt = head(b); b.lookAt = head(a); d.lookFor = 5; if (bd) { bd.lookFor = 5.5; bd.wait = 6; }
    const line = () => CHAT[Math.floor(d.r() * CHAT.length)];
    a.say(line()); d.hold = 4.5; d.scene = 'happy'; setTimeout(() => { if (!b.dead && !a.dead && !b.player && !a.player && b.root.visible && a.root.visible && !b.talk && !b.path) b.say(line()); }, 2400);
  }
  errandFrom(a, d, all) {
    const coffee = this.room.coffee, pals = all.filter(b => b !== a && b.post?.visit && !b.plan && b.seated), r = d.r;
    if (coffee && (r() < .55 || !pals.length)) { const s = this.room.nav.snap(coffee), pt = [s[0], -s[1]];
      return this.start(a, [{ walk: pt }, { yaw: -Math.PI / 2, hold: 2.6, face: 'thinking', clip: 'point' }, { clip: 'idle', mug: true, hold: 2.4, face: 'happy', sips: [{ t: .6 }] }, { mug: false }], 'away'); }
    if (!pals.length) return;
    const b = pals[Math.floor(r() * pals.length)], v = b.post.visit;
    this.start(a, [{ walk: v }, { yaw: Math.atan2(b.post.x - v[0], b.post.z - v[1]), hold: 6, face: 'happy', say: [[.8, CHAT[Math.floor(r() * CHAT.length)]], [3.6, CHAT[Math.floor(r() * CHAT.length)]]] }], 'away');
  }

  update(dt) {
    this.t += dt; const room = this.room, all = [...room.actors.values()].filter(a => !a.dead && a.root.visible && !a.prop && !a.player && !a.talk?.voice);       // you are yours to move
    for (const a of all) {
      const d = a.dir ??= this.habits(a.key);
      a.home ??= this.pos(a);
      // face: what the plan asks, else the room's mood, a smile when the pointer is near
      const near = room.pointerWorld && Math.hypot(room.pointerWorld.x - a.root.position.x, room.pointerWorld.z - a.root.position.z) < 1.3;
      d.hold = Math.max(0, d.hold - dt); a.dhold = d.hold > 0; a.face = a.plan && a.planFace ? a.planFace : d.hold > 0 ? d.scene : near ? 'happy' : this.mood;
      if (a.focused) continue;                                   // someone is talking to them
      if (a.post) { this.atPost(a, d, dt, all); continue; }      // they have a chair here
      if (a.plan) { this.run(a, dt); continue; }
      if (a.path || a.reacting || a.talk || a.pose) continue;
      // a first hello to the player, once per visit
      if (!this.greeted.has(a.key) && this.t > 1.2 && a.clips.wave && room.pointerWorld) { this.greeted.add(a.key); a.react('wave'); d.hold = 1.6; d.scene = 'happy'; continue; }
      // someone walks past: a wave, now and then
      const walker = all.find(b => b !== a && b.path && dist(this.pos(a), this.pos(b)) < 2.3 && this.t - (this.waved.get(a.key + b.key) ?? -99) > 50);
      if (walker && d.r() < .5 * dt * 4) { this.waved.set(a.key + walker.key, this.t); const dx = walker.root.position.x - a.root.position.x, dz = walker.root.position.z - a.root.position.z; a.faceYaw = a.goalYaw = Math.atan2(dx, dz); a.react('wave', 1400); d.hold = 1.8; d.scene = 'happy'; continue; }
      d.wait -= dt; if (d.wait > 0) continue; d.wait = 6 + d.r() * 10;
      const pals = all.filter(b => b !== a && b.who !== 'biscuit' && a.who !== 'biscuit' && this.free(b) && dist(this.pos(a), this.pos(b)) < 6), roll = d.r();
      if (pals.length && roll < .22) { if (this.gather([a, pals[Math.floor(d.r() * pals.length)]], d.r)) continue; }
      if (roll < .55) { if (this.routine(a, d)) continue; }
      if (roll < .85) {                                                   // amble to another spot near their post
        const to = [a.home[0] + (d.r() - .5) * 2.6, a.home[1] + (d.r() - .5) * 1.6];
        if (this.clear(to, a)) { a.walkTo(to, () => { a.faceYaw = (d.r() - .5) * 1.4; }, true); continue; }
      }
      d.hold = 2.5; d.scene = d.r() < .5 ? 'thinking' : 'happy';        // a thought
    }
    // three or more with nothing to do now and then stand in a ring and talk
    this.nextGroup -= dt;
    if (this.nextGroup <= 0) {
      this.nextGroup = 25 + Math.random() * 35; const idle = all.filter(a => this.free(a) && a.who !== 'biscuit'); if (idle.length >= 3) { const r = rng(hash(room.slug) + Math.floor(this.t)); this.gather(idle.slice(0, Math.min(4, idle.length)), r); }
    }
  }
}
