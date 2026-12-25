import { openingMix } from '../js/opening-audio.js';
import { sfx, syllable, setSound, soundBus } from '../js/sfx.js';
import { cadence } from '../js/bubble.js';

const lines = {
  wick:['Morning. Wick, HR. Priya’s replacement missed the ship.', 'happy'],
  okafor:['Two sugars, Ari— sorry. Force of habit. This one’s for you.', 'surprised'],
  pim:['It’s the whole station. Come look!','thinking'],
  sana:['Wick. Some of us are sleeping.', 'tired'],
  jo:['Marcus. That’s my good knife.', 'angry'],
  marcus:['The table wobbles. I needed a shim.', 'angry'],
};
const solos = [...document.querySelectorAll('audio')], status = document.querySelector('output');
const stop = document.querySelector('#stop');
const timers = new Set();
let mix, current, frame, analyser;
const meter = document.querySelector('meter'), peak = document.querySelector('#peak');
function monitor({context,compressor}) {
  if (!analyser) {
    analyser = context.createAnalyser();
    compressor.connect(analyser);
  }
  const samples = new Float32Array(analyser.fftSize);
  let highest = 0;
  peak.textContent = 'Scene peak — dBFS';
  function sample() {
    analyser.getFloatTimeDomainData(samples);
    let value = 0;
    for (const x of samples) value = Math.max(value,Math.abs(x));
    meter.value = 20*Math.log10(Math.max(.00025,value));
    if (value > highest) {
      highest = value;
      peak.textContent = 'Peak ≈ ' + (20*Math.log10(value)).toFixed(1) + ' dBFS';
    }
    frame = requestAnimationFrame(sample);
  }
  frame = requestAnimationFrame(sample);
}
function later(ms,fn) {
  const timer = setTimeout(() => { timers.delete(timer); fn(); },ms);
  timers.add(timer);
}
function reset(message = 'Ready') {
  for (const timer of timers) clearTimeout(timer);
  timers.clear();
  cancelAnimationFrame(frame);
  meter.value = -72;
  mix?.stop();
  mix = null;
  setSound(false,false);
  current?.setAttribute('aria-pressed','false');
  current = null;
  status.textContent = message;
  stop.disabled = true;
}
function voice(who) {
  const [line,mood] = lines[who];
  const beats = cadence(line,who,mood);
  for (const b of beats) if (b.vowel) later(b.at,() => syllable(who,b.vowel,b.n,b.end,mood));
  return beats.at(-1).at+350;
}
async function listen(button) {
  for (const solo of solos) solo.pause();
  reset();
  setSound(true,false);
  const bus = soundBus();
  if (!bus) return reset('Audio unavailable in this browser');
  current = button;
  button.setAttribute('aria-pressed','true');
  stop.disabled = false;
  const cue = button.dataset.cue;
  status.textContent = button.textContent;
  let duration = 1800;
  if (cue === 'meeting' || cue.startsWith('loop-')) {
    const seam = cue.startsWith('loop-');
    const session = mix = openingMix({previewJoin:seam});
    session.room(seam ? cue.slice(5) : 'meeting');
    status.textContent = 'Preparing…';
    const loaded = await session.start(false);
    if (mix !== session) return;
    if (!loaded) return reset('Music unavailable · Try again');
    status.textContent = seam ? 'Six seconds to the join' : 'Meeting Room · In game';
    if (seam) {
      duration = 12000;
      later(6000,() => { status.textContent='Loop joined · Listen for the next phrase'; });
    } else {
      duration = 18000;
      later(4200,() => { session.speak(1.5); voice('sana'); status.textContent='Sana · Quiet room'; });
      later(8800,() => { session.focus(true); sfx('beep'); status.textContent='Perfect AI · Phone open'; });
      later(12000,() => { session.focus(false); status.textContent='Back in the room'; });
    }
  } else if (cue === 'demo' || cue === 'air') {
    const demo = cue === 'demo';
    const session = mix = openingMix({airOnly:!demo});
    status.textContent = 'Preparing…';
    const loaded = await session.start(demo);
    if (mix !== session) return;
    if (demo && !loaded) return reset('Music unavailable · Try the scene again');
    function mark(ms,label,action) {
      later(ms,() => { status.textContent = label; action(); });
    }
    if (demo) {
      duration = 29000;
      function talk(who) {
        session.focus(true);
        later(voice(who),() => session.focus(false));
      }
      mark(0,'01 / Badge · Mars',() => sfx('take'));
      mark(3800,'02 / Bunker · Wick',() => { session.room('wake'); sfx('knock'); });
      later(4250,() => voice('wick'));
      mark(6200,'03 / Promotion',() => sfx('printBadge'));
      later(7300,() => session.room('bunker'));
      mark(8550,'04 / Codebase · Okafor',() => { session.room('office'); sfx('access'); });
      later(9650,() => talk('okafor'));
      mark(12000,'05 / Kitchen · Break Room',() => { session.room('kitchen'); sfx('cup'); });
      later(13100,() => { session.speak(.95); voice('jo'); });
      later(15000,() => { session.speak(1.1); voice('marcus'); });
      mark(17300,'06 / Perfect AI',() => { session.speak(.85); sfx('perfect'); });
      mark(19200,'07 / Quarters · Pim',() => session.room('quarters'));
      later(20100,() => voice('pim'));
      mark(22400,'08 / Meeting Room',() => session.room('meeting'));
      later(24900,() => { session.speak(1.5); voice('sana'); });
    } else {
      duration = 9000;
      for (const [i,room] of ['bunker','office','kitchen'].entries()) {
        mark(i*3000,'Air · '+room,() => session.room(room));
      }
    }
  } else if (lines[cue]) duration = voice(cue);
  else sfx(cue);
  monitor(bus);
  later(duration,() => reset('Ready to replay'));
}
for (const button of document.querySelectorAll('[data-cue]')) {
  button.onclick = () => current === button ? reset() : listen(button);
}
for (const solo of solos) {
  solo.onplay = () => {
    for (const other of solos) if (other !== solo) other.pause();
    reset(solo.getAttribute('aria-label'));
    stop.disabled = false;
  };
  solo.onpause = () => {
    if (!current && solos.every(track=>track.paused)) reset();
  };
}
stop.onclick = () => {
  for (const solo of solos) solo.pause();
  reset();
};
document.querySelector('#print').onclick = () => window.print();
document.addEventListener('visibilitychange',() => {
  if (document.hidden) { for (const solo of solos) solo.pause(); reset(); }
});
