import { el, text } from './ui.js';
import { syllable } from './sfx.js';
import { crew } from './shift.js';

// Segment once so wrapping is stable and a name with accents stays intact.
const rhythm = {wick:.81,pim:.87,jo:.94,okafor:1.08,marcus:1.05,sana:1.16,hab:.91};
export function cadence(line,who,mood) {
  const speed=(rhythm[who] || 1)*(mood==='angry' ? .82 : mood==='tired' ? 1.08 : 1);
  const letters = typeof Intl.Segmenter === 'function'
    ? Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(line),part => part.segment)
    : Array.from(line);
  let at = 0, voiced = -150, n = 0;
  return letters.map((char,i) => {
    const vowel = char.toLowerCase();
    const voice = /[aeiouy]/.test(vowel) && at-voiced >= 111;
    if (voice) { voiced = at; n++; }
    const beat = {at,char,vowel:voice ? vowel : null,n,end:/[.!?,]/.test(letters.slice(i+1,i+4).join(''))};
    const pause = char==='…' ? 315 : /[.!?]/.test(char) ? 142 :
      /[,—]/.test(char) ? (who==='okafor' ? 180 : 85) : char===' ' ? 16 : 27;
    at += pause*speed;
    return beat;
  });
}

export function bubble(who,line,actions,{remote=false,onClose,anchor,mood}={}) {
  const words = el('span');
  const answers = el('div',{className:'speech-replies'},actions);
  const box = el('article',{className:'speech', 'data-voice':who},
    el('div',{className:'speech-name'},remote && text('small','','Radio  /  '),crew[who][0]),
    onClose && el('button',{type:'button',className:'speech-x','aria-label':'Close',onclick:onClose},'×'),
    el('p',{'aria-label':line},el('span',{'aria-hidden':'true'},words)),
    answers);
  const beats = cadence(line,who,mood);
  let n = 0, start, raf;
  function finish() {
    if (n >= beats.length) return;
    n = beats.length;
    cancelAnimationFrame(raf);
    words.textContent = line;
    box.classList.remove('speaking');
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
    if (n >= beats.length) { rest.remove(); box.classList.remove('speaking'); return; }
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
    else if (answers.childElementCount === 1) first.click();
  };
  box.onclick = e => { if (!e.target.closest('button')) advance(); };
  box.onkeydown = e => {
    if (e.key !== ' ' && e.key !== 'Enter') return;
    if (e.repeat) { e.preventDefault(); return; }
    if (n < beats.length && answers.contains(e.target)) { e.preventDefault(); reveal(); }
  };
  return box;
}
