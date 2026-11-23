import { DISTRICTS } from './content';
import { MUTE_KEY, QUALITY_KEY, STORAGE_KEY } from './config';
import type { DistrictId, Quality, SaveData } from './types';

const districtIds = new Set(DISTRICTS.map((district) => district.id));
const shardIds = new Set(DISTRICTS.flatMap((district) => [0, 1, 2].map((index) => `${district.id}:${index}`)));
const enemyIds = new Set(DISTRICTS.flatMap((district) => [0, 1].map((index) => `${district.id}:${index}`)));

export function defaultSave(): SaveData {
  return {
    version: 2,
    collectedIds: [],
    syncedIds: [],
    defeatedIds: [],
    inspiration: 0,
    health: 100,
    energy: 100,
    playerX: 0,
    playerZ: 9,
    elapsed: 0,
    won: false,
    bestTime: null,
  };
}

function finite(value: unknown, fallback: number, min = -Infinity, max = Infinity): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback;
}

export function validateSave(value: unknown): SaveData | null {
  if (!value || typeof value !== 'object') return null;
  const raw = value as Partial<SaveData>;
  if (raw.version !== 2 || !Array.isArray(raw.collectedIds) || !Array.isArray(raw.syncedIds) || !Array.isArray(raw.defeatedIds)) return null;
  const fallback = defaultSave();
  return {
    version: 2,
    collectedIds: [...new Set(raw.collectedIds.filter((id): id is string => typeof id === 'string' && shardIds.has(id)))],
    syncedIds: [...new Set(raw.syncedIds.filter((id): id is DistrictId => typeof id === 'string' && districtIds.has(id as DistrictId)))],
    defeatedIds: [...new Set(raw.defeatedIds.filter((id): id is string => typeof id === 'string' && enemyIds.has(id)))],
    inspiration: finite(raw.inspiration, 0, 0, 9999),
    health: finite(raw.health, fallback.health, 1, 125),
    energy: finite(raw.energy, fallback.energy, 0, 100),
    playerX: finite(raw.playerX, fallback.playerX, -96, 96),
    playerZ: finite(raw.playerZ, fallback.playerZ, -96, 96),
    elapsed: finite(raw.elapsed, 0, 0, 86400),
    won: raw.won === true,
    bestTime: raw.bestTime === null ? null : finite(raw.bestTime, 0, 1, 86400) || null,
  };
}

export function loadSave(): SaveData | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? validateSave(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function writeSave(save: SaveData): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}

export function clearSave(): void {
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* Storage is optional. */ }
}

export function readMuted(): boolean {
  try { return localStorage.getItem(MUTE_KEY) === '1'; } catch { return false; }
}

export function writeMuted(muted: boolean): void {
  try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch { /* Keep in-memory setting. */ }
}

export function readQuality(): Quality {
  try { return localStorage.getItem(QUALITY_KEY) === 'low' ? 'low' : 'high'; } catch { return 'high'; }
}

export function writeQuality(quality: Quality): void {
  try { localStorage.setItem(QUALITY_KEY, quality); } catch { /* Keep in-memory setting. */ }
}
