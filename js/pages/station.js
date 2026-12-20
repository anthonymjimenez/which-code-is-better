// The station picture: a render of the whole site (render/station.py), with one cut-out per work area.
// Everything is placed in a 1000x620 space; spots.js is written by the renderer and says where each one sits.
import { SPOTS, HOME } from './spots.js';
import { SHIP } from './ship-spot.js';
import { AREAS } from '../explore-data.js';

const SVG = 'http://www.w3.org/2000/svg';
export function svg(tag, attrs = {}, ...children) {
  const node = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) { if (typeof v === 'function') node.addEventListener(k.slice(2), v); else if (v !== false && v != null) node.setAttribute(k, v); }
  node.append(...children.flat().filter(Boolean));
  return node;
}

// What the crew call each area, where it is not the system's own name.
const NAMES = { Habitat: 'Quarters', Water: 'Water plant', Airlocks: 'Airlock', Logistics: 'Rover bay', Ship: 'Pim’s ship' };

// x is the middle of the building, y its lowest point and top its height.
// `left` is where the picture starts. The ship's picture also holds its shadow, so its middle is the hull's.
export const BUILDINGS = Object.fromEntries(Object.entries({ ...SPOTS, Ship: SHIP }).map(([key, spot]) =>
  [key, { ...spot, name: NAMES[key] ?? key, left: spot.x, x: spot.x + (spot.body ?? spot.w) / 2, y: spot.y + spot.h, top: spot.h }]));

// Codebase, the round building in the middle: part of the base picture, and always open. Its name is always up.
export function homeMark(cls = 'hit') {
  const x = HOME.x + HOME.w / 2, y = HOME.y + HOME.h + 6;
  return svg('a', { href: '#/office', class: 'bld codebase', 'aria-label': 'Codebase: the office' }, svg('polygon', { class: 'halo', points: HOME.hit }), svg('polygon', { class: cls, points: HOME.hit }),
    svg('g', { class: 'codebase-name' }, svg('rect', { x: x - 52, y: y - 14, width: 104, height: 22, rx: 11 }), svg('text', { x, y: y + 2, 'text-anchor': 'middle' }, 'CODEBASE')));
}

// The base picture, a shade that darkens it on hover, then the areas from back to front so nearer ones win.
// `wrap` turns each area's picture into its interactive group.
export function scene(wrap, act) {
  const picture = (name, x, y, width, height, className) => svg('image', { href: `img/${name}`, x, y, width, height, class: className, preserveAspectRatio: 'none' });
  // The ship is not in the base picture, so it is always shown once it has landed.
  const there = Object.entries(BUILDINGS).filter(([key]) => (AREAS[key].act ?? 1) <= act);
  return [
    picture('station.jpg', 0, 0, 1000, 620, 'base'),
    svg('rect', { class: 'shade', width: 1000, height: 620 }),
    ...there.sort((a, b) => a[1].y - b[1].y).map(([key, b]) => wrap(key, b, [
      svg('polygon', { class: 'halo', points: b.hit }),
      picture(b.image, b.left, b.y - b.h, b.w, b.h, AREAS[key].act ? 'cut landed' : 'cut'),
      svg('polygon', { class: 'hit', points: b.hit }),
    ])),
    homeMark(),
  ];
}
