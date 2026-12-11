export const WORLD_CONFIG = {
  step: 1 / 60,
  worldRadius: 150,
  zoneRadius: 92,
  hubRadius: 22,
  playerSpeed: 12.5,
  dashMultiplier: 1.85,
  cameraDistance: 13,
  cameraHeight: 6.2,
  cameraMinDistance: 6,
  cameraMaxDistance: 26,
  mouseSensitivity: 0.004,
  /** Extra reach beyond an entity's own radius before it becomes interactable. */
  interactionRange: 2.6,
  /** Entities closer than this get a floating name label. */
  labelRange: 64,
  maxLabels: 16,
  maxParticles: 256,
  maxPulseWaves: 5,
  pulseRadius: 7.5,
  autosaveSeconds: 5,
} as const;

/** Vertical movement. Ground is y = 0.45; platforms sit above it. */
export const PHYSICS_CONFIG = {
  gravity: 30,
  jumpSpeed: 12.4,
  doubleJumpSpeed: 11.2,
  /** Terminal fall speed while gliding. */
  glideFall: 2.4,
  /** Fall speed cap without glide, so a long drop stays readable. */
  maxFall: 34,
  /** How far above a surface the visitor may be and still land on it. */
  landTolerance: 0.35,
  /** Ground height of the island surface. */
  groundY: 0.45,
} as const;

export const PLAY_CONFIG = {
  /** Stardust granted the first time an entity is lit up. */
  visitReward: 2,
  /** Per-shard base value. */
  shardValue: 1,
  /** Radians per second the dash needs before it can fire again. */
  dashCooldown: 0.55,
  dashCooldownUpgraded: 0.28,
  /** Stardust multiplier applied to every reward on each difficulty. */
  difficultyScale: { relaxed: 1.25, standard: 1, hard: 0.8 },
  commissionBase: 12,
  commissionStreakBonus: 4,
  commissionMaxStreak: 5,
  /** Stardust lost per wrong answer / missed meteor on hard. */
  hardPenalty: 6,
  /** Seconds between meteors, per difficulty. */
  meteorInterval: { relaxed: 55, standard: 70, hard: 85 },
  /** How long a meteor stays alive. */
  meteorLifetime: { relaxed: 75, standard: 55, hard: 38 },
  meteorReward: 18,
  meteorRadius: 3.2,
  /** Cost of teleporting to an entity that has not been visited yet. */
  warpCost: 8,
  /** Cost of a scan pulse when it is already unlocked. */
  scanCooldown: 22,
  scanCooldownUpgraded: 12,
  scanRadius: 55,
  scanRadiusUpgraded: 85,
  scanRevealSeconds: 9,
  /** Pickup radius, widened by the magnet upgrade. */
  pickupRadius: 1.9,
  pickupRadiusMagnet: 4.6,
  /** Bonus stardust for completing a whole zone. */
  zoneBonus: 30,
} as const;

export const INPUT_CONFIG = {
  MOUSE_SENS_X: WORLD_CONFIG.mouseSensitivity,
  MOUSE_SENS_Y: WORLD_CONFIG.mouseSensitivity * 0.72,
  INVERT_X: false,
  INVERT_Y: false,
} as const;

export const STORAGE_KEY = 'neural-connection.open-world.v5';
export const MUTE_KEY = 'neural-connection.open-world.muted';
export const QUALITY_KEY = 'neural-connection.open-world.quality';
