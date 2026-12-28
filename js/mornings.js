import { exchange } from './threads.js';
import { t } from './script.js';
import { table } from './breakfast-table.js';
import { repairing } from './story-rules.js';
// Shared memories count once. Walking into a room or overhearing a line carries no score.
// The observation belongs to the visit, even if the player changes the wall later.
export const visits = {
  house: {
    line:t('visit.house'),
    said:t('visit.house.said'),
    read:t('visit.house.read'),
  },
  window: {
    line:t('visit.window'),
    said:t('visit.window.said'),
    read:t('visit.window.read'),
  },
  sun: {
    line:t('visit.sun'),
    said:t('visit.sun.said'),
    read:t('visit.sun.read'),
  },
  door: {
    line:t('visit.door'),
    said:t('visit.door.said'),
    read:t('visit.door.read'),
  },
};
const visitMemories = Object.fromEntries(Object.entries(visits).map(([key,{said,read}]) =>
  ['visit:'+key,{pim:{to:'wick',trust:4,said,read}}]));
export const visited = s => s.memories.some(id=>Object.hasOwn(visitMemories,id));
export function observation(s) {
  if (s.wall.includes('tiny')) return 'house';
  if (s.memories.includes('tiny')) return 'window';
  return s.wall.includes('seat') ? 'sun' : 'door';
}

export const mornings = {
  ...visitMemories,
  coffee:{okafor:{to:'wick',trust:5,said:t('message.coffee.okafor'),read:t('message.coffee.okafor.read')}},
  seat:{wick:{to:'jo',trust:7,said:t('message.seat.wick'),read:t('message.seat.wick.read')},
    jo:{to:'sana',trust:4,said:t('message.seat.jo'),read:t('message.seat.jo.read')}},
  tiny:{pim:{to:'wick',trust:9,said:t('message.tiny.pim'),read:t('message.tiny.pim.read')}},
  rally:{jo:{to:'marcus',trust:5,said:t('message.rally.jo'),read:t('message.rally.jo.read')},marcus:{to:'jo',trust:6,said:t('message.rally.marcus'),read:t('message.rally.marcus.read')}},
  banner:{wick:{to:'sana',trust:5,said:t('message.banner.wick'),read:t('message.banner.wick.read')}},
  quietHour:{sana:{to:'jo',trust:9,strain:-1,said:t('message.quietHour.sana'),read:t('message.quietHour.sana.read')}},
  duck:{hab:{to:'okafor',trust:4,said:t('message.duck.hab'),read:t('message.duck.hab.read')}},
  herbs:{jo:{to:'pim',trust:4,said:t('message.herbs.jo'),read:t('message.herbs.jo.read')}},
  filter:{marcus:{to:'jo',trust:5,said:t('message.filter.marcus'),read:t('message.filter.marcus.read')}},
};

export const keepsakes = {
  seat:[t('keep.seat.title'),t('keep.seat')],
  tiny:[t('keep.tiny.title'),t('keep.tiny')],
  banner:[t('keep.banner.title'),t('keep.banner')],
  duck:[t('keep.duck.title'),t('keep.duck')],
  herbs:[t('keep.herbs.title'),t('keep.herbs')],
  rally:[t('keep.rally.title'),t('keep.rally')],
  quietHour:[t('keep.quietHour.title'),t('keep.quietHour')],
};
export const findsByRoom = {'office/duck':'duck','lounge/pingpong':'rally','meeting/notes':'banner','oxygen/algae':'herbs','medical/sweets':'quietHour'};
export const pins = s => s.memories.filter(id=>Object.hasOwn(keepsakes,id));
export function display(s,id) {
  if (!pins(s).includes(id)) return s;
  const wall = s.wall ?? [];
  return {...s,inHand:s.inHand===id ? undefined : s.inHand,wall:wall.includes(id) ? wall.filter(item=>item!==id) : [...wall,id]};
}
// Offer the newest find at home. Older finds stay available in Keepsakes.
export const discover = (s,id) => pins(s).includes(id) && !s.wall.includes(id) ? {...s,inHand:id} : s;

// A short exchange runs in the room. The player can interrupt or walk straight past it.
// A fifth field marks spontaneous lines meant for the player. These never wait for a reply.
const toYou = (who,line,mood='neutral',sound) => [who,line,mood,sound,true];
export function conversation(s,cast) {
  // The shared breakfast speaks through js/breakfast-script.js, or not at all.
  if (s.room === 'kitchen' && table(s)) return [];
  const local=exchange(s,cast);
  if (local) return local;
  const has = id => s.memories.includes(id);
  const lines = {
    office:has('honest') ? [['hab',t('office.honest.0')]] :
      has('news') ? [['hab',t('office.news.0')],['okafor',t('office.news.1')]] : has('coffee') ? [['hab',t('coffee.after.0')],['okafor',t('coffee.after.1')]] : [],
    kitchen:!s.sat ? [
      ['jo',t('seat.banter.0'),'annoyed'],
      ['marcus',t('seat.banter.1'),'thinking','radio'],
      ['jo',t('seat.banter.2'),'annoyed'],
      ['pim',t('seat.banter.3'),'thinking','tools'],
      toYou('wick',t('seat.banter.4'),'happy','cup'),
    ] : s.atTable ? [
      toYou('wick',t('seat.aside.0'),'quiet'),
      toYou('wick',t('seat.aside.1'),'happy'),
      ...(!has('tiny') ? [toYou('pim',t('seat.aside.2'),'happy')] : []),
    ] : [['jo',t('seat.return.0')],['pim',t('seat.return.1'),'happy','toast']],
    quarters:has('tiny') ? [toYou('pim',t('model.after.0')),['marcus',t('model.after.1')]] :
      [toYou('pim',t('model.before.0'),'thinking','tools'),['marcus',t('model.before.1')],toYou('pim',t('model.before.2'),'happy')],
    'rover-bay':repairing(s) ? [toYou('sana',t('room.rover-bay.0'),'tired','tools')] : [],
    meeting:has('news') ? [] : [toYou('wick',t('room.meeting.0')),toYou('wick',t('room.meeting.1'),'quiet','rustle')],
    lounge:[['jo',t('room.lounge.0')],['marcus',t('room.lounge.1'),'annoyed','rally'],['jo',t('room.lounge.2')]],
    power:has('slot:marcus') ? [['marcus',t('room.power.fixed.0')]] : [['marcus',t('room.power.0'),'thinking'],['jo',t('room.power.1')]],
    medical:[toYou('sana',t('room.medical.0'),'quiet')],
    oxygen:[['jo',t('room.oxygen.0')],['hab',t('room.oxygen.1')]],
    water:[toYou('marcus',t('room.water.0'),'thinking','drips')],
    fabrication:[toYou('pim',t('room.fabrication.0'),'happy','tools')],
    'cold-store':[toYou('jo',t('room.cold-store.0'))],
  }[s.room] ?? [];
  if (s.room==='kitchen' && !s.sat && !['jo','marcus','pim'].every(id=>cast.has(id))) {
    return [toYou('wick',t('seat.banter.4'),'happy','cup')].filter(([id])=>cast.has(id));
  }
  if (s.room==='quarters' && !cast.has('pim')) return [];
  if (s.room==='kitchen' && s.sat && !s.atTable && !(cast.has('jo') && cast.has('pim'))) return [];
  if (s.room==='power' && cast.has('marcus') && !cast.has('jo')) return lines.slice(0,1);
  if (['meeting','lounge','oxygen','power'].includes(s.room) && !lines.every(([id])=>cast.has(id))) return [];
  // A line the writer cut is silence, not an empty caption.
  return lines.filter(([id,line])=>cast.has(id) && line);
}

export const roomTone = {
  office:['keys','rustle'],kitchen:['cup','toast','kettle'],quarters:['purr','tools'],
  lounge:['rally','cup'],meeting:['rustle','keys'],water:['drips'],medical:['rustle'],
  'cold-store':['kettle'],fabrication:['tools'],power:['filter'],'life-support':['kettle'],
  'rover-bay':['tools'],pressure:['latch'],airlock:['latch'],oxygen:['drips'],ship:['rustle'],
};
export const objectTone = {
  toaster:'toast',mug:'cup',coffee:'cup',fridge:'latch',locker:'tools',trunk:'latch',cat:'purr',
  chorechart:'rustle',notes:'rustle',pingpong:'rally',meter:'filter',fan:'kettle',puck:'radio',
  priyanote:'rustle',album:'rustle',goggles:'tools',algae:'drips',sweets:'rustle',tin:'cup',
};
