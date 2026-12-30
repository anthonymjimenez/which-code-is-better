import { hubs, axle, dwell, illuminate, onHub } from '../flashlight.js';
import { roomVoice, coin } from '../bubble.js';
import { t } from '../script.js';
import { sfx } from '../sfx.js';
import { el, text } from '../ui.js';
import { btn, div, closeKey } from '../station-ui.js';

// First-person cut-in. One uninterrupted beam per hub. Release to leave
// the light where it is, so touch users can see under their finger.
export function flashlight(mix, cancel, finish) {
  const cues=[t('beam.rear'),t('beam.middle'),t('beam.front')];
  const line=el('p',{role:'status'});
  const target=btn('hub',()=>aim(hubs[index],axle));
  const grip=div('grip',el('i'),el('b'),el('span'));
  const bay=div('axle',div('spill'),div('cone'),div('split'),target,grip);
  const panel=div('light',bay,div('coach',coin('sana','thinking'),line,closeKey(cancel,t('repair.leave'))),
    text('span','op-aim',t('beam.aim')));
  let index=0,lit=0,point,frame,last,voice;
  function aim(x,y) {
    x=Math.max(0,Math.min(100,x));
    y=Math.max(0,Math.min(100,y));
    point={x,y};
    bay.style.setProperty('--x',x+'%');
    bay.style.setProperty('--y',y+'%');
    const dx=x-66,dy=(106-y)*9/16;
    bay.style.setProperty('--turn',Math.atan2(dx,dy)+'rad');
    bay.style.setProperty('--reach',Math.hypot(dx,dy)*16/9+'%');
    if (lit && !onHub(point,index)) {
      lit=0;
      target.style.setProperty('--lit','0turn');
    }
    bay.classList.toggle('found',onHub(point,hubs.length-1));
  }
  function prompt() {
    target.style.left=hubs[index]+'%';
    target.style.top=axle+'%';
    target.setAttribute('aria-label',cues[index]);
    target.style.setProperty('--lit','0turn');
    line.textContent=cues[index];
    voice=roomVoice('sana',cues[index],'thinking',mix);
  }
  function tick(now) {
    if (!panel.isConnected) return;
    const before=lit;
    lit=illuminate(point,index,lit,last && !document.hidden ? now-last : 0);
    last=now;
    if (lit===dwell) {
      sfx('tools');
      const mark=div('checked');
      mark.style.left=target.style.left;
      mark.style.top=target.style.top;
      bay.append(mark);
      if (++index===hubs.length) return finish();
      lit=0;
      prompt();
    }
    if (before!==lit) target.style.setProperty('--lit',(lit/dwell)+'turn');
    frame=requestAnimationFrame(tick);
  }
  function track(e) {
    const r=bay.getBoundingClientRect();
    aim(100*(e.clientX-r.left)/r.width,100*(e.clientY-r.top)/r.height);
  }
  bay.onpointerdown=e=>{
    if (!e.isPrimary) return;
    bay.setPointerCapture(e.pointerId);
    track(e);
  };
  bay.onpointermove=e=>{ if (bay.hasPointerCapture(e.pointerId)) track(e); };
  panel.onkeydown=e=>{
    const delta={ArrowLeft:[-3,0],ArrowRight:[3,0],ArrowUp:[0,-5],ArrowDown:[0,5]}[e.key];
    if (!delta) return;
    e.preventDefault();
    aim(point.x+delta[0],point.y+delta[1]);
  };
  panel.dispose=()=>{cancelAnimationFrame(frame);voice?.();};
  aim(43,78);
  sfx('tap');
  prompt();
  frame=requestAnimationFrame(tick);
  return panel;
}
