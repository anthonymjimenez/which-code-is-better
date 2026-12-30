// Coordinates in the cropped photograph, in percent. Distances use the width
// of the image so the beam stays circular at any screen size.
export const hubs = [25.35, 49.45, 74.55];
export const axle = 51;
export const dwell = 1900;
export function onHub(point,index) {
  if (index >= hubs.length) return false;
  const distance = Math.hypot(point.x-hubs[index], (point.y-axle)*9/16);
  return distance<=8;
}
export function illuminate(point,index,lit,dt) {
  if (!onHub(point,index)) return 0;
  return Math.min(dwell, lit + Math.min(200,Math.max(0,dt)));
}
