// The field illustrations are cut from one transparent print. Coordinates are
// [left, top, right, bottom] in the 1254px sheet, including its uneven gutters.
import { detail } from './threads.js';
import { breakfastPrint } from './breakfast-print.js';
import { el, text } from './ui.js';
import { t } from './script.js';
import { icon } from './icons.js';
import { objects } from './rooms-data.js';
import { finds } from './arrival-data.js';
import { roverFixed } from './story-rules.js';

export const prints = {
  rocket:[9,5,201,225], mars:[214,15,420,221], panel:[423,13,630,223],
  coffee:[635,25,841,217], toaster:[842,19,1051,225], fridge:[1060,6,1247,225],
  tin:[5,237,215,425], mug:[222,233,421,424], earthsign:[423,228,631,443],
  locker:[664,225,795,445], trunk:[827,237,1049,424], chorechart:[1057,225,1254,432],
  board:[2,446,212,636], puck:[212,458,422,622], notes:[423,444,620,636],
  table:[626,456,827,636], sofa:[826,448,1064,636], skeleton:[1070,432,1233,641],
  snowman:[4,640,207,844], butter:[207,642,424,830], glove:[428,637,598,840],
  goggles:[601,651,832,828], rejects:[834,639,1042,844], hamster:[1043,643,1251,841],
  meter:[5,846,212,1033], fan:[212,837,407,1034], priyanote:[413,839,617,1033],
  cbradio:[619,830,830,1044], cab:[831,845,1047,1035], rock:[1048,855,1249,1030],
  checklist:[8,1034,215,1252], boots:[216,1041,414,1248], starchart:[408,1040,620,1247],
  album:[614,1045,846,1246], window:[843,1036,1054,1252], sweets:[1055,1035,1248,1252],
};
export const singles={cat:'biscuit',duck:'duck',pingpong:'rally',algae:'herbs'};
export function illustration(key) {
  const box=prints[key];
  if (!box) return el('img',{src:'img/prints/'+(singles[key] ?? key)+'.webp',alt:''});
  const [x,y,r,b]=box, w=r-x, h=b-y, size=Math.max(w,h);
  const style='width:'+100*w/size+'%;height:'+100*h/size+'%;background-size:'+125400/w+'% '+125400/h+'%;background-position:'+100*x/(1254-w)+'% '+100*y/(1254-h)+'%';
  return el('i',{style});
}

// Describe the room without mutating it. Only a completed inspection can record a detail.
export function observation(s,key) {
  const room=s.room;
  const [title,original]=(room==='bunker' ? finds : objects[room])[key];
  const local=detail(s,key);
  if (local) return {key,title,...local,who:s.who};
  const has=id=>s.memories?.includes(id);
  let line=original, reply;
  switch (room+'/'+key) {
    case 'bunker/mars':
      if (has('news')) line=t('look.mars.news');
      else if (s.sol>1) line=t('look.mars.later');
      break;
    case 'bunker/rocket':
      if (has('visit:house')) line=t('look.rocket.pim');
      break;
    case 'office/board': line=t('look.board'); break;
    case 'office/coffee':
      if (has('honest')) line=t('look.coffee.tea');
      else if (has('news')) line=t('look.coffee.news');
      else if (has('coffee')) reply=['okafor',t('look.coffee.okafor'),'quiet'];
      break;
    case 'kitchen/toaster':
      if (has('company')) line=t('look.toaster.shared');
      else if (!s.sat) reply=['jo',t('look.toaster.jo'),'thinking'];
      break;
    case 'kitchen/mug':
      if (has('company')) line=t('look.mug.shared');
      else if (s.cupSeen) line=t('look.mug.cup');
      else if (s.sat) reply=['wick',t('look.mug.wick'),'happy'];
      break;
    case 'quarters/locker':
      if (has('tiny')) line=t('look.locker.gone');
      break;
    case 'quarters/chorechart':
      if (has('company')) line=t('look.chart.shared');
      else if (has('torch')) line=t('look.chart.torch');
      break;
    case 'medical/sweets':
      if (!has('quietHour')) line=t('look.jar.moon');
      break;
    case 'meeting/notes':
      if (!has('banner')) line=t('look.notes.flag');
      break;
    case 'quarters/cat': reply=['pim',t('look.cat.pim'),'happy']; break;
    case 'rover-bay/cbradio':
      if (has('news')) line=t('look.radio.news');
      reply=['sana',t('look.radio.sana'),'quiet'];
      break;
    case 'rover-bay/cab':
      line=roverFixed(s) ? t('look.cab.ready') : t('repair.note');
      break;
    case 'lounge/pingpong': reply=['marcus',t('look.paddle.marcus'),'annoyed']; break;
    case 'ship/album': reply=['pim',t('look.album.pim'),'happy']; break;
  }
  return {key,title,line,reply};
}

// One disposable aside per room. Never focus, trap a key, or queue old discoveries.
export function inspections() {
  const dock=el('div',{className:'look-dock',role:'status','aria-live':'polite','aria-atomic':'true'});
  let timer,replyTimer,source;
  function clear() {
    clearTimeout(timer); clearTimeout(replyTimer);
    source?.classList.remove('examined');
    source=null;
    dock.replaceChildren();
  }
  function show({key,title,line,action,tag,photo,who},anchor,done,react) {
    clear();
    source=anchor;
    source?.classList.add('examined');
    dock.classList.toggle('look-right',(source?.getBoundingClientRect().left ?? 0)<innerWidth/2);
    const art=photo ? breakfastPrint(who,photo) : el('span',{className:'look-art','aria-hidden':'true'},illustration(key));
    const follow=action && el('button',{type:'button',className:'look-action',onclick:()=>{
      clear(); action.run();
    }},action.label,icon('arrow',15));
    const card=el('article',{className:'look-card','data-item':key},
      art,el('div',{className:'look-copy'},text('strong','',title),line && text('p','',line),
        tag && text('small','',tag),follow));
    dock.append(card);
    function expire() {
      if (!dock.isConnected) return clear();
      if (document.hidden || card.matches(':focus-within') || (matchMedia('(hover:hover)').matches && follow?.matches(':hover'))) {
        timer=setTimeout(expire,900); return;
      }
      clear(); done?.();
    }
    const duration=Math.max(action ? 8500 : 4100,1600+260*(line?.split(/\s+/).length ?? 0));
    timer=setTimeout(expire,duration);
    if (react) {
      // Let the player recognise the object before someone comments on it.
      const delay=Math.min(2800,1000+80*(line?.split(/\s+/).length ?? 0));
      replyTimer=setTimeout(()=>{
        if (document.hidden || !card.isConnected) return;
        const {slip,length}=react();
        dock.append(slip);
        clearTimeout(timer);
        timer=setTimeout(expire,Math.max(duration-delay,length+2100,3800));
      },delay);
    }
  }
  return {dock,clear,show,get active(){return !!dock.firstChild;}};
}
