import { t, fill } from './script.js';
import { el, text } from './ui.js';
import { voiceTrack } from './sfx.js';
import { crew } from './crew.js';

// Segment once so wrapping is stable and a name with accents stays intact.
const rhythm = {wick:.88,pim:.78,jo:.95,okafor:1.03,marcus:1.14,sana:1.21,hab:1.0};
const spacing = {wick:101,pim:85,jo:99,okafor:151,marcus:146,sana:164,hab:133};
export function cadence(line,who,mood) {
  const speed=(rhythm[who] || 1)*(mood==='angry' ? .82 : mood==='quiet' ? 1.22 : mood==='tired' ? 1.08 : 1);
  const letters = typeof Intl.Segmenter === 'function'
    ? Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(line),part => part.segment)
    : Array.from(line);
  let at = 0, voiced = -200, n = 0;
  // Keep a line repeatable while letting successive words push or hang back.
  let seed = 0;
  for (const letter of letters) seed = (seed * 31 + letter.codePointAt(0)) >>> 0;
  let word = 0;
  const beats = letters.map((char,i) => {
    const vowel = char.toLowerCase();
    const voice = /[aeiouy]/.test(vowel) && at-voiced >= (spacing[who] ?? 111);
    if (voice) { voiced = at; n++; }
    const beat = {at:who==='hab' ? Math.round(at/44)*44 : at,char,vowel:voice ? vowel : null,n,end:false};
    const pause = char==='…' ? 315 : /[.!?]/.test(char) ? 142 :
      /[,—]/.test(char) ? (who==='okafor' ? 180 : 85) : char===' ' ? 16 : 27;
    if (char===' ') word++;
    const timing = who==='hab' ? 1 : 1 + .09*Math.sin(seed+word*2.4);
    at += pause*speed*timing;
    return beat;
  });
  // Inflect the final sounded vowel even when a word ends in several consonants.
  let last, onset = true;
  for (const beat of beats) {
    if (beat.vowel) {
      beat.onset = onset;
      beat.variant = who === 'hab' ? 0 : (seed + beat.n*17) % 23;
      last = beat;
      onset = false;
    }
    if (last && /[.!?,…—]/.test(beat.char)) {
      last.end = true;
      last.stop = beat.char;
      last = null;
      onset = true;
    }
  }
  return beats;
}

// One foreground speaker. The same time stamps drive the ink, voice and face.
let speaker;
export function roomVoice(who,line,mood,mix,remote=false) {
  line=fill(line);
  speaker?.();
  const beats=cadence(line,who,mood);
  const quiet=mood==='quiet', end=beats.at(-1)?.at ?? 0;
  const start=performance.now();
  mix?.speak(end/1000+(quiet ? 1.25 : .24),quiet);
  const release=voiceTrack(who,beats,mood,remote);
  function hidden() { if (document.hidden) stop(); }
  function stop() {
    if (speaker!==stop) return;
    speaker=null;
    clearTimeout(timeout);
    document.removeEventListener('visibilitychange',hidden);
    stop.cancelled=true;
    release?.();
  }
  const timeout=setTimeout(stop,end+450);
  document.addEventListener('visibilitychange',hidden);
  stop.beats=beats;
  stop.elapsed=()=>performance.now()-start;
  speaker=stop;
  return stop;
}

// Printed staff photos. The live rigs have finer expressions than the badge illustrations.
const expressive = new Set(['wick','pim','hab','biscuit','okafor','jo','sana','marcus']);
const expressions = {happy:'joy',angry:'annoyed',annoyed:'annoyed',quiet:'quiet',
  worried:'quiet',sad:'quiet',surprised:'surprised',tired:'quiet',asleep:'quiet'};
export function portraitPath(who,mood) {
  let pose = expressive.has(who) && expressions[mood];
  if (who==='pim' && mood==='worried') pose='worried';
  if (who==='wick' && mood==='happy') pose='happy';
  if (who==='biscuit' && ['asleep','tired'].includes(mood)) pose='tired';
  return 'img/prints/'+who+(pose ? '-'+pose : '')+'.webp';
}
export const coin = (who,mood) => el('img',{className:'voice-coin',src:portraitPath(who,mood),alt:''});

export function bubble(who,line,actions,{mix,remote=false,onClose,anchor,mood,context=t('ui.to.you')}={}) {
  line = fill(line);
  const words = el('span');
  // A cut line is silence. The answer still has to be there.
  const answers = el('div',{className:'speech-replies'},actions);
  const box = el('article',{className:'speech', 'data-voice':who,'data-mood':mood || 'neutral'},
    el('div',{className:'speech-name'},coin(who,mood),text('strong','',crew[who][0])),
    onClose && el('button',{type:'button',className:'speech-x','aria-label':t('ui.close'),onclick:onClose},'×'),
    el('p',{'aria-label':line},el('span',{'aria-hidden':'true'},words)),
    el('footer',{className:'speech-foot'},text('small','speech-context',remote?t('ui.intercom')+' '+context:context),answers));
  const quiet = mood === 'quiet';
  if (quiet) answers.inert = true;
  function ready() {
    box.classList.remove('speaking');
    if (quiet) setTimeout(() => {
      if (!box.isConnected) return;
      answers.inert = false;
      if (document.activeElement === box) answers.querySelector('button')?.focus({preventScroll:true});
    },1500);
  }
  if (!line) box.classList.add('silent');
  const voice=box.voice=roomVoice(who,line,mood,mix,remote);
  const beats=voice.beats;
  let n = 0, raf;
  function finish() {
    if (n >= beats.length) return;
    n = beats.length;
    cancelAnimationFrame(raf);
    words.textContent = line;
    ready();
  }
  // The hidden text holds its own place right from the first frame.
  const rest = el('span',{className:'speech-rest'},line);
  words.after(rest);
  function reveal() { voice(); finish(); rest.remove(); }
  function type() {
    if (!box.isConnected) return;
    const elapsed=voice.elapsed();
    while (n < beats.length && beats[n].at <= elapsed) {
      const beat = beats[n++];
      words.append(beat.char);

    }

    if (n >= beats.length) { rest.remove(); ready(); return; }
    rest.textContent = line.slice(words.textContent.length);
    raf = requestAnimationFrame(type);
  }
  function aim() {
    if (!anchor?.isConnected || !box.isConnected) return;
    const speaker = anchor.getBoundingClientRect(), rect = box.getBoundingClientRect();
    const point = Math.max(52,Math.min(rect.width-52,speaker.left+speaker.width/2-rect.left));
    box.style.setProperty('--tip',point+'px');
  }
  box.classList.toggle('radio',remote);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    box.classList.add('speaking'); raf = requestAnimationFrame(type);
  } else { finish(); rest.remove(); if (!beats.length) ready(); }
  if (anchor) {
    requestAnimationFrame(aim);
    // Follow the camera settling on the next speaker.
    for (const ms of [120,350,700,1250]) setTimeout(aim,ms);
  }
  const first = answers.querySelector('button');
  const advance = () => {
    if (n < beats.length) reveal();
    else if (!answers.inert && first && answers.childElementCount === 1) first.click();
  };
  if (quiet) box.tabIndex = -1;
  box.onclick = e => { if (!e.target.closest('button')) advance(); };
  box.onkeydown = e => {
    if (e.key !== ' ' && e.key !== 'Enter') return;
    if (e.repeat) { e.preventDefault(); return; }
    if (n < beats.length && answers.contains(e.target)) { e.preventDefault(); reveal(); }
  };
  return box;
}
