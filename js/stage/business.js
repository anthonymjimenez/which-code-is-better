import { repairing } from '../story-rules.js';

// Small routines on the room clock. A stop is a floor mark [x,z], a point of
// interest [x,height,z] or a person, a few seconds to work and an optional gesture.
// These never write game state. A conversation can interrupt any stop.
const kitchen = {
  jo:[
    [[-2.72,-1.22],[-2.7,1.12,-2.25],3.8,'prepare'],
    [[-2.45,.32],'marcus',4.5,'curious'],
    [[-1.65,-1.24],[-1.9,1.16,-2.23],6,'prepare'],
    [[-2.9,-.3],'wick',3.2,'aside'],
  ],
  marcus:[
    [[-1.25,-.42],'jo',6,'tune'],
    [[-.72,.55],'pim',4,'curious'],
    [[-1.35,-.82],[-1,1.45,-2.3],5,'tune'],
    [[-1.54,.15],'jo',4.5,'nod'],
  ],
  pim:[
    [[-.45,-.28],[.26,.32,-.35],5,'shim'],
    [[-.34,.84],[.28,.32,.48],5,'shim'],
    [[-.88,-.12],'wick',4,'nod'],
  ],
};
// Once Sana's scene has finished, Jo can go back to work. The place
// stays set. She never takes over either of the occupied stools.
const clearing=[
  [[-1.93,-1.32],[-1.9,1.1,-2.3],5.6,'prepare'],
  [[-2.88,-.53],[-3,.96,-2],4.4,'aside'],
  [[-1.36,-.08],'wick',3.1,'curious'],
];
const chores = {
  'quarters/pim':[
    [[.01,-1.14],[.44,.62,-1.96],4.1,'prepare'],
    [[-.47,-.56],'you',4.5,'invite'],
    [[-.6,-1.22],[.54,.85,-1.98],5,'curious'],
  ],
  'quarters/marcus':[
    [[-1.05,-.84],'pim',5.1,'curious'],
    [[-1.36,-1.17],[-1.45,1.07,-2],5,'prepare'],
    [[-1.04,-.52],'pim',3,'nod'],
  ],
  'rover-bay/sana':[
    [[.53,-.19],[.4,.46,-1.15],5.5,'repair'],
    [[-1.24,-.26],[-1.28,.42,-1.1],5,'repair'],
    [[-.54,.18],'you',2.7,'aside'],
  ],
  'office/hab':[
    [[1.2,-.24],'okafor',4.2,'nod'],
    [[.32,-1.24],[0,2.03,-2.8],3.8,'curious'],
    [[.46,-.41],'you',4.6,'nod'],
  ],
  'medical/sana':[
    [[1.55,-.75],[1.72,1,-2],4.8,'prepare'],
    [[.1,-.68],[-.6,1.54,-2],5,'aside'],
  ],
  'oxygen/jo':[
    [[.81,-.65],[.84,1.1,-2.2],5,'prepare'],
    [[-.65,.21],'hab',3.8,'curious'],
  ],
  'power/marcus':[
    [[1.88,-.84],[1.99,1.7,-2.4],4.1,'prepare'],
    [[.44,.29],[.75,1.4,-2.5],5,'curious'],
  ],
  'water/marcus':[
    [[-.38,-.6],[-.45,.91,-2],4.5,'prepare'],
    [[-2.48,.69],[-3,.28,.1],4,'shim'],
  ],
  'fabrication/pim':[
    [[-2.29,.32],[-3,.29,.58],4,'shim'],
    [[.14,-.78],[.3,.9,-2.1],6,'prepare'],
  ],
};
export function routeFor(s,id) {
  if (!s.resident || s.listening) return;
  if (id===s.companion && !(s.showingModel && id==='pim' && !s.memories?.includes('tiny'))) return;
  if (s.room==='kitchen') {
    if (!s.sat || s.breakfast) return kitchen[id];
    if (id==='jo' && (s.gathering || s.habitSeen)) return clearing;
    return;
  }
  if (s.room==='rover-bay' && !repairing(s)) return;
  if (s.room==='office' && !s.met) return;
  if (s.room==='quarters' && id==='marcus' && !s.showingModel) return;
  return chores[s.room+'/'+id];
}

const pairs={
  kitchen:[['jo','marcus'],['jo','wick'],['sana','wick']],
  quarters:[['marcus','pim']], meeting:[['wick','marcus']],
  office:[['okafor','hab']], lounge:[['jo','marcus']],
  power:[['jo','marcus']], oxygen:[['jo','hab']],
};
// The speaker and their partner make eye contact. Other people keep working.
export function partner(room,who,cast,phase) {
  if (room==='kitchen' && phase==='cup' && who==='sana' && cast.get('jo')?.root.visible) return 'jo';
  for (const pair of pairs[room] ?? []) {
    if (pair.includes(who) && pair.every(id=>cast.get(id)?.root.visible)) return pair.find(id=>id!==who);
  }
}

function available([[x,z],focus],actors,me,worker) {
  if (typeof focus==='string' && focus!=='you' && !actors.get(focus)?.root.visible) return false;
  function clear(a) {
    if (!a || a===worker || a.dead || !a.root.visible) return true;
    const p=a.root.position, goal=a.path?.at(-1);
    return Math.hypot(x-p.x,z-p.z)>.76 && (!goal || Math.hypot(x-goal[0],z-goal[1])>.76);
  }
  return clear(me) && [...actors.values()].every(clear);
}

// A short memory shared by visits in one game. Keep the first mark for a
// story entrance. Later, favour work over conversation and avoid an occupied
// mark. A blocked route gets another chance instead of displacing the player.
export function chooseStop(route,last,actors,me,worker,random) {
  const options=route.filter(stop=>available(stop,actors,me,worker));
  if (!last && options.includes(route[0])) return route[0];
  const pool=options.filter(stop=>stop!==last);
  if (!pool.length) return;
  const work=pool.filter(([,focus])=>Array.isArray(focus));
  const picks=work.length && random()<.55 ? work : pool;
  return picks[Math.floor(random()*picks.length)];
}

export function errands(room,actors,me,s,beat,memory=new Map(),random=Math.random) {
  const jobs=new Map();
  let nextPassing=room.t+2;
  function update(state) {
    // Joining and leaving the player can both happen without changing rooms.
    for (const [id,a] of actors) {
      const route=routeFor(state,id), old=jobs.get(id);
      if (route===old?.route) continue;
      if (old) {
        if (old.arrive && a.then===old.arrive) {
          a.path=a.then=null;
          a.play('idle');
        }
        a.lookAt=null;
        jobs.delete(id);
      }
      if (route && !a.seated) {
        const key=state.room+'/'+id;
        const prior=memory.get(key);
        const last=prior?.sol===state.sol ? prior.stop : null;
        jobs.set(id,{a,route,key,last:route.includes(last) ? last : null,
          next:room.t+(id==='marcus' ? .48 : .1)+random()*.42});
      }
    }
  }
  update(s);
  function look(a,focus) {
    const p=a.root.position;
    const target=focus==='you' ? me : actors.get(focus);
    const q=target ? target.root.position.clone().setY(target.root.position.y+(['pim','wick'].includes(target.who) ? .65 : 1.15)) :
      Array.isArray(focus) ? p.clone().set(...focus) : null;
    if (!q) return;
    a.lookAt=q;
    a.goalYaw=a.faceYaw=Math.atan2(q.x-p.x,q.z-p.z);
  }
  // A glance gets a nod if the other person has a free moment. Leave
  // enough time for them to turn back to the work they were doing.
  function acknowledge(id,focus) {
    const other=jobs.get(focus);
    if (!other || other.next<room.t+1.6 || other.a.path || other.a.task || other.a.talk) return;
    other.reply={to:id,at:room.t+.32};
  }
  return {
    update,
    // Come back to a room already in use. No walking from a spawn point
    // when the crew are still at the counter you just left them at.
    resume() {
      for (const job of jobs.values()) {
        const {a,last}=job;
        if (!last || a.path || a.pose || !available(last,actors,me,a)) continue;
        const [[x,z],focus]=last;
        const [u,v]=room.nav.snap([x,-z]);
        if (Math.hypot(u-x,v+z)>.34) continue;
        a.place(u,-v);
        look(a,focus);
        a.yaw=a.faceYaw;
        job.focus=focus;
        job.next=room.t+1.25+random()*2.4;
      }
    },
    owns:id=>jobs.has(id),
    frame(state,busy,speaker,departing,occupied) {
      for (const [id,job] of jobs) {
        const {a,route}=job;
        if (occupied?.has(id) || !a.root.visible || departing.has(id) || a.dead || a.path || a.pose || busy || a.talk || a.reacting || speaker===id ||
            (speaker && partner(state.room,speaker,actors)===id)) continue;
        // If someone passes close enough, glance up from work. Only one
        // person notices, and the walker never has to stop for a greeting.
        if (!speaker && !occupied && !job.reply && !a.task && job.focus &&
            room.t>=nextPassing && job.next-room.t>1.1) {
          for (const [who,walker] of actors) {
            if (!walker.path || !walker.root.visible || walker.dead || who===job.focus) continue;
            if (a.root.position.distanceTo(walker.root.position)>1.55) continue;
            job.reply={to:who,at:room.t,passing:true};
            nextPassing=room.t+8+random()*6;
            break;
          }
        }
        if (job.reply && room.t>=job.reply.at) {
          const {to,at,passing}=job.reply;
          const other=actors.get(to);
          if (room.t-at<1.1 && other?.root.visible && (passing || (!other.path && !departing.has(to)))) {
            look(a,to);
            if (!job.reply.nodded) {
              beat(a,'nod');
              job.reply.nodded=true;
            }
            continue;
          }
          job.reply=null;
          a.lookAt=null;
        }
        if (room.t<job.next) {
          if (job.focus && (!a.lookAt || actors.has(job.focus))) look(a,job.focus);
          continue;
        }
        const stop=chooseStop(route,job.last,actors,me,a,random);
        if (!stop) { job.next=room.t+1.3; continue; }
        const [to,focus,hold,gesture]=stop;
        job.focus=null;
        a.lookAt=null;
        job.arrive=()=>{
          if (jobs.get(id)!==job) return;
          job.last=stop;
          memory.set(job.key,{sol:state.sol,stop});
          job.next=room.t+hold*(.83+random()*.61);
          job.focus=focus;
          if (!a.talk && !a.dead) {
            look(a,focus);
            beat(a,gesture);
            acknowledge(id,focus);
          }
        };
        a.walkTo(to,job.arrive);
      }
    },
  };
}

// Pick a shoulder, not the same fixed screen offset for every click. Prefer
// the companion's current side unless that puts them against a fixture.
export function beside(nav,target,from,occupied=[]) {
  const sign=from[0]<target[0] ? -1 : 1;
  const options=[[sign,-.18],[sign,.46],[-sign,-.18],[-sign,.46],[0,-1],[0,1]];
  let best,score=Infinity;
  for (const [dx,dz] of options) {
    const [x,y]=nav.snap([target[0]+dx,-target[1]-dz]);
    const gap=Math.hypot(x-target[0],y+target[1]);
    const near=occupied.some(([u,v])=>Math.hypot(u-x,v+y)<.83);
    const cost=(gap<.8 ? 20 : 0)+(near?8:0)+Math.abs(gap-1)*3+Math.hypot(x-from[0],y+from[1])*.26;
    if (cost<score) {best=[x,-y];score=cost;}
  }
  return best;
}

// Use a pictured door where available. The other rooms connect at the two
// ends of the foreground aisle. Keep entry points inside the camera frustum.
export function doorway(room,side) {
  if (room==='office') return [side<0?15:85,76];
  if (room==='meeting') return [87,74];
  if (room==='lounge') return [13,73];
  return [side<0?8:92,83];
}
