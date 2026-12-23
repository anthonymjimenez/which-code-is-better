import { remembers } from './relationships.js';
import { reached, hired } from './shift.js';

export const objects = {
  office:{mine:['Sit at your desk'],board:['Station map'],duck:['Desk duck','The induction booklet says to explain your problems to the duck. Somebody has pencilled in “union rep”.'],
    coffee:['Coffee','There’s a line on the pot marked “In case of Earth call”.']},
  kitchen:{toaster:['Toaster','There is bread in it. The little screen insists otherwise.'],fridge:['Fridge','A note on the door reads “Jo, stop putting the butter on the top shelf. — Everyone shorter than Jo”'],
    tin:['Tin marked “BUTTER?”','It’s empty. The question mark was earned.'],mug:['Marcus’s mug','WORKS ON MY STATION. The handle has been glued on twice.']},
  quarters:{locker:['Priya’s locker','A thin cord disappears behind the back panel.'],trunk:['Ration trunk','Two spring latches and a very small, neat repair.'],
    cat:['Biscuit','You have been granted permission to look at one paw.'],chorechart:['Chore chart','Someone has quietly been doing all the night shifts.']},
  meeting:{board:['Booking board','The board is booked every Tuesday for a meeting about the board.'],puck:['Conference speaker','A sticker on the bottom says “This side up”.'],notes:['Notes','“Meeting postponed due to previous meeting.”']},
  lounge:{coffee:['Coffee station','Half the mugs say “World’s best boss”. One says “Best available”.'],table:['Break room table','A ring of coffee stains. Someone has drawn the orbits of the planets around them.'],pingpong:['Table tennis','Jo 11. Marcus 10. Official appeal in progress.'],sofa:['Sofa','A laminated sign limits naps to one per person per meeting.']},
  medical:{skeleton:['Dr. Bones','Employee of the month, three months running.'],sweets:['Sweet jar','Sana has labelled these “as needed”.']},
  'cold-store':{snowman:['Snowman','The only person here with a permanent contract.'],butter:['Emergency butter','Jo’s handwriting. “Emergency includes toast.”']},
  water:{duck:['Yellow duck','The same one as on your desk. Almost. This one outranks you.'],glove:['Oven glove','Property of the kitchen. Several departments are implicated.']},
  fabrication:{goggles:['Flight goggles','A pair of dusty goggles with a flight crew sticker.'],rejects:['Reject bin','Seven perfectly identical left shoes.']},
  power:{hamster:['Backup power','An optimistic little wheel.'],meter:['Meter','A tiny jump every time someone makes toast.']},
  pressure:{rocket:['Rocket','An early prototype. The fins are made from expired employee badges.']},
  oxygen:{algae:['Algae','A little sign thanks you for breathing out.']},
  'life-support':{fan:['Filter fan','A clean filter, signed off in Marcus’s meticulous handwriting.'],priyanote:['Priya’s note','“If you find a better place to keep the spare keys, please tell somebody.”']},
  'rover-bay':{cab:['Rover cab','Seat adjusted for a very short driver. Two dictionaries on the seat.'],rock:['A rock','Labelled “Earth”. Someone brought a rock all the way here.']},
  airlock:{boots:['Boots','A complete set of left boots. You may have seen this problem before.']},
  ship:{album:['Flight album','A family portrait. Three green faces. Someone drew a tiny work badge on the smallest one in pencil.'],window:['Window','A bright dot against the black. The label underneath it reads “Home”.']},
};
export function objectText(s,key) {
  if (s.room==='kitchen' && key==='tin' && remembers(s,'screw')) return remembers(s,'returnNote') ? 'The note is gone. The little bow is tied around the handle.' : 'Your note is tucked under a tiny screw with a bow on it.';
  if (s.room==='lounge' && key==='pingpong' && remembers(s,'bridge')) return 'Jo and Marcus have signed up for doubles again. You’re down as referee.';
  if (s.room === 'quarters' && key === 'locker' && reached(s,'meet')) return reached(s,'toast') ? 'A signed inspection report hangs above three neatly arranged socks.' : 'There’s a workshop behind the panel. All the tools have their own tiny hooks.';
  if (s.room === 'kitchen' && key === 'toaster' && reached(s,'quiet')) return 'Two perfect slices. Jo has framed the receipt.';
  if (s.room === 'lounge' && key === 'table' && (s.cover === 'manual' || reached(s,'quiet')) && !reached(s,'check')) return s.cover === 'manual' ? 'The cereal bowls are stacked in order of decreasing optimism.' : 'Marcus has spread the filter fan out across the whole table.';
  if (s.room === 'meeting' && key === 'board' && s.space) return 'Crew briefing · '+(s.space === 'move' ? 'Codebase' : 'Meeting room')+'\nPrivate booking · '+(s.space === 'move' ? 'Meeting room' : 'Break room');
  if (s.room === 'kitchen' && key === 'toaster') return 'The lever moves freely now. One tiny order slip is holding up an entire station’s breakfast.';
  return objects[s.room][key][1];
}
export function chatter(s,who) {
  const lines = {
    wick:'I keep a list of everyone on shift. Including me. I once spent an entire morning looking for me.',
    okafor:s.step === 'clear' ? 'You got the crew fed and gave somebody their first day. That’s a good morning.' : 'I’ll handle the rest of the station. You’ve got this one.',
    jo:s.mug === 'returned' ? 'I left your coffee by the machine. You remembered the mug. I remember things like that.' : reached(s,'quiet') ? 'Pim wants to know if we do toast at night. We do now.' : s.cover === 'manual' ? 'I’m serving cereal. People are asking for it medium rare.' : 'I’ve explained the situation to the bread. It’s taking it well.',
    marcus:s.partner === 'delegate' ? 'Pim brought his own tools. He made one of them out of a smaller tool.' : s.cover === 'trace' ? 'The signal came from the last locker. Whoever wired it was very, very small.' : 'Everything’s connected. Even the things I specifically asked them not to connect.',
    hab:hired(s) ? 'Welcome, Pim. That was the fourth time. He keeps coming back through the door.' : 'Station systems online. Breakfast classified as a developing situation.',
    pim:reached(s,'toast') ? 'I put your signature where I can see it from bed.' : hired(s) ? 'I went through the door twice. It knows my name.' : 'Is it all right if I keep the pencil?',
    sana:s.step === 'clear' ? 'We finished on time. The night crew’s asleep.' : 'I’ve been up all night. Please pretend I remembered your name.',
  };
  return lines[who];
}
