// Line icons, one per kind of place and control, drawn on a 24 x 24 grid. No emoji: everything on the map is drawn the same way.
const P = {
  lander: 'M12 3l3 5H9l3-5z M7 21l3-10h4l3 10 M9 14h6 M5 21h14',
  ship: 'M12 2c3 3 4.5 7 4.5 11L12 17l-4.5-4C7.500 9 9 5 12 2z M7.500 13L4 18l4-1 M16.500 13l3.500 5-4-1 M12 8.500h.01',
  cave: 'M3 20c0-8 4-14 9-14s9 6 9 14 M8 20c0-4 2-7 4-7s4 3 4 7 M4 20h16',
  dish: 'M5 9c0 6 4 10 10 10L5 9z M13 11l5-5 M17 4l3 3 M9 21h8',
  shelter: 'M3 20L12 5l9 15H3z M10 20v-5h4v5',
  rock: 'M4 19l3-9 4-4 5 2 4 7-2 4H4z M9 15l3-3 3 2',
  turbine: 'M12 11v11 M9.500 22h5 M12 11V3 M12 11l6.500 4 M12 11l-6.500 4',
  lake: 'M3 9c3-3 6 3 9 0s6 3 9 0 M3 14c3-3 6 3 9 0s6 3 9 0 M3 19c3-3 6 3 9 0s6 3 9 0',
  arch: 'M4 21V11a8 8 0 0 1 16 0v10 M9 21v-9a3 3 0 0 1 6 0v9',
  lighthouse: 'M9 21l1-12h4l1 12 M8.500 9h7 M10 9V6l2-2 2 2v3 M3 6l4 1 M21 6l-4 1 M7 21h10',
  dig: 'M3 20h18 M6 20v-4h12v4 M8 12l4-6 4 6 M10 16l1-2 M14 16l-1-2',
  rover: 'M3 14h18v4H3z M7 18a1.800 1.800 0 1 0 .01 0 M17 18a1.800 1.800 0 1 0 .01 0 M6 14l2-5h7l3 5 M12 9V5 M10 5h4',
  slab: 'M8 3h8v18H8z M12 8h.01',
  leaf: 'M5 19c0-9 5-14 14-14 0 9-5 14-13 14 M5 19l8-8',
  scope: 'M3 15l12-6 2 4L5 19z M15 9l4-2 1.500 3.500-4 2 M9 22l3-6',
  home: 'M3 11l9-7 9 7 M6 10v10h12V10 M10 20v-5h4v5',
  pin: 'M12 22s7-6 7-12a7 7 0 1 0-14 0c0 6 7 12 7 12z',
  bolt: 'M13 2L5 14h6l-1 8 8-12h-6l1-8z',
  wind: 'M3 8h11a3 3 0 1 0-3-3 M3 12h16a3 3 0 1 1-3 3 M3 16h8',
  drop: 'M12 3s6 7 6 12a6 6 0 1 1-12 0c0-5 6-12 6-12z',
  battery: 'M3 8h15v8H3z M18 11h3v2h-3',
  compass: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M15.500 8.500l-2 5-5 2 2-5z',
  list: 'M9 6h11 M9 12h11 M9 18h11 M4.500 6h.01 M4.500 12h.01 M4.500 18h.01',
  close: 'M6 6l12 12 M18 6L6 18',
  plus: 'M12 5v14 M5 12h14', minus: 'M5 12h14',
  signal: 'M12 20v-6 M8 11a6 6 0 0 1 8 0 M5 8a10 10 0 0 1 14 0',
  flag: 'M5 21V4 M5 4h12l-2 4 2 4H5',
  car: 'M3 14h18v4H3z M7 18a1.800 1.800 0 1 0 .01 0 M17 18a1.800 1.800 0 1 0 .01 0 M6 14l2-5h7l3 5',
  door: 'M6 21V4h12v17 M4 21h16 M14 12h.01',
  arrow: 'M4 12h15 M13 6l6 6-6 6',
  help: 'M9 9a3 3 0 1 1 4 2.800c-1 .5-1 1.200-1 2.200 M12 18h.01',
};
const NS = 'http://www.w3.org/2000/svg';
export const hasIcon = n => Object.hasOwn(P, n);
// For the SVG map: a group at (0,0), centred, `size` units across.
export function iconG(name, size = 24, extra = {}) {
  const g = document.createElementNS(NS, 'g'); g.setAttribute('transform', `translate(${-size / 2} ${-size / 2}) scale(${size / 24})`);
  g.setAttribute('fill', 'none'); g.setAttribute('stroke', 'currentColor'); g.setAttribute('stroke-width', extra.w || 1.8); g.setAttribute('stroke-linecap', 'round'); g.setAttribute('stroke-linejoin', 'round');
  for (const d of (P[name] || P.pin).split(' M').map((x, i) => (i ? 'M' + x : x))) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); g.append(p); }
  return g;
}
// For HTML: an inline <svg>.
export function icon(name, size = 18) {
  const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', size); s.setAttribute('height', size); s.setAttribute('class', 'ico'); s.setAttribute('aria-hidden', 'true');
  s.append(iconG(name, 24)); s.firstChild.setAttribute('transform', ''); return s;
}
