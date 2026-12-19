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
  rover: 'M3 15h18v3H3z M6 18.500a1.700 1.700 0 1 0 .01 0 M12 18.500a1.700 1.700 0 1 0 .01 0 M18 18.500a1.700 1.700 0 1 0 .01 0 M5 15l2-5h8l3 5 M10 10V6 M8 6h4 M15 10l2-3',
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
  car: 'M3 15h18v3H3z M6 18.500a1.700 1.700 0 1 0 .01 0 M12 18.500a1.700 1.700 0 1 0 .01 0 M18 18.500a1.700 1.700 0 1 0 .01 0 M5 15l2-5h8l3 5 M10 10V6 M8 6h4',
  door: 'M6 21V4h12v17 M4 21h16 M14 12h.01',
  arrow: 'M4 12h15 M13 6l6 6-6 6',
  lamp: 'M9 21h6 M10 18h4 M8.500 14a5 5 0 1 1 7 0c-.8.8-1.500 1.500-1.500 4h-4c0-2.500-.7-3.200-1.500-4z',
  box: 'M3 8l9-5 9 5v8l-9 5-9-5V8z M3 8l9 5 9-5 M12 13v8',
  printer: 'M7 9V3h10v6 M5 9h14a2 2 0 0 1 2 2v6h-4 M7 17H3v-6a2 2 0 0 1 2-2 M7 14h10v7H7z',
  book: 'M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2V4z M5 18a2 2 0 0 1 2-2h12 M9 8h6',
  tornado: 'M4 5h16 M6 9h12 M8 13h8 M10 17h4 M12 21h.01',
  lock: 'M6 11h12v10H6z M8 11V8a4 4 0 0 1 8 0v3 M12 15v2',
  clip: 'M16 7l-7.500 7.500a2.500 2.500 0 0 0 3.500 3.500L19 11a4.500 4.500 0 0 0-6.500-6.500L5.500 11.500',
  flask: 'M9 3h6 M10 3v6L4.500 19a1.500 1.500 0 0 0 1.300 2h12.400a1.500 1.500 0 0 0 1.300-2L14 9V3 M7.500 15h9',
  layers: 'M12 3l9 5-9 5-9-5 9-5z M3 13l9 5 9-5 M3 17.500l9 5 9-5',
  burst: 'M12 2l2.200 5.300L20 6l-2.700 5L22 14l-5.500.5L15 20l-3-4-3 4-1.500-5.500L2 14l4.700-3L4 6l5.800 1.300L12 2z',
  spark: 'M12 3l1.800 5.200L19 10l-5.200 1.800L12 17l-1.800-5.200L5 10l5.200-1.800L12 3z M19 16l.8 2.200L22 19l-2.200.8L19 22l-.8-2.200L16 19l2.200-.8L19 16z',
  trophy: 'M8 4h8v6a4 4 0 0 1-8 0V4z M8 6H4v2a3 3 0 0 0 4 3 M16 6h4v2a3 3 0 0 1-4 3 M12 14v4 M8 21h8 M9 18h6',
  rocket: 'M12 2c3 3 4.500 7 4.500 11l-4.500 4-4.500-4C7.500 9 9 5 12 2z M7.500 13L4 17l4-1 M16.500 13l3.500 4-4-1 M12 9h.01 M10 20c0 1.500 1 2 2 2s2-.5 2-2',
  thumb: 'M7 11v9H4v-9h3z M7 11l4-8a2 2 0 0 1 2 2v4h6a2 2 0 0 1 2 2.200l-1.500 7A2 2 0 0 1 17.500 20H7',
  send: 'M4 12l16-8-6 16-3-7-7-1z M11 13l4-4',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M12 9a3 3 0 1 0 .01 0',
  check: 'M5 12.500l4.500 4.500L19 7',
  moon: 'M20 14.500A8 8 0 1 1 9.500 4a6.500 6.500 0 0 0 10.500 10.500z',
  star: 'M12 3l2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8L12 3z',
  tower: 'M12 3v18 M8 21h8 M7 9a7 7 0 0 1 10 0 M4 6a11 11 0 0 1 16 0',
  scan: 'M4 8V5a1 1 0 0 1 1-1h3 M16 4h3a1 1 0 0 1 1 1v3 M20 16v3a1 1 0 0 1-1 1h-3 M8 20H5a1 1 0 0 1-1-1v-3 M4 12h16',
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
