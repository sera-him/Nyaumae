/**
 * 本地场景预览的确定性布局（纯函数，无 three 依赖，可单测）。
 *
 * 每个分块在所属区域里占一个扇区；条目按 id 排序后从内圈向外圈填。
 * 位置只由 (分块 sector, 区域中心与半径, 条目 id 顺序) 决定，
 * 因此同一个分块在任何时候、任何机器上都得到同一组坐标——
 * 运行时可以只实例化玩家附近的一小部分，而不需要一次全载。
 */

import type { LocalSceneChunkMeta, LocalSceneEntry } from './types';

export interface LocalZoneAnchor {
  x: number;
  z: number;
  radius: number;
}

export interface PlacedEntry {
  entry: LocalSceneEntry;
  x: number;
  z: number;
  /** 朝向区域中心的偏航角。 */
  yaw: number;
}

/** 相邻条目在同一圈上的最小间距；放不下时按比例收紧。 */
export const BASE_SPACING = 2.4;
export const MIN_SPACING = 0.9;
/** 相邻两圈的半径差。 */
export const RING_GAP = 2.6;

export function hashId(id: string): number {
  let hash = 2166136261;
  for (let index = 0; index < id.length; index += 1) {
    hash ^= id.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function ringRadii(sector: { inner: number; outer: number }, zoneRadius: number): number[] {
  const inner = Math.max(2, sector.inner * zoneRadius);
  const outer = Math.max(inner + RING_GAP, sector.outer * zoneRadius);
  const count = Math.max(1, Math.round((outer - inner) / RING_GAP) + 1);
  const radii: number[] = [];
  for (let index = 0; index < count; index += 1) {
    radii.push(count === 1 ? inner : inner + ((outer - inner) * index) / (count - 1));
  }
  return radii;
}

function capacityAt(radii: number[], arc: number, spacing: number): number {
  return radii.reduce((sum, radius) => sum + Math.max(1, Math.floor((arc * radius) / spacing)), 0);
}

/**
 * 把一个分块的条目摆进它所属区域的扇区里。
 * `instantiable === false`（undetermined 待定）的分块永远返回空数组。
 */
export function layoutChunk(
  meta: LocalSceneChunkMeta,
  entries: LocalSceneEntry[],
  zone: LocalZoneAnchor,
): PlacedEntry[] {
  if (!meta.instantiable || !meta.sector) return [];
  const ordered = [...entries].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  if (ordered.length === 0) return [];

  const { angle, arc } = meta.sector;
  const radii = ringRadii(meta.sector, zone.radius);
  let spacing = BASE_SPACING;
  while (capacityAt(radii, arc, spacing) < ordered.length && spacing > MIN_SPACING) spacing *= 0.9;

  const placed: PlacedEntry[] = [];
  let cursor = 0;
  for (let ring = 0; ring < radii.length && cursor < ordered.length; ring += 1) {
    const radius = radii[ring];
    const isLast = ring === radii.length - 1;
    const capacity = Math.max(1, Math.floor((arc * radius) / spacing));
    const take = isLast ? ordered.length - cursor : Math.min(capacity, ordered.length - cursor);
    if (take <= 0) continue;
    // 末圈把剩余条目均匀摊开，避免挤成一团。
    const step = isLast && take > capacity ? arc / take : arc / Math.max(capacity, take);
    const start = angle - arc / 2 + step / 2;
    for (let index = 0; index < take; index += 1) {
      const entry = ordered[cursor + index];
      const theta = start + step * index;
      const x = zone.x + Math.sin(theta) * radius;
      const z = zone.z - Math.cos(theta) * radius;
      placed.push({ entry, x, z, yaw: Math.atan2(zone.x - x, zone.z - z) });
    }
    cursor += take;
  }
  return placed;
}

/** 扇区中心点，用于判断「玩家是否走近了这个分块」。 */
export function sectorCentre(meta: LocalSceneChunkMeta, zone: LocalZoneAnchor): { x: number; z: number } {
  if (!meta.sector) return { x: zone.x, z: zone.z };
  const mid = ((meta.sector.inner + meta.sector.outer) / 2) * zone.radius;
  return {
    x: zone.x + Math.sin(meta.sector.angle) * mid,
    z: zone.z - Math.cos(meta.sector.angle) * mid,
  };
}

/** 扇区外接半径，用于决定加载 / 卸载距离。 */
export function sectorReach(meta: LocalSceneChunkMeta, zone: LocalZoneAnchor): number {
  if (!meta.sector) return 0;
  const outer = meta.sector.outer * zone.radius;
  return Math.max(outer - meta.sector.inner * zone.radius, (meta.sector.arc * outer) / 2);
}
