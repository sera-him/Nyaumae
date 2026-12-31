import { emptyClub, restoreClub } from './boardClub';
import { ENTITY_BY_ID } from './atlas';
import { ACHIEVEMENT_BY_ID } from './achievements';
import { SHARD_BY_ID } from './collectibles';
import { MUTE_KEY, QUALITY_KEY, STORAGE_KEY, WORLD_CONFIG } from './config';
import { DIFFICULTY_IDS, UPGRADES } from './progression';
import { TRIAL_BY_ID, medalForTime } from './trials';
import type { Difficulty, Quality, SaveData, TrialRecord, UpgradeId, ZoneId } from './types';

const UPGRADE_IDS = new Set<string>(UPGRADES.map((item) => item.id));
const ZONE_IDS = new Set<string>(['hub', 'miia', 'world', 'stories', 'characters', 'math', 'playground', 'ai', 'other']);
const ACHIEVEMENT_IDS = new Set<string>(Object.keys(ACHIEVEMENT_BY_ID));

export function defaultSave(): SaveData {
  return {
    version: 5,
    playerX: 0,
    playerZ: 15,
    yaw: 0,
    visited: [],
    favorites: [],
    elapsed: 0,
    difficulty: 'standard',
    stardust: 0,
    shards: [],
    upgrades: [],
    solved: 0,
    bestStreak: 0,
    completedZones: [],
    meteorTimer: 0,
    meteors: 0,
    peakHeight: 0,
    glideSeconds: 0,
    peakFlow: 0,
    airSeconds: 0,
    trialRecords: {},
    boardClub: emptyClub(),
    achievements: [],
  };
}

function finite(value: unknown, fallback: number, min = -Infinity, max = Infinity): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback;
}

function knownIds(value: unknown, table: Record<string, unknown>): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((id): id is string => typeof id === 'string' && id in table))];
}

function knownStrings(value: unknown, allowed: ReadonlySet<string>): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((id): id is string => typeof id === 'string' && allowed.has(id)))];
}

function knownDifficulty(value: unknown): Difficulty {
  return typeof value === 'string' && (DIFFICULTY_IDS as string[]).includes(value) ? value as Difficulty : 'standard';
}

/** Keeps only records for real courses, with a medal consistent with the stored time. */
function knownTrialRecords(value: unknown): Record<string, TrialRecord> {
  if (!value || typeof value !== 'object') return {};
  const records: Record<string, TrialRecord> = {};
  for (const [id, raw] of Object.entries(value as Record<string, unknown>)) {
    const course = TRIAL_BY_ID[id];
    if (!course || !raw || typeof raw !== 'object') continue;
    const time = (raw as { time?: unknown }).time;
    if (typeof time !== 'number' || !Number.isFinite(time) || time <= 0) continue;
    const clamped = Math.min(time, 9999);
    records[id] = { time: clamped, medal: medalForTime(course, clamped) };
  }
  return records;
}

/** Accepts v3/v4 saves and upgrades them in place so nobody loses their progress. */
export function validateSave(value: unknown): SaveData | null {
  if (!value || typeof value !== 'object') return null;
  const raw = value as Partial<Omit<SaveData, 'version'>> & { version?: number };
  if (raw.version !== 3 && raw.version !== 4 && raw.version !== 5) return null;
  const fallback = defaultSave();
  const limit = WORLD_CONFIG.worldRadius - 4;
  const upgrades = knownStrings(raw.upgrades, UPGRADE_IDS) as UpgradeId[];
  // Drop upgrades whose prerequisite is missing so the shop can never deadlock.
  for (const upgrade of UPGRADES) {
    if (upgrade.requires && upgrades.includes(upgrade.id) && !upgrades.includes(upgrade.requires)) {
      upgrades.splice(upgrades.indexOf(upgrade.id), 1);
    }
  }
  return {
    version: 5,
    playerX: finite(raw.playerX, fallback.playerX, -limit, limit),
    playerZ: finite(raw.playerZ, fallback.playerZ, -limit, limit),
    yaw: finite(raw.yaw, 0),
    visited: knownIds(raw.visited, ENTITY_BY_ID),
    favorites: knownIds(raw.favorites, ENTITY_BY_ID),
    elapsed: finite(raw.elapsed, 0, 0, 864000),
    difficulty: knownDifficulty(raw.difficulty),
    stardust: Math.round(finite(raw.stardust, 0, 0, 99999)),
    shards: knownIds(raw.shards, SHARD_BY_ID),
    upgrades,
    solved: Math.round(finite(raw.solved, 0, 0, 99999)),
    bestStreak: Math.round(finite(raw.bestStreak, 0, 0, 99999)),
    completedZones: knownStrings(raw.completedZones, ZONE_IDS) as ZoneId[],
    meteorTimer: finite(raw.meteorTimer, 0, 0, 600),
    meteors: Math.round(finite(raw.meteors, 0, 0, 99999)),
    peakHeight: finite(raw.peakHeight, 0, 0, 200),
    glideSeconds: finite(raw.glideSeconds, 0, 0, 864000),
    peakFlow: finite(raw.peakFlow, 0, 0, 100),
    airSeconds: finite(raw.airSeconds, 0, 0, 9999),
    trialRecords: knownTrialRecords(raw.trialRecords),
    boardClub: restoreClub(raw.boardClub,knownIds(raw.visited,ENTITY_BY_ID)),
    achievements: knownStrings(raw.achievements, ACHIEVEMENT_IDS),
  };
}

export function loadSave(): SaveData | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return validateSave(JSON.parse(raw));
    // Fall back to the previous keys so an existing v3/v4 journey carries over.
    for (const key of ['neural-connection.open-world.v4', 'neural-connection.open-world.v3']) {
      const legacy = localStorage.getItem(key);
      if (legacy) return validateSave(JSON.parse(legacy));
    }
    return null;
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
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem('neural-connection.open-world.v4');
    localStorage.removeItem('neural-connection.open-world.v3');
  } catch { /* Storage is optional. */ }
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
