import { openingMix } from '../js/opening-audio.js';
import { sfx, syllable, setSound, soundBus } from '../js/sfx.js';
import { cadence } from '../js/bubble.js';

const lines = {
  wick:['You’re the human. I’m the resource.', 'happy'],
  okafor:['Two sugars, no m— Oh. He gave you the badge.', 'surprised'],
  sana:['Commander? Jo wants the bolt cutters.', 'worried'],
  jo:['Twelve hours on nights, Marcus. And you locked the bread.', 'angry'],
  marcus:['Every night. An extra order with nobody’s name on it.', 'angry'],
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
  if (cue === 'demo' || cue === 'air') {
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
      duration = 19000;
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
      mark(12000,'05 / Radio · Sana',() => sfx('radio'));
      later(12200,() => talk('sana'));
      mark(14300,'06 / Kitchen · Jo',() => { session.room('kitchen'); sfx('queue'); });
      later(15150,() => talk('jo'));
      mark(17300,'07 / Perfect AI',() => { session.focus(true); sfx('perfect'); });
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
