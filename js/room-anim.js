// Things that are their own layer in a room (see render/rooms.py --layers) can move. One small motion per kind of thing,
// run on the layer itself with the Web Animations API, so nothing is redrawn and nothing jumps.
const EASE = 'cubic-bezier(.3,1.4,.5,1)';
const MOTIONS = {
  valve: [[{ transform: 'rotate(0)' }, { transform: 'rotate(100deg)' }], { duration: 900, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }],
  duck: [[{ transform: 'scale(1,1)' }, { transform: 'scale(1.1,.86)', offset: .2 }, { transform: 'translateY(-3%) scale(.94,1.1)', offset: .5 }, { transform: 'scale(1,1)' }], { duration: 640, easing: EASE }],
  glove: [[{ transform: 'translateY(0) rotate(0)' }, { transform: 'translateY(-4%) rotate(-7deg)' }, { transform: 'translateY(0) rotate(0)' }], { duration: 700, easing: EASE }],
  toolbox: [[{ transform: 'translateX(0)' }, { transform: 'translateX(-.8%)' }, { transform: 'translateX(.8%)' }, { transform: 'translateX(-.5%)' }, { transform: 'translateX(0)' }], { duration: 420 }],
  nudge: [[{ transform: 'translateY(0)' }, { transform: 'translateY(-2%)' }, { transform: 'translateY(0)' }], { duration: 520, easing: EASE }],
};
export function moveProp(view, key) {
  if (view._stage) { view._stage.moveProp(key); return; }
  const layer = view.querySelector(`.rlayer[data-key="${key}"]`);
  if (!layer || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const [frames, timing] = MOTIONS[key] || MOTIONS.nudge;
  layer.getAnimations().forEach(a => a.cancel());
  layer.animate(frames, timing);
}
