import { ENTITIES, ZONES } from './atlas';
import { PLATFORMS } from './collectibles';
import { PHYSICS_CONFIG, WORLD_CONFIG } from './config';
import type { Localized, UpgradeId } from './types';

/* ─── gates ──────────────────────────────────────────────────────────────── */

export interface TrialGate {
  x: number;
  y: number;
  z: number;
  radius: number;
  /** Mid-air gates can only be crossed while airborne. */
  air: boolean;
  /** Set when the gate deliberately stands on a platform. */
  platform?: string;
}

export interface TrialCourse {
  id: string;
  name: Localized;
  blurb: Localized;
  /** Upgrades the course cannot be finished without. */
  requires: UpgradeId[];
  gates: TrialGate[];
  /** Seconds for each medal, derived from the course length. */
  par: { gold: number; silver: number; bronze: number };
  reward: { gold: number; silver: number; bronze: number };
  length: number;
}

export type Medal = 'gold' | 'silver' | 'bronze' | 'none';

const MEDAL_ORDER: Record<Medal, number> = { none: 0, bronze: 1, silver: 2, gold: 3 };

export function medalRank(medal: Medal): number {
  return MEDAL_ORDER[medal];
}

export function medalForTime(course: TrialCourse, seconds: number): Medal {
  if (seconds <= course.par.gold) return 'gold';
  if (seconds <= course.par.silver) return 'silver';
  if (seconds <= course.par.bronze) return 'bronze';
  return 'none';
}

/* ─── deterministic placement ────────────────────────────────────────────── */

/** True when a ground spot is free of entities, landmarks and platforms. */
function isClear(x: number, z: number, margin: number): boolean {
  if (Math.hypot(x, z) > WORLD_CONFIG.worldRadius - 6) return false;
  if (Math.hypot(x, z) < 3.4 + margin) return false;
  for (const entity of ENTITIES) {
    if (Math.hypot(x - entity.x, z - entity.z) < entity.radius + margin) return false;
  }
  for (const zone of ZONES) {
    if (zone.id === 'hub') continue;
    if (Math.hypot(x - zone.x, z - zone.z) < 4.2 + margin) return false;
  }
  for (const platform of PLATFORMS) {
    if (Math.hypot(x - platform.x, z - platform.z) < platform.radius + margin) return false;
  }
  return true;
}

/** Nudges a wanted spot onto the nearest clear ground, so no gate ever sits inside something. */
function place(x: number, z: number, margin: number): { x: number; z: number } {
  if (isClear(x, z, margin)) return { x, z };
  for (let ring = 1; ring <= 6; ring += 1) {
    const radius = ring * 2.2;
    for (let step = 0; step < 12; step += 1) {
      const angle = (step / 12) * Math.PI * 2;
      const candidateX = x + Math.sin(angle) * radius;
      const candidateZ = z + Math.cos(angle) * radius;
      if (isClear(candidateX, candidateZ, margin)) return { x: candidateX, z: candidateZ };
    }
  }
  return { x, z };
}

function polar(angle: number, radius: number): { x: number; z: number } {
  return { x: Math.sin(angle) * radius, z: -Math.cos(angle) * radius };
}

function groundGate(angle: number, radius: number): TrialGate {
  const wanted = polar(angle, radius);
  const spot = place(wanted.x, wanted.z, 3.4);
  return { x: spot.x, y: PHYSICS_CONFIG.groundY, z: spot.z, radius: 3.6, air: false };
}

/* ─── courses ────────────────────────────────────────────────────────────── */

function buildRimRun(): TrialCourse {
  const gates: TrialGate[] = [];
  for (let index = 0; index < 12; index += 1) {
    gates.push(groundGate((index / 12) * Math.PI * 2 + 0.13, 120));
  }
  return finish({
    id: 'rim-run',
    name: { zh: '环岛疾行', en: 'Rim Run' },
    blurb: { zh: '沿着岛屿外缘跑完一圈，十二道光门一口气穿过。', en: 'One lap of the island rim — twelve gates, no stopping.' },
    requires: [],
    gates,
    pace: 11,
  });
}

function buildStarCross(): TrialCourse {
  const zones = ZONES.filter((zone) => zone.id !== 'hub');
  const gates: TrialGate[] = [];
  for (const zone of zones) {
    gates.push(groundGate(zone.angle, 66));
    gates.push(groundGate(zone.angle, 30));
  }
  return finish({
    id: 'star-cross',
    name: { zh: '八道穿行', en: 'Eightfold Crossing' },
    blurb: { zh: '八条大道轮流冲刺，每条都要跑到尽头再折回枢纽。', en: 'Sprint all eight roads in turn, out to the far gate and back to the hub.' },
    requires: [],
    gates,
    pace: 11,
  });
}

function buildSummitGlide(): TrialCourse {
  const gates: TrialGate[] = [];
  const steps = PLATFORMS.filter((platform) => platform.id.startsWith('hub-step-'))
    .sort((a, b) => a.height - b.height);
  for (const step of steps) {
    gates.push({ x: step.x, y: PHYSICS_CONFIG.groundY + step.height, z: step.z, radius: 2.6, air: false, platform: step.id });
  }
  const top = steps[steps.length - 1];
  const angle = Math.atan2(top.x, -top.z);
  // Gliding from the summit bleeds roughly 0.19 m of height per metre travelled.
  const glideGates: Array<[number, number]> = [[26, 10.2], [38, 7.9], [50, 5.6]];
  for (const [radius, height] of glideGates) {
    const spot = polar(angle, radius);
    gates.push({ x: spot.x, y: PHYSICS_CONFIG.groundY + height, z: spot.z, radius: 4.2, air: true });
  }
  return finish({
    id: 'summit-glide',
    name: { zh: '登顶滑翔', en: 'Summit Glide' },
    blurb: { zh: '踩着螺旋阶梯登顶，再张开滑翔翼穿过三道空中光门。', en: 'Climb the spiral stair to the summit, then glide through three gates in the air.' },
    requires: ['doubleJump', 'glide'],
    gates,
    pace: 5.5,
  });
}

interface CourseDraft {
  id: string;
  name: Localized;
  blurb: Localized;
  requires: UpgradeId[];
  gates: TrialGate[];
  /** Metres per second a clean run is expected to hold. */
  pace: number;
}

function finish(draft: CourseDraft): TrialCourse {
  let length = 0;
  for (let index = 1; index < draft.gates.length; index += 1) {
    const previous = draft.gates[index - 1];
    const gate = draft.gates[index];
    length += Math.hypot(gate.x - previous.x, gate.z - previous.z, gate.y - previous.y);
  }
  const gold = Math.round(length / draft.pace + draft.gates.length * 0.5 + 3);
  return {
    id: draft.id,
    name: draft.name,
    blurb: draft.blurb,
    requires: draft.requires,
    gates: draft.gates,
    length: Math.round(length),
    par: { gold, silver: Math.round(gold * 1.35), bronze: Math.round(gold * 1.9) },
    reward: { gold: 46, silver: 28, bronze: 15 },
  };
}

export const TRIAL_COURSES: TrialCourse[] = [buildRimRun(), buildStarCross(), buildSummitGlide()];

export const TRIAL_BY_ID: Record<string, TrialCourse> = Object.fromEntries(TRIAL_COURSES.map((course) => [course.id, course]));

/** Why a course cannot be started yet, or null when it can. */
export function trialBlocker(course: TrialCourse, owned: ReadonlySet<UpgradeId>): Localized | null {
  const missing = course.requires.filter((id) => !owned.has(id));
  if (missing.length === 0) return null;
  const names = missing.map((id) => (id === 'doubleJump' ? { zh: '二段跳', en: 'Double Jump' } : { zh: '滑翔翼', en: 'Glider' }));
  return {
    zh: `需要先解锁「${names.map((item) => item.zh).join('」「')}」`,
    en: `Requires ${names.map((item) => item.en).join(' and ')} first`,
  };
}

/** True when the visitor is standing in (or flying through) the gate. */
export function gateReached(gate: TrialGate, x: number, y: number, z: number): boolean {
  if (Math.hypot(x - gate.x, z - gate.z) > gate.radius) return false;
  return Math.abs(y - gate.y) <= (gate.air ? 2.4 : 1.9);
}
