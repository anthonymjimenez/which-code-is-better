// The station map: what each work area needs from you, on top of the picture in station.js.
import { el, text } from '../ui.js';
import { PEOPLE } from '../story-data.js';
import { ticketHref, chip } from './shared.js';
import { BUILDINGS, svg, scene } from './station.js';
import { AREAS, areasIn } from '../explore-data.js';
import { visitorsNow, activeMissions } from '../secrets.js';
import { lockedBy } from '../controls.js';
import { actorsNow, moodNow, faceOf, NAMES } from '../living.js';
import { slotOf } from '../activity.js';

export const ROOMS = BUILDINGS;
export const NEWEST = 2;

const STATE = {
  alarm: ['!', 'broken now'], urgent: ['!', 'urgent ticket'], errand: ['?', 'someone wants something here'], open: ['•', 'ticket waiting'],
  ask: ['…', 'someone is asking about it'], smoke: ['~', 'something is starting to smoke'], ok: ['✓', 'sorted this shift'], idle: ['', 'all quiet'],
};

// What each room needs right now, most serious first.
export function roomStates(state) {
  const rooms = Object.fromEntries(areasIn(state.act.id).map(([k]) => [k, { state: 'idle', items: [] }]));
  const rank = Object.keys(STATE).reverse();
  const put = (t, kind, incident = false) => {
    const room = rooms[t.system];
    room.items.push({ ticket: t, kind, incident });
    if (rank.indexOf(kind) > rank.indexOf(room.state)) room.state = kind;
  };
  for (const t of state.due) put(t, 'alarm', true);
  for (const t of state.tickets) put(t, t === state.urgent ? 'urgent' : 'open');
  for (const t of state.asks) put(t, 'ask');
  // Only the newest requests are flagged, so old ones never bury the map. The rest are still listed.
  for (const e of [...state.errands.filter(x => x.tour), ...state.errands.slice(-NEWEST), ...activeMissions(state)]) { const room = rooms[e.area]; if (rank.indexOf('errand') > rank.indexOf(room.state)) room.state = 'errand'; }
  for (const i of state.incidents) if (!state.due.includes(i.ticket)) put(i.ticket, 'smoke', true);
  for (const l of state.log) if (l.shift === state.shift && state.answered.has(l.ticket.id) && !rooms[l.ticket.system].items.some(x => x.ticket === l.ticket)) put(l.ticket, 'ok');
  return rooms;
}

let selected = null;
export const closeMap = () => { selected = null; };
export function stationMap(state, { enter } = {}) {
  const rooms = roomStates(state);
  const out = visitorsNow(state);
  // Labels and pins sit in layers above the picture, so a nearer building never covers them.
  const labels = svg('g', { class: 'labels' }), pins = svg('g', { class: 'pins' });
  let canvas;
  const hover = (key, on) => {
    canvas.classList.toggle('hovering', on);
    canvas.querySelectorAll(`[data-room="${key}"]`).forEach(n => n.classList.toggle('hot', on));
  };
  const events = key => ({ pointerenter: () => hover(key, true), pointerleave: () => hover(key, false), focus: () => hover(key, true), blur: () => hover(key, false),
    click: () => choose(key),
    keydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(key); } } });
  const listen = (node, key) => { for (const [type, fn] of Object.entries(events(key))) node.addEventListener(type, fn); return node; };

  const parts = scene((key, b, art) => {
    const { state: s, items } = rooms[key];
    const live = items.filter(i => i.kind !== 'ok').length;
    const words = `${b.name} · ${STATE[s][1]}`;
    const width = words.length * 8.2 + 26;
    const x = Math.min(Math.max(b.x, width / 2 + 6), 994 - width / 2);
    labels.append(svg('g', { class: 'label', 'data-room': key, transform: `translate(${x} ${b.y - b.top - (STATE[s][0] ? 62 : 26)})`, 'aria-hidden': 'true' },
      svg('rect', { x: -width / 2, y: -17, width, height: 32, rx: 16 }), Object.assign(svg('text', { y: 4 }), { textContent: words })));
    if (STATE[s][0]) pins.append(listen(svg('g', { class: `pin ${s}`, 'data-room': key, transform: `translate(${b.x} ${b.y - b.top - 14})`, 'aria-hidden': 'true' },
      svg('g', {}, svg('g', { class: 'bob' },
        svg('circle', { class: 'ring', r: 17, cy: -8 }), svg('path', { d: 'M0 16C-6 6-18 2-18-8a18 18 0 0 1 36 0C18 2 6 6 0 16z' }),
        Object.assign(svg('text', { y: -2 }), { textContent: live > 1 ? String(live) : STATE[s][0] })))), key));
    return listen(svg('g', { class: `bld ${s}${key === selected ? ' picked' : ''}`, 'data-room': key, role: 'button', tabindex: 0, 'aria-pressed': String(key === selected), 'aria-label': `${b.name}: ${STATE[s][1]}` },
      art), key);
  }, state.act.id);
  // The living layer: the light, the dust, lamps in occupied buildings, and everyone who is out and about.
  const mood = moodNow(state);
  const gustDef = svg('defs', {}, svg('pattern', { id: 'gust', width: 300, height: 620, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(8)' }, svg('rect', { x: 20, width: 70, height: 620, fill: '#e0985a', opacity: .5 }), svg('rect', { x: 170, width: 30, height: 620, fill: '#e0985a', opacity: .3 })));
  const tint = svg('g', { class: `weather ${mood}`, 'aria-hidden': 'true' }, svg('rect', { class: 'tint', width: 1000, height: 620 }), mood === 'storm' && svg('rect', { class: 'gust', width: 1000, height: 620 }));
  const lamps = svg('g', { class: 'lamps', 'aria-hidden': 'true' }, ...Object.entries(ROOMS).filter(([k]) => rooms[k]).map(([k, b]) => svg('circle', { class: 'lamp', 'data-room': k, cx: b.x, cy: b.y - b.top * .5, r: 20 })));
  const figures = svg('g', { class: 'actors' });
  const sprites = new Map();
  let focused = null;
  const spot = (a, all) => {
    const b = ROOMS[a.area], mates = all.filter(x => x.area === a.area), i = mates.indexOf(a);
    return [b.x + (i - (mates.length - 1) / 2) * 34, b.y + 10];
  };
  const refresh = () => {
    const all = actorsNow(state, slotOf());
    for (const [key, s] of sprites) if (!all.some(a => a.key === key)) { s.node.remove(); sprites.delete(key); }
    for (const a of all) {
      const [x, y] = spot(a, all);
      let s = sprites.get(a.key);
      if (!s) {
        const node = svg('g', { class: `actor k-${a.kind}`, role: 'button', tabindex: 0, 'aria-label': a.kind === 'rover' ? 'The rover' : `${NAMES[a.who]}${a.bubble ? ', wants something' : ''}` },
          svg('g', { class: 'bob' }, svg('ellipse', { class: 'foot', cy: 23, rx: 17, ry: 5 }),
            a.kind === 'rover' ? svg('g', { class: 'rover-art' }, svg('rect', { x: -17, y: -7, width: 34, height: 15, rx: 5 }), svg('rect', { class: 'cab', x: -3, y: -15, width: 18, height: 10, rx: 3 }), svg('circle', { cx: -10, cy: 10, r: 5 }), svg('circle', { cx: 10, cy: 10, r: 5 }))
              : [svg('clipPath', { id: `ac-${a.key.replace('.', '-')}` }, svg('circle', { r: 20 })), svg('circle', { class: 'ring', r: 23 }),
                svg('image', { href: faceOf(a.who), x: -20, y: -20, width: 40, height: 40, 'clip-path': `url(#ac-${a.key.replace('.', '-')})` })],
            a.bubble && svg('g', { class: 'bubble', transform: 'translate(17 -28)' }, svg('circle', { r: 10 }), Object.assign(svg('text', { y: 5 }), { textContent: a.bubble }))));
        node.style.transform = `translate(${x}px, ${y}px)`;
        for (const type of ['click', 'keydown']) node.addEventListener(type, e => { if (type === 'click' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); talk(sprites.get(a.key).actor, x0(a)); } });
        figures.append(node);
        s = { node, actor: a };
        sprites.set(a.key, s);
      } else { s.actor = a; s.node.style.transform = `translate(${x}px, ${y}px)`; }
    }
    for (const lamp of lamps.children) lamp.classList.toggle('on', all.some(a => a.area === lamp.dataset.room && a.kind !== 'rover'));
  };
  const x0 = a => ROOMS[a.area];
  canvas = svg('svg', { viewBox: '0 0 1000 620', class: 'station-art', role: 'group', 'aria-label': 'Station map. Choose a building to see what it needs.' }, gustDef, ...parts, tint, lamps, pins, figures, labels);

  const line = ({ ticket: t, kind, incident }) => {
    const [href, label] = kind === 'ask' ? ['#/', `${PEOPLE[t.from][0]} is asking in Messages →`]
      : kind === 'smoke' ? [null, 'Shipped. It will need you shortly.']
        : kind === 'ok' ? [ticketHref(t, incident), 'Sorted. See the ticket →']
          : [ticketHref(t, incident), incident ? 'Broken now. Fix it →' : 'Open ticket →'];
    return el('div', { className: 'room-item' }, el('img', { src: `img/scenes/${t.id}-${incident ? 'bad' : kind === 'ok' ? 'good' : 'wait'}.jpg`, alt: '', width: 80, height: 45 }),
      el('div', {}, el('strong', { textContent: t.title }), href ? el('a', { href, textContent: label }) : text('span', 'muted', label)));
  };

  // The card opens on the map, beside the building you chose, so the answer is where you are looking.
  const holder = el('div', { className: 'station-map' }, canvas);
  let card = null;
  const close = () => {
    card?.remove(); card = null; selected = null;
    canvas.querySelectorAll('.bld').forEach(n => { n.classList.remove('picked'); n.setAttribute('aria-pressed', 'false'); });
  };
  // Beside the building, on whichever side has room, and always wholly inside the map.
  const place = (node, b) => {
    const W = holder.clientWidth, H = holder.clientHeight, w = node.offsetWidth, h = node.offsetHeight;
    const clamp = (v, max) => Math.round(Math.max(8, Math.min(v, max - 8)));
    const middle = b.x * W / 1000, half = b.w * W / 2000;
    const tall = b.top * H / 620, centre = b.y * H / 620 - tall / 2;
    const side = [middle + half + 10, middle - half - 10 - w].find(x => x >= 8 && x + w <= W - 8);
    // With no room on either side (a narrow window), it goes above or below instead.
    const above = centre - tall / 2 - h - 8, below = centre + tall / 2 + 8;
    const stacked = above >= 8 ? above : below + h <= H - 8 ? below : undefined;
    // Failing all of those, it takes the far corner.
    const x = side ?? (stacked !== undefined ? middle - w / 2 : middle < W / 2 ? W : 0);
    const y = side !== undefined || stacked === undefined ? centre - h / 2 : stacked;
    node.style.left = `${clamp(x, W - w)}px`;
    node.style.top = `${clamp(y, H - h)}px`;
  };
  const show = key => {
    const { state: s, items } = rooms[key], b = ROOMS[key];
    card?.remove();
    card = el('div', { className: 'room-panel', role: 'dialog', 'aria-label': b.name },
      el('div', { className: 'row between' },
        el('div', { className: 'row tight' }, el('strong', { textContent: b.name }), chip(STATE[s][1], s === 'alarm' || s === 'smoke' ? 'bad' : s === 'ok' ? 'good' : '')),
        el('button', { type: 'button', className: 'room-close', textContent: '×', 'aria-label': 'Close', onclick: close })),
      out.filter(v => v.area === key).map(v => el('div', { className: 'room-item' }, el('img', { src: `img/crew-${v.who}.jpg`, alt: '', width: 80, height: 45, style: 'object-fit:cover' }),
        el('div', {}, el('strong', { textContent: `${PEOPLE[v.who][0]} is out here` }), el('a', { href: `#/station/${AREAS[key].slug}`, textContent: 'Say hello →' })))),
      lockedBy(state.found, key) && el('div', { className: 'room-item' }, el('div', {}, el('strong', { textContent: 'Door locked' }), el('a', { href: '#/controls', textContent: 'Fix it in Station controls →' }))),
      items.length ? items.map(line) : !out.some(v => v.area === key) && text('span', 'muted', 'Nothing needs you here.'),
      el('a', { className: 'go-in', href: `#/station/${AREAS[key].slug}`, textContent: 'Go inside →' }));
    holder.append(card);
    requestAnimationFrame(() => place(card, b));
  };

  // Someone on the map: what they are doing, or what they want. The errands live in the station list; here you meet the people.
  function talk(a, b) {
    card?.remove();
    selected = null;
    canvas.querySelectorAll('.bld').forEach(n => { n.classList.remove('picked'); n.setAttribute('aria-pressed', 'false'); });
    const name = a.kind === 'rover' ? 'The rover' : NAMES[a.who];
    const e = a.errand;
    const body = a.kind === 'errand' ? [text('p', '', e.ask), e.tour && el('ul', { className: 'tips' }, ['A pin on a building means someone needs something there.', 'Choose a building, then “Go inside”.', 'Click things in a room. 📡 Scan room lights up what you missed.'].map(x => el('li', { textContent: x }))), text('span', 'pays', e.secret ? '✦ A secret favour · pays a Perfect Testing token' : '◈ Pays a Perfect Testing token')]
      : a.kind === 'visitor' ? [text('p', '', `${name} is out here, away from the feed. They look like they want a word.`)]
        : [text('p', '', a.doing)];
    card = el('div', { className: 'room-panel actor-card', role: 'dialog', 'aria-label': name },
      el('div', { className: 'row between' }, el('div', { className: 'row tight' }, a.kind !== 'rover' && el('img', { className: 'face small', src: faceOf(a.who), alt: '', width: 36, height: 36 }), el('strong', { textContent: name }), chip(ROOMS[a.area].name, a.bubble ? 'good' : '')),
        el('button', { type: 'button', className: 'room-close', textContent: '×', 'aria-label': 'Close', onclick: close })),
      body, el('a', { className: 'go-in', href: `#/station/${AREAS[a.area].slug}`, textContent: a.bubble ? 'Go and see →' : 'Go inside →' }));
    holder.append(card);
    requestAnimationFrame(() => place(card, b));
  }

  // Picking a building changes only the outline and the card: nothing else is rebuilt, so nothing jumps.
  function choose(key) {
    // On the station page a quiet building is just a door.
    if (enter && !rooms[key].items.some(i => i.kind !== 'ok')) return enter(key);
    selected = key;
    canvas.querySelectorAll('.bld').forEach(n => {
      n.classList.toggle('picked', n.dataset.room === key);
      n.setAttribute('aria-pressed', String(n.dataset.room === key));
    });
    show(key);
  }
  holder.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  canvas.addEventListener('click', e => { if (!e.target.closest('[data-room]')) close(); });
  // A redraw keeps the card you had open.
  if (selected && rooms[selected]) show(selected);

  refresh();
  const timer = setInterval(() => { if (!canvas.isConnected) clearInterval(timer); else refresh(); }, 4000);

  return el('section', { className: 'station', 'aria-label': 'Station map' }, holder);
}
