import type { LocalSceneEntry } from './types';
import type { LocalZoneAnchor, PlacedEntry } from './layout';
import type { LocalPartSpec } from './blueprints';

// Keep the quay east of the plaza, out of the teleport and trial lanes.
// Rows run from the entrance towards the water, columns north to south.
const quay = [
  '0039', '0086', '0090', '0139', '0285', '2583',
  '0088', '0237', '0035', '0034', '0537', '2138',
  '1236', '1286', '0087', '0036', '0731', '2284',
  '0390', '0033', '0031', '0133', '1232', '1282',
].map(n => 'wg2a-' + n);

export const GATE = 'wg2a-0090';
export const HARBOR_CHUNK = 'world__world-city-donghai-port';

export function harborSpot(id: string, zone: LocalZoneAnchor) {
  const i = quay.indexOf(id);
  if (i < 0) return null;
  return { x: zone.x + 34 + Math.floor(i / 6) * 5.5, z: zone.z + (i % 6 - 2.5) * 5.5, yaw: -Math.PI / 2 };
}

export function harborArrival(zone: LocalZoneAnchor) {
  const gate = harborSpot(GATE, zone)!;
  return { ...gate, x: gate.x - 2.4 };
}

/** Basin bounds in quay coordinates. The shore is 19.1 m beyond the gate. */
export function inBasin(zone: LocalZoneAnchor, x: number, z: number) {
  const east = x - zone.x - 34;
  return east > 18.75 && east < 29.1 && Math.abs(z - zone.z) < 16.8;
}

export function harborAction(id: string) {
  if (id === GATE) return 'gate';
  if (id === 'wg2a-0139' || id === 'wg2a-0390') return 'light';
  if (['0285', '0537', '0731', '2138', '2284', '2583'].some(n => id === 'wg2a-' + n)) return 'sit';
  return null;
}

export function harborLayout(entries: LocalSceneEntry[], zone: LocalZoneAnchor): PlacedEntry[] {
  return entries.flatMap(entry => {
    if (!entry.batch1) return [];
    const spot = harborSpot(entry.id, zone);
    return spot ? [{ ...spot, entry }] : [];
  });
}

export function localPoint(item: PlacedEntry, x: number, z: number) {
  const c = Math.cos(item.yaw), s = Math.sin(item.yaw);
  return { x: (x - item.x) * c - (z - item.z) * s, z: (x - item.x) * s + (z - item.z) * c };
}

export function toWorld(item: PlacedEntry, x: number, z: number) {
  const c = Math.cos(item.yaw), s = Math.sin(item.yaw);
  return { x: item.x + c * x + s * z, z: item.z - s * x + c * z };
}

// A moving boom pivots at the left post. Test the clearance at the visitor's height.
export function gateBlocked(item: PlacedEntry, x: number, z: number, lift: number, radius: number) {
  const p = localPoint(item, x, z);
  if (Math.abs(p.z) > 0.18 + radius) return false;
  const along = p.x + 1.65;
  if (Math.abs(along) < 0.25 + radius || Math.abs(along - 3.3) < 0.25 + radius) return true;
  const angle = lift * 1.48;
  return along >= 0 && along <= 3.3 * Math.cos(angle) + radius &&
    1.15 + Math.max(0, along - radius) * Math.tan(angle) < 2.45;
}

const steel = 0x394f69, brass = 0xe6b465, white = 0xece3c8, red = 0xef634e, blue = 0x447f9c;
const box = (w: number, h: number, d: number, x: number, y: number, z: number, color: number): LocalPartSpec =>
  ({ shape: 'box', size: [w, h, d], offset: [x, y, z], color });
const post = (r: number, h: number, x: number, z: number, color: number): LocalPartSpec =>
  ({ shape: 'cylinder', size: [r, r, h], offset: [x, h / 2, z], color });
const hoop = (r: number, tube: number, x: number, y: number, z: number, color: number): LocalPartSpec =>
  ({ shape: 'torus', size: [r, tube], offset: [x, y, z], color });

export function harborParts(id: string, lift: number, lit: boolean): LocalPartSpec[] | null {
  const lamp = lit ? 0xffdf80 : 0x38465d;
  if (id === GATE) {
    const a = lift * 1.48;
    const arm = (at: number, len: number, color: number, edge = 0): LocalPartSpec => ({
      ...box(len, 0.18 + edge, 0.19 + edge, -1.65 + at * Math.cos(a), 1.15 + at * Math.sin(a), 0, color),
      rotation: [0, 0, a],
    });
    return [post(0.22, 1.3, -1.65, 0, steel), post(0.16, 1, 1.65, 0, steel),
      arm(1.65, 3.3, white), ...[0.42, 1.22, 2.02, 2.82].map(x => arm(x, 0.38, red, 0.02)),
      box(0.38, 0.23, 0.31, -1.65, 1.42, 0, lift > 0.9 ? 0x63ffbd : red)];
  }
  if (id === 'wg2a-0139') {
    return [post(0.07, 3.5, -2, 0, steel), post(0.07, 3.5, 2, 0, steel),
      box(4.1, 0.05, 0.06, 0, 3.4, 0, steel),
      ...[-1.6, -0.8, 0, 0.8, 1.6].flatMap(x => {
        const h = 0.46 - Math.abs(x) * 0.17;
        return [box(0.035, h, 0.035, x, 3.4 - h / 2, 0, steel),
          { shape: 'sphere' as const, size: [0.16], offset: [x, 3.4 - h, 0] as [number, number, number], color: lamp }];
      })];
  }
  if (id === 'wg2a-0390') return [post(0.13, 2.8, 0, 0, white),
    post(0.38, 0.66, 0, 0, red), box(0.72, 0.16, 0.72, 0, 2.77, 0, steel),
    box(0.46, 0.57, 0.46, 0, 3.13, 0, lamp), box(0.66, 0.13, 0.66, 0, 3.48, 0, red)];
  if (id === 'wg2a-0086') return [post(0.09, 2, 0, 0, steel), hoop(0.53, 0.14, 0, 1.34, 0.18, red),
    ...[-1, 1].flatMap(k => [box(0.32, 0.17, 0.31, k * 0.53, 1.34, 0.18, white),
      box(0.17, 0.32, 0.31, 0, 1.34 + k * 0.53, 0.18, white)])];
  if (id === 'wg2a-0033') return [post(0.3, 0.78, 0, 0, steel), box(1, 0.18, 0.42, 0, 0.78, 0, steel),
    ...[0.2, 0.33, 0.46].map(y => ({ ...hoop(0.39, 0.07, 0, y, 0, brass), rotation: [Math.PI / 2, 0, 0] as [number, number, number] }))];
  if (id === 'wg2a-0034') return [post(0.08, 1.9, 0, 0, steel), box(1.2, 0.12, 0.25, 0, 1.55, 0, steel),
    box(0.77, 0.96, 0.31, 0, 1.2, 0, red), box(0.8, 0.14, 0.33, 0, 1.08, 0, white),
    { shape: 'sphere', size: [0.37], offset: [0, 1.95, 0], color: brass },
    box(0.8, 0.07, 0.88, 0, 1.91, 0.12, brass)];
  if (['wg2a-0039', 'wg2a-0088', 'wg2a-0237'].includes(id)) {
    const booth = id === 'wg2a-0039';
    return [box(2.7, 2.52, 2.2, 0, 1.26, 0, booth ? white : blue),
      box(2.95, 0.18, 2.48, 0, 2.61, 0, steel), box(2.28, 2.25, 0.12, 0, 1.16, 1.13, steel),
      ...[-1, 1].map(k => box(1.04, booth ? 0.98 : 2.12, 0.09, k * 0.55, booth ? 1.66 : 1.16, 1.24, booth ? 0x73d4d2 : white))];
  }
  if (['wg2a-1232', 'wg2a-1236', 'wg2a-1282', 'wg2a-1286'].includes(id)) {
    return [box(1.24, 0.21, 0.84, 0, 0.11, 0, 0xa18b67), box(1.05, 0.19, 0.68, 0.07, 0.31, 0.04, 0xc4ad7f),
      ...[-1, 1].map(k => box(0.06, 0.42, 0.88, k * 0.37, 0.21, 0, 0x705338))];
  }
  return null;
}
