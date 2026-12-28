// One speaker at a time. The player can leave, listen again or ask for Perfect AI's version.
import { t } from '../script.js';
import { el } from '../ui.js';
import { roomVoice, coin } from '../bubble.js';
import { sfx } from '../sfx.js';
import { crew } from '../crew.js';
import { orb } from '../perfect-ai.js';
import { available, hear, heard, readConflict } from '../conflicts.js';
import { settle } from '../sim.js';

const div = (name,...kids) => el('div',{className:'sc-'+name},...kids);
const name = id => crew[id][0];
const duration = line => Math.max(1550,line.split(/\s+/).length*350);

export function conflictScene(c,{root,nodes,stage,mix,getState,setState,now,ended}) {
  const layer = div('scene'), voice = div('bark'), aside = div('whisper'), verbs = div('verbs');
  root.dataset.dispute = c.id;
  layer.setAttribute('role','group');
  layer.setAttribute('aria-label',c.title);
  for (const n of [voice,aside]) n.setAttribute('aria-live','polite');
  layer.append(voice,aside,verbs);
  root.append(layer);
  let finishing = false, privateLine = false, timer, pending, speaker, frame, paused = false;
  let stopVoice, foley;
  const hush = () => { stopVoice?.(); clearTimeout(foley); };
  const stop = () => { hush(); clearTimeout(timer); pending = null; };
  function later(action,ms) {
    clearTimeout(timer); // The current line is still playing.
    pending = action;
    timer = setTimeout(() => {
      if (paused) return;
      pending = null;
      action();
    },ms);
  }
  function follow() {
    const anchor = nodes().get(speaker);
    if (anchor && !paused) {
      const r = anchor.getBoundingClientRect(), x = r.left+r.width/2;
      const side = voice.offsetWidth/2+10;
      const left = Math.min(innerWidth-side,Math.max(side,x));
      voice.style.left = left+'px';
      voice.style.setProperty('--tail',x-left+'px');
      voice.style.top = Math.max(aside.getBoundingClientRect().bottom+voice.offsetHeight+15,r.top-8)+'px';
    }
    frame = requestAnimationFrame(follow);
  }
  function bark(who,line) {
    speaker = who;
    const mood=finishing ? 'neutral' : who==='jo' ? 'annoyed' : 'thinking';
    voice.dataset.voice=who;
    voice.replaceChildren(coin(who,mood),div('words',el('strong',{},name(who)),line));
    hush();
    stopVoice = roomVoice(who,line,mood,mix);
    stage()?.listen(who,line,mood,stopVoice);
    if (line===c.hearings.marcus?.says && c.id==='slot') foley=setTimeout(()=>sfx('filter'),1230);
  }
  function whisper(line,by=t('ui.perfect.ai')) {
    aside.replaceChildren(orb(),div('hint',el('strong',{},by),el('p',{},line)));
  }
  function argue(i=0) {
    if (finishing) return;
    const [who,line] = c.argument[i];
    bark(who,line);
    stage()?.act(who,{react:'point'});
    if (c.argument[i+1]) later(() => argue(i+1),duration(line));
  }
  function replay() {
    if (finishing) return;
    stop(); privateLine = false;
    whisper(c.summary); draw(); argue();
  }
  function hearOut(who) {
    if (finishing) return;
    stop(); privateLine = false;
    const h = c.hearings[who];
    const next = hear(getState(),c,who);
    if (next !== getState()) setState(next);
    bark(who,h.says);
    stage()?.act(c.parties.find(id => id !== who),{face:'worried'});
    whisper(c.parties.every(id => heard(next,c,id)) ? c.catch : h.leftOut);
    draw();
  }
  function consult() {
    stop();
    const i = c.intercept;
    privateLine = true;
    setState(readConflict(getState(),c));
    whisper('“'+i.said+'”',t('ui.private.between').replace('{from}',name(i.who)).replace('{to}',name(i.to)));
    mix?.speak(.85); sfx('perfect'); draw();
  }
  function actions() {
    const s = getState(), choices = [], listening = c.parties.some(who => heard(s,c,who));
    for (const who of c.parties) if (!heard(s,c,who)) choices.push([t('ui.hear').replace('{who}',name(who)),() => hearOut(who),'hear']);
    if (listening) for (const r of available(s,c)) {
      if (!r.suggested) choices.push([r.words,() => finish(r),r.needs ? 'together' : 'decision',r]);
    }
    if (privateLine) {
      choices.length = 0;
      const r = available(s,c).find(r => r.suggested);
      if (r) choices.push([t('ui.keep.private'),() => {
        if (!listening) return replay();
        privateLine = false;
        whisper(c.parties.every(id => heard(s,c,id)) ? c.catch : c.summary);
        draw();
      },'ask'],[t('ui.quote.in.public'),() => finish(r),'private']);
    } else choices.push([t('ui.ask.perfect.ai'),consult,'ask']);
    choices.push([t('ui.step.away'),ended,'leave']);
    return choices;
  }
  function draw() {
    const focused = verbs.contains(document.activeElement);
    const options=actions();
    const row=div('calls'), more=div('more');
    for (const [i,[words,act,style,r]] of options.entries()) {
      const b=el('button',{type:'button',className:'sc-verb '+style,onclick:e=>{if(e.detail<2)act();}},
        el('kbd',{},String(i+1)),words);
      if (r) {
        const side=r.needs || [r.speaker];
        b.prepend(div('sides',side.map(who=>coin(who,'thinking')),r.needs?t('ui.a.third.way'):t('ui.with').replace('{who}',name(r.speaker))));
        b.append(el('small',{},({jo:t('slot.jo.cost'),marcus:t('slot.marcus.cost'),split:t('slot.split.cost')})[r.key]));
        row.append(b);
      } else more.append(b);
    }
    verbs.replaceChildren();
    if (row.children.length) verbs.append(div('optional',t('ui.leads.call')),row);
    verbs.append(more);
    if (focused) {
      const safe = verbs.querySelector('.hear,.ask');
      (safe ?? root).focus({preventScroll:true});
    }
  }
  function finish(r) {
    if (finishing || paused) return;
    const next = settle(getState(),c,r.key,now());
    if (next === getState()) return;
    stop(); finishing = true; setState(next);
    verbs.replaceChildren(); root.querySelector('.op-world').inert = true;
    const respond = (who,line) => {
      bark(who,line);
      for (const [id,face] of Object.entries(r.faces)) stage()?.act(id,{face});
    };
    respond(r.speaker,r.reply);
    whisper(r.ai);
    if (c.id==='slot' && r.key==='marcus') sfx('steady');
    later(() => {
      respond(...r.then);
      if (r.leaves) stage()?.act(r.leaves,{leave:94});
      later(() => { root.querySelector('.op-world').inert = false; ended(); },duration(r.then[1]));
    },duration(r.reply));
  }
  whisper(c.parties.every(id => heard(getState(),c,id)) ? c.catch : c.summary); draw();
  frame = requestAnimationFrame(follow);
  later(() => argue(),350);
  return {
    hear:hearOut, replay, finishing:() => finishing,
    pause(value) {
      paused = value; layer.inert = paused;
      if (paused) hush();
      if (!paused && pending) later(pending,500);
    },
    key(e) {
      if (finishing || paused) return false;
      const choice = actions()[Number(e.key)-1];
      if (!choice) return false;
      choice[1](); return true;
    },
    dispose() { stop(); cancelAnimationFrame(frame); layer.remove(); delete root.dataset.dispute; },
  };
}
