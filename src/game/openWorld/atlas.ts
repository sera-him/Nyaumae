/**
 * 开放世界图集：读取「开放世界数据接口」生成的实体表，负责区域坐标与环形排布。
 *
 * 实体内容（角色 NPC、书碑、街机、对话舱、终端入口……）来自
 * `src/content/generated/openWorldDataset.ts`，由 `npm run content:build`
 * 根据统一内容数据源生成，本文件不再直接 import 任何内容模块。
 * 这里只保留布局算法与导出给渲染层的常量。
 */

import { OPEN_WORLD_DATASET } from '@/content/generated/openWorldDataset';
import { PLAYABLE_GAMES, SCRATCH_GAMES as SCRATCH_CATALOG } from '@/content/games';
import type { OpenWorldEntitySeed } from '@/content/openWorldTypes';
import { WORLD_CONFIG } from './config';
import type { Localized, WorldEntity, ZoneDefinition, ZoneId } from './types';

/* ─── Zones ──────────────────────────────────────────────────────────────── */

const ZONE_SEEDS = OPEN_WORLD_DATASET.zones;

const RINGED_ZONES = ZONE_SEEDS.filter((zone) => zone.id !== 'hub');

export const ZONES: ZoneDefinition[] = ZONE_SEEDS.map((seed) => {
  if (seed.id === 'hub') return { ...seed, angle: 0, x: 0, z: 0 };
  const index = RINGED_ZONES.findIndex((zone) => zone.id === seed.id);
  const angle = (index / RINGED_ZONES.length) * Math.PI * 2;
  return {
    ...seed,
    angle,
    x: Math.sin(angle) * WORLD_CONFIG.zoneRadius,
    z: -Math.cos(angle) * WORLD_CONFIG.zoneRadius,
  };
});

export const ZONE_BY_ID = Object.fromEntries(ZONES.map((zone) => [zone.id, zone])) as Record<ZoneId, ZoneDefinition>;

/* ─── Playable games (统一来源：src/content/games.ts) ─────────────────────── */

export interface GameSeed {
  id: string;
  cover?: string;
  name: Localized;
  desc: Localized;
  icon: string;
  color: string;
}

export const GAMES: GameSeed[] = PLAYABLE_GAMES.filter((game) => !game.externalUrl).map((game) => ({
  id: game.id,
  name: game.name,
  desc: game.desc,
  cover: game.cover,
  icon: game.icon,
  color: game.color,
}));

export interface ScratchSeed {
  id: string;
  scratchId: number;
  name: Localized;
  icon: string;
  color: string;
}

export const SCRATCH_GAMES: ScratchSeed[] = SCRATCH_CATALOG.map((game) => ({
  id: game.id,
  scratchId: game.scratchId as number,
  name: game.name,
  icon: game.icon,
  color: game.color,
}));

/* ─── Layout ─────────────────────────────────────────────────────────────── */

const RING_INNER = 9.5;
const RING_GAP = 7;
const RING_SPACING = 5.6;

interface Ring {
  radius: number;
  capacity: number;
}

function ringsFor(zone: ZoneDefinition, needed: number): Ring[] {
  const outer = zone.radius - 4.5;
  const rings: Ring[] = [];
  for (let radius = RING_INNER; radius <= outer; radius += RING_GAP) {
    rings.push({ radius, capacity: Math.max(3, Math.floor((2 * Math.PI * radius) / RING_SPACING)) });
  }
  // Keep only as many rings as the content actually needs, so a sparse zone
  // stays a compact plaza instead of spreading over the whole platform.
  const used: Ring[] = [];
  let remaining = needed;
  for (const ring of rings) {
    if (remaining <= 0) break;
    used.push(ring);
    remaining -= ring.capacity;
  }
  return used.length > 0 ? used : rings.slice(0, 1);
}

/**
 * Places a zone's entities on concentric rings around its centre piece.
 * Inner rings fill first; the outermost used ring spreads whatever is left
 * evenly so nothing ends up clumped.
 */
function layoutZone(zone: ZoneDefinition, seeds: OpenWorldEntitySeed[]): WorldEntity[] {
  if (zone.id === 'hub') {
    return seeds.map((seed) => ({ ...seed, zone: zone.id, x: zone.x, z: zone.z, radius: seed.kind === 'index' ? 2.6 : 1.2 }));
  }
  const rings = ringsFor(zone, seeds.length);
  const entities: WorldEntity[] = [];
  let cursor = 0;
  rings.forEach((ring, ringIndex) => {
    const isLast = ringIndex === rings.length - 1;
    const take = isLast ? seeds.length - cursor : Math.min(ring.capacity, seeds.length - cursor);
    if (take <= 0) return;
    const offset = (ringIndex % 2) * (Math.PI / Math.max(3, take));
    for (let index = 0; index < take; index += 1) {
      const seed = seeds[cursor + index];
      const theta = offset + (index / take) * Math.PI * 2;
      entities.push({
        ...seed,
        zone: zone.id,
        x: zone.x + Math.sin(theta) * ring.radius,
        z: zone.z - Math.cos(theta) * ring.radius,
        radius: seed.kind === 'npc' ? 0.85 : seed.kind === 'index' ? 2.4 : seed.kind === 'pod' ? 2.1 : 1.25,
      });
    }
    cursor += take;
  });
  return entities;
}

export const ENTITIES: WorldEntity[] = ZONES.flatMap((zone) => (
  layoutZone(zone, OPEN_WORLD_DATASET.seeds[zone.id] ?? [])
));

export const ENTITY_BY_ID: Record<string, WorldEntity> = Object.fromEntries(ENTITIES.map((entity) => [entity.id, entity]));

export const ENTITIES_BY_ZONE: Record<ZoneId, WorldEntity[]> = ZONES.reduce((acc, zone) => {
  acc[zone.id] = ENTITIES.filter((entity) => entity.zone === zone.id);
  return acc;
}, {} as Record<ZoneId, WorldEntity[]>);

export const TOTAL_ENTITIES = ENTITIES.length;