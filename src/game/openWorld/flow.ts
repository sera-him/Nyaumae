import type { Difficulty } from './types';

/**
 * Flow is the moment-to-moment rhythm layer: every meaningful action in the
 * world feeds it, it bleeds away when the visitor stands still, and it scales
 * every stardust payout. It never punishes — it only rewards keeping going.
 */
export const FLOW_MAX = 100;

/** How much flow each kind of action grants. */
export const FLOW_GAIN = {
  visit: 16,
  shard: 7,
  commission: 28,
  meteor: 32,
  gate: 11,
  zone: 40,
} as const;

export type FlowAction = keyof typeof FLOW_GAIN;

/** Seconds of doing nothing before the flow starts to bleed away. */
export const FLOW_GRACE: Record<Difficulty, number> = { relaxed: 10, standard: 7, hard: 5 };

/** Flow lost per second once the grace period has run out. */
export const FLOW_DECAY: Record<Difficulty, number> = { relaxed: 5, standard: 8, hard: 12 };

/** Flow → payout multiplier. Full flow is worth half again as much. */
export function flowMultiplier(flow: number): number {
  const clamped = Math.max(0, Math.min(FLOW_MAX, flow));
  return 1 + (clamped / FLOW_MAX) * 0.5;
}

/** Flow after an action; a single action can never overflow the meter. */
export function flowAfterAction(flow: number, action: FlowAction): number {
  return Math.max(0, Math.min(FLOW_MAX, flow + FLOW_GAIN[action]));
}

/**
 * Flow after `dt` seconds of idleness. `idle` is how long the visitor has
 * gone without a flow-granting action, so decay only begins past the grace.
 */
export function flowAfterIdle(flow: number, idle: number, dt: number, difficulty: Difficulty): number {
  const grace = FLOW_GRACE[difficulty];
  const before = Math.max(0, idle - dt);
  const after = idle;
  const bleeding = Math.max(0, after - Math.max(before, grace));
  if (bleeding <= 0) return flow;
  return Math.max(0, flow - FLOW_DECAY[difficulty] * bleeding);
}

/** Coarse tier used by the HUD to colour the meter. */
export function flowTier(flow: number): 0 | 1 | 2 | 3 {
  if (flow >= 85) return 3;
  if (flow >= 50) return 2;
  if (flow >= 20) return 1;
  return 0;
}
