// Scenes end in named actions from shift.js. Closing a scene is always safe.
import { person, remembers } from './relationships.js';
import { el, text } from './ui.js';
import { icon } from './icons.js';
import { sfx } from './sfx.js';
import { colleague, crew, briefingTime } from './shift.js';
import { div, img, face, label, btn, choice, primary, idCard } from './shift-ui.js';

const p = line => el('p',{},line);
const title = line => el('h2',{},line);
const docket = (left,right) => div('docket',label(left),el('strong',{},right));
const photo = (file,caption) => div('photo',img(file),label(caption));

export function morning(s,api) {
  const {say,inspect,desk,commit,close} = api;
  const done = (action,reply) => () => commit(action,reply);
  const next = (words,action,reply) => primary(words,done(action,reply));
  const other = colleague(s);
  const cereal = other === 'jo';
  const useLounge = s.space === 'stay';
  function unjam() {
    const instruction = p('Wick has hold of the paper. Give him a hand.');
    const machine = div('machine',img('photo-toaster.jpg','A strip of paper caught in the toaster lever'));
    const lift = btn('lever',done('release'),el('i'));
    lift.setAttribute('aria-label','Lift lever');
    machine.append(lift);
    inspect('Kitchen   /   With Wick',title('A paper jam'),machine,instruction,next('Lift the lever together','release'));
  }

  switch (s.step) {
    case 'brief': return api.scene('welcome');
    case 'recruit': return api.scene('recruit');
    case 'gather': return api.scene('argument');
    case 'circle': case 'minutes': return api.scene(s.step);
    case 'huddle': return api.phone('coach');
    case 'breakfast': return unjam();
    case 'handoff': return api.scene(cereal ? 'bowl':'trace');
    case 'safety': return api.scene('receipt');
    case 'decide':
      return say('jo',remembers(s,'bridge') ? 'I’ll count, he’ll sign. What do we do about breakfast?' : remembers(s,'order') ? 'Fine. What’s the order?' : 'You’re running the shift. Who do you want on this?',
        [choice('Jo, serve cereal in the break room','Feed everyone now. You and Okafor count the tags.',done('manual',['jo','I’ll take the milk. Somebody tell the break room it’s a dining room.']),'jo'),
         choice('Marcus, trace the extra tag','Breakfast waits. The filter test gets pushed back.',done('trace',['marcus','Got it. Last signal came from behind Priya’s locker. Meet you there.']),'marcus')],'thinking');
    case 'count': {
      const fast = remembers(s,'order');
      const hint = p(fast ? 'Marcus left tag eight out for you. Nothing else. No note.' : cereal ? 'Seven brass tags. Something’s caught in the hinge.' : 'Marcus points at a thin cord. “The signal ends right there.”');
      const keys = div('keys');
      for (let n = fast ? 8 : 1; n <= 8; n++) {
        const key = btn('key',() => {
          if (n === 8) { sfx('knock'); return commit('pull'); }
          sfx('rattle'); key.classList.add('op-tested'); hint.textContent = 'Tag 0'+n+' matches the food manifest. There’s a thread beside the last hook.';
        },'0'+n);
        key.setAttribute('aria-label',n === 8 ? 'Pull tag 08' : 'Inspect tag 0'+n);
        keys.append(key);
      }
      return inspect('Inside Priya’s locker',title('Ration keys'),keys,hint);
    }
    case 'knock':
      return inspect('Behind the key rack',title('Two tugs back.'),div('slit',el('i'),el('i')),
        p('The cord slips under a panel. Someone on the other side is holding very still.'),
        next('Knock twice','knock',['pim','Oh. Could you sign this? I’ve been leaving them outside for six months.']));
    case 'meet': {
      const repair = () => say('pim','I check the latches at 03:08. Every time I open my tool locker it orders toast. I thought that was a perk.',
        next('Let me talk to Okafor','listen'),'worried');
      return say('pim',(remembers(s,'savePlate')?'That half bowl in the break room. Was that for me? ':'')+'I’m Pim. I inspect the lockers at night. You’re the first person who’s knocked.',
        [primary('Why were you hiding?',() => say('pim','It says “Staff only.” I’ve been trying to become staff.',primary('Show me what you fixed',repair),'worried')),
         btn('sub',repair,'Where did tag eight come from?')]);
    }
    case 'offer':
      return say('okafor','Our most reliable maintenance worker lives in a wall. I can approve one paid shift. See if he wants it.',
        next('Pim, how about a paid shift?', 'trial'),'surprised',{pim:'happy'});
    case 'invite':
      return say('pim','Would someone show me where to send the reports? I’d like one to come back.',
        next('Yes. Let’s get you a badge.','invite',['wick','I’ve warmed up the camera at your desk in Codebase. Please ask Pim to stop smiling until we’re ready.']));
    case 'photo': {
      const frame = div('camera',img('crew/pim-idle.png'),label('Camera 01   /   Live'));
      const prompt = p('“Do the little lights on top have to be in it?”');
      const snap = btn('primary',() => {
        if (!frame.classList.contains('op-level')) {
          frame.classList.add('op-level'); sfx('spin');
          snap.replaceChildren(icon('scan'),'Take photo');
          prompt.textContent = '“That’s me! Could we put Pim on it? Just Pim.”';
        } else { sfx('sparkle'); commit('snap'); }
      },icon('scan'),'Lower camera');
      return desk([label('Human resources   /   08'),title('First day photo'),frame,prompt,snap]);
    }
    case 'hire': {
      const sign = partner => desk([label('Appointment  /  Sol 01'),title('Authorise a paid shift'),idCard(s,true),
        docket('First round',partner === 'mentor' ? s.name : 'Marcus'),
        p('Pim will inspect the ration trunk and file a corrected count.'),
        next('Use my badge & print',partner,['pim','It’s got my name on both sides. In case it turns around.']),
        btn('sub',() => morning(s,api),'Change partner')]);
      return desk([label('Trial shift   /   Maintenance'),idCard(s,true),title('Who takes the first round?'),
        div('suggestion',label('Perfect AI'),p(person(s,'marcus').wary ?
          'Marcus is keeping his head down. A trainee says you trust his work.' :
          'Pim speaks up around you. Marcus knows how to get a repair filed.')),
        choice('I’ll walk with Pim','Learn to spot a loose latch. Marcus stays on filters.',() => sign('mentor')),
        choice('Ask Marcus to train Pim','They’ll check the latches. You’ll sign from here.',() => sign('delegate'),'marcus')]);
    }
    case 'round': {
      const guided = s.partner === 'mentor';
      const feedback = p(guided ? 'Pim shows you the test. “Press each latch. A loose one bounces and clicks twice.”' : 'Marcus hands you Pim’s first repair log. “Right latch adjusted. Test both before I file it.”');
      const controls = div('latches');
      const footer = div('latchfoot',feedback);
      const checked = new Set();
      for (const side of ['Left','Right']) {
        const loose = guided && side === 'Right';
        const result = text('small','','Press to test');
        const b = btn('latch',() => {
          checked.add(side); sfx(loose ? 'knock' : 'take');
          result.textContent = loose ? 'Click · click' : 'One click';
          b.classList.add(loose ? 'op-loose':'op-tight');
          if (checked.size === 2) footer.replaceChildren(p(guided ? '“That second click is the spring slipping. Can I fix it?”' : 'Both latches catch on the first click. Pim’s repair holds.'),
            next(guided ? 'Let Pim fix the right latch' : 'Verify Pim’s repair','repair'));
        },el('i'),el('strong',{},side),result);
        controls.append(b);
      }
      return inspect('Pim’s first round',title('The ration trunk'),controls,footer);
    }
    case 'report': {
      const remote = s.partner === 'delegate';
      const sheet = [title('Pim’s first report'),
        div('from',face('pim'),remote ? 'Pim & Marcus · Right latch repaired' : 'Pim · Both latches click once'),
        docket('Ration tags','7 food  +  1 tool'),
        docket('Last night’s repair request','Filed 03:08  ·  Closed 03:08'),
        p('“It always comes back closed. I thought that meant somebody read it.”'),
        next('Sign & return to Pim','sign',['pim','It came back! I’m going to put it in my locker. The tool one.'])];
      return remote ? desk([label('Inbox   /   First round complete'),...sheet]) :
        inspect('Crew quarters   /   Inventory',...sheet);
    }
    case 'toast': return api.scene(remembers(s,'screw') ? 'toastGift' : 'plate');
    case 'quiet': return api.scene('quiet');
    case 'listen':
      if (remembers(s,'bridge')) return api.scene('crewHelp');
      return say(other,cereal ? 'All the bowls came back. None of the spoons did. Help me clear up or move the briefing so Sana can have that room?' : 'I lost my filter slot chasing that tag. Stop the fan now and I start over. Could we move the briefing instead?',
        next('I’ll check the meeting room board','book'),'thinking');
    case 'plan':
      return inspect('Meeting room   /   Reservations',title('A little privacy'),docket(briefingTime,'Crew briefing'),
        p('Sana needs ten minutes. Either room works. The public calendar will only say “Reserved”.'),
        choice('Move the briefing to Codebase','Okafor gives up the big screen. '+(remembers(s,'bridge') ? 'The team' : crew[other][0])+' keeps the break room.',done('move')),
        choice('Keep the briefing here',remembers(s,'bridge') ? 'Jo and Marcus will clear the break room together.' : cereal ? 'Help Jo clear the break room for Sana.' : 'Pause the fan test. Marcus will need to repeat it.',done('stay')));
    case 'prepare':
      return inspect('Room setup',title(useLounge ? (cereal ? 'The last breakfast tray' : 'A very loud fan') : 'Conference audio'),
        p(useLounge ? (cereal ? 'Jo found the spoons. All seventeen of them were in one mug.' : 'Marcus can run the test after handover. He puts a reminder on the fan.') : 'The call is still broadcasting to Codebase. Okafor is trying to unmute a sandwich.'),
        next(useLounge ? (cereal ? 'Stack the bowls' : 'Pause the fan') : 'Disconnect the call','ready'));
    case 'check':
      return say('sana',remembers(s,'privacy') ? 'Just “Reserved”. You remembered. Go on, the crew’s waiting for you. I’ll be right behind you.' : 'Thanks for the room. I’ll see you at briefing.',
        next('Give them ten minutes','finish'));
    case 'clear':
      if (!s.lost) return inspect('Workshop',photo('spotted/fabrication-goggles.jpg','Flight crew   /   03'),title('Flight goggles'),p('“If found, please return to Wick. If found on my head, please do so discreetly.”'),next('Pick up the goggles','collect'));
      if (s.lost === 'found') return say('wick','Oh, thank goodness. The pilot was about to borrow my glasses. We have a very different number of eyes.',next('Hand over the goggles','return'));
      return close();
  }
}
