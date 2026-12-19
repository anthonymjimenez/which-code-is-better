// HAB HUB: HAB stands in the station and tells you the one thing that matters most. Ask, and he lists
// everything else that is open. That is his whole job; teaching and hints belong to Perfect AI.
import { el, text } from '../ui.js';
import { SECTIONS } from '../acts.js';
import { PEOPLE } from '../story-data.js';
import { objective } from './hud.js';
import { callingYou } from './sidebar.js';
import { visitorsNow, activeMissions } from '../secrets.js';
import { controlsIn, GATES } from '../controls.js';
import { ROOMS } from './map.js';
import { AREAS } from '../explore-data.js';

// Everything open to you now that has something in it. Nothing locked, nothing empty.
export function openToYou(state) {
  const calling = callingYou(state);
  const merged = SECTIONS.filter(s => state.manual.get(s.id)?.merged).length;
  const review = state.reviews[0];
  const list = [];
  const add = (kind, tag, label, line, href, extra = {}) => list.push({ kind, tag, label, line, href, ...extra });
  if (calling) add('msg', 'Reply', `${PEOPLE[calling][0]} is waiting`, 'Answer in comms', `#/crew/${calling}`, { who: calling });
  if (review) add('review', 'Review', 'Written review', review.review.title, `#/pr/${review.review.id}`, { who: review.review.from });
  if (state.act.id > 1 && merged < SECTIONS.length) add('manual', 'Manual', 'Station manual', `${merged} of ${SECTIONS.length} approved`, '#/manual', { icon: '❡' });
  const faults = controlsIn(state.act.id).filter(c => !state.found.has(c.id));
  const gated = faults.filter(c => Object.values(GATES).includes(c.id));
  if (gated.length) add('door', 'Locked door', gated[0].name, 'Fix it in Station controls to open the way', '#/controls', { icon: '🔒' });
  const tour = state.errands.find(e => e.tour);
  if (tour) add('errand', 'First errand', 'Walk the station with Okafor', 'Learn the map. Pays a token', '#/station', { who: 'okafor', token: true });
  for (const e of state.errands.filter(e => !e.tour)) add('errand', 'Errand', `${PEOPLE[e.who][0]} needs the ${ROOMS[e.area].name}`, e.ask, `#/station/${AREAS[e.area].slug}`, { who: e.who, token: true });
  for (const m of activeMissions(state)) add('secret', 'Secret mission', `${PEOPLE[m.who][0]} has a secret`, m.ask, `#/station/${AREAS[m.area].slug}`, { who: m.who, token: true });
  for (const v of visitorsNow(state)) add('visit', 'Spotted', `${PEOPLE[v.who][0]} is in the ${ROOMS[v.area].name}`, 'Out wandering. Go and say hello', `#/station/${AREAS[v.area].slug}`, { who: v.who });
  return list;
}

// HAB drawn as the station's own monitor: white shell, dark screen, one cyan eye that follows you and blinks.
// The drawing has headroom all round (and overflow stays visible) so his bob, wave and antenna never clip.
const BOT = `<svg viewBox="-30 -26 180 206" width="100%" height="100%" overflow="visible">
  <defs>
    <clipPath id="hbScreen"><rect x="20" y="32" width="80" height="62" rx="14"/></clipPath>
    <linearGradient id="hbBeam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#35c6e8" stop-opacity=".38"/><stop offset="1" stop-color="#35c6e8" stop-opacity="0"/></linearGradient>
    <radialGradient id="hbScr" cx=".5" cy=".35" r=".85"><stop offset="0" stop-color="#1f3b66"/><stop offset="1" stop-color="#0b1628"/></radialGradient>
    <linearGradient id="hbShell" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d9e1e9"/></linearGradient>
  </defs>
  <g class="hab-pad"><ellipse cx="60" cy="160" rx="52" ry="10" fill="#0a1424" stroke="#35c6e8" stroke-width="2"/>
    <ellipse class="hab-ring" cx="60" cy="160" rx="36" ry="6.5" fill="none" stroke="#35c6e8" stroke-width="1.6"/>
    <ellipse class="hab-ring r2" cx="60" cy="160" rx="36" ry="6.5" fill="none" stroke="#35c6e8" stroke-width="1.2"/></g>
  <polygon class="hab-beam" points="32,158 88,158 106,40 14,40" fill="url(#hbBeam)"/>
  <ellipse class="hab-shadow" cx="60" cy="160" rx="26" ry="4.5" fill="#000" opacity=".4"/>
  <g class="hab-flame"><ellipse cx="60" cy="152" rx="20" ry="4.5" fill="#35c6e8" opacity=".35"/><ellipse cx="60" cy="152" rx="10" ry="2.4" fill="#bff3ff"/></g>
  <g class="hab-motes" fill="#7fe3ff"><circle cx="26" cy="150" r="1.6"/><circle cx="94" cy="146" r="1.4"/><circle cx="48" cy="152" r="1.2"/><circle cx="76" cy="150" r="1.5"/></g>
  <g class="hab-body">
    <g class="hab-ant"><line x1="76" y1="22" x2="96" y2="2" stroke="#cfd6de" stroke-width="3" stroke-linecap="round"/><circle class="hab-tip" cx="97" cy="1" r="5" fill="#f08a2c"/></g>
    <g class="hab-hand l"><rect x="-4" y="60" width="16" height="12" rx="5" fill="#dfe5eb"/><rect x="-14" y="66" width="18" height="24" rx="9" fill="url(#hbShell)" stroke="#cdd6df" stroke-width="2"/></g>
    <g class="hab-hand r"><rect x="108" y="60" width="16" height="12" rx="5" fill="#dfe5eb"/><rect x="116" y="66" width="18" height="24" rx="9" fill="url(#hbShell)" stroke="#cdd6df" stroke-width="2"/></g>
    <rect x="62" y="104" width="18" height="22" rx="4" fill="#dfe5eb"/><rect x="44" y="122" width="54" height="14" rx="7" fill="url(#hbShell)"/>
    <rect x="10" y="22" width="100" height="84" rx="22" fill="url(#hbShell)" stroke="#cdd6df" stroke-width="2"/>
    <rect x="20" y="32" width="80" height="62" rx="14" fill="url(#hbScr)"/>
    <g clip-path="url(#hbScreen)"><rect class="hab-scan" x="20" y="30" width="80" height="5" fill="#35c6e8" opacity=".16"/>
      <ellipse cx="46" cy="40" rx="22" ry="9" fill="#fff" opacity=".05"/></g>
    <g class="hab-glance"><g class="hab-look">
      <g class="hab-eye"><circle cx="60" cy="58" r="17" fill="none" stroke="#35c6e8" stroke-width="5"/><circle class="hab-pupil" cx="60" cy="58" r="7" fill="#fff"/></g>
      <path class="hab-smile" d="M44 64 Q60 42 76 64" fill="none" stroke="#35c6e8" stroke-width="5" stroke-linecap="round"/>
      <g class="hab-brows" stroke="#ff5a4a" stroke-width="3.4" stroke-linecap="round"><line x1="38" y1="36" x2="53" y2="41"/><line x1="82" y1="36" x2="67" y2="41"/></g>
    </g></g>
    <g fill="#35c6e8" class="hab-dots"><rect x="37" y="82" width="3.6" height="4" rx="1.8"/><rect x="46" y="82" width="3.6" height="4" rx="1.8"/><rect x="58.2" y="82" width="3.6" height="4" rx="1.8"/><rect x="70.4" y="82" width="3.6" height="4" rx="1.8"/><rect x="79.4" y="82" width="3.6" height="4" rx="1.8"/></g>
  </g></svg>`;

export const bot = () => {
  const d = document.createElement('div');
  d.className = 'hab-bot';
  d.setAttribute('aria-hidden', 'true');
  d.innerHTML = BOT;
  // Click him and he is pleased about it.
  d.addEventListener('click', () => { d.classList.add('happy'); setTimeout(() => d.classList.remove('happy'), 1100); });
  return d;
};

// Every HAB on the page watches the pointer, so his eye follows you across the room.
let watching = false;
function watch() {
  if (watching) return;
  watching = true;
  addEventListener('pointermove', e => {
    for (const b of document.querySelectorAll('.hab-bot')) {
      const r = b.getBoundingClientRect();
      if (!r.width) continue;
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height * .42), n = Math.hypot(dx, dy) || 1, k = Math.min(1, n / 220);
      b.style.setProperty('--lx', `${(dx / n * 7 * k).toFixed(1)}px`);
      b.style.setProperty('--ly', `${(dy / n * 5 * k).toFixed(1)}px`);
    }
  }, { passive: true });
}

// HAB in a small card: the same "do this next", wherever somebody needs it (Perfect AI uses this).
export function habMini(state) {
  watch();
  const next = objective(state);
  return el('div', { className: `hab-mini${next.kicker === 'On fire' ? ' alarm' : ''}` }, bot(),
    el('div', { className: 'hab-mini-talk' }, text('small', '', `HAB · ${next.kicker}`), text('strong', '', next.title),
      el('div', { className: 'hab-actions' }, el('a', { className: 'hab-go', href: next.href, textContent: 'Go →' }), el('a', { className: 'hab-more', href: '#/home', textContent: 'All tasks' }))));
}

// The room HAB lives in: a window onto Mars, a lit floor, a couple of consoles. Colours follow the mood of the day.
export function roomArt() {
  const d = document.createElement('div');
  d.className = 'room-art';
  d.setAttribute('aria-hidden', 'true');
  const lines = [];
  for (let x = -500; x <= 1500; x += 110) lines.push(`<line x1="${x}" y1="640" x2="${500 + (x - 500) * .3}" y2="372"/>`);
  for (const y of [386, 404, 428, 462, 508, 570]) lines.push(`<line x1="0" y1="${y}" x2="1000" y2="${y}"/>`);
  d.innerHTML = `<svg viewBox="0 0 1000 640" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">
    <defs>
      <linearGradient id="rmSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--sky2)"/><stop offset="1" style="stop-color:var(--sky1)"/></linearGradient>
      <linearGradient id="rmFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14263d"/><stop offset="1" stop-color="#060d17"/></linearGradient>
      <linearGradient id="rmWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1320"/><stop offset="1" stop-color="#122136"/></linearGradient>
      <radialGradient id="rmGlow" cx=".5" cy=".5" r=".5"><stop offset="0" style="stop-color:var(--sun)" stop-opacity=".55"/><stop offset="1" style="stop-color:var(--sun)" stop-opacity="0"/></radialGradient>
      <linearGradient id="rmHaze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--sky1)" stop-opacity="0"/><stop offset="1" style="stop-color:var(--haze)" stop-opacity=".75"/></linearGradient>
      <clipPath id="rmWin"><rect x="80" y="100" width="840" height="230" rx="30"/></clipPath>
    </defs>
    <rect width="1000" height="640" fill="url(#rmWall)"/>
    <g stroke="#1a2e48" stroke-width="2">${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => `<line x1="${i * 125}" y1="0" x2="${i * 125}" y2="372"/>`).join('')}</g>
    <rect x="0" y="0" width="1000" height="26" fill="#06101c"/><rect x="120" y="10" width="760" height="5" rx="2.5" fill="#35c6e8" opacity=".35"/>
    <g clip-path="url(#rmWin)">
      <rect x="80" y="100" width="840" height="230" fill="url(#rmSky)"/>
      <g class="rm-stars" fill="#fff"><circle class="rm-tw0" cx="120" cy="128" r="1.4"/><circle class="rm-tw1" cx="190" cy="160" r="1"/><circle class="rm-tw2" cx="260" cy="118" r="1.2"/><circle class="rm-tw0" cx="340" cy="172" r="1"/><circle class="rm-tw1" cx="420" cy="126" r="1.4"/><circle class="rm-tw2" cx="500" cy="150" r="1"/><circle class="rm-tw0" cx="560" cy="114" r="1.2"/><circle class="rm-tw1" cx="620" cy="168" r="1"/><circle class="rm-tw2" cx="680" cy="128" r="1.4"/><circle class="rm-tw0" cx="770" cy="150" r="1"/><circle class="rm-tw1" cx="840" cy="120" r="1.2"/><circle class="rm-tw2" cx="890" cy="176" r="1"/><circle class="rm-tw0" cx="150" cy="210" r="1"/><circle class="rm-tw1" cx="310" cy="220" r="0.9"/><circle class="rm-tw2" cx="470" cy="206" r="1"/><circle class="rm-tw0" cx="640" cy="214" r="0.9"/><circle class="rm-tw1" cx="820" cy="222" r="1"/></g>
      <circle cx="730" cy="228" r="150" fill="url(#rmGlow)"/><circle cx="730" cy="228" r="26" style="fill:var(--sun)"/><circle cx="730" cy="228" r="34" fill="none" style="stroke:var(--sun)" stroke-opacity=".35"/>
      <circle class="rm-moon" cx="250" cy="160" r="10" fill="#d8cdbd" opacity=".9"/><circle class="rm-moon d" cx="520" cy="130" r="5" fill="#cfc4b4" opacity=".8"/>
      <g class="rm-cloud" fill="#fff"><ellipse cx="300" cy="196" rx="110" ry="6" opacity=".12"/><ellipse cx="640" cy="170" rx="140" ry="5" opacity=".1"/><ellipse cx="460" cy="230" rx="90" ry="4" opacity=".1"/></g>
      <rect x="80" y="238" width="840" height="92" fill="url(#rmHaze)"/>
      <path d="M80 282 L140 262 L210 276 L300 246 L390 272 L470 252 L560 276 L660 250 L760 274 L840 256 L920 276 V330 H80Z" style="fill:var(--ridge)" opacity=".45"/>
      <path d="M80 300 L170 276 L215 276 L250 294 L340 284 L380 262 L440 262 L470 290 L580 288 L620 270 L690 270 L720 296 L800 284 L850 262 L910 262 L920 300 V330 H80Z" style="fill:var(--ridge)"/>
      <g class="rm-base"><path d="M548 306 A34 26 0 0 1 616 306Z" fill="#c9d3dc"/><path d="M548 306 A34 26 0 0 1 616 306Z" fill="#35c6e8" opacity=".12"/><rect x="520" y="300" width="130" height="8" rx="3" fill="#8e9aa6"/>
        <path d="M656 296 l16 -8 v14 l-16 4z M676 294 l16 -8 v14 l-16 4z M696 292 l16 -8 v14 l-16 4z" fill="#27406a"/><rect x="505" y="272" width="3" height="34" fill="#aab4be"/><circle class="rm-beacon" cx="506.5" cy="271" r="3.4" fill="#ff5a4a"/>
        <rect x="580" y="292" width="8" height="8" fill="#ffd47a" opacity=".85"/></g>
      <g class="rm-dev" opacity=".3" style="fill:var(--dune)"><path d="M180 306 q14 -30 6 -58 q10 -12 -2 -22 q16 6 12 24 q8 28 -6 56z"/></g>
      <path d="M80 316 Q230 290 380 312 T700 308 T920 314 V330 H80Z" style="fill:var(--dune)"/>
      <g class="rm-rover"><rect x="0" y="-9" width="22" height="7" rx="2" fill="#e8edf2"/><rect x="12" y="-16" width="3" height="8" fill="#aab4be"/><rect x="9" y="-19" width="9" height="4" rx="1" fill="#35c6e8"/><rect x="2" y="-12" width="9" height="3" fill="#27406a"/>
        <circle cx="4" cy="-1" r="3.2" fill="#2a2e36"/><circle cx="11" cy="-1" r="3.2" fill="#2a2e36"/><circle cx="18" cy="-1" r="3.2" fill="#2a2e36"/></g>
      <path d="M80 326 Q200 312 320 324 T560 322 T920 326 V332 H80Z" style="fill:var(--dune2)"/>
      <g style="fill:var(--dune2)"><ellipse cx="150" cy="326" rx="12" ry="5"/><ellipse cx="172" cy="327" rx="6" ry="3"/><ellipse cx="860" cy="326" rx="14" ry="5"/><ellipse cx="822" cy="328" rx="7" ry="3"/></g>
      <g class="rm-dust" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity="0"><line x1="100" y1="170" x2="260" y2="176"/><line x1="380" y1="210" x2="600" y2="204"/><line x1="640" y1="150" x2="860" y2="158"/><line x1="200" y1="260" x2="420" y2="256"/><line x1="500" y1="280" x2="760" y2="286"/></g>
    </g>
    <rect x="80" y="100" width="840" height="230" rx="30" fill="none" stroke="#294466" stroke-width="10"/>
    <rect x="80" y="100" width="840" height="230" rx="30" fill="none" stroke="#35c6e8" stroke-opacity=".35" stroke-width="2"/>
    <rect x="356" y="100" width="9" height="230" fill="#22395a"/><rect x="636" y="100" width="9" height="230" fill="#22395a"/>
    <polygon points="110,104 230,104 170,326 90,326" fill="#fff" opacity=".045"/>
    <rect x="0" y="352" width="1000" height="288" fill="url(#rmFloor)"/>
    <rect x="0" y="348" width="1000" height="8" fill="#1d3354"/><rect x="0" y="356" width="1000" height="2" fill="#35c6e8" opacity=".6"/>
    <g stroke="#35c6e8" stroke-opacity=".13" stroke-width="1.5">${lines.join('')}</g>
    <g class="rm-console"><rect x="16" y="290" width="150" height="60" rx="10" fill="#0d1a2c" stroke="#294466" stroke-width="3"/><rect x="28" y="300" width="70" height="26" rx="5" fill="#0a2a3a"/><path d="M32 318 L48 310 L62 316 L78 304 L92 312" stroke="#7fe3ff" fill="none" stroke-width="2"/>
      <circle class="rm-led a" cx="116" cy="306" r="4" fill="#4cff9a"/><circle class="rm-led b" cx="132" cy="306" r="4" fill="#ffc53d"/><circle class="rm-led c" cx="148" cy="306" r="4" fill="#ff5a4a"/></g>
    <g class="rm-console"><rect x="834" y="290" width="150" height="60" rx="10" fill="#0d1a2c" stroke="#294466" stroke-width="3"/><rect x="902" y="300" width="70" height="26" rx="5" fill="#0a2a3a"/><g fill="#7fe3ff"><rect class="rm-bar" x="910" y="316" width="6" height="8"/><rect class="rm-bar b" x="922" y="312" width="6" height="12"/><rect class="rm-bar c" x="934" y="308" width="6" height="16"/><rect class="rm-bar" x="946" y="314" width="6" height="10"/></g>
      <circle class="rm-led b" cx="852" cy="306" r="4" fill="#4cff9a"/><circle class="rm-led a" cx="868" cy="306" r="4" fill="#35c6e8"/><circle class="rm-led c" cx="884" cy="306" r="4" fill="#ffc53d"/></g>
  </svg>`;
  return d;
};

// He types what he says, once. A redraw of the same words does not make him start over.
let spoken = '';
function typed(words) {
  const n = text('strong', '', spoken === words ? words : '');
  if (spoken === words) return n;
  spoken = words;
  let i = 0;
  const tick = () => { if (!n.isConnected && i) return; n.textContent = words.slice(0, ++i); if (i < words.length) setTimeout(tick, 22); };
  setTimeout(tick, 350);
  return n;
}

// One task as a card. The board and the ticket's "what next" use the same one.
export const habCard = (o, rec) => el('a', { className: `hab-card k-${o.kind}${rec ? ' rec' : ''}`, href: o.href },
  rec && text('em', 'rec-tag', 'HAB says this one'),
  el('span', { className: 'hc-top' }, o.who ? el('img', { className: 'hc-face', src: `img/crew-${o.who}.jpg`, alt: '', width: 48, height: 48 }) : text('span', 'hc-icon', o.icon ?? '◆'), text('span', 'hc-tag', o.tag), o.token && text('span', 'hc-token', '◈ token')),
  text('strong', '', o.label), text('small', '', o.line), text('span', 'hc-go', 'Go →'));

let open = false;                 // the task list stays as you left it across redraws

export function habHub(state) {
  watch();
  const next = objective(state);
  const all = openToYou(state);
  const alarm = next.kicker === 'On fire';
  const isRec = o => o.href === next.href || (o.kind === 'msg' && next.href === '#/');
  const panel = el('div', { className: 'hab-board', id: 'hab-list', hidden: !open },
    el('div', { className: 'board-head' }, text('b', '', 'HAB · Mission board'), text('span', '', `${all.length} open · tap one to go`)),
    el('ul', {}, all.map((o, i) => el('li', { style: `--i:${i}` }, habCard(o, isRec(o))))));
  const toggle = el('button', { type: 'button', className: 'hab-all', 'aria-expanded': String(open), 'aria-controls': 'hab-list', textContent: open ? 'Hide tasks' : `All tasks (${all.length})` });
  toggle.addEventListener('click', () => {
    open = !open;
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? 'Hide tasks' : `All tasks (${all.length})`;
  });
  return el('div', { className: `hab-hub${alarm ? ' alarm' : ''}`, 'aria-label': 'HAB' },
    panel,
    bot(),
    el('div', { className: 'hab-talk' },
      el('div', { className: 'hab-bubble' },
        text('small', '', `HAB · ${next.kicker}`),
        typed(next.title),
        el('div', { className: 'hab-actions' },
          el('a', { className: 'hab-go', href: next.href, textContent: 'Go →' }),
          all.length > 1 && toggle))));
}
