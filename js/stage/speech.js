// Turns a line of speech into a mouth, and a mood into a face. Pure, so it is tested in Node. The Stage only plays the result.
// Mouth shapes are the morph targets on the mouth mesh (render/crew3.py): open, oh, wide, smile, frown; 0..1 each.
const SHAPE = { a: ['open', 1], e: ['wide', .8], i: ['wide', .6], o: ['oh', 1], u: ['oh', .7], m: [null, 0], b: [null, 0], p: [null, 0], f: ['wide', .25], v: ['wide', .25], l: ['open', .3], t: ['open', .25], d: ['open', .25], s: ['wide', .3], z: ['wide', .3], w: ['oh', .6], r: ['open', .3], h: ['open', .4], y: ['wide', .4], k: ['open', .3], g: ['open', .3], n: ['open', .2], c: ['open', .3], j: ['open', .3], q: ['oh', .5], x: ['open', .3] };
export const RATE = 13;                                                  // letters a second, about a calm talker
// [{ at, until, shape, amount }] in seconds from the start of the line.
export function visemes(line, rate = RATE) {
  const out = []; let t = 0;
  for (const ch of String(line).toLowerCase()) {
    if (/[.!?]/.test(ch)) { t += .32; continue; }
    if (/[,;:\u2014-]/.test(ch)) { t += .16; continue; }
    if (/\s/.test(ch)) { t += .5 / rate; continue; }
    const s = SHAPE[ch]; if (!s) { t += 1 / rate; continue; }
    out.push({ at: t, until: t + 1 / rate, shape: s[0], amount: s[1] }); t += 1 / rate;
  }
  return { cues: out, length: t };
}
// The mouth at time t into a line: { open, oh, wide }, eased so it never snaps.
export function mouthAt(track, t) {
  const m = { open: 0, oh: 0, wide: 0 }; const c = track.cues.find(q => t >= q.at && t < q.until);
  if (c && c.shape) { const k = (t - c.at) / (c.until - c.at), env = Math.sin(Math.PI * Math.min(1, k * 1.15)); m[c.shape] = c.amount * env * (c.shape === 'open' ? .9 : 1); }
  return m;
}
// Face by mood. brow: raise (+) or lower (-); tilt: inner ends up (worried, +) or down (angry, -); lid: 0 wide .. 1 closed; look: which way the eyes tend.
export const FACES = {
  quiet: { smile: .12, frown: 0, brow: .16, tilt: .38, lid: .34 },
  annoyed: { smile: 0, frown: .42, brow: -.6, tilt: -.72, lid: .21 },
  neutral: { smile: 0, frown: 0, brow: 0, tilt: 0, lid: .08 }, happy: { smile: 1, frown: 0, brow: .5, tilt: 0, lid: .25 }, worried: { smile: 0, frown: .6, brow: .6, tilt: 1, lid: .05 },
  surprised: { smile: 0, frown: 0, brow: 1, tilt: 0, lid: 0, open: .6 }, angry: { smile: 0, frown: .5, brow: -.8, tilt: -1, lid: .2 }, sad: { smile: 0, frown: 1, brow: .2, tilt: 1, lid: .35 },
  tired: { smile: 0, frown: .2, brow: -.2, tilt: 0, lid: .55 }, thinking: { smile: 0, frown: 0, brow: .3, tilt: -.3, lid: .15 }, asleep: { smile: .35, frown: 0, brow: 0, tilt: 0, lid: 1 }
};
export const faceFor = (mood = 'neutral') => FACES[mood] || FACES.neutral;
// A mood from the room's mood word (moodNow) and whether something is wrong in the room.
export const moodOfRoom = (room, alarm) => alarm ? 'worried' : room === 'storm' ? 'worried' : room === 'dusk' ? 'tired' : room === 'dawn' ? 'happy' : 'neutral';

// Give each audible vowel a full open/close envelope, even at modest frame rates.
export function voiceMouth(beats) {
  const vowels=beats.filter(b=>b.vowel);
  const cues=vowels.map((beat,i)=>{
    const at=beat.at/1000;
    const [shape,amount]=SHAPE[beat.vowel];
    const until=Math.min(at+(beat.end ? .15 : .111),(vowels[i+1]?.at ?? Infinity)/1000);
    return {at,until,shape,amount};
  });
  return {cues,length:(beats.at(-1)?.at ?? 0)/1000+.1};
}
