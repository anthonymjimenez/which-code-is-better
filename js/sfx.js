// Music, voices and spot effects share one switch and one output compressor.
const KEY = 'wcib.sound';
let ctx = null, master = null, compressor = null, noiseBuf = null, enabled;
export const soundOn = () => {
  if (enabled !== undefined) return enabled;
  try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; }
};
export function setSound(on, persist = true) {
  enabled = on;
  if (on && ctx && !document.hidden && ctx.state !== 'running') ctx.resume().catch(() => {});
  if (persist) try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* private mode */ }
  if (master) master.gain.setTargetAtTime(on ? .5 : 0, ctx.currentTime, .009);
}

// Only the opening and the sound director's listening page need the full bus.
export function soundBus() {
  try {
    const context = audio();
    if (context) return {context, master, compressor, noiseBuf};
  } catch { /* No output device. */ }
}
function audio() {
  if (!soundOn() || document.hidden) return null;
  if (!ctx) {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
    ctx = new A();
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) ctx.suspend().catch(() => {});
      else if (soundOn()) ctx.resume().catch(() => {});
    });
    master = ctx.createGain(); master.gain.value = .5;
    compressor = ctx.createDynamicsCompressor(); master.connect(compressor); compressor.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume().catch(() => {});
  return ctx;
}
function env(g, t, a, d, peak) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
function tone({ f = 440, f2 = 0, dur = .3, type = 'sine', gain = .2, at = 0, attack = .005, filter = 0 }) {
  const c = audio(); if (!c) return; const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  env(g, t, attack, dur, gain); let n = o;
  if (filter) { const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = filter; o.connect(fl); n = fl; }
  n.connect(g); g.connect(master); o.start(t); o.stop(t + dur + attack + .05);
}
function noise({ dur = .4, f = 2000, q = .7, type = 'bandpass', gain = .2, at = 0, sweep = 0 }) {
  const c = audio(); if (!c) return; const t = c.currentTime + at, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
  s.buffer = noiseBuf; s.loop = true; fl.type = type; fl.frequency.setValueAtTime(f, t); if (sweep) fl.frequency.exponentialRampToValueAtTime(sweep, t + dur); fl.Q.value = q;
  env(g, t, .01, dur, gain); s.connect(fl); fl.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + dur + .05);
}
const bell = (f, at = 0, gain = .12) => { tone({ f, dur: 1.6, gain, at, attack: .004 }); tone({ f: f * 2.76, dur: .6, gain: gain * .35, at, attack: .004 }); };
const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];

// Short, non-musical room sounds. Leave the score clear between events.
function knockAt(f,at,gain=.052,dur=.105) {
  tone({f,f2:f*.72,at,dur,gain,type:'triangle'});
  noise({at,dur:dur*.7,f:f*3.3,gain:gain*.78});
}
const SOUNDS = {
  cup: () => { knockAt(228,0,.085); tone({f:1370,gain:.023,at:.025,dur:.38}); knockAt(880,.14,.021); },
  toast: () => { knockAt(172,0); noise({at:.06,f:600,sweep:2900,dur:.22,gain:.09}); knockAt(490,.14); knockAt(310,.27,.027); },
  latch: () => { knockAt(463,0); knockAt(139,.13,.09,.23); },
  filter: () => {
    for (let i=0;i<10;i++) {
      const at=i*.103+Math.random()*.018;
      knockAt(i%3===0?353:648,at,i%3===0?.065:.035,.078);
      noise({at,f:2300,q:2,gain:.047,dur:.074});
    }
  },
  steady: () => { knockAt(160,0); noise({at:.18,dur:1.5,f:730,sweep:230,gain:.055}); },
  tools: () => { knockAt(610,0,.036); knockAt(890,.16,.044); knockAt(430,.5,.049); },
  drips: () => { for(const at of [0,.63]) tone({at,f:610,f2:1380,dur:.145,gain:.043}); },
  keys: () => { for(const at of [0,.1,.24,.31,.58,.66]) knockAt(276+Math.random()*95,at,.029,.063); },
  kettle: () => noise({dur:1.45,f:1150,sweep:3800,gain:.036,at:0}),
  rally: () => { for (const at of [0,.37,.78,1.03,1.17]) knockAt(640+at*76,at,.046,.128); },
  rustle: () => { for (const at of [0,.15,.26]) noise({at,f:1300,sweep:3300,gain:.027,dur:.34}); },
  purr: () => { for(let i=0;i<28;i++) tone({f:92+9*Math.sin(i*.23),at:i*.044,dur:.125,gain:.045,attack:.018,type:'triangle'}); },
  radio: () => {
    // Thumb on the transmit key, then a short burst of carrier hiss.
    tone({f:360,f2:150,dur:.055,gain:.11});
    noise({at:.019,dur:.19,f:1650,q:.88,sweep:3600,gain:.15});
    tone({at:.064,f:960,f2:745,dur:.085,gain:.048,type:'triangle'});
  },
  perfect: () => {
    [554.37,830.61,1108.73].forEach((f,i)=>tone({f,f2:f*1.012,at:i*.095,dur:.65,gain:.078,attack:.016}));
    tone({f:138.59,f2:277.18,at:.04,dur:.32,gain:.07});
  },
  queue: () => {
    // A cup put down hard, then the cutlery still moving in it.
    tone({f:187,f2:123,dur:.14,gain:.12});
    for (const at of [.04,.28,.38,.58]) {
      tone({f:at<.1?1150:1780,at,dur:.24,gain:.042});
      noise({at,f:2100,dur:.095,gain:.05});
    }
  },
  paper: () => {
    tone({f:195,f2:410,type:'triangle',dur:.15,gain:.15});
    noise({f:950,sweep:4300,dur:.34,gain:.2,at:.05});
    bell(990,.18,.05);
  },
  printBadge: () => { for (let i = 0; i < 4; i++) noise({ dur: .08, f: 950, sweep: 1500, at: i * .087, gain: .1 }); bell(784, .41, .06); },
  knock: () => { for (const at of [0, .21]) { tone({ f: 245, f2: 126, at, dur: .11, gain: .16 }); noise({ dur: .06, f: 710, gain: .13, at }); } },
  sunrise: () => { [146.83, 220, 329.63, 369.99, 554.37].forEach((f, i) => tone({ f, at: i * .38, attack: .1, dur: 5, gain: .055 })); },
  access: () => { bell(587, 0, .06); bell(880, .125, .06); noise({ at: .29, f: 580, dur: .62, gain: .1, sweep: 1800 }); },
  steam: () => noise({ dur: 1.1, f: 3200, q: .4, type: 'highpass', gain: .09 }),
  hiss: () => noise({ dur: .9, f: 4800, q: .5, type: 'highpass', gain: .12 }),
  sparkle: () => { tone({ f: 1760, dur: .35, gain: .06 }); tone({ f: 2349, dur: .4, gain: .05, at: .07 }); },
  zap: () => { noise({ dur: .35, f: 3000, q: 1.2, gain: .2, sweep: 600 }); tone({ f: 120, dur: .25, type: 'sawtooth', gain: .08, filter: 500 }); },
  clang: () => { tone({ f: 310, dur: .9, gain: .22 }); tone({ f: 487, dur: .7, gain: .12 }); noise({ dur: .08, f: 5000, gain: .15, type: 'highpass' }); },
  dust: () => noise({ dur: .45, f: 700, q: .5, gain: .08 }),
  drip: () => tone({ f: 1100, f2: 380, dur: .18, gain: .16 }),
  frost: () => { tone({ f: 2400, dur: .5, gain: .04 }); tone({ f: 3100, dur: .6, gain: .03, at: .1 }); },
  spin: () => { tone({ f: 140, f2: 420, dur: .9, type: 'sawtooth', gain: .05, filter: 900 }); noise({ dur: .9, f: 900, q: .3, gain: .05 }); },
  pop: () => { tone({ f: 1318, dur: 1.1, gain: .14, type: 'triangle' }); tone({ f: 220, f2: 80, dur: .12, gain: .18 }); },
  launch: () => { noise({ dur: 1.4, f: 300, f2: 2400, q: .4, gain: .16, sweep: 2600 }); tone({ f: 80, f2: 400, dur: 1.3, type: 'sawtooth', gain: .06, filter: 700 }); },
  flicker: () => { for (let i = 0; i < 4; i++) noise({ dur: .05, f: 3000, gain: .08, at: i * .09, type: 'highpass' }); tone({ f: 60, dur: .6, gain: .1 }); },
  glow: () => { tone({ f: 261.6, dur: 1.8, gain: .07, attack: .3 }); tone({ f: 392, dur: 1.8, gain: .06, attack: .4 }); tone({ f: 659, dur: 1.6, gain: .04, attack: .5 }); },
  beep: () => { tone({ f: 880, dur: .09, type: 'triangle', gain: .046, filter: 3000 }); tone({ f: 880, dur: .09, type: 'triangle', gain: .046, at: .16, filter: 3000 }); },
  notes: () => [0, 2, 4, 3, 5].forEach((n, i) => bell(PENTA[n], i * .22, .08)),
  hearts: () => { tone({ f: 85, dur: 1.2, gain: .12, attack: .15, filter: 300 }); tone({ f: 90, dur: 1.2, gain: .1, attack: .2, at: .02, filter: 300 }); },
  sway: () => noise({ dur: .9, f: 1400, q: .3, gain: .05 }),
  rattle: () => { for (let i = 0; i < 6; i++) tone({ f: 900 + Math.random() * 500, dur: .06, gain: .09, at: i * .055, type: 'square', filter: 2600 }); },
  bubbles: () => { for (let i = 0; i < 5; i++) tone({ f: 500 + i * 140, f2: 900 + i * 200, dur: .09, gain: .07, at: i * .09 + Math.random() * .04 }); },
  take: () => { tone({ f: 190, f2: 70, dur: .2, gain: .092 }); tone({ f: 880, dur: .18, gain: .024, at: .06 }); },
  back: () => { tone({ f: 120, f2: 190, dur: .18, gain: .16 }); },
  type: () => tone({ f: 1800 + Math.random() * 400, dur: .02, type: 'square', gain: .025, filter: 4000 }),
  open: () => noise({ dur: .35, f: 400, f2: 1400, q: .5, gain: .06, sweep: 1500 }),
  engine: () => { tone({ f: 70, dur: .5, type: 'sawtooth', gain: .05, filter: 260 }); },
  arrive: () => { bell(659.25, 0, .09); bell(987.77, .18, .09); },
};
export const sfx = kind => { try { (SOUNDS[kind] || SOUNDS.sparkle)(); } catch { /* audio is a nicety */ } };

// Short voiced syllables. A pitch contour and two vowel resonances give each
// speaker a recognisable register without requiring a speech service.
const voices = {
  wick:[272,1.17,.21], okafor:[126,.85,.055], jo:[226,1.06,.15], marcus:[158,.94,.055],
  sana:[192,.96,.08], hab:[181,1.23,0], pim:[348,1.33,.24],
};
const vowels = {a:[760,1190],e:[520,1720],i:[320,2130],o:[490,950],u:[350,800],y:[350,1960]};
export function syllable(who,vowel,index,end,mood,at,channel) {
  try {
    const c = audio();
    if (!c || document.hidden) return;
    const [base,size,range] = voices[who] || voices.jo;
    const patterns = {wick:[0,.8,-.25,1,.2,-.6],jo:[.7,.3,-.4,.4,-.6],pim:[-.45,.65,.9,-.65],sana:[.5,.3,0,-.4,-.72],marcus:[.4,0,-.8]};
    const shape = patterns[who] ?? [0,.55,-.25,.95,.25,-.64,.4,-.15];
    const contour = shape[index % shape.length];
    const inflection=mood==='angry'?1.12:mood==='tired'||mood==='quiet'?.9:mood==='surprised'?1.18:1;
    const f = base*inflection*(1+range*contour), t = at ?? c.currentTime, duration = (end ? .131 : .089) * ({pim:.78,okafor:1.24,jo:.91,sana:1.36,marcus:1.18,hab:.8}[who] ?? 1);
    const osc = c.createOscillator();
    osc.type = who === 'hab' ? 'square' : 'sawtooth';
    osc.frequency.setValueAtTime(f,t);
    osc.frequency.exponentialRampToValueAtTime(f*(1+range*(end ? -1.2 : index%2 ? -.45 : .76)),t+duration);
    const out = c.createGain();
    env(out,t,.012,duration,(mood==='quiet'?.18:.235)*({hab:.63,okafor:1.56,marcus:1.19,pim:.86}[who] ?? 1));
    out.connect(channel ?? master);
    for (const hz of vowels[vowel] || vowels.e) {
      const band = c.createBiquadFilter();
      band.type = 'bandpass'; band.Q.value = 3.5;
      band.frequency.value = hz*size;
      osc.connect(band); band.connect(out);
    }
    osc.start(t); osc.stop(t+duration+.03);
    return osc;
  } catch { /* Dialogue remains readable without an audio device. */ }
}

// Use the audio clock for the whole sentence, including the short gaps
// between vowels. A slow frame must never swallow a word or play a burst.
export function voiceTrack(who,beats,mood,remote=false) {
  const bus=soundBus();
  if (!bus) return;
  const c=bus.context, gain=c.createGain(), start=c.currentTime+.025;
  const filter=c.createBiquadFilter();
  filter.type='lowpass';
  filter.frequency.value=remote ? 2100 : mood==='quiet' ? 3100 : 4700;
  gain.connect(filter); filter.connect(bus.master);
  const sources=[];
  for (const b of beats) {
    if (!b.vowel) continue;
    const source=syllable(who,b.vowel,b.n,b.end,mood,start+b.at/1000,gain);
    if (source) sources.push(source);
  }
  const disconnect=()=>{ gain.disconnect(); filter.disconnect(); };
  if (!sources.length) { disconnect(); return; }
  sources.at(-1).onended=disconnect;
  return () => {
    const now=c.currentTime;
    gain.gain.setTargetAtTime(0,now,.004);
    for (const source of sources) source.stop(now+.022);
  };
}
