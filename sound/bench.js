import { openingMix } from '../js/opening-audio.js';
import { sfx, setSound, soundBus } from '../js/sfx.js';
import { roomVoice } from '../js/bubble.js';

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
let stopVoice;
function reset(message = 'Ready') {
  stopVoice?.();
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
  stopVoice=roomVoice(who,line,mood,mix);
  return stopVoice.beats.at(-1).at+350;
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
  if (cue === 'meeting' || cue === 'ship' || cue.startsWith('loop-')) {
    const seam = cue.startsWith('loop-');
    const session = mix = openingMix({previewJoin:seam});
    session.room(seam ? cue.slice(5) : cue === 'ship' ? 'rover-bay' : 'meeting');
    status.textContent = 'Preparing…';
    const loaded = await session.start(false);
    if (mix !== session) return;
    if (!loaded) return reset('Music unavailable · Try again');
    status.textContent = seam ? 'Six seconds to the join' : 'Meeting Room · In game';
    if (seam) {
      duration = 12000;
      later(6000,() => { status.textContent='Loop joined · Listen for the next phrase'; });
    } else if (cue === 'ship') {
      duration = 20000;
      status.textContent = 'Ship · Rover bay';
      later(3500,() => { session.room('rover'); sfx('engine'); status.textContent='Out on the surface'; });
      later(8900,() => { voice('pim'); status.textContent='Pim · Passenger seat'; });
      later(15500,() => { session.room('rover-bay'); status.textContent='Back in the bay'; });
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
  } else if (cue === 'seat') {
    duration = 8400;
    const wick = (line,mood) => {
      status.textContent = 'Wick · '+line;
      stopVoice = roomVoice('wick',line,mood);
    };
    wick('I sat on both chairs until you got here. My legs are asleep.','happy');
    later(2500,() => sfx('stool'));
    later(3300,() => wick('Nobody came to my first day.','quiet'));
    later(5950,() => wick('I thought I’d get here early for yours.','happy'));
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
