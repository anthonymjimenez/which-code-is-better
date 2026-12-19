// The Director: small, deterministic life for the crew standing in a room (design/STAGE-PLAN.md section 5).
// Each person has a seeded stream of choices, so a room never plays the same scene twice in a row but the same person always has the same habits.
// Idle people drift about their post, turn to chat when someone is near, wave at a newcomer, light up when the pointer is near, and share the room's mood.
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const rng = seed => () => (seed = Math.imul(seed ^ (seed >>> 15), 2246822507) + 1013904223 >>> 0) / 4294967296;
const CHAT = ['mm, yeah, right', 'oh, did you see that', 'no, no, I think it was fine', 'okay, okay, okay', 'ha, that again', 'you first, I insist'];
const moodFace = (mood, alarm) => alarm || mood === 'storm' ? 'worried' : mood === 'dusk' ? 'tired' : mood === 'dawn' ? 'happy' : 'neutral';

export class Director {
  constructor(room) { this.room = room; this.mood = 'neutral'; this.greeted = new Set(); this.t = 0; }
  setMood(mood, alarm) { this.mood = moodFace(mood, alarm); }
  update(dt) {
    this.t += dt; const room = this.room, all = [...room.actors.values()].filter(a => !a.dead);
    for (const a of all) {
      const d = a.dir ??= { r: rng(hash(room.slug + a.key)), wait: 2 + (hash(a.key) % 40) / 10, hold: 0, home: null, spoke: 0 };
      a.home ??= [a.root.position.x, a.root.position.z];
      // face: the room's mood, a smile when the pointer is near, whatever a scene asked for
      const near = room.pointerWorld && Math.hypot(room.pointerWorld.x - a.root.position.x, room.pointerWorld.z - a.root.position.z) < 1.3;
      d.hold = Math.max(0, d.hold - dt); a.face = d.hold > 0 ? d.scene : near ? 'happy' : this.mood;
      if (a.path || a.reacting || a.talk) continue;
      // a first hello to the player, once per visit
      if (!this.greeted.has(a.key) && this.t > 1.2 && a.clips.wave && room.pointerWorld) { this.greeted.add(a.key); a.react('wave'); d.hold = 1.6; d.scene = 'happy'; continue; }
      d.wait -= dt; if (d.wait > 0) continue; d.wait = 5 + d.r() * 9;
      const pals = all.filter(b => b !== a && !b.path && Math.hypot(b.root.position.x - a.root.position.x, b.root.position.z - a.root.position.z) < 2.6), roll = d.r();
      if (pals.length && roll < .45) {                                    // turn to a neighbour and chat
        const b = pals[Math.floor(d.r() * pals.length)], face = (p, q) => Math.atan2(q.root.position.x - p.root.position.x, q.root.position.z - p.root.position.z);
        a.faceYaw = a.goalYaw = face(a, b); b.faceYaw = b.goalYaw = face(b, a);
        a.say(CHAT[Math.floor(d.r() * CHAT.length)]); b.dir && (b.dir.wait = Math.max(b.dir.wait, 2.2));
        setTimeout(() => !b.dead && !b.path && b.say(CHAT[Math.floor(d.r() * CHAT.length)]), 1800);
        d.hold = 3; d.scene = 'happy';
      } else if (roll < .8) {                                              // amble to another spot near their post
        const to = [a.home[0] + (d.r() - .5) * 2.4, a.home[1] + (d.r() - .5) * 1.4];
        if (room.nav.free([to[0], -to[1]])) a.walkTo(to, () => { a.faceYaw = (d.r() - .5) * 1.4; });
      } else { d.hold = 2.5; d.scene = d.r() < .5 ? 'thinking' : 'happy'; }   // a thought
    }
  }
}
