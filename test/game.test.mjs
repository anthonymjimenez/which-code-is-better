// The whole game's rules: the opening, the conflict loop, idle follow-ups, companions and Mars. No browser needed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { reactions } from '../js/reactions.js';
import { CONFLICTS, aftermath, conflictById, stage, active, sceneFor, upcoming, trace, FOLLOW_UP, available, heard, hear, readConflict, endingOf } from '../js/conflicts.js';
import { COMPANIONS, crew, homes, pimRoute } from '../js/crew.js';
import { person, remember, remembers, yourStyle } from '../js/trust.js';
import { allowed, travel, COME, creditPim, dismiss, guidedPlace, invite, loadGame, metOkafor, newGame, arrive, passSight, roster, rooms, SAVE_VERSION, settle, survey, surveyed, validGame, willCome, HOME } from '../js/sim.js';
import { objects, extraSpots } from '../js/rooms-data.js';
import { ROOM_SPOTS } from '../js/room-spots.js';
import { PLACES, SIGHTS, W, H } from '../js/mars-data.js';

const T = 1_000_000_000, MIN = 60000;
const written = (...v) => v.every(x => typeof x === 'string');
// Pre-move-in fixture for archived decisions and their save compatibility.
const start = (who = 'you2') => ({v:SAVE_VERSION,who,name:'Ari',step:'okafor',room:'office',memories:[]});
const kitchen = s => ({...metOkafor(s,'direct'),room:'kitchen'});
const breakfast = conflictById('breakfast');
const opened = (key = 'jo',at = T) => settle(kitchen(start()),breakfast,key,at);
const locker = conflictById('locker');
const quiet = conflictById('quiet');

test('the opening is three steps: Okafor, the Kitchen, then the station is yours',() => {
  let s = start();
  assert.equal(s.step,'okafor');
  assert.ok(allowed(s,'office') && !allowed(s,'kitchen'));
  assert.deepEqual(Object.keys(roster(s,T)).sort(),['hab','okafor']);
  assert.equal(active(s,T),null);
  s = metOkafor(s,'joke');
  assert.equal(s.step,'kitchen');
  assert.ok(remembers(s,'joke'));
  assert.ok(allowed(s,'kitchen') && !allowed(s,'power'));
  assert.equal(active(s,T),breakfast);
  for (const who of breakfast.parties) assert.equal(roster(s,T)[who][0],'kitchen');
  s = settle({...s,room:'kitchen'},breakfast,'jo',T);
  assert.equal(s.step,'open');
  assert.equal(endingOf(s,breakfast).key,'jo');
  for (const room of Object.keys(rooms)) assert.ok(allowed(s,room),room);
  assert.ok(!('bank' in s));
});

test('the script: every conflict has a summary, a hearing per person, and endings that cost someone',() => {
  CONFLICTS.forEach((c,i) => {
    assert.ok(written(c.title,c.summary) && c.intercept,c.id);
    assert.deepEqual(Object.keys(c.hearings).sort(),[...c.parties].sort(),c.id);
    assert.equal(!!c.opening,i === 0);
    if (!c.opening) assert.ok(c.ripens > 0 && objects[c.room][c.prop],c.id);
    for (const who of c.parties) for (const k of ['says','leftOut']) assert.ok(written(c.hearings[who][k]),`${c.id}/${who}/${k}`);
    assert.ok(c.resolutions.some(r => r.needs),`${c.id} rewards hearing people out`);
    assert.ok(c.resolutions.some(r => r.needsRead),`${c.id} tempts you with what Perfect AI read`);
    for (const r of c.resolutions) {
      assert.ok(written(r.words,r.reply,r.witness[1],r.stamp,r.echo,r.ai) && crew[r.witness[0]] && crew[r.then[0]] && crew[r.speaker],`${c.id}/${r.key}`);
      for (const [who,m] of Object.entries(reactions[c.id+':'+r.key])) assert.ok(crew[who] && crew[m.to] && written(m.said,m.read),`${c.id}/${r.key}/${who}`);
      assert.ok(Object.values(reactions[c.id+':'+r.key]).some(m => m.trust < 0),`${c.id}/${r.key} has no free best answer`);
    }
  });
});

test('a conflict written as a scene stays under the word budget: under 100 words, and under 10 a line',() => {
  const count = t => t.trim().split(/\s+/).length;
  for (const c of CONFLICTS) {
    const lines = [c.summary,c.intercept.said,...c.argument.map(a => a[1]),...Object.values(c.hearings).flatMap(h => [h.says,h.leftOut]),
      ...c.resolutions.flatMap(r => [r.words,r.reply,r.then?.[1],r.ai,r.party,r.after])].filter(Boolean);
    const verbs = c.parties.map(who => 'Hear '+crew[who][0]);
    const total = [...lines,...verbs].reduce((n,l) => n+count(l),0);
    assert.ok(total < 100,`${c.id} is ${total} words`);
    for (const line of [...c.argument.map(a => a[1]),...Object.values(c.hearings).map(h => h.says),...c.resolutions.map(r => r.reply)]) assert.ok(count(line) < 10,line);
    assert.ok(c.room && c.resolutions.some(r => r.suggested));
  }
});

test('who will come out with you is decided by trust, and walking with you follows you around',() => {
  const s = opened();
  for (const who of Object.keys(COMPANIONS)) assert.equal(willCome(s,who),who === 'pim' || (person(s,who).trust >= COME && !person(s,who).wary),who);
  assert.ok(!willCome(s,'hab'),'the station system stays');
  assert.ok(willCome(s,'wick'));
  const out = invite(s,'wick');
  assert.equal(out.companion,'wick');
});
test('everyone can always be found, in a real room, and moves on the clock',() => {
  const s = opened();
  const seen = new Set();
  for (let t = T; t < T+200*MIN; t += 4*MIN) {
    const where = roster(s,t);
    assert.deepEqual(Object.keys(where).sort(),Object.keys(crew).sort());
    for (const who of Object.keys(crew)) { assert.ok(rooms[where[who][0]],who); if (!locker.parties.includes(who)) assert.ok(homes[who].includes(where[who][0]),who); seen.add(who+where[who][0]); }
  }
  assert.ok(seen.size > Object.keys(crew).length,'they move');
});

test('Mars art and data agree: every place and sight is on the map and has a picture',() => {
  for (const p of PLACES) { assert.ok(p.x > 0 && p.x < W && p.y > 0 && p.y < H && written(p.lead,p.text)); assert.ok(existsSync(`img/spotted/world-${p.id}.jpg`),p.name); }
  for (const x of SIGHTS) assert.ok(x.x > 0 && x.x < W && x.y > 0 && x.y < H && written(x.line,x.name));
  for (let i = 0; i < 8; i++) assert.ok(existsSync(`img/rover/r${i}.png`));
  assert.ok(existsSync('img/world.jpg'));
  for (const who of Object.keys(COMPANIONS)) { const c = COMPANIONS[who]; assert.ok(written(c.join,c.refuse,c.idle) && c.road.length >= 3,who); assert.ok(existsSync(`img/crew-${who}.jpg`),who); }
});

test('every room has its picture, and every object a place in it',() => {
  assert.deepEqual(Object.keys(objects).sort(),Object.keys(rooms).sort());
  for (const room of Object.keys(rooms)) {
    assert.ok(existsSync(`img/rooms/${room}.jpg`),room);
    for (const key of Object.keys(objects[room])) assert.ok(ROOM_SPOTS[room][key] ?? extraSpots[room]?.[key],room+'/'+key);
  }
  assert.ok(objects['rover-bay'].cab);
});

test('saves: a new game round-trips, old ones rejoin, and ones we cannot use are reported',() => {
  const s = opened();
  assert.deepEqual(loadGame(JSON.stringify(s),T),{state:s,rejected:false});
  assert.deepEqual(loadGame(null,T),{state:null,rejected:false});
  assert.equal(s.v,SAVE_VERSION);
  assert.ok(validGame(s));
  for (const raw of ['{broken','{}','7',JSON.stringify({...start(),room:'ship'}),JSON.stringify({...s,v:SAVE_VERSION+1})]) assert.deepEqual(loadGame(raw,T),{state:null,rejected:true},raw);
  // Finished the old morning: keeps the name, the badge and how breakfast went, and arrives in the new game.
  const done = loadGame(JSON.stringify({v:2,name:'Kit',who:'you1',step:'clear',room:'ship',cover:'trace',memories:['human','trace','order','cosign'],clearedAt:5}),T);
  assert.equal(done.rejected,false);
  assert.equal(done.state.step,'open');
  assert.equal(done.state.room,'office');
  assert.deepEqual(done.state.memories,['human','breakfast:both']);
  assert.equal(endingOf(done.state,breakfast).key,'both');
  assert.equal(stage(done.state,locker,T),'brewing');
  // Midway through the old morning: starts again at Okafor, with the same name and badge.
  const mid = loadGame(JSON.stringify({name:'Kit',who:'you1',step:'hire',room:'office',memories:['late','manual']}),T);
  assert.equal(mid.state.step,'okafor');
  assert.deepEqual(mid.state.memories,['late']);
});

const listen = (s,c) => c.parties.reduce((a,who) => hear(a,c,who),s);
const keys = (s,c) => available(s,c).map(r => r.key);
const reload = s => loadGame(JSON.stringify(s),T).state;

test('a full shift is playable indoors without waiting or consulting AI',() => {
  let s = metOkafor(start(),'joke');
  assert.deepEqual(CONFLICTS.map(c => c.id),['breakfast','locker','quiet','slot','letter']);
  for (const c of CONFLICTS) {
    s = travel(s,c.room);
    assert.equal(active(s,T),c);
    for (const who of c.parties) assert.equal(roster(s,T)[who][0],c.room);
    const shared = c.resolutions.find(r => r.needs && !r.requires);
    assert.equal(settle(s,c,shared.key,T),s);
    const one = hear(s,c,c.parties[0]);
    assert.equal(hear(one,c,c.parties[0]),one);
    assert.ok(!keys(one,c).includes(shared.key));
    s = reload(listen(one,c));
    assert.ok(keys(s,c).includes(shared.key));
    assert.ok(!keys(s,c).includes('misuse'));
    s = reload(settle(s,c,shared.key,T));
    assert.equal(settle(s,c,shared.key,T),s);
    assert.equal(trace(s,c.room,T).stamp,shared.stamp);
    assert.equal(trace(s,c.room,T+FOLLOW_UP).detail,shared.echo);
    assert.equal(active(s,T),null);
  }
  assert.equal(upcoming(s),null);
  assert.equal(s.found,undefined);
  assert.equal(s.readConflicts,undefined);
  assert.equal(roster(s,T).wick[0],'kitchen');
  assert.equal(roster(s,T).pim[0],'kitchen');
});

test('an idle week changes a room and brings one pair together without lost options or trust',() => {
  const s = opened(), late = T+7*86400000;
  const before = person(s,'pim');
  assert.equal(active(s,T+locker.ripens-1),null);
  assert.equal(active(s,T+locker.ripens),locker);
  assert.equal(active(s,late),locker);
  assert.equal(stage(s,quiet,late),'waiting');
  assert.equal(trace(s,'kitchen',T).later,false);
  assert.equal(trace(reload(s),'kitchen',late).later,true);
  assert.equal(roster(s,late).pim[0],'quarters');
  assert.deepEqual(person(s,'pim'),before);
  const resolveAt = time => settle(listen(travel(s,'quarters'),locker),locker,'both',time);
  assert.deepEqual(resolveAt(late).memories,resolveAt(T).memories);
  assert.equal(active(resolveAt(late),late),null);
  assert.equal(active(resolveAt(late),late+quiet.ripens),quiet);
});

test('entering a scene early pins the pair on departure, with no remote hearings',() => {
  const s = opened(), back = reload(travel(travel(s,'quarters'),'medical'));
  assert.equal(active(back,T),locker);
  assert.equal(hear(back,locker,'pim'),back);
  assert.equal(settle(back,locker,'pim',T),back);
  assert.equal(readConflict(back,locker),back);
  assert.equal(hear(travel(s,'meeting'),quiet,'sana').memories.length,s.memories.length);
});

test('every ending leaves different evidence and a trust change, even on re-entry',() => {
  let s = kitchen(start());
  for (const c of CONFLICTS) {
    s = travel(s,c.room);
    const ready = listen(s,c);
    const informed = readConflict(ready,c);
    assert.ok(keys(informed,c).includes('misuse'));
    assert.equal(readConflict(informed,c),informed);
    assert.equal(settle(ready,c,'misuse',T),ready);
    const echoes = c.resolutions.map(r => r.echo).filter(Boolean);
    assert.equal(new Set(echoes).size,echoes.length);
    for (const r of c.resolutions.filter(x => !x.requires)) {
      const next = reload(settle(informed,c,r.key,T));
      assert.equal(endingOf(next,c),r);
      for (const [who,m] of Object.entries(reactions[c.id+':'+r.key])) {
        assert.equal(person(next,who).trust,Math.min(100,person(informed,who).trust+m.trust));
      }
      assert.equal(trace(next,c.room,T+FOLLOW_UP).detail,r.echo);
      assert.ok(written(yourStyle(next)));
    }
    s = settle(ready,c,c.resolutions[0].key,T);
  }
});

test('only the signed repair adds a staff option and it still requires hearing both',() => {
  for (const r of breakfast.resolutions) {
    const s = settle(readConflict(listen(kitchen(start()),breakfast),breakfast),breakfast,r.key,T);
    const out = invite(s,'pim'), place = guidedPlace(out);
    assert.equal(place.id,pimRoute.place);
    assert.equal(creditPim(out),out);
    assert.equal(creditPim(invite(arrive(s,place),'pim')).memories.includes('trip:pim'),false);
    const unsigned = reload(arrive(out,place));
    assert.equal(active(unsigned,T),locker);
    assert.ok(!keys(listen(travel(unsigned,'quarters'),locker),locker).includes('log'));
    const home = reload(dismiss(creditPim(unsigned)));
    const there = travel(home,'quarters');
    assert.ok(!keys(there,locker).includes('log'));
    assert.match(trace(there,'quarters',T).stamp,/Rover Zero/);
    assert.match(sceneFor(there,locker).hearings.pim.says,/crew/);
    const both = listen(there,locker);
    assert.ok(keys(both,locker).includes('log'));
    const done = reload(settle(both,locker,'log',T));
    assert.ok(person(done,'okafor').trust < person(home,'okafor').trust);
    assert.match(sceneFor(done,quiet).argument[1][1],/Pim/);
    assert.match(sceneFor(done,conflictById('letter')).hearings.hab.says,/hired Pim/);
    assert.match(trace(done,'quarters',T+FOLLOW_UP).detail,/breakfast card/);
  }
});

test('private quotes expose a source, a guarded companion leaves',() => {
  const s = travel(invite(opened(),'pim'),'quarters');
  const next = settle(readConflict(s,locker),locker,'misuse',T);
  assert.equal(next.companion,undefined);
  assert.equal(willCome(next,'pim'),false);
  assert.equal(person(next,'pim').messages[0].id,'locker:misuse');
});

test('v3 preserves trust, previous order, and exploration while retiring the bank',() => {
  const old = {...opened(),v:3,bank:{value:2,at:T},lastSeen:T,found:[885],memories:['breakfast:jo','quiet:worsened','quiet:sana','slot:split','trip:pim'],ended:{breakfast:T,quiet:T+1,slot:T+2}};
  const s = reload(old);
  assert.deepEqual(person(s,'sana'),person(old,'sana'));
  assert.equal(s.bank,undefined);
  assert.equal(s.lastSeen,undefined);
  assert.deepEqual(s.found,old.found);
  const next = settle(travel(s,'quarters'),locker,'pim',T+3);
  assert.equal(upcoming(next).id,'letter');
  assert.equal(active(next,T+4),null);
});

test('exploration survives reload and only reaching a landmark counts as a shared trip',() => {
  const out = invite(opened(),'wick');
  const next = reload(passSight(survey(out,HOME.x,HOME.y),0));
  assert.ok(surveyed(next,HOME.x,HOME.y));
  assert.equal(passSight(next,0),next);
  assert.equal(remembers(next,'trip:wick'),false);
  const there = arrive(next,PLACES[0]);
  assert.ok(remembers(there,'trip:wick'));
  assert.equal(arrive(there,PLACES[0]),there);
});

test('a fast handoff keeps the witness, then releases them without stealing the next scene',() => {
  let s = opened();
  assert.equal(aftermath(s,T).who,'pim');
  s = travel(s,'quarters');
  assert.equal(roster(s,T).pim[0],'quarters');
  assert.equal(roster(s,T).marcus[0],'quarters');
  const settled = settle(listen(s,locker),locker,'both',T);
  assert.equal(aftermath(settled,T).who,'jo');
  assert.equal(roster(settled,T).jo[0],'quarters');
  assert.equal(aftermath(settled,T+FOLLOW_UP),null);
  assert.equal(roster(settled,T+FOLLOW_UP).jo[1],'On shift');
});

test('all station choices keep their names, actors and memory data across the two scripts',() => {
  const ids = new Set();
  for (const c of CONFLICTS) {
    assert.ok(!ids.has(c.id)); ids.add(c.id);
    assert.ok(written(c.catch,c.lead) && c.intercept && crew[c.intercept.to]);
    for (const who of c.parties) assert.ok(written(reactions[c.id+':hear:'+who][who]?.said));
    const endings = new Set();
    for (const r of c.resolutions) {
      assert.ok(!endings.has(r.key)); endings.add(r.key);
      assert.ok(c.parties.includes(r.speaker) && c.parties.includes(r.then[0]));
      assert.ok(c.parties.every(who => r.faces[who]));
    }
  }
});

test('the player can get up after the kitchen ending and invite crew again',() => {
  let s = kitchen(start());
  for (const c of CONFLICTS) s = settle(listen(travel(s,c.room),c),c,c.resolutions.find(r => r.needs).key,T);
  const seated = reload({...travel(s,'kitchen'),sat:true,atTable:true});
  assert.equal(roster(seated,T+MIN).wick[0],'kitchen');
  const back = travel(seated,'lounge');
  assert.equal(back.atTable,undefined);
  assert.equal(back.sat,true);
  assert.equal(roster(invite(back,'pim'),T+MIN).pim[0],'lounge');
});
