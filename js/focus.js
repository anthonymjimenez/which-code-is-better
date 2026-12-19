// Focusing a person in a room: the picture pushes in on them, they turn to face you and the rest dims. Step back with the button, Escape or the picture.
// Only Wick talks. His card is a real conversation (js/wick-talk.js: you type or tap a question, he answers from what is true right now).
// Everyone else just gets the close-up; someone with an errand says it out loud over their head, once, the way they always did.
import { el, text, button } from './ui.js';
import { sfx } from './sfx.js';
import { PEOPLE } from './story-data.js';
import { pullOut } from './inspect.js';
import { crewAt, NAMES } from './activity.js';
import { SHIFTS } from './acts.js';
import { myName } from './pages/shared.js';
import { catMem, catOpen, catChips, catAct } from './cat-talk.js';
import { wickMem, wickOpen, wickChips, wickReply } from './wick-talk.js';

const mems = {};                      // what Wick remembers from earlier in this visit
const wickCtx = (view, node, a) => {
  const c = view._ctx || {}, st = c.state; if (!st) return null;
  const sh = SHIFTS[Math.min(st.shift, SHIFTS.length - 1)], room = c.system || 'Kitchen';
  const crew = crewAt(st).map(x => ({ ...x, name: NAMES[x.who] || x.who }));
  const fridge = (view._stage?.fridge?.left?.() || []).map(f => f.name);
  return { state: st, room, name: myName(), shift: (sh.name || 'this shift').toLowerCase(), storm: !st.cleared && !!sh.storm, found: st.found.size, crew,
    others: crew.filter(x => x.area === room && x.who !== 'wick'), outside: crew.filter(x => x.wandering).map(x => x.name), fridge,
    taken: (view._stage?.fridge?.missing?.() || []).map(f => f.name) };
};

export function focusCrew(view, node, a, { rerender } = {}) {
  if (view.classList.contains('zoomed')) return;
  const who = a.who, actor = node._actor, st = view.querySelector('.rv-stage'); if (!st) return;
  const [cx, feetY] = node._at || [50, 80], hy = Math.max(25, feetY - 16), side = cx < 52 ? 'right' : 'left', k = 1.6, aim = side === 'right' ? 33 : 67;
  const tx = Math.min(0, Math.max(100 - 100 * k, aim - cx * k)), ty = Math.min(0, Math.max(100 - 100 * k, 52 - hy * k));
  view.classList.add('zoomed', 'focusing'); view.dataset.side = side; view.style.setProperty('--k', k);
  if (actor) { actor.focused = true; actor.path = null; actor.cancelPlan?.(); actor.play('idle'); actor.faceYaw = actor.goalYaw = 0; actor.face = 'happy'; }
  // anyone standing between the camera and them steps aside, so the close-up is a clear view
  if (actor && view._stage) for (const o of view._stage.actors.values()) { if (o === actor || o.prop || o.dead || o.pose) continue;
    const dx = o.root.position.x - actor.root.position.x, dz = o.root.position.z - actor.root.position.z; if (dz > -.3 && Math.abs(dx) < 1.4) { o.cancelPlan?.(); o.walkTo([o.root.position.x + (dx >= 0 ? 1.9 : -1.9), o.root.position.z - .2]); } }
  requestAnimationFrame(() => requestAnimationFrame(() => { st.style.transform = `translate(${tx}%, ${ty}%) scale(${k})`; sfx('open'); }));
  let typing = null, gone = 0;
  const watch = setInterval(() => { if (!view.isConnected || !node.isConnected) { if (++gone > 1) close(); } else gone = 0; }, 600);          // they have left the room: step back
  const name = (PEOPLE[who] || [node.title])[0];
  let card;
  const close = () => { clearInterval(typing); window.removeEventListener('keydown', esc); view.removeEventListener('click', away); clearInterval(watch); if (actor) { actor.focused = false; if (actor.settled) { actor.settled = false; actor.setPose(null); } const go = actor.afterFocus; actor.afterFocus = null; go?.(); } pullOut(view, () => { view.classList.remove('focusing', 'leaving'); card.remove(); rerender?.(); }); };
  const esc = e => { if (e.key === 'Escape') close(); }, away = e => { if (!e.target.closest('.rv-note, .fc-back, .lsprite')) close(); };
  const arm = () => { window.addEventListener('keydown', esc); setTimeout(() => view.addEventListener('click', away), 50); };
  if (who !== 'wick' && who !== 'biscuit') {
    card = button('Step back', close, 'ghost fc-back'); view.append(card); arm();
    if (a.errand) setTimeout(() => actor?.say(a.errand.ask), 700);
    return;
  }
  const isCat = who === 'biscuit', ctx = wickCtx(view, node, a), mem = isCat ? (mems.cat || (mems.cat = catMem())) : (mems.wick || (mems.wick = wickMem()));
  const p = text('p', 'fc-line', ''), choices = el('div', { className: 'fc-choices' });
  const say = line => { clearInterval(typing); p.textContent = ''; card.scrollTop = 0; let i = 0; if (!isCat) actor?.say(line); typing = setInterval(() => { p.textContent = line.slice(0, ++i); if (i >= line.length) clearInterval(typing); }, 20); };
  const opts = () => (isCat ? catChips(mem) : ctx ? wickChips(ctx, mem) : []);
  const chips = () => choices.replaceChildren(...opts().map(q => el('button', { type: 'button', className: 'fc-opt', onclick: e => { e.stopPropagation(); ask(q); } }, el('i', { 'aria-hidden': 'true' }, '▸'), q)));
  const ask = q => {
    sfx('tick');
    if (!isCat) { say(ctx ? wickReply(q, ctx, mem) : '*delighted purple noise*'); chips(); return; }
    const r = catAct(q, ctx || { others: [] }, mem); say(r.line); chips();
    if (r.hearts) { const at = node._at || [50, 70]; view._fx?.play('hearts', at[0], at[1] - 14); sfx('hearts'); }
    if (r.purr) { actor?.react?.('happy', 1200); sfx('hearts'); }
    if (r.settle && actor && !actor.pose) { const x = actor.root.position.x, z = actor.root.position.z; actor.setPose({ kind: 'loaf', to: [x, z], lift: actor.root.position.y, yaw: actor.yaw }); actor.settled = true; }
  };
  card = el('aside', { className: `rv-note fc-card ${side}`, role: 'dialog', 'aria-label': `Talking to ${name}` }, el('div', { className: 'fc-head' }, el('img', { src: isCat ? 'img/avatars/cat.jpg' : 'img/crew-wick.jpg', alt: '' }), el('div', {}, el('h2', { textContent: name }), text('span', '', isCat ? 'does not talk' : 'lives in the walls')), button('✕', close, 'fc-x')),
    el('div', { className: 'fc-bubble' }, p), choices);
  view.append(card); arm(); say(isCat ? catOpen(ctx || { others: [] }, mem) : ctx ? wickOpen(ctx, mem) : '*delighted purple noise*'); chips();
}
