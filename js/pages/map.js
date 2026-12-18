// The station map: what each work area needs from you, on top of the picture in station.js.
import { el, text } from '../ui.js';
import { PEOPLE } from '../story-data.js';
import { ticketHref, chip } from './shared.js';
import { BUILDINGS, svg, scene } from './station.js';
import { AREAS } from '../explore-data.js';

export const ROOMS = BUILDINGS;

const STATE = {
  alarm: ['!', 'broken now'], urgent: ['!', 'urgent ticket'], errand: ['?', 'someone wants something here'], open: ['•', 'ticket waiting'],
  ask: ['…', 'someone is asking about it'], smoke: ['~', 'something is starting to smoke'], ok: ['✓', 'sorted this shift'], idle: ['', 'all quiet'],
};

// What each room needs right now, most serious first.
export function roomStates(state) {
  const rooms = Object.fromEntries(Object.keys(ROOMS).map(k => [k, { state: 'idle', items: [] }]));
  const rank = Object.keys(STATE).reverse();
  const put = (t, kind, incident = false) => {
    const room = rooms[t.system];
    room.items.push({ ticket: t, kind, incident });
    if (rank.indexOf(kind) > rank.indexOf(room.state)) room.state = kind;
  };
  for (const t of state.due) put(t, 'alarm', true);
  for (const t of state.tickets) put(t, t === state.urgent ? 'urgent' : 'open');
  for (const t of state.asks) put(t, 'ask');
  for (const e of state.errands) { const room = rooms[e.area]; if (rank.indexOf('errand') > rank.indexOf(room.state)) room.state = 'errand'; }
  for (const i of state.incidents) if (!state.due.includes(i.ticket)) put(i.ticket, 'smoke', true);
  for (const l of state.log) if (l.shift === state.shift && state.answered.has(l.ticket.id) && !rooms[l.ticket.system].items.some(x => x.ticket === l.ticket)) put(l.ticket, 'ok');
  return rooms;
}

let selected = null;
export function stationMap(state, { enter } = {}) {
  const rooms = roomStates(state);
  const order = ['alarm', 'urgent', 'errand', 'open', 'ask'];
  const busiest = order.map(s => Object.keys(rooms).find(k => rooms[k].state === s)).find(Boolean);
  const current = selected && rooms[selected] ? selected : busiest ?? 'Kitchen';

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
    return listen(svg('g', { class: `bld ${s}${key === current ? ' picked' : ''}`, 'data-room': key, role: 'button', tabindex: 0, 'aria-pressed': String(key === current), 'aria-label': `${b.name}: ${STATE[s][1]}` },
      art), key);
  });
  canvas = svg('svg', { viewBox: '0 0 1000 620', class: 'station-art', role: 'group', 'aria-label': 'Station map. Choose a building to see what it needs.' }, ...parts, pins, labels);

  const line = ({ ticket: t, kind, incident }) => {
    const [href, label] = kind === 'ask' ? ['#/', `${PEOPLE[t.from][0]} is asking in Messages →`]
      : kind === 'smoke' ? [null, 'Shipped. It will need you shortly.']
        : kind === 'ok' ? [ticketHref(t, incident), 'Sorted. See the ticket →']
          : [ticketHref(t, incident), incident ? 'Broken now. Fix it →' : 'Open ticket →'];
    return el('div', { className: 'room-item' }, el('img', { src: `img/scenes/${t.id}-${incident ? 'bad' : kind === 'ok' ? 'good' : 'wait'}.jpg`, alt: '', width: 80, height: 45 }),
      el('div', {}, el('strong', { textContent: t.title }), href ? el('a', { href, textContent: label }) : text('span', 'muted', label)));
  };

  const details = key => {
    const { state: s, items } = rooms[key];
    return el('div', { className: 'room-panel', role: 'status' },
      el('div', { className: 'row tight' }, el('strong', { textContent: ROOMS[key].name }), chip(STATE[s][1], s === 'alarm' || s === 'smoke' ? 'bad' : s === 'ok' ? 'good' : '')),
      items.length ? items.map(line) : text('span', 'muted', 'Nothing needs you here.'),
      el('a', { className: 'go-in', href: `#/station/${AREAS[key].slug}`, textContent: 'Go inside →' }));
  };
  let panel = details(current);

  // Picking a building changes only the outline and the card: nothing else is rebuilt, so nothing jumps.
  function choose(key) {
    selected = key;
    if (enter) return enter(key);
    canvas.querySelectorAll('.bld').forEach(n => {
      n.classList.toggle('picked', n.dataset.room === key);
      n.setAttribute('aria-pressed', String(n.dataset.room === key));
    });
    const next = details(key);
    next.classList.add('swapped');
    panel.replaceWith(next);
    panel = next;
  }

  return el('section', { className: 'station', 'aria-label': 'Station map' }, canvas, panel);
}
