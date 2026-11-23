export const GAME_CONFIG = {
  step: 1 / 60,
  worldRadius: 100,
  districtRadius: 58,
  playerSpeed: 8.4,
  dashMultiplier: 1.75,
  maxHealth: 100,
  maxEnergy: 100,
  pulseCost: 26,
  pulseRadius: 7.5,
  pulseCooldown: 0.42,
  energyRegen: 13,
  dashDrain: 22,
  cameraDistance: 11,
  cameraHeight: 5.6,
  mouseSensitivity: 0.004,
  maxEnemies: 24,
  maxParticles: 256,
  maxPulseWaves: 5,
  autosaveSeconds: 5,
} as const;

export const INPUT_CONFIG = {
  MOUSE_SENS_X: GAME_CONFIG.mouseSensitivity,
  MOUSE_SENS_Y: GAME_CONFIG.mouseSensitivity * 0.72,
  INVERT_X: false,
  INVERT_Y: false,
} as const;

export const STORAGE_KEY = 'neural-connection.open-world.v2';
export const MUTE_KEY = 'neural-connection.open-world.muted';
export const QUALITY_KEY = 'neural-connection.open-world.quality';
