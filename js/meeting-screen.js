import {el, text} from './ui.js';
import {t} from './script.js';

// The room's permanent monitor doubles as the speaker's large touch target.
export function meetingScreen(s,inspect) {
  const show=s.memories.includes('company');
  const bars=[22,39,63,34,56,96,68,38,24,54,72,87,48,59,33,18,26,65,90,52,38,50,26,17];
  const title=show ? t('trace.air') : t('trace.interval');
  const content=show ? [
    el('img',{src:'img/prints/seat.webp',alt:''}),
    text('strong','',title),
    el('span',{className:'air-bars'},bars.map((height,i)=>el('i',{style:'height:'+height+'%;animation-delay:-'+(i*0.27)+'s'}))),
  ] : [
    text('span','',t('trace.outage')),
    text('strong','',title),
    text('span','',t('trace.landing')),
  ];
  return el('button',{className:'station-display '+(show?'on-air':'air-log'),type:'button',
    onclick:inspect,'aria-label':show ? title : [t('trace.outage'),title,t('trace.landing')].join(' · ')},...content);
}
