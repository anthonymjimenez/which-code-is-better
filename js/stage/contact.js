// Positions are measured from the mattress, seat and floor in the room renders.
// Time is in seconds. All transitions run on the stage clock and can be interrupted.
export function ease(a, b, t) {
  const u = Math.max(0,Math.min(1,(t-a)/(b-a)));
  return u*u*(3-2*u);
}
const mix=(a,b,t)=>a+(b-a)*t;

export function riseAt(t, x, z, height) {
  const up=ease(.09,.74,t), turn=ease(.29,.89,t);
  const slide=ease(.45,.94,t), drop=ease(1.12,1.55,t);
  const stretch=ease(1.5,1.83,t);
  return {
    x:mix(-3.017,-2.74,up)+(x+2.74)*slide,
    y:1.095-.06*up+.122*Math.sin(Math.PI*up)+(height-1.035)*drop-.05*Math.sin(Math.PI*drop),
    z:-1.83+.56*turn+.18*slide+(z+1.09)*drop,
    yaw:Math.PI/2-.96*turn+.37*stretch,
    pitch:-Math.PI/2*(1-up)+.22*Math.sin(Math.PI*slide)+.16*Math.sin(Math.PI*drop),
    tuck:1-ease(.16,.73,t), curl:1-ease(.04,.56,t),
    shadow:ease(1.26,1.61,t), done:t>=1.84,
  };
}

// Cue at the crossing, never at both sides of the same frame.
export function heelContact(phase, travel) {
  const foot=Math.floor(phase*2+.5);
  return Math.floor((phase+travel)*2+.5)>foot ? foot%2 : null;
}

// Distribute the load onto the forward foot, then settle into the turn.
export function gait(phase, strength, turn, small) {
  const cycle=phase*2*Math.PI;
  const load=Math.sin(cycle);
  return {
    shift:strength*(small ? .044 : .022)*load,
    bob:strength*(small ? .023 : .006)*Math.cos(2*cycle),
    lean:strength*(small ? .09 : .054),
    bank:strength*Math.min(.13,Math.max(-.13,-turn*.17)),
    twist:strength*(small ? .13 : .08)*load,
  };
}

// Keep two faces inside the safe center of a portrait screen. A long-distance
// greeting needs a wider shot than two people passing something hand to hand.
export function conversationFrame(player,speaker) {
  const separation=Math.abs(player-speaker);
  const scale=Math.max(1.05,Math.min(1.94,70/Math.max(1,separation)));
  const center=(player+speaker)*.5;
  const origin=Math.max(0,Math.min(100,(center*scale-50)/(scale-1)));
  return {scale,origin};
}
// Seconds to advance in one frame. A negative step makes every eased value overshoot, which tears the rigs apart.
export const frameStep = raw => Math.max(0,Math.min(.05,raw));
