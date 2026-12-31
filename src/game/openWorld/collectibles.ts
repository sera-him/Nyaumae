import { ENTITIES, ZONES } from './atlas';
import { WORLD_CONFIG } from './config';
import { PHYSICS_CONFIG, PLAY_CONFIG } from './config';
import type { Platform, Shard, ZoneDefinition, ZoneId } from './types';

/* ─── deterministic helpers ──────────────────────────────────────────────── */

function makeRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function zoneAt(x: number, z: number): ZoneId {
  for (const zone of ZONES) {
    if (zone.id === 'hub') continue;
    if (Math.hypot(x - zone.x, z - zone.z) <= zone.radius) return zone.id;
  }
  return 'hub';
}

/** True when a point is clear of every entity, landmark and platform. */
function isClear(x: number, z: number, margin: number, platforms: Platform[]): boolean {
  if (Math.hypot(x, z) > WORLD_CONFIG.worldRadius - 6) return false;
  for (const entity of ENTITIES) {
    if (Math.hypot(x - entity.x, z - entity.z) < entity.radius + margin) return false;
  }
  for (const zone of ZONES) {
    if (zone.id === 'hub') continue;
    if (Math.hypot(x - zone.x, z - zone.z) < 4.2 + margin) return false;
  }
  if (Math.hypot(x, z) < 3.4 + margin) return false;
  for (const platform of platforms) {
    if (Math.hypot(x - platform.x, z - platform.z) < platform.radius + margin) return false;
  }
  return true;
}

/**
 * 道路平台落位：沿 spoke 先试原点位；不清则径向微调、再角度微摆，
 * 选第一个避让实体 / 地标 / 既有平台的探点。全部不清时保留原点位作为
 * 确定性兜底（不静默改坐标）。与离线验证脚本 probe 顺序一致。
 */
function placeRoadPlatform(zone: ZoneDefinition, distance: number, margin: number, platforms: Platform[]) {
  const radial = [0, -6, 6, -10, 10];
  const angular = [0, 0.09, -0.09, 0.18, -0.18];
  for (const dDelta of radial) {
    for (const aDelta of angular) {
      const nextDistance = distance + dDelta;
      if (nextDistance < 30) continue;
      const angle = zone.angle + aDelta;
      const x = Math.sin(angle) * nextDistance;
      const z = -Math.cos(angle) * nextDistance;
      if (isClear(x, z, margin, platforms)) return { x, z };
    }
  }
  return { x: Math.sin(zone.angle) * distance, z: -Math.cos(zone.angle) * distance };
}

/* ─── platforms ──────────────────────────────────────────────────────────── */

function buildPlatforms(): Platform[] {
  const platforms: Platform[] = [];
  const ringed = ZONES.filter((zone) => zone.id !== 'hub');

  // Stepping stones above the eight roads out of the hub.
  for (const zone of ringed) {
    for (const [index, distance] of [46, 68].entries()) {
      const height = index === 0 ? 2.2 : 3.4;
      const radius = 2.6;
      const candidate = placeRoadPlatform(zone, distance, radius, platforms);
      platforms.push({
        id: `road-${zone.id}-${index}`,
        x: candidate.x,
        z: candidate.z,
        radius,
        height,
        zone: zone.id,
      });
    }
  }

  // A spiral stair over the hub. Each step is a comfortable single jump from
  // the one below; the summit needs a double jump and rewards a long glide.
  const hubHeights = [2.2, 4.0, 5.8, 7.6, 9.4, 12.4];
  hubHeights.forEach((height, index) => {
    const angle = index * 0.37 + 0.4;
    platforms.push({
      id: `hub-step-${index}`,
      x: Math.sin(angle) * 15,
      z: -Math.cos(angle) * 15,
      radius: 2.4,
      height,
      zone: 'hub',
    });
  });

  // Perches around the rim of the island, each on its own — every one of them
  // has to be reachable straight from the ground.
  const rimHeights = [2.2, 3.4, 4.4];
  for (let index = 0; index < 12; index += 1) {
    const angle = (index / 12) * Math.PI * 2 + 0.26;
    const radius = 138;
    platforms.push({
      id: `rim-${index}`,
      x: Math.sin(angle) * radius,
      z: -Math.cos(angle) * radius,
      radius: 2.8,
      height: rimHeights[index % rimHeights.length],
      zone: zoneAt(Math.sin(angle) * radius, -Math.cos(angle) * radius),
    });
  }

  return platforms;
}

export const PLATFORMS: Platform[] = buildPlatforms();

export const PLATFORM_BY_ID: Record<string, Platform> = Object.fromEntries(PLATFORMS.map((platform) => [platform.id, platform]));

/* ─── shards ─────────────────────────────────────────────────────────────── */

function buildShards(): Shard[] {
  const shards: Shard[] = [];
  const random = makeRandom(20261208);
  const surface = PHYSICS_CONFIG.groundY;

  // One shard above every platform.
  for (const platform of PLATFORMS) {
    shards.push({
      id: `shard-${platform.id}`,
      x: platform.x,
      y: surface + platform.height + 1.2,
      z: platform.z,
      value: PLAY_CONFIG.shardValue * 2,
      elevated: true,
    });
  }

  // Mid-air shards: reachable with a jump, the high ones only with a double jump.
  const airSpots: Array<[number, number, number]> = [];
  for (let attempt = 0; attempt < 400 && airSpots.length < 14; attempt += 1) {
    const angle = random() * Math.PI * 2;
    const radius = 26 + random() * (WORLD_CONFIG.worldRadius - 44);
    const x = Math.sin(angle) * radius;
    const z = -Math.cos(angle) * radius;
    if (!isClear(x, z, 3, PLATFORMS)) continue;
    if (airSpots.some(([px, pz]) => Math.hypot(px - x, pz - z) < 16)) continue;
    const height = airSpots.length % 2 === 0 ? 2.1 : 4.4;
    airSpots.push([x, z, height]);
    shards.push({
      id: `shard-air-${airSpots.length}`,
      x,
      y: surface + height,
      z,
      value: PLAY_CONFIG.shardValue * (height > 3 ? 3 : 2),
      elevated: true,
    });
  }

  // Ground shards scattered along the roads and around the rim.
  const groundSpots: Array<[number, number]> = [];
  for (let attempt = 0; attempt < 2000 && groundSpots.length < 44; attempt += 1) {
    const angle = random() * Math.PI * 2;
    const radius = 24 + random() * (WORLD_CONFIG.worldRadius - 34);
    const x = Math.sin(angle) * radius;
    const z = -Math.cos(angle) * radius;
    if (!isClear(x, z, 2.2, PLATFORMS)) continue;
    if (groundSpots.some(([px, pz]) => Math.hypot(px - x, pz - z) < 9)) continue;
    groundSpots.push([x, z]);
    shards.push({
      id: `shard-ground-${groundSpots.length}`,
      x,
      y: surface + 1.2,
      z,
      value: PLAY_CONFIG.shardValue,
      elevated: false,
    });
  }

  return shards;
}

export const SHARDS: Shard[] = buildShards();

export const SHARD_BY_ID: Record<string, Shard> = Object.fromEntries(SHARDS.map((shard) => [shard.id, shard]));

export const TOTAL_SHARDS = SHARDS.length;

/** Shards still within reach of a fresh visitor — used by the "easy mode" hint. */
export function shardIsElevated(id: string): boolean {
  return SHARD_BY_ID[id]?.elevated ?? false;
}
