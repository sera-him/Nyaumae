import type { AchievementStats } from './achievements';
import type { LocalSceneEntry, LocalSceneSnapshot } from './localScene/types';

export type Quality = 'high' | 'low';
export type WorldPhase = 'title' | 'playing' | 'paused';
export type ZoneId = 'hub' | 'miia' | 'world' | 'stories' | 'characters' | 'math' | 'playground' | 'ai' | 'other';
export type EntityKind = 'stele' | 'npc' | 'arcade' | 'pod' | 'terminal' | 'index';

/** How much pressure the world puts on the visitor. */
export type Difficulty = 'relaxed' | 'standard' | 'hard';

export type UpgradeId = 'dash' | 'doubleJump' | 'glide' | 'scan' | 'scanPlus' | 'magnet';

/** Progress of the currently running trial course. */
export interface TrialState {
  courseId: string;
  /** Index of the gate that has to be crossed next. */
  gate: number;
  gates: number;
  elapsed: number;
}

/** Best result on a course. */
export interface TrialRecord {
  time: number;
  medal: 'gold' | 'silver' | 'bronze' | 'none';
}

/** Section/page components that can be mounted directly inside the world overlay. */
export type PageId =
  | 'world-classes'
  | 'world-calculators'
  | 'world-hyper'
  | 'world-land'
  | 'math-nyaumae8'
  | 'world-settings'
  | 'world-overview'
  | 'world-qet'
  | 'world-timeline'
  | 'world-organizations'
  | 'world-dictionary'
  | 'world-prime-focus'
  | 'world-pacific'
  | 'miia-math'
  | 'miia-poems'
  | 'math-fsiii'
  | 'math-fla'
  | 'math-height-weight'
  | 'math-nctb'
  | 'characters-network'
  | 'ai-settings'
  | 'other-ocr'
  | 'other-api-docs'
  | 'other-codex'
  | 'other-analytics'
  | 'other-okcomputer'
  | 'other-about';

export type ChatTheme = 'ocean' | 'sweet' | 'aurora';

/** What a world entity opens when the visitor interacts with it. */
export type PanelSpec =
  | { type: 'directory'; scope: 'site' | ZoneId }
  | { type: 'story'; id: string }
  | { type: 'character'; id: string }
  | { type: 'miia-text'; id: string }
  | { type: 'timeline-event'; id: string }
  | { type: 'organization'; id: string }
  | { type: 'school-rules' }
  | { type: 'page'; page: PageId }
  | { type: 'game'; id: string }
  | { type: 'scratch'; id: string }
  | { type: 'chat'; theme: ChatTheme };

export interface Localized {
  zh: string;
  en: string;
}

export interface ZoneDefinition {
  id: ZoneId;
  label: Localized;
  caption: string;
  description: Localized;
  /** Original page the zone corresponds to; used by the star map's "open original page". */
  route: string;
  color: number;
  cssColor: string;
  /** Platform radius; grows with the amount of content the zone holds. */
  radius: number;
  angle: number;
  x: number;
  z: number;
}

export interface WorldEntity {
  id: string;
  zone: ZoneId;
  kind: EntityKind;
  label: Localized;
  caption: string;
  hint: Localized;
  /** Optional original route, offered as a secondary action inside the panel. */
  route?: string;
  panel: PanelSpec;
  x: number;
  z: number;
  /** Collision radius. */
  radius: number;
}

export interface EntityModel {
  entity: WorldEntity;
  /** World-space height used to anchor the floating name label. */
  labelY: number;
  visited: boolean;
}

export interface ProjectedLabel {
  id: string;
  text: string;
  textEn: string;
  caption: string;
  /** Screen ratio, 0..1 from the top-left corner. */
  x: number;
  y: number;
  distance: number;
  active: boolean;
  visited: boolean;
  kind: EntityKind;
  color: string;
  /** True when the label was surfaced by a scan pulse rather than proximity. */
  revealed: boolean;
}

export interface ZoneProgress {
  visited: number;
  total: number;
}

/** A floating platform the visitor can stand on. */
export interface Platform {
  id: string;
  x: number;
  z: number;
  radius: number;
  /** Height of the walkable surface above the ground. */
  height: number;
  zone: ZoneId;
}

/** A collectable stardust shard placed somewhere in the world. */
export interface Shard {
  id: string;
  x: number;
  y: number;
  z: number;
  value: number;
  /** Shards on platforms or in mid-air need a jump to reach. */
  elevated: boolean;
}

/** A riddle whose answer is one specific entity in the world. */
export interface Commission {
  id: string;
  /** The entity that solves it. */
  targetId: string;
  zone: ZoneId;
  clue: Localized;
  /** What kind of thing the answer is, e.g. "角色" / "编年史事件". */
  category: Localized;
  reward: number;
}

export interface MeteorState {
  active: boolean;
  x: number;
  z: number;
  /** Seconds left before it burns out. */
  remaining: number;
  duration: number;
  reward: number;
}

export interface WorldSnapshot {
  boardClub: import('./boardClub').ClubView;
  phase: WorldPhase;
  zone: ZoneId;
  targetId: string | null;
  targetLabel: string | null;
  targetHint: string | null;
  visited: number;
  total: number;
  playerX: number;
  playerZ: number;
  yaw: number;
  muted: boolean;
  quality: Quality;
  mapOpen: boolean;
  mapVisited: readonly string[] | null;
  hasSave: boolean;
  panelId: string | null;
  zones: Record<ZoneId, ZoneProgress>;
  notification: string;
  notificationKey: number;
  elapsed: number;
  /* ── gameplay ── */
  difficulty: Difficulty;
  stardust: number;
  shards: number;
  shardsTotal: number;
  upgrades: UpgradeId[];
  /** Active riddle, if any. */
  commission: Commission | null;
  streak: number;
  bestStreak: number;
  solved: number;
  meteor: MeteorState | null;
  /** Bearing to the meteor in radians, relative to the camera, or null. */
  meteorBearing: number | null;
  meteorDistance: number | null;
  /** Seconds until the scan pulse can be used again. */
  scanCooldown: number;
  scanUnlocked: boolean;
  /** Zones the visitor has fully lit up. */
  completedZones: ZoneId[];
  /** True while the visitor is airborne. */
  airborne: boolean;
  /** True while gliding. */
  gliding: boolean;
  /* ── flow / trials / achievements ── */
  /** Flow meter, 0..100. */
  flow: number;
  /** Stardust multiplier the current flow grants. */
  flowMultiplier: number;
  /** Seconds of idleness left before the flow starts to drain. */
  flowGrace: number;
  trial: TrialState | null;
  trialRecords: Record<string, TrialRecord>;
  achievements: string[];
  /** Stats the achievement panel reads; refreshed with every snapshot. */
  stats: AchievementStats;
  /** Achievement unlocked most recently, shown as a banner until dismissed. */
  achievementBanner: string | null;
  /** Optional local scene preview (URL `?localScene`); null when the mode is off. */
  localScene: LocalSceneSnapshot | null;
}

export interface SaveData {
  boardClub: import('./boardClub').ClubState;
  version: 5;
  playerX: number;
  playerZ: number;
  yaw: number;
  visited: string[];
  favorites: string[];
  elapsed: number;
  difficulty: Difficulty;
  stardust: number;
  shards: string[];
  upgrades: UpgradeId[];
  solved: number;
  bestStreak: number;
  completedZones: ZoneId[];
  /** Seconds until the next meteor, so a reload cannot farm them. */
  meteorTimer: number;
  meteors: number;
  peakHeight: number;
  glideSeconds: number;
  peakFlow: number;
  airSeconds: number;
  trialRecords: Record<string, TrialRecord>;
  achievements: string[];
}

export interface OpenWorldCallbacks {
  /** Low-frequency state; emitted only when something actually changed. */
  onSnapshot: (snapshot: WorldSnapshot) => void;
  /** High-frequency name labels; the host writes them straight to the DOM. */
  onLabels: (labels: ProjectedLabel[]) => void;
  onOpenEntity: (entityId: string) => void;
  /**
   * 本地场景预览（可选模式）里打开了一个候选细节。
   * 走独立通道：不进 `ENTITY_BY_ID`、不点亮、不写存档。
   */
  onOpenLocalScene?: (entry: LocalSceneEntry) => void;
}
