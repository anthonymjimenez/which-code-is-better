import { validField } from './fieldwork.js';
import { comparingDates, validDetails, visit } from './threads.js';
import { t } from './script.js';
import { active, aftermath, allResolved, conflictById, resolve, upcoming } from './conflicts.js';
import { COMPANIONS, crew, homes, pimRoute } from './crew.js';
import { knownMoment, person, remember, remembers } from './trust.js';
import { HOME, PLACES, SIGHTS } from './mars-data.js';
import { PLAN } from './codebase-data.js';
import { pins, visited, observation } from './mornings.js';
import { AVATARS } from './avatar.js';
import { gathered, table, validTable } from './breakfast.js';
import { briefing } from './story.js';
import { repairing } from './story-rules.js';

export const SAVE_VERSION = 5;
export { crew };

// Preserve old endings and trust. Never require a returning player to finish a dispute.
export function moveIn(s,now) {
  if (s.resident) return s.sol == null ? {...s,sol:1} : s;
  const {ready,...old} = s;
  return {...old,resident:true,sol:1,step:'open',movedIn:now,wall:[],met:s.step!=='okafor'};
}
export const newGame = ({name,who,greeting},now=Date.now()) => moveIn(remember({v:SAVE_VERSION,name,who,step:'okafor',room:'office',memories:[]},['human','late'].includes(greeting) ? greeting : null),now);
export const rooms = {
  office:t('room.name.office'), meeting:t('room.name.meeting'), lounge:t('room.name.lounge'), kitchen:t('room.name.kitchen'), quarters:t('room.name.quarters'), medical:t('room.name.medical'), 'cold-store':t('room.name.cold-store'),
  water:t('room.name.water'), power:t('room.name.power'), fabrication:t('room.name.fabrication'), 'life-support':t('room.name.life-support'), pressure:t('room.name.pressure'), oxygen:t('room.name.oxygen'), 'rover-bay':t('room.name.rover-bay'), airlock:t('room.name.airlock'), ship:t('room.name.ship'),
};
export const allowed = (s,room) => Object.hasOwn(PLAN,room) && (s.step === 'open' || room === 'office' || (s.step === 'kitchen' && room === 'kitchen'));
export const lockedWhy = s => s.step === 'okafor' ? 'Okafor is waiting for you here.' : 'Breakfast first. Everyone is waiting in the Kitchen.';
export function travel(s,room) {
  if (!allowed(s,room)) return s;
  const next = upcoming(s);
  const moving = {...s,room};
  if (room !== s.room) delete moving.atTable;
  if (s.resident) {
    if (room!=='kitchen') { delete moving.breakfast; delete moving.gathering; }
    if (room!=='quarters') delete moving.showingModel;
    if (room!=='power') delete moving.listening;
    return moving;
  }
  return next?.room === room ? {...moving,ready:next.id} : moving;
}
export const metOkafor = (s,memory) => s.step === 'okafor' ? {...remember(s,memory),step:'kitchen'} : s;

export function settle(s,c,key,now) {
  const next = resolve(s,c,key,now);
  if (s === next) return s;
  if (c.opening) return {...next,step:'open'};
  if (!next.companion || (s.resident && willCome(next,next.companion))) return next;
  return !willCome(next,next.companion) || allResolved(next) ? dismiss(next) : next;
}

// ---------------------------------------------------------------- where people are
export const SLOT = 4*60*1000;
const mix = n => { n = Math.imul(n^(n>>>15),2246822519); n = Math.imul(n^(n>>>13),3266489917); return (n^(n>>>16))>>>0; };
const salt = id => [...id].reduce((a,c) => a*31+c.charCodeAt(0),7);
export function roster(s,now) {
  const on = {};
  if (s.step === 'okafor') { on.okafor = ['office','Waiting for you']; on.hab = ['office','Monitoring the station']; return on; }
  if (s.step === 'kitchen') {
    on.okafor = ['office','Watching the clock']; on.hab = ['office','Monitoring the station'];
    for (const [who,doing] of [['jo','Guarding the toaster'],['marcus','Guarding the padlock'],['sana','Asleep in the queue'],['wick','In the breakfast queue'],['pim','Under the table']]) on[who] = ['kitchen',doing];
    return on;
  }
  for (const who of Object.keys(crew)) {
    if (who === s.companion) { on[who] = [s.room,'With you']; continue; }
    const list = homes[who], slot = Math.floor(now/SLOT);
    on[who] = [list[mix(slot*7+salt(who))%list.length],'On shift'];
  }
  if (s.resident) {
    // Familiar faces for the first morning, then the regular rotating shift.
    const morning = now-s.movedIn < 15*60000;
    const put = (id,room,doing) => { on[id]=[room,doing]; };
    if (morning) {
      put('okafor','office','Making coffee'); put('hab','office','Counting mugs');
      put('jo','kitchen','Making toast'); put('marcus','power','Checking the filters');
      put('sana','medical','Finishing night shift'); put('pim','quarters','Making a model');
    }
    if (!s.met) put('okafor','office','Keeping the coffee hot');
    // These locations are independent of which room the player is looking at.
    // A visit starts a memory that can bring people together elsewhere.
    const breakfast = !s.sat || s.breakfast;
    if (breakfast) put('wick','kitchen','Saving your seat');
    if (breakfast) {
      put('marcus','kitchen','Levelling the table');
      put('jo','kitchen','Making toast');
    }
    if (breakfast && !remembers(s,'tiny')) put('pim','kitchen','Fixing a chair');
    if (morning && !breakfast) {
      put('wick','meeting','Folding a banner');
      if (!remembers(s,'tiny')) put('pim','quarters','Making a model');
      if (remembers(s,'tiny') && !remembers(s,'rally')) {
        put('jo','lounge','Playing doubles'); put('marcus','lounge','Asking for a replay');
      }
      if (remembers(s,'rally') && !remembers(s,'herbs')) {
        put('jo','oxygen','Watering basil'); put('hab','oxygen','Counting leaves');
      }
    }
    // Shift work fits around the crew’s own plans. The table and companions take priority.
    if (s.sat && !breakfast && visit(s) && !remembers(s,'honest')) {
      put('pim','quarters',t('trace.plan.model'));
    }
    if (comparingDates(s) && s.sol===(s.noticeSol ?? 2)) {
      put('wick','meeting',t('trace.plan.wick'));
      put('marcus','meeting',t('trace.plan.log'));
    }
    if (s.habitSeen && s.sol===(s.noticeSol ?? 2)+1) {
      put('wick','meeting',t('trace.plan.song'));
      put('marcus','meeting',t('trace.plan.sound'));
    }
    if (s.showingModel && !remembers(s,'tiny')) {
      put('marcus','quarters','Looking at the model');
      put('pim','quarters','Lifting the roof');
    }
    if (s.listening && s.room==='power' && upcoming(s)) {
      for (const id of ['jo','marcus']) put(id,'power','Sharing the outlet');
    }
    const echo = aftermath(s,now);
    if (echo?.room===s.room) for (const id of [...echo.staying,echo.who]) put(id,s.room,'Hanging back');
    // She is under the rover until it works. Everyone else has opinions about it.
    if (repairing(s)) put('sana','rover-bay','Fixing the rover');
    if (briefing(s)) { put('okafor','office','Holding a notice from Earth'); put('hab','office','Holding the receipt'); }
    // Afterwards there is someone at the table to notice that they didn't set the place.
    if (table(s)==='habit') {
      if (s.room==='kitchen' && !s.inBunk) put('wick','kitchen','Looking at the spare place');
      if (!s.habitSeen || (s.room==='kitchen' && !s.inBunk)) put('jo','kitchen','Warming a second cup');
    }
    if (gathered(s)) {
      // A clear sightline, and nobody to redraw the room halfway through the moment.
      for (const [id,[room]] of Object.entries(on)) {
        if (room==='kitchen') put(id,homes[id].find(x=>x!=='kitchen'),'On shift');
      }
      put('wick','kitchen','Eating breakfast'); put('jo','kitchen','Keeping a cup warm'); put('sana','kitchen','Coming off night shift');
    }
    if (s.companion) put(s.companion,s.room,'With you');
    return on;
  }
  const c = active(s,now);
  if (c) {
    for (const who of c.parties) on[who] = [c.room,c.title];
  } else if (upcoming(s)?.id === 'locker') {
    on.pim = [s.companion === 'pim' ? s.room : 'kitchen','Saving a piece of toast'];
    on.marcus = ['quarters','Following a wire'];
  } else if (allResolved(s) && (!s.sat || s.atTable)) {
    on.wick = ['kitchen','Saving your seat'];
    if (!person(s,'pim').wary) on.pim = ['kitchen','At the table'];
  }
  const witness = aftermath(s,now);
  if (witness) {
    for (const who of [...witness.staying,witness.who]) {
      if (c?.parties.includes(who) || (allResolved(s) && ['wick','pim'].includes(who))) continue;
      on[who] = [witness.room,'Hanging back'];
    }
  }
  if (s.companion && !c?.parties.includes(s.companion)) on[s.companion] = [s.room,'With you'];
  return on;
}

// ---------------------------------------------------------------- companions
export const COME = 50;
export const canCompanion = who => Object.hasOwn(COMPANIONS,who);
// Pim volunteers for his own repair. Once credited he follows the usual trust rule.
export const pimOffer = s => s.step === 'open' && !remembers(s,'trip:pim') && !person(s,'pim').wary;
export const willCome = (s,who) => canCompanion(who) && !(who === 'sana' && repairing(s)) && !person(s,who).wary &&
  ((who === 'pim' && pimOffer(s)) || person(s,who).trust >= COME);
export const hasGuide = s => s.companion === 'pim' && pimOffer(s);
export const guidedPlace = s => hasGuide(s) ? PLACES.find(p => p.id === pimRoute.place) : null;
export const creditPim = s => hasGuide(s) && s.visitedWithPim && s.found?.includes(pimRoute.place) ? remember(s,'trip:pim') : s;
export const invite = (s,who) => s.step === 'open' && willCome(s,who) ? {...s,companion:who} : s;
export const dismiss = s => { const {companion,...rest} = s; return rest; };

// ---------------------------------------------------------------- Mars
export const CELL = 200;
export const SIGNAL = 1200;             // past this far from the bay, Perfect AI has no signal
export const cellOf = (x,y) => Math.floor(x/CELL)+Math.floor(y/CELL)*1000;
export const outOfSignal = (x,y) => Math.hypot(x-HOME.x,y-HOME.y) > SIGNAL;
export const revealRadius = s => 340*(COMPANIONS[s.companion]?.reveal ?? 1);
export const survey = (s,x,y) => {
  const r = revealRadius(s), cells = new Set(s.fog ?? []);
  for (let cy = y-r; cy <= y+r; cy += CELL) for (let cx = x-r; cx <= x+r; cx += CELL) if (Math.hypot(cx-x,cy-y) <= r) cells.add(cellOf(cx,cy));
  return cells.size === (s.fog ?? []).length ? s : {...s,fog:[...cells]};
};
export const surveyed = (s,x,y) => (s.fog ?? []).includes(cellOf(x,y));
export function arrive(s,place) {
  const next = s.found?.includes(place.id) ? s : {...s,found:[...(s.found ?? []),place.id]};
  if (hasGuide(next) && place.id === pimRoute.place) return {...next,visitedWithPim:true};
  return next.companion && next.companion !== 'pim' ? remember(next,'trip:'+next.companion) : next;
}
export const passSight = (s,i) => s.sights?.includes(i) ? s : {...s,sights:[...(s.sights ?? []),i]};

// Sleeping advances the calendar. Shifts keep their own clock.
export function sleep(s) {
  if (!s.inBunk) return s;
  const next = {...s,sol:(s.sol ?? 1)+1,pimWaiting:!visited(s),inHand:undefined};
  // Sleep puts away anything still on the unpacking tray.
  if (s.field?.latest) {
    const {latest,...field}=s.field;
    next.field=field;
  }
  // Pim has finished the locker walk. He knocks as a guest in the morning.
  if (next.pimWaiting && next.companion==='pim') delete next.companion;
  return next;
}
export function answerPim(s) {
  if (!s.inBunk || !s.pimWaiting || visited(s)) return s;
  return remember({...s,pimWaiting:false},'visit:'+observation(s));
}

// ---------------------------------------------------------------- saves
const remembersBreakfast = s => conflictById('breakfast').resolutions.some(r => remembers(s,'breakfast:'+r.key));
export function validGame(s) {
  return AVATARS.includes(s?.who) && typeof s.name === 'string' && !!s.name.trim() && ['okafor','kitchen','open'].includes(s.step) && Array.isArray(s.memories) &&
    s.memories.every(knownMoment) && validTable(s) && validDetails(s) && validField(s) && allowed(s,s.room) && ['found','sights','fog','readConflicts'].every(k => s[k] === undefined || Array.isArray(s[k])) &&
    Object.values(s.ended ?? {}).every(Number.isFinite) && (s.resident === true
      ? s.step==='open' && Number.isFinite(s.movedIn) && Array.isArray(s.wall) && new Set(s.wall).size===s.wall.length && s.wall.every(id=>pins(s).includes(id)) &&
        (s.sol===undefined || (Number.isSafeInteger(s.sol) && s.sol>0)) &&
        (s.noticeSol===undefined || (Number.isSafeInteger(s.noticeSol) && s.noticeSol>=2 && s.noticeSol<=s.sol && remembers(s,'news'))) &&
        (s.lastKnock===undefined || (Number.isSafeInteger(s.lastKnock) && s.lastKnock>=2 && s.lastKnock<=s.sol)) &&
        [undefined,true].includes(s.photoOffered) && [undefined,true].includes(s.signalled) &&
        (s.inHand===undefined || (pins(s).includes(s.inHand) && !s.wall.includes(s.inHand))) &&
        (s.pimWaiting===undefined || s.pimWaiting===false || (s.pimWaiting===true && s.inBunk===true && s.sol>=2 && !visited(s)))
      : !s.resident && (s.step !== 'open' || remembersBreakfast(s))) && (!s.companion || canCompanion(s.companion));
}
// Saves from older versions of the game keep the name, the badge and how breakfast ended, and rejoin the new game.
function migrate(s,now) {
  // Version 5 adds the shared breakfast. Everything it saves is absent on a morning that hasn't had one.
  if (s?.v === 4) return {...s,v:SAVE_VERSION};
  if (s?.v === 3) {
    const {bank,lastSeen,...keep} = s;
    return {...keep,v:SAVE_VERSION};
  }
  if (!s || typeof s !== 'object' || (s.v ?? 0) >= 3 || !AVATARS.includes(s.who)) return s;
  const memories = (s.memories ?? []).filter(m => ['human','late','direct','joke'].includes(m));
  const ending = (s.memories ?? []).includes('cosign') ? 'both' : s.cover === 'trace' ? 'marcus' : 'jo';
  if (s.step !== 'clear') return {v:SAVE_VERSION,name:s.name,who:s.who,step:'okafor',room:'office',memories};
  const done = conflictById('breakfast').id;
  return {v:SAVE_VERSION,name:s.name,who:s.who,step:'open',room:'office',memories:[...memories,done+':'+ending],ended:{[done]:now}};
}
export function loadGame(raw,now) {
  if (raw === null || raw === undefined) return {state:null,rejected:false};
  let s;
  try { s = JSON.parse(raw); } catch { return {state:null,rejected:true}; }
  if (s === null) return {state:null,rejected:false};
  if (s?.v !== undefined && !(Number.isInteger(s.v) && s.v >= 0 && s.v <= SAVE_VERSION)) return {state:null,rejected:true};
  s = migrate(s,now);
  return validGame(s) ? {state:s,rejected:false} : {state:null,rejected:true};
}
export { allResolved, PLACES, SIGHTS, HOME };
