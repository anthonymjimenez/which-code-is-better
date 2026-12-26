import { el, text } from './ui.js';
import { syllable } from './sfx.js';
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
  return letters.map((char,i) => {
    const vowel = char.toLowerCase();
    const voice = /[aeiouy]/.test(vowel) && at-voiced >= (spacing[who] ?? 111);
    if (voice) { voiced = at; n++; }
    const beat = {at:who==='hab' ? Math.round(at/44)*44 : at,char,vowel:voice ? vowel : null,n,end:/[.!?,]/.test(letters.slice(i+1,i+4).join(''))};
    const pause = char==='…' ? 315 : /[.!?]/.test(char) ? 142 :
      /[,—]/.test(char) ? (who==='okafor' ? 180 : 85) : char===' ' ? 16 : 27;
    at += pause*speed;
    return beat;
  });
}

// In-world lines share the text bubble's vowels and timing. No queued voices
// can bleed into a new room or talk through an opened phone.
export function roomVoice(who,line,mood,mix) {
  const beats = cadence(line,who,mood);
  const quiet = mood === 'quiet';
  const length = (beats.at(-1)?.at ?? 0)/1000;
  mix?.speak(length + (quiet ? 1.25 : .34),quiet);
  const timers = beats.filter(b=>b.vowel).map(b=>setTimeout(()=>{
    if (!document.hidden) syllable(who,b.vowel,b.n,b.end,mood);
  },b.at));
  return () => timers.forEach(clearTimeout);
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

export function bubble(who,line,actions,{remote=false,onClose,anchor,mood,context='To you'}={}) {
  const words = el('span');
  const answers = el('div',{className:'speech-replies'},actions);
  const box = el('article',{className:'speech', 'data-voice':who,'data-mood':mood || 'neutral'},
    el('div',{className:'speech-name'},coin(who,mood),text('strong','',crew[who][0])),
    onClose && el('button',{type:'button',className:'speech-x','aria-label':'Close',onclick:onClose},'×'),
    el('p',{'aria-label':line},el('span',{'aria-hidden':'true'},words)),
    el('footer',{className:'speech-foot'},text('small','speech-context',remote?'Intercom · '+context:context),answers));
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
  const beats = cadence(line,who,mood);
  let n = 0, start, raf;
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
  function reveal() { finish(); rest.remove(); }
  function type(now) {
    if (!box.isConnected) return;
    start ??= now;
    let sound;
    while (n < beats.length && beats[n].at <= now-start) {
      const beat = beats[n++];
      words.append(beat.char);
      if (beat.vowel) sound = beat;
    }
    if (sound) syllable(who,sound.vowel,sound.n,sound.end,mood);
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
  } else reveal();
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
