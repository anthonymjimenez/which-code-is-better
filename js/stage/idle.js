import { repairing } from '../story-rules.js';

// Things the crew do in a lull. One person starts something, another notices
// a little later. Neither has to wait for the player. These never advance a sol.
// [name, instigator, action, witness, response, sound, contact time]
const breakfast=[
  ['static','marcus','tune','jo','aside','radio',.68],
  ['wobble','pim','shim','wick','curious','tools',.58],
  ['butter','jo','insist','marcus','defend'],
];
const tea=[
  ['toast','wick','sip','sana','nod','cup',.49],
  ['steady','sana','curious','wick','nod'],
  ['refill','jo','prepare','wick','sip','kettle',.71],
];
const model=[
  ['roof','pim','invite','marcus','curious','rustle',.81],
  ['measure','marcus','insist','pim','defend'],
];
const studio=[
  ['level','marcus','tune','wick','invite','keys',.57],
  ['mic','wick','aside','marcus','nod','radio',.54],
];
const garage=[
  ['socket','sana','repair',null,null,'tools',.85],
  ['wrist','sana','stretch'],
];
const office=[
  ['notice','okafor','aside','hab','curious','rustle',.54],
  ['question','hab','curious','okafor','nod'],
];
const lounge=[
  ['biscuit','jo','invite','marcus','curious','purr',.87],
  ['score','marcus','insist','jo','defend'],
];

export function opportunities(s) {
  if (!s.resident || s.listening) return;
  switch (s.room) {
    case 'kitchen':
      if (!s.sat || s.breakfast) return breakfast;
      if (s.gathering || s.habitSeen) return tea;
      break;
    case 'quarters': if (s.showingModel || s.memories.includes('tiny')) return model; break;
    case 'meeting': if (s.memories.includes('news')) return studio; break;
    case 'office': if (s.sat && s.memories.includes('news')) return office; break;
    case 'rover-bay': if (repairing(s)) return garage; break;
    case 'lounge': return lounge;
  }
}

// The game supplies the lull, the stage supplies the clock. No setTimeout
// callbacks survive a conversation, a room change or a switch to sprites.
export function idleScenes(room,cast,memory,beat,sound,random=Math.random) {
  let scene, waiting=false;
  // While he is showing the locker, Pim is leading this visit.
  const following=(id,s)=>id===s.companion && !(id==='pim' && s.showingModel && !s.memories.includes('tiny'));
  function free(a,departing,s) {
    if (!a || !a.root.visible || a.dead || departing.has(a.who) || following(a.who,s)) return false;
    if (a.path || a.plan || a.talk || a.reacting || a.gesture || a.focused || a.sipT>0) {
      waiting=true;
      return false;
    }
    return true;
  }
  function start(s,departing) {
    waiting=false;
    const list=opportunities(s);
    if (!list || scene) return false;
    const available=list.filter(([name,who,,other])=>{
      const a=cast.get(who), b=cast.get(other);
      if (!free(a,departing,s) || (other && !free(b,departing,s))) return false;
      if (name==='biscuit' && !room.actors.get('deck.biscuit')?.root.visible) return false;
      if (name==='refill' && a.root.position.distanceTo(kettle(a))>1.35) return false;
      if (name==='notice' && s.sol>(s.noticeSol ?? 2)) return false;
      if (name==='socket' && a.root.position.z>.05) return false;
      if (name==='wobble' && a.root.position.x<-.79) return false;
      if (name==='butter' && a.root.position.distanceTo(b.root.position)>2.25) return false;
      return true;
    });
    const key='scene/'+s.room;
    const fresh=available.filter(([name])=>name!==memory.get(key));
    if (!fresh.length) {
      // Prefer a quiet interval to an immediate encore.
      if (available.length) memory.delete(key);
      return false;
    }
    const pick=fresh[Math.floor(random()*fresh.length)];
    const [name,who,action,other,response,fx,contact]=pick;
    const a=cast.get(who), b=cast.get(other);
    memory.set(key,name);
    scene={name,a,b,response,fx,contact,at:room.t,delay:.73+random()*.53,
      occupied:new Set(b ? [who,other] : [who]),restore:[],elapsed:0};
    act(a,action,b);
    return true;
  }
  const kettle=a=>a.root.position.clone().set(-1.92,1.14,-2.18);
  function act(a,action,other) {
    const {name}=scene;
    const p=a.root.position;
    const target=name==='biscuit' ? room.actors.get('deck.biscuit') : other;
    let aim=target?.root.position.clone().add({x:0,y:['wick','pim','biscuit'].includes(target.who) ? .56 : 1.06,z:0});
    if (name==='refill' && a.who==='jo') aim=kettle(a);
    if (name==='wobble' || name==='steady') aim=p.clone().set(.36,.42,.31);
    if (name==='socket') aim=p.clone().set(p.x,.44,-1.1);
    if (name==='roof' && a.who==='marcus') aim.y=.48;
    const old={look:a.lookAt,yaw:a.faceYaw,player:a.player,face:a.face};
    a.face=action==='stretch' ? 'tired' : action==='defend' ? 'annoyed' :
      action==='nod' || action==='sip' || name==='biscuit' || name==='roof' ? 'happy' : 'thinking';
    a.player=true;
    if (aim) {
      a.lookAt=aim;
      if (!a.seated) a.faceYaw=a.goalYaw=Math.atan2(aim.x-p.x,aim.z-p.z);
    }
    if (action==='sip') a.sip(true);
    else beat(a,action);
    const task=a.task;
    scene.restore.push(()=>{
      a.player=old.player;
      a.face=old.face;
      if (action==='sip') a.sipT=0;
      if (a.task===task && action!=='sip') a.task=null;
      if (a.lookAt===aim) {
        a.lookAt=old.look;
        if (!a.seated && !a.path) a.faceYaw=a.goalYaw=old.yaw;
      }
    });
  }
  function stop() {
    if (!scene) return;
    for (const reset of scene.restore) reset();
    scene=null;
  }
  function frame(s,blocked,departing) {
    if (!scene) return;
    if (blocked || [...scene.occupied].some(id=>{
      const actor=cast.get(id);
      return departing.has(id) || following(id,s) || actor.dead || actor.path || actor.talk || !actor.root.visible;
    })) return stop();
    const t=scene.elapsed=room.t-scene.at;
    if (t>scene.delay+2.55) return stop();
    if (scene.fx && t>=scene.contact) {
      sound(scene.fx);
      scene.fx=null;
    }
    if (scene.b && scene.response && t>=scene.delay) {
      act(scene.b,scene.response,scene.a);
      scene.response=null;
    }
    return scene;
  }
  return {start,frame,stop,get active(){ return scene; },get waiting(){ return waiting; }};
}
