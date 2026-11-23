import type * as THREE from 'three';

export type GamePhase = 'title' | 'playing' | 'paused' | 'victory' | 'gameover';
export type Quality = 'high' | 'low';
export type DistrictId = 'miia' | 'world' | 'stories' | 'characters' | 'math' | 'playground' | 'ai' | 'other';

export interface DistrictDefinition {
  id: DistrictId;
  label: string;
  caption: string;
  description: string;
  route: string;
  color: number;
  cssColor: string;
  angle: number;
  x: number;
  z: number;
}

export interface DistrictProgress {
  id: DistrictId;
  collected: number;
  total: number;
  enemies: number;
  synced: boolean;
}

export interface GameSnapshot {
  phase: GamePhase;
  health: number;
  maxHealth: number;
  energy: number;
  inspiration: number;
  collected: number;
  totalShards: number;
  synced: number;
  currentDistrict: DistrictId | 'hub';
  prompt: string;
  notification: string;
  notificationKey: number;
  muted: boolean;
  quality: Quality;
  mapOpen: boolean;
  hasSave: boolean;
  elapsed: number;
  bestTime: number | null;
  won: boolean;
  playerX: number;
  playerZ: number;
  yaw: number;
  districts: DistrictProgress[];
}

export interface SaveData {
  version: 2;
  collectedIds: string[];
  syncedIds: DistrictId[];
  defeatedIds: string[];
  inspiration: number;
  health: number;
  energy: number;
  playerX: number;
  playerZ: number;
  elapsed: number;
  won: boolean;
  bestTime: number | null;
}

export interface EnemyEntity {
  id: string;
  district: DistrictId;
  kind: 'chaser' | 'skitter' | 'guardian';
  group: THREE.Group;
  body: THREE.Mesh;
  ring: THREE.Mesh;
  x: number;
  z: number;
  homeX: number;
  homeZ: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  attackCooldown: number;
  age: number;
  hitFlash: number;
  charge: number;
}

export interface ShardEntity {
  id: string;
  district: DistrictId;
  mesh: THREE.Mesh;
  x: number;
  z: number;
  baseY: number;
  collected: boolean;
  phase: number;
}

export interface BeaconEntity {
  district: DistrictId;
  group: THREE.Group;
  orb: THREE.Mesh;
  ring: THREE.Mesh;
  glow: THREE.Sprite;
  activeMaterial: THREE.MeshStandardMaterial;
  dormantMaterial: THREE.MeshStandardMaterial;
  synced: boolean;
  channel: number;
}

export interface OpenWorldCallbacks {
  onSnapshot: (snapshot: GameSnapshot) => void;
  onNavigate: (route: string) => void;
}
