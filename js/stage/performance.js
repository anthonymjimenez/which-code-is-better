// Pace is in room units per second. Stride is the distance covered by one
// complete left/right cycle. The smaller residents take quicker little steps.
const human = {size:.93, pace:1.24, stride:1.22, rhythm:1, nod:.07, cant:.03, hand:.09};
function style(size,pace,stride,rhythm,nod,cant,hand) {
  return {size,pace,stride,rhythm,nod,cant,hand};
}
const cast = {
  wick:    style(1,1.25,.58,1.21,.16,.13,.27),
  pim:     style(.96,1.38,.53,1.29,.14,-.15,.23),
  jo:      style(.91,1.37,1.14,1.11,.085,.08,.25),
  marcus:  style(.95,1.19,1.29,.90,.105,-.055,.15),
  okafor:  style(.98,1.12,1.34,.80,.075,-.035,.095),
  sana:    style(.95,1.06,1.21,.84,.06,.055,.06),
  hab:     style(1,.92,1.1,.78,0,0,0),
  biscuit: style(1.3,1.09,.79,1.25,.045,.1,0),
  you1:    style(.92,1.26,1.18,1.04,.07,.04,.09),
  you2:    style(.95,1.2,1.26,.93,.08,-.04,.1),
  you3:    style(.94,1.22,1.21,1,.07,.035,.09),
  you4:    style(.93,1.27,1.19,1.07,.075,-.03,.095),
};
export const performanceFor = who => cast[who] ?? human;
export const eased = (dt,rate) => 1-Math.exp(-dt*rate);
const pulse = (t,at,width) => Math.exp(-(((t-at)/width)**2));

// Additive offsets in the actor's frame. Large gestures have one preparation,
// one accent and a release, even if a long line loops the talking clip.
export function actingPose(who,t,phase,speech,mood,attention,weight) {
  const p=performanceFor(who);
  const life=t*p.rhythm+phase, breath=Math.sin(life*2.15);
  const soft=['quiet','tired','sad','worried'].includes(mood);
  const emphatic=['annoyed','angry'].includes(mood);
  const beat=speech==null ? 0 : speech*p.rhythm;
  const accent=weight*(pulse(beat,.35,.19)+.58*pulse(beat,1.07,.24));
  const nod=accent-.45*weight*pulse(beat,.14,.11);
  const rest=Math.sin(life*.96)*.025;
  const listen=attention*(1-weight);
  const body={
    bend:.014*breath + (soft ? .065 : emphatic ? .125 : .053)*accent + .036*listen,
    shift:rest+p.cant*(listen*.4+accent*.38),
    nod:p.nod*nod+(soft ? .155 : emphatic ? -.07 : 0)*weight+listen*.045,
    tilt:p.cant*(soft?-.58*weight:accent+.63*listen)-rest*.7,
    hand:p.hand*accent*(soft ? .22 : 1),
    lift:0, tail:0,
  };
  switch(who) {
    case 'wick':
      // Goes up on the greeting, folds inward on a confidence.
      body.lift=(soft?-.024:.033)*accent;
      body.bend+=soft ? .095*weight : -.068*accent;
      body.tilt+=.06*Math.sin(beat*6)*weight;
      break;
    case 'pim':
      body.bend+=.13*listen+.08*accent;
      body.nod+=.08*weight*pulse(beat,.71,.1);
      body.tilt-=.045*Math.sin(life*2.6);
      break;
    case 'jo':
      body.shift+=.085*accent;
      body.hand+=emphatic ? .16*accent : 0;
      break;
    case 'marcus':
      body.lift+=.037*accent;
      body.nod-=.07*weight*pulse(beat,.8,.32);
      break;
    case 'okafor':
      body.bend*=.45;
      body.nod+=.09*weight*pulse(beat,.82,.21);
      break;
    case 'sana':
      body.tilt+=listen*.065;
      body.shift*=.4;
      break;
    case 'hab':
      body.lift=.012*breath;
      body.bend=body.shift=0;
      body.tilt=(.5+.5*Math.tanh(10*Math.sin(life*.97)))*.12-.06;
      break;
    case 'biscuit':
      body.tail=.23*Math.sin(life*1.7)+.1*Math.sin(life*3.4);
      break;
  }
  return body;
}
