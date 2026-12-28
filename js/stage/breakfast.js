// Staging for the shared breakfast. It has no words of its own and has to read with the sound off.
// The same sequence drives the live stage and the flat pictures, so a slow machine still finishes the moment.
import { ease } from './contact.js';
import { el } from '../ui.js';

// Floor units, [x, z], measured against render/rooms.py: the table top spans x .2..2.6 and z -.7..0.5.
const AT = {
  jo:[-.35,.2], joAside:[-1.65,-.2], kettle:[-1.9,-1.35],
  sanaIn:[-4.6,.9], sanaLook:[-.75,1.3], sanaTake:[-.4,.75], sanaOut:[-4.7,1.2],
  stool:[.5,1.5], aside:[3.5,1.3],
};
const CUP = [.315,.985,.27], CARD = [.98,.965,.36], STEADY = [1.96,.93,.45];
// The same marks as percentages of the picture, for the flat fallback.
const FLAT = {
  jo:[40,77], joAside:[17,74], kettle:[31,70], sanaIn:[8,78], sanaLook:[37,83], sanaTake:[42,81], sanaOut:[7,80],
  stool:[56,88], aside:[88,88], seat:[56,84], wick:[76,84],
};
export const tableMark = who => ({jo:FLAT.jo,sana:FLAT.sanaIn,wick:FLAT.wick})[who];
export const TABLE_ENTRY = [28,92];

export function breakfastStage({host,phase,firstReturn,settled,nodes,cue,report,sfx,still,withSana}) {
  let live, disposed = false, started = false, saved = phase === 'company', steadyAt;
  const timers = new Set();
  const cup = el('i',{className:'op-late-cup'}), card = el('img',{className:'op-place-card',src:'img/prints/seat.webp',alt:''});
  const flat = el('span',{className:'op-table-set','aria-hidden':'true'},cup,card);
  host.append(flat);

  function set(what,on) {
    (what === 'cup' ? cup : card).hidden = !on;
    if (live) (what === 'cup' ? live.cup : live.card).visible = on;
  }
  const shown = what => !(what === 'cup' ? cup : card).hidden;
  const wait = ms => new Promise(done => {
    const id = setTimeout(() => {
      timers.delete(id);
      if (disposed) return;
      // Nothing important happens while the player is in another tab.
      if (document.hidden) wait(500).then(done); else done();
    },ms);
    timers.add(id);
  });
  const pause = ms => wait(still ? Math.min(ms,250) : ms);
  const actor = who => who === 'you' ? live?.me : live?.actors.get(who);

  // The night shift arrives late. Keep an invited companion with the player.
  function showSana(on) {
    const node = nodes.get('sana'), a = actor('sana');
    if (node) node.hidden = !on && !withSana;
    if (a) a.root.visible = !node?.hidden;
  }
  if (phase !== 'habit') showSana(false);

  // Keep the last destination when a slow device switches to sprites mid-scene.
  const marks = new Map();
  function markSprite(who,mark) {
    const node = who === 'you' ? host.querySelector('.op-player') : nodes.get(who);
    const [left,top] = FLAT[mark];
    if (node) { node.style.left = left+'%'; node.style.top = top+'%'; }
  }
  function walk(who,mark) {
    if (who === 'sana') showSana(true);
    marks.set(who,mark);
    const a = actor(who);
    if (!a) markSprite(who,mark);
    if (!a) return pause(700);
    return new Promise(done => {
      let arrived = false;
      const finish = forced => {
        if (arrived || disposed) return;
        arrived = true;
        if (forced === true && !a.seated) a.place(...AT[mark]);
        done();
      };
      a.walkTo(AT[mark],finish);
      wait(7000).then(() => finish(true));
    });
  }
  function face(who,toward) {
    const a = actor(who);
    if (!a || a.seated) return;
    a.faceYaw = a.goalYaw = Math.atan2(toward[0]-a.root.position.x,toward.at(-1)-a.root.position.z);
  }
  function look(who,at) {
    const a = actor(who);
    if (a) a.lookAt = at ? a.root.position.clone().set(...at) : null;
  }
  // One owner at a time. Losing WebGL mid-transfer restores the corresponding
  // sprite state. No animation completion is needed to resume a saved breakfast.
  let carrying,transfer,cardAt;
  function hold(who) {
    carrying=who;
    set('cup',!who);
    if (live) {
      live.cup.visible=true;
      if (!who) { live.cup.position.set(...CUP); live.cup.rotation.y=0; }
    }
  }
  async function moveCup(who,take) {
    if (!live) { hold(take ? who : null); return; }
    transfer={who,take,start:performance.now()};
    await pause(720);
    if (disposed) return;
    transfer=null;
    hold(take ? who : null);
  }
  function hands() {
    const who=transfer?.who || carrying;
    const a=actor(who);
    if (!a) return;
    const t=transfer ? (performance.now()-transfer.start)/720 : 1;
    const progress=transfer && !transfer.take ? 1-t : t;
    live.props.teaInHand(a,live.cup,CUP,ease(.38,1,progress),ease(0,.38,progress));
  }
  function seat(now) {
    showSana(true);
    marks.set('sana','seat');
    const a = actor('sana');
    if (!a) return markSprite('sana','seat');
    const post = live.seat;
    if (now) a.seatNow(post);
    else a.setPose({kind:'sit',to:[post.x,post.z],lift:post.lift,yaw:post.yaw});
  }

  async function lateCup() {
    await pause(1400);
    // The proof arrived an hour ago. It hasn't helped.
    face('jo',[2.2,.99]); look('jo',[2.2,1.2,.99]);
    await cue('lateCup.blame');
    await cue('lateCup.defence');
    face('jo',CUP); look('jo',CUP);
    await pause(1100);
    await moveCup('jo',true); sfx('cup');
    await cue('lateCup.warm');
    await walk('jo','kettle');
    face('jo',[-1.93,-2.4]); look('jo',[-1.93,1.15,-2.4]); sfx('kettle');
    await pause(1700);
    await walk('jo','jo');
    face('jo',CUP); look('jo',CUP); await moveCup('jo',false); sfx('cup');
    live?.warm();
    report('cup');
    await pause(900);
    // Everyone else is getting up as Sana comes through. They miss each other by a minute.
    await Promise.all([walk('jo','joAside'),walk('sana','sanaTake')]);
    face('sana',CUP); look('sana',CUP);
    await pause(1100);
    await moveCup('sana',true); sfx('cup');
    await cue('lateCup.take');
    await walk('sana','sanaOut');
    showSana(false);
    carrying=null;
    set('cup',false);
    report('cupTaken');
  }
  async function setOut() {
    hold('jo');
    await pause(900);
    if (saved) return;
    face('jo',CUP);
    await pause(700);
    if (saved) return;
    await moveCup('jo',false); sfx('cup');
    await cue('place.notice');
    if (saved) return;
    await walk('jo','joAside');
    if (!saved) report('place');
  }
  async function company(tapped) {
    hold(null);
    if (tapped) {
      await walk('you','stool');
      face('you',CARD); look('you',CARD); cardAt=live?.stage.t; sfx('stool');
      await pause(950);
      set('card',true); sfx('rustle');
      live?.flip();
      await pause(800);
      look('you',null);
      await Promise.all([walk('you','aside'),walk('jo','joAside')]);
      face('you',CUP);
      await cue('place.saved');
    } else set('card',true);
    await walk('sana','sanaLook');
    face('sana',CARD); look('sana',CARD);
    // The pause is the scene. Leave it long.
    await pause(1500);
    await cue('company.pause');
    await walk('sana','stool');
    face('sana',CUP);
    seat(false);
    await pause(620);
    await moveCup('sana',true); sfx('stool');
    await pause(1300);
    look('sana',[2.2,1.12,.99]);
    look('wick',STEADY);
    steadyAt = live?.stage.t;
    await pause(1200);
    // The cup lands after Sana sits, and this time the table holds.
    await moveCup('sana',false); sfx('cup');
    await cue('company.sit');
    await pause(1100);
    await cue('company.steady');
    // The witness. Jo has watched someone reliable sit down beside Wick.
    face('jo',[1.3,.99]); look('jo',[1.3,1.2,.99]);
    await pause(900);
    await cue('company.witness');
    settle();
    report('shared');
  }
  // They go back to their own breakfast.
  function settle() {
    look('wick',[.5,1.2,.99]); look('sana',[2.2,1.2,.99]); look('jo',null);
    const s = actor('sana'), w = actor('wick');
    if (s) s.face = 'happy';
    if (w) w.face = 'happy';
  }

  // The next time through, Jo takes over. Later visits just find the cup in place.
  const returning = phase==='habit' && firstReturn && !settled;
  async function refill() {
    await pause(750);
    face('jo',CUP); hold('jo');
    await pause(900);
    await moveCup('jo',false); sfx('cup');
    live?.warm();
    await walk('jo','kettle');
    face('jo',[-1.93,-2.4]);
    await cue('habit.notice');
    await cue('habit.tea');
    report('habit');
  }
  set('cup',phase === 'cup' || phase === 'company' || (phase === 'habit' && !returning));
  set('card',phase === 'company' || phase === 'habit');

  return {
    start() {
      if (started || disposed) return;
      started = true;
      if (phase === 'habit') {
        if (settled) { seat(true); settle(); }
        else if (returning) refill();
      } else if (settled) return;
      else if (phase === 'cup') lateCup();
      else if (phase === 'place') saved ? company(true) : setOut();
      else if (phase === 'company') company(false);
    },
    save() {
      if (saved || phase !== 'place') return;
      saved = true;
      report('saved');
      if (started) company(true);
    },
    attach({stage,me,actors,seat:post,props}) {
      if (disposed) return;
      const made = props.tableSetting();
      stage.scene.add(made.group);
      made.cup.position.set(...CUP); made.card.position.set(...CARD);
      live = {...made,stage,me,actors,seat:post,props};
      // The sprite mark is too far from the edge for Jo to reach the handle.
      // Reloading after the card is saved finds her already out of Sana's way.
      if (!started) {
        const serving=!settled && (phase==='place' || phase==='cup' || returning);
        actor('jo')?.place(...(serving ? AT.jo : AT.joAside));
        face('jo',CUP);
      }
      showSana(!nodes.get('sana')?.hidden);
      set('cup',shown('cup')); set('card',shown('card'));
    },
    // Runs after the rigs are posed, so a hand can reach the table.
    frame() {
      if (!live) return;
      live.tick(live.stage.t);
      hands();
      if (cardAt!=null) {
        const time=live.stage.t-cardAt;
        live.props.reach(live.me,'R',live.card.position,ease(.16,.86,time)*(1-ease(1.15,1.69,time)));
        if (time>=1.69) cardAt=null;
      }
      const w = actor('wick');
      if (!w || steadyAt == null) return;
      const t = live.stage.t-steadyAt;
      if (t > 3.4) { steadyAt = null; return; }
      live.props.reach(w,'R',w.root.position.clone().set(...STEADY),Math.max(0,Math.min(1,t/.6,(3.4-t)/.8)));
    },
    detach() {
      const sana = actor('sana');
      if (sana) sana.root.visible = true;
      live?.dispose(); live = null;
      for (const [who,mark] of marks) markSprite(who,mark);
    },
    dispose() {
      showSana(true);
      disposed = true;
      for (const id of timers) clearTimeout(id);
      live?.dispose(); live = null;
      flat.remove();
    },
  };
}
