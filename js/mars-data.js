// Mars: the places and roadside things baked into img/world.jpg (by render/world.py and render/world_poi.py).
import { t } from './script.js';
export const W = 6400, H = 4000, STATION = { x: 2700, y: 1690 };
export const HOME = { x: STATION.x + 790, y: STATION.y + 470 };          // the rover bay

// `lead` is what the crew have heard about a place. It shows as a rumour in the fog until you find it.
export const PLACES = [
  { id: 881, icon: 'lander', name: t('mars.881.name'), x: 700, y: 640, lead: t('mars.881.lead'), text: t('mars.881'), crop: [10, 70] },
  { id: 884, icon: 'ship', name: t('mars.884.name'), x: 800, y: 3200, lead: t('mars.884.lead'), text: t('mars.884'), crop: [30, 90] },
  { id: 886, icon: 'rock', name: t('mars.886.name'), x: 3400, y: 3700, lead: t('mars.886.lead'), text: t('mars.886'), crop: [50, 80] },
  { id: 887, icon: 'turbine', name: t('mars.887.name'), x: 1500, y: 1500, lead: t('mars.887.lead'), text: t('mars.887'), crop: [80, 30] },
  { id: 889, icon: 'lake', name: t('mars.889.name'), x: 1300, y: 2400, lead: t('mars.889.lead'), text: t('mars.889'), crop: [75, 55] },
  { id: 890, icon: 'arch', name: t('mars.890.name'), x: 2000, y: 3300, lead: t('mars.890.lead'), text: t('mars.890'), crop: [35, 70] },
  { id: 882, icon: 'cave', name: t('mars.882.name'), x: 5500, y: 700, lead: t('mars.882.lead'), text: t('mars.882'), crop: [80, 60] },
  { id: 885, icon: 'rover', name: t('mars.885.name'), x: 3100, y: 260, lead: t('mars.885.lead'), text: t('mars.885'), crop: [90, 50] },
  { id: 896, icon: 'lighthouse', name: t('mars.896.name'), x: 400, y: 2000, lead: t('mars.896.lead'), text: t('mars.896'), crop: [5, 50] },
  { id: 895, icon: 'dig', name: t('mars.895.name'), x: 6000, y: 2000, lead: t('mars.895.lead'), text: t('mars.895'), crop: [95, 50] },
  { id: 883, icon: 'dish', name: t('mars.883.name'), x: 5600, y: 3200, lead: t('mars.883.lead'), text: t('mars.883'), crop: [60, 20] },
  { id: 898, icon: 'slab', name: t('mars.898.name'), x: 3900, y: 3800, lead: t('mars.898.lead'), text: t('mars.898'), crop: [55, 95] },
  { id: 1881, icon: 'leaf', name: t('mars.1881.name'), x: 4600, y: 420, lead: t('mars.1881.lead'), text: t('mars.1881'), crop: [20, 40] },
  { id: 1885, icon: 'scope', name: t('mars.1885.name'), x: 1100, y: 900, lead: t('mars.1885.lead'), text: t('mars.1885'), crop: [8, 30] },
  { id: 1883, icon: 'shelter', name: t('mars.1883.name'), x: 6050, y: 1300, lead: t('mars.1883.lead'), text: t('mars.1883'), crop: [40, 60] },
];

// What you pass on the way. Seeing one is its own small reward.
export const SIGHTS = [
  [2500, 1000, t('sight.0'), t('sight.0.name')],
  [3700, 1000, t('sight.1'), t('sight.1.name')],
  [2300, 2350, t('sight.2'), t('sight.2.name')],
  [3900, 3150, t('sight.3'), t('sight.3.name')],
  [1700, 2750, t('sight.4'), t('sight.4.name')],
  [4500, 2050, t('sight.5'), t('sight.5.name')],
  [3000, 3350, t('sight.6'), t('sight.6.name')],
  [3600, 520, t('sight.7'), t('sight.7.name')],
  [1900, 1200, t('sight.8'), t('sight.8.name')],
  [5000, 2900, t('sight.9'), t('sight.9.name')],
  [800, 1500, t('sight.10'), t('sight.10.name')],
  [4400, 1600, t('sight.11'), t('sight.11.name')],
  [2600, 3750, t('sight.12'), t('sight.12.name')],
  [3600, 3350, t('sight.13'), t('sight.13.name')],
  [2900, 520, t('sight.14'), t('sight.14.name')],
  [1300, 3550, t('sight.15'), t('sight.15.name')],
  [4000, 720, t('sight.16'), t('sight.16.name')],
  [5000, 1450, t('sight.17'), t('sight.17.name')],
].map(([x, y, line, name], i) => ({ i, x, y, line, name }));
