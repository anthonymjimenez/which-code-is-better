// Shared memories count once. Walking into a room or overhearing a line carries no score.
// The observation belongs to the visit, even if the player changes the wall later.
export const visits = {
  house: {
    line:'You put my house up! Hang on. Now I have to put a smaller one inside it.',
    said:'Wick. It’s on the wall. I need a smaller pencil.',
    read:'He’s trying to draw his own work inside his own work.',
  },
  window: {
    line:'Oh. Your window goes that far over? I owe tiny you a much better view.',
    said:'I gave them about half the sky they’re entitled to. I can fix it.',
    read:'He came to measure a window and stayed for the view.',
  },
  sun: {
    line:'That’s Wick’s sun! Hold still. I’m trying to get the number of rays right.',
    said:'How many lines on your suns? I’m doing the wall in B-07.',
    read:'He asked Wick for an original drawing. There are now twelve.',
  },
  door: {
    line:'Could you stand there a second? Good. I’ve made every door on the station one you wide.',
    said:'I measured the new boss. The doors in my model should work now.',
    read:'You’ve become a unit of measurement.',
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
  coffee:{okafor:{to:'wick',trust:5,said:'We stood by the pot for a minute. I nearly made a speech. Very close call.',read:'First time today he’s put his notes down.'}},
  seat:{wick:{to:'jo',trust:7,said:'They sat with me. You can put the spare chair away. Yes, both spare chairs.',read:'He was prepared to move the whole table to find you.'},
    jo:{to:'sana',trust:4,said:'Sat down and ate while it was hot. Miracles happen.',read:'The first thing she wants to know is whether you’ve eaten.'}},
  tiny:{pim:{to:'wick',trust:9,said:'We looked at all my little rooms. Even the one with no roof yet.',read:'He’s been waiting for someone to look inside his locker.'}},
  rally:{jo:{to:'marcus',trust:5,said:'Finally. A witness to your illegal serve.',read:'She’s counting you in for doubles.'},marcus:{to:'jo',trust:6,said:'Someone actually checked the line. Rematch?',read:'He’s already found you a spare paddle.'}},
  banner:{wick:{to:'sana',trust:5,said:'We kept the little flag. My spelling was right this time.',read:'Someone noticed what he made.'}},
  quietHour:{sana:{to:'jo',trust:9,strain:-1,said:'They saw my note and closed the door quietly. Send them the good sweets.',read:'She remembers who protects her mornings.'}},
  duck:{hab:{to:'okafor',trust:4,said:'Desk bird acknowledged. I am updating the seating chart.',read:'It has been waiting to file this.'}},
  herbs:{jo:{to:'pim',trust:4,said:'Someone noticed the basil. One more leaf and we can have pesto. For one.',read:'She grows a little bit of Earth here.'}},
  filter:{marcus:{to:'jo',trust:5,said:'They stopped to listen. You can hear the loose screw from the door.',read:'He rarely gets company down here.'}},
};

export const keepsakes = {
  seat:['Wick’s place card','He drew a little sun where your title should go.'],
  tiny:['Pim’s paper house','The windows are punched out with the tip of a pencil.'],
  banner:['Welcome pennant','Wick left the last letter loose in case you change your name.'],
  duck:['Deputy duck','The office duck had a spare badge. Naturally.'],
  herbs:['Pressed basil','Jo tucked a leaf between two sheets of ration paper.'],
  rally:['Doubles club','A faded club patch, recovered from under the net.'],
  quietHour:['Night shift moon','Sana slips these under the doors of people who let her sleep.'],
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
  const has = id => s.memories.includes(id);
  const lines = {
    office:has('coffee') ? [['hab','Cup count unchanged.'],['okafor','I’ve switched to a larger cup.']] : [],
    kitchen:!s.sat ? [
      ['jo','Marcus. That’s my good knife.','annoyed'],
      ['marcus','The table wobbles. I needed a shim.'],
      ['pim','Try this.','happy','tools'],
      ['marcus','Oh. A shorter table leg.'],
      toYou('wick','Over here! I saved you a seat.','happy','cup'),
    ] : s.atTable ? [
      toYou('wick','Nobody came to my first day.','quiet'),
      toYou('wick','I thought I’d get here early for yours.','happy'),
      ...(!has('tiny') ? [toYou('pim','I made this room. Smaller. It’s in my locker.','happy')] : []),
    ] : [['jo','Two slices?'],['pim','One. I like to see it jump.','happy','toast']],
    quarters:has('tiny') ? [toYou('pim','I put your little chair by the little window.'),['marcus','He even got the wobble right.']] :
      [toYou('pim','Mind the roof.','thinking','tools'),['marcus','In a locker?'],toYou('pim','It’s the whole station. Come look!','happy')],
    meeting:[['sana','Wick. Some of us are sleeping.','tired'],['wick','I’ve cancelled the balloons.'],['sana','Thank you.'],['wick','I’ll whisper the surprise.','quiet','rustle']],
    lounge:[['jo','Eleven ten.'],['marcus','That bounced off the ceiling.','annoyed','rally'],['jo','It’s an indoor sport.']],
    power:has('slot:marcus') ? [['marcus','There. Just air.']] : [['marcus','Hear that? Filter three.','thinking'],['jo','I thought it was your knee.']],
    medical:[toYou('sana','Pull the door to, would you? Night shift.','quiet')],
    oxygen:[['jo','That’s basil. HAB thinks it’s a colleague.'],['hab','It contributes.']],
    water:[toYou('marcus','If it drips twice, that’s normal.','thinking','drips')],
    fabrication:[toYou('pim','Stand there. You’re the right height for shade.','happy','tools')],
    'cold-store':[toYou('jo','He gets a new carrot every Friday.')],
  }[s.room] ?? [];
  if (s.room==='kitchen' && !s.sat && !['jo','marcus','pim'].every(id=>cast.has(id))) {
    return [toYou('wick','Over here! I saved you a seat.','happy','cup')].filter(([id])=>cast.has(id));
  }
  if (s.room==='quarters' && !cast.has('pim')) return [];
  if (s.room==='kitchen' && s.sat && !s.atTable && !(cast.has('jo') && cast.has('pim'))) return [];
  if (s.room==='power' && cast.has('marcus') && !cast.has('jo')) return lines.slice(0,1);
  if (['meeting','lounge','oxygen','power'].includes(s.room) && !lines.every(([id])=>cast.has(id))) return [];
  return lines.filter(([id])=>cast.has(id));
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
