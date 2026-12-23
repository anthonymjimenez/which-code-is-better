// Walking about as yourself: click the floor and you go there; click a person, a door or a thing and you go to it
// first, and then whatever that click used to do happens. Without the 3D stage, clicks just work as before.
import { el, text } from './ui.js';
import { whenAvatar } from './avatar.js';
import { openPhone } from './phone.js';
import { greeting } from './voices.js';

const TARGETS = '[data-who], .cb-door, a.cb-screen, .spot, .cb-look, .cb-panel, .cb-note';
let here = null;          // { slug, hash } of the room you are in
let me = null;            // your body in that room
let errand = null;        // 'desk': you are on your way to sit down
let entry = null;         // where you come in, after walking out of the last room

// where to stand to use something, in percent of the picture: just in front of it, and always on the floor
function standAt(node, host) {
  const h = host.getBoundingClientRect(), r = node.getBoundingClientRect();
  const x = (r.left + r.width / 2 - h.left) / h.width * 100, y = (r.bottom - h.top) / h.height * 100;
  // beside a person, not in front of them; well clear of a thing, on the side its note will not cover
  const aside = node.matches('[data-who]') ? (x > 50 ? -6 : 6) : node.matches('.spot') ? (x > 50 ? 11 : -11) : node.matches('.cb-panel') ? (x > 50 ? -9 : 9) : 0;
  return [Math.max(4, Math.min(96, x + aside)), Math.max(70, Math.min(92, y + 4))];
}

export async function walkable(S, view, host, arrival = null) {
  const who = arrival?.who || await whenAvatar();
  if (!host.isConnected) return;
  const hash = location.hash, fresh = here?.slug !== S.slug;
  const from = fresh ? here?.hash : null;
  here = { slug: S.slug, hash };
  if (fresh || arrival || S.actors.get('me')?.who !== who) { const old = S.actors.get('me'); if (old) { old.dead = true; S.scene.remove(old.root); S.actors.delete('me'); } }
  const tag = el('span', { className: 'cb-you' }, text('span', '', 'You'));
  host.querySelector('.cb-you')?.remove(); host.append(tag);
  const door = from && host.querySelector(`a.cb-door[href="${from}"]`);
  const came = arrival ? [4, 82] : fresh ? entry : null; if (fresh) entry = null;
  const a = await S.addActor('me', who, came || (door ? standAt(door, host) : S.slug === 'meeting' ? [24, 95] : [32, 88]), null, tag);
  if (!a || !host.isConnected) return;
  a.player = true; a.node = tag; me = { a, S, view, host };
  if (came) a.walkTo(S.floorAt([came[0] < 50 ? 22 : came[0] > 50 ? 78 : 46, came[1] === 82 ? 84 : came[1] > 80 ? 84 : 80]));
  else if (door) a.walkTo(S.floorAt([32, 86]));
  if (errand === 'desk' && S.slug === 'office') { errand = null; toDesk(); }
  if (view.dataset.walk) return;
  view.dataset.walk = '1';
  view.addEventListener('click', e => {
    if (!me || me.view !== view) return;
    const node = e.target.closest(TARGETS);
    if (node?.dataset.go) { delete node.dataset.go; return; }             // you have arrived: let the click through
    const h = host.getBoundingClientRect();
    if (!node) {
      if (e.target !== host && !e.target.matches('canvas, .rv-stage > img')) return;
      me.a.walkTo(S.floorAt([(e.clientX - h.left) / h.width * 100, Math.max(68, (e.clientY - h.top) / h.height * 100)]));
      return;
    }
    e.preventDefault(); e.stopPropagation();
    const spot = standAt(node, host);
    me.a.walkTo(S.floorAt(spot), () => { if (!node.isConnected) return; me.a.faceYaw = me.a.goalYaw = Math.PI; node.dataset.go = '1'; node.click(); });
  }, true);
}

function toDesk() { const node = me?.host.querySelector('.cb-mine'); if (node?.isConnected) node.click(); else location.hash = '#/computer'; }
export function goToDesk() {
  if (location.hash === '#/office') return toDesk();
  errand = 'desk'; location.hash = '#/office';
}

addEventListener('keydown', e => {
  if (e.key.toLowerCase() !== 'd' || e.altKey || e.metaKey || e.ctrlKey || e.target.closest?.('input, textarea, select, [contenteditable]')) return;
  if (document.querySelector('.cb-away')) { e.preventDefault(); goToDesk(); }
});
// out in a room, a ticket opens on your phone
document.addEventListener('click', e => {
  const link = e.target.closest?.('.cb-away a[href^="#/ticket"]');
  if (link) { e.preventDefault(); openPhone(link.getAttribute('href')); }
}, true);

// the edges of a room are its doorways: you walk out of one side and in at the other
const WAYS = { prev: { out: [3, 82], in: [95, 82] }, next: { out: [97, 82], in: [5, 82] }, up: { out: [50, 68], in: [50, 94] }, down: { out: [50, 95], in: [50, 70] } };
document.addEventListener('click', e => {
  const edge = e.target.closest?.('.cb-away .cb-edge');
  if (!edge || !me?.host.isConnected) return;
  const way = Object.keys(WAYS).find(k => edge.classList.contains(k));
  e.preventDefault();
  const go = () => { if (!edge.isConnected || entry) return; entry = WAYS[way].in; location.hash = edge.getAttribute('href'); };
  entry = null;
  me.a.walkTo(me.S.floorAt(WAYS[way].out), go);
  setTimeout(go, 2600);                                     // never stuck, even if the floor is crowded
}, true);

// people notice you: they look up and wave as you come near, then get on with their day
const greeted = new Map();
setInterval(() => {
  if (!me?.host.isConnected || document.hidden) return;
  const mine = me.a.root.position, now = Date.now();
  for (const [k, a] of me.S.actors) {
    // your own body stands in front of the name of whoever is right behind you
    a.node?.classList.toggle('under', mine.z > a.root.position.z + .3 && Math.abs(mine.x - a.root.position.x) < .55);
    if (a === me.a || a.prop || a.who === 'biscuit' || a.focused) continue;
    const near = a.root.position.distanceTo(mine) < 1.5;
    if (!near || now - (greeted.get(k) ?? 0) < 90000) continue;
    greeted.set(k, now);
    const head = mine.clone(); head.y = 1.1;
    a.lookAt = head; a.react('wave', 1400);
    if (me.a.path) a.say(greeting(a.who, k.length + Math.floor(now / 90000)));
    setTimeout(() => { a.lookAt = null; }, 3200);
  }
}, 500);

// Whatever you are standing by offers itself: its name comes up, and E uses it.
const USABLE = '.spot, .cb-panel, .cb-door[href], .cb-look, .cb-who';
let near = null;
function nearby() {
  near?.classList.remove('near');
  near = null;
  const host = me?.host, prompt = document.querySelector('.cb-use');
  const busy = !host?.isConnected || document.querySelector('.cb-console, .rv-note, .cb-brief, .cb-meeting, .ph');
  if (!busy) {
    const h = host.getBoundingClientRect(), at = me.a.node.getBoundingClientRect(), x = at.left + at.width / 2;
    let best = h.width * .065;
    for (const node of host.querySelectorAll(USABLE)) {
      const r = node.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - x);
      if (r.width && d < best) { best = d; near = node; }
    }
  }
  if (!near) return prompt?.remove();
  near.classList.add('near');
  const what = near.matches('.cb-who') ? `Talk to ${near.getAttribute('aria-label')}` : near.getAttribute('aria-label') || near.title || 'Look';
  const chip = prompt ?? document.body.appendChild(Object.assign(document.createElement('button'), { type: 'button', className: 'cb-use', onclick: use }));
  if (chip.dataset.what !== what) { chip.dataset.what = what; chip.replaceChildren(Object.assign(document.createElement('kbd'), { textContent: 'E' }), ` ${what}`); }
}
function use() {
  if (!near?.isConnected) return;
  near.dataset.go = '1';          // you are already standing at it
  near.click();
  nearby();
}
setInterval(nearby, 250);
addEventListener('keydown', e => {
  if (e.key.toLowerCase() !== 'e' || e.altKey || e.metaKey || e.ctrlKey || e.target.closest?.('input, textarea, select, [contenteditable]') || !near) return;
  e.preventDefault(); use();
});
