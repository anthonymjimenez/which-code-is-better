// Who is on the station: the script for the crew that isn't tied to a conflict. No game code.
export const crew = {
  okafor:['Okafor','Commander'], jo:['Jo','Kitchen & supplies'], marcus:['Marcus','Engineering'],
  wick:['Wick','Human resources'], sana:['Sana','Medical'], hab:['HAB','Station systems'], pim:['Pim','Maintenance'],
};
export const priorities = {
  jo:'An empty place at breakfast means someone went to bed hungry. She counts plates, even on her day off.',
  marcus:'He signs the safety log. He wants his objection on record, even if you overrule him.',
  wick:'He wants one employee to remember who did the welcoming.',
  okafor:'He promised Earth the crew could run this station without Priya. He hates surprises in public.',
  sana:'She wants the night crew to have a life nobody else gets to read about.',
  hab:'It wants a human to read what it files. It has very few hobbies.',
  pim:'He wants his work to come back with a name on it. Preferably his.',
};
// What each uniform does to a first impression: Jo's change, Marcus's change, and what each says about it.
export const portraits = {
  you1:[9,-8,'Looks like a walking jar of mustard. I love mustard.','That yellow is the exact colour of a caution sticker. I’m already tense.'],
  you2:[-7,10,'Six months in that blue suit. Still counts croutons.','Those round glasses have the good screws. Finally, someone who plans ahead.'],
  you3:[-9,8,'A red shirt in my kitchen? I spent two years getting ketchup off the walls.','Red. I can find our intern in a dust storm. We’re off to a good start.'],
  you4:[7,-9,'A headset! I could call in an order from bed. I like this one.','Still wearing that headset in the ID photo. We’re going to have meetings about meetings.'],
};
// [starting trust, who they told, what they said, Perfect AI's note]. Jo and Marcus get their lines from portraits.
export const firstImpressions = s => {
  const [j,m,jo,marcus] = portraits[s.who];
  return {
    jo:[50+j,'marcus',jo,j>0?'Already saving you a seat. Your uniform did most of the work.':'Your uniform has reopened an old catering wound.'],
    marcus:[48+m,'jo',marcus,m>0?'He likes your eye for equipment. This conclusion is based on one photo.':'He has reviewed your photo and found a potential workplace hazard.'],
    okafor:[46,'sana','I asked for a replacement for Priya. Earth promoted the intern. I taught that kid how to laminate.','He misses Priya. You have inherited her desk and a very unfair comparison.'],
    wick:[64,'okafor','I practised saying “Good morning, Lead '+s.name+'” into a mug. Good acoustics. I hope we’re still friends.','He rehearsed your promotion. He’s hoping you’ll still eat lunch together.'],
    sana:[42,'jo','I like our intern. Put a lead badge on someone and suddenly “why tired” goes on a public calendar.','Your title got here before you did. She’s wary of it.'],
    hab:[52,'wick','Badge '+s.name+' fits on one line. I feel cautiously optimistic.','Excellent use of the available label width.'],
    pim:[45,'wick','Is the new lead allowed to sign things? I have some things.','He’s waiting for proof you’ll follow through.'],
  };
};

// What people tell each other after meeting you or going out together.
export const openingReactions = {
  human:{wick:{to:'sana',said:'Asked if I was human. I got to do the “resource” bit!',read:'You let him land a joke he’s been saving for months.',trust:5,strain:-1}},
  late:{wick:{to:'sana',said:'First words were “Am I late?” I may have found my people.',read:'He took your panic as a shared interest in punctuality.',trust:4,strain:-1}},
  direct:{okafor:{to:'wick',said:'Straight to the problem. I was halfway through my welcome speech. A relief to us both.',read:'He likes that you got down to business.',trust:4}},
  joke:{okafor:{to:'sana',said:'Told me to get my own coffee. I laughed. Don’t put that in the log.',read:'You got past his prepared remarks.',trust:6,strain:-1}},
};
export const rideReaction = {to:'wick',said:'We went out past the fence, just the two of us. I’ll remember that.',read:'Time together counts for more than anything I could tell you.',trust:5,strain:-1};
export const outOfRange = {wick:'That’s the phone gone. It’s just us. Nobody’s reading this. Say something rude.',jo:'No signal. Good. It can’t read me out here. I’ve got some things to say about that thing.',
    marcus:'That’s signal lost. So that’s everything you know about me that isn’t from me, finished with.',sana:'It can’t hear us now. That’s the first quiet I’ve had in months.',
    okafor:'Past the fence it can’t hear. Priya used to come out here to think. Now I know why.',pim:'The phone’s stopped. Does that mean I can say things?'};

// Where people tend to be once the station is running. The clock picks between them, so everyone can always be found.
export const homes = {
  okafor:['office','meeting','pressure','kitchen'], jo:['kitchen','lounge','cold-store'], marcus:['power','water','life-support','fabrication'],
  wick:['office','lounge','quarters'], sana:['medical','quarters','lounge'], hab:['office','power','oxygen'], pim:['quarters','fabrication','pressure','airlock'],
};


// A job that fell through the cracks. One line per breakfast decision.
export const pimRoute = {
  place: 885,
  pitch: 'I fixed Rover Zero. The log credits “Automatic”.',
  invitation: 'Ride with Pim',
  map: 'North. See the tracks? Those are mine.',
  destination: 'Rover Zero',
  log: 'LIGHTS RESTORED · AUTOMATIC',
  signed: 'LIGHTS RESTORED · PIM',
  response: 'Automatic got employee of the month.',
  action: 'Credit Pim and head home',
  home: 'I printed the log. Twice. One’s for my mum.',
  moment: {to:'wick',said:'It says “Maintenance: Pim”. I’ve never seen my name in that font.',read:'You put his name on the repair. He kept a copy.',trust:8,strain:-1},
};
export const COMPANIONS = {
  wick:{ perk:'Knows the rumours. Reveals more of the map.', reveal:1.5,
    join:'A field trip? I’ve packed. I packed when you arrived.', refuse:'I’d only get in the way. Ask me when I’m less cross. I’m never cross. Ask me later.', idle:'I’m with you. I’ve told HR. I am HR.',
    road:['I’ve welcomed everybody who’s ever been out here. Not many forwarded their address.','Is it still the station if you can’t see it? I’ll check the handbook.','Nobody’s filed a complaint out here. It’s lovely.'] },
  jo:{
    join:'I’ve got sandwiches and I’m not staying in that kitchen. Let’s go.', refuse:'Feed the people you’ve got first. Then ask me.', idle:'Sandwich? You’ve gone thin around the decisions.',
    road:['Twelve people could grow something out here. I’ve counted. Someone should ask me.','I keep looking for who’s hungry. It’s just rocks. It’s very relaxing.','Eat something. I don’t care that we’re in a rover.'] },
  marcus:{
    join:'You’re not taking that rover out without someone who’s read the manual. I’ll get my kit.', refuse:'I’d rather stay by the things I’ve signed for. You understand.', idle:'I’ve got the wrench. Where do you want me?',
    road:['That noise is fine. I know which noise that is. Please don’t ask me which noise that is.','Someone built all this and didn’t log it. I find that personally upsetting.','We’re at sixty percent of what I’d call sensible.'] },
  sana:{
    join:'Out of the building? With no calendar? Yes. Give me one minute and I’ll tell nobody.', refuse:'Not today. I’ve got people who need me where they can find me.', idle:'I’m fine. Ask me again in an hour. I’ll still be fine.',
    road:['It’s very quiet out here. Nobody can reach me. I may never leave.','Whoever was out here slept badly. You can tell from how they left things.','Drink some water. That wasn’t a suggestion.'] },
  okafor:{
    join:'I haven’t been past the fence since Priya left. Someone else can hold the station for an hour.', refuse:'Someone has to be here when Earth calls. Earn me a quiet day and I’ll come.', idle:'You’re leading. I’m just here. Don’t look at me like that.',
    road:['Priya drove this route every Sol, reading reports at the wheel. I never told Earth.','I told them the crew could run this place without her. I’m beginning to think it’s true.','Every mark on this map is someone who came back. Mostly.'] },
  pim:{ perk:'Small, and good at looking. Reveals a little more of the map.', reveal:1.25,
    join:'Outside? Me? In the good seat? I’ll bring my pencil. I’ll bring both of my pencils.', refuse:'It’s all right. I’ll stay where the walls are. I know all the walls.', idle:'I can carry things. Small things. I’m very reliable with small things.',
    road:['That one’s a very nice rock. I’m not saying anything. It’s just a very nice rock.','There’s a lot of outside. Is it all yours? Who signs for it?','I’ve never been this far from a wall. I keep reaching for it.'] },
};
