// Who is on the station: the script for the crew that isn't tied to a conflict. No game code.
import { t } from './script.js';
export const crew = {
  okafor:[t('name.okafor'),t('role.okafor')], jo:[t('name.jo'),t('role.jo')], marcus:[t('name.marcus'),t('role.marcus')],
  wick:[t('name.wick'),t('role.wick')], sana:[t('name.sana'),t('role.sana')], hab:[t('name.hab'),t('role.hab')], pim:[t('name.pim'),t('role.pim')],
};
export const priorities = {
  jo:t('priority.jo'),
  marcus:t('priority.marcus'),
  wick:t('priority.wick'),
  okafor:t('priority.okafor'),
  sana:t('priority.sana'),
  hab:t('priority.hab'),
  pim:t('priority.pim'),
};
// What each uniform does to a first impression: Jo's change, Marcus's change, and what each says about it.
export const portraits = {
  you1:[9,-8,t('first.you1.jo'),t('first.you1.marcus')],
  you2:[-7,10,t('first.you2.jo'),t('first.you2.marcus')],
  you3:[-9,8,t('first.you3.jo'),t('first.you3.marcus')],
  you4:[7,-9,t('first.you4.jo'),t('first.you4.marcus')],
};
// [starting trust, who they told, what they said, Perfect AI's note]. Jo and Marcus get their lines from portraits.
export const firstImpressions = s => {
  const [j,m,jo,marcus] = portraits[s.who];
  return {
    jo:[50+j,'marcus',jo,j>0?t('first.jo.read'):t('first.jo.read.other')],
    marcus:[48+m,'jo',marcus,m>0?t('first.marcus.read.other'):t('first.marcus.read')],
    okafor:[46,'sana',t('first.okafor.said'),t('first.okafor.read')],
    wick:[64,'okafor',t('first.wick.said').replaceAll('{name}',() => s.name),t('first.wick.read')],
    sana:[52,'jo',t('first.sana.said'),t('first.sana.read')],
    hab:[52,'wick',t('first.hab.said').replaceAll('{name}',() => s.name),t('first.hab.read')],
    pim:[45,'wick',t('first.pim.said'),t('first.pim.read')],
  };
};

// What people tell each other after meeting you or going out together.
export const openingReactions = {
  human:{wick:{to:'sana',said:'Asked if I was human. I got to do the “resource” bit!',read:'You let him land a joke he’s been saving for months.',trust:5,strain:-1}},
  late:{wick:{to:'sana',said:'First words were “Am I late?” I may have found my people.',read:'He took your panic as a shared interest in punctuality.',trust:4,strain:-1}},
  direct:{okafor:{to:'wick',said:'Straight to the problem. I was halfway through my welcome speech. A relief to us both.',read:'He likes that you got down to business.',trust:4}},
  joke:{okafor:{to:'sana',said:'Told me to get my own coffee. I laughed. Don’t put that in the log.',read:'You got past his prepared remarks.',trust:6,strain:-1}},
};
export const rideReaction = {to:'wick',said:t('ride.said'),read:t('ride.read'),trust:5,strain:-1};
export const outOfRange = {wick:t('companion.wick.noSignal'),jo:t('companion.jo.noSignal'),
    marcus:t('companion.marcus.noSignal'),sana:t('companion.sana.noSignal'),
    okafor:t('companion.okafor.noSignal'),pim:t('companion.pim.noSignal')};

// Where people tend to be once the station is running. The clock picks between them, so everyone can always be found.
export const homes = {
  okafor:['office','meeting','pressure','kitchen'], jo:['kitchen','lounge','cold-store'], marcus:['power','water','life-support','fabrication'],
  wick:['office','lounge','quarters'], sana:['medical','quarters','lounge'], hab:['office','power','oxygen'], pim:['quarters','fabrication','pressure','airlock'],
};


// A job that fell through the cracks. One line per breakfast decision.
export const pimRoute = {
  place: 885,
  pitch: t('rover.pitch'),
  invitation: t('rover.invitation'),
  map: t('rover.map'),
  destination: t('rover.destination'),
  log: t('rover.log'),
  signed: t('rover.signed'),
  response: t('rover.response'),
  action: t('rover.action'),
  home: t('rover.home'),
  moment: {to:'wick',said:t('rover.said'),read:t('rover.read'),trust:8,strain:-1},
};
export const COMPANIONS = {
  wick:{ perk:'Knows the rumours. Reveals more of the map.', reveal:1.5,
    join:t('companion.wick.join'), refuse:'I’d only get in the way. Ask me when I’m less cross. I’m never cross. Ask me later.', idle:t('companion.wick.idle'),
    road:[t('companion.wick.road0'),t('companion.wick.road1'),t('companion.wick.road2')] },
  jo:{
    join:t('companion.jo.join'), refuse:'Feed the people you’ve got first. Then ask me.', idle:t('companion.jo.idle'),
    road:[t('companion.jo.road0'),t('companion.jo.road1'),t('companion.jo.road2')] },
  marcus:{
    join:t('companion.marcus.join'), refuse:'I’d rather stay by the things I’ve signed for. You understand.', idle:t('companion.marcus.idle'),
    road:[t('companion.marcus.road0'),t('companion.marcus.road1'),t('companion.marcus.road2')] },
  sana:{
    join:t('companion.sana.join'), refuse:'Not today. I’ve got people who need me where they can find me.', idle:t('companion.sana.idle'),
    road:[t('companion.sana.road0'),t('companion.sana.road1'),t('companion.sana.road2')] },
  okafor:{
    join:t('companion.okafor.join'), refuse:'Someone has to be here when Earth calls. Earn me a quiet day and I’ll come.', idle:t('companion.okafor.idle'),
    road:[t('companion.okafor.road0'),t('companion.okafor.road1'),t('companion.okafor.road2')] },
  pim:{ perk:'Small, and good at looking. Reveals a little more of the map.', reveal:1.25,
    join:t('companion.pim.join'), refuse:'It’s all right. I’ll stay where the walls are. I know all the walls.', idle:t('companion.pim.idle'),
    road:[t('companion.pim.road0'),t('companion.pim.road1'),t('companion.pim.road2')] },
};
