/**
 * 本地场景预览层：按玩家位置流式加载分块、就地实例化、就近交互。
 *
 * 与主世界完全解耦：
 *  - 只往 `scene` 里 add 自己的 InstancedMesh，不改 `models` / `colliders` /
 *    `modelById`，因此不进入 `ENTITY_BY_ID`、不写存档、不改 `TOTAL_ENTITIES`；
 *  - 摆放前用 `isSpotClear` 避让既有实体与平台，不干扰其他建模；
 *  - `undetermined` 分块永不加载；落点映射分块只计数、不产生可见入口。
 */

import * as THREE from 'three';
import { WORLD_CONFIG } from '../config';
import { GATE, HARBOR_CHUNK, gateBlocked, harborAction, harborArrival, harborLayout, harborParts, inBasin, localPoint } from './harbor';

function footprint(item: PlacedEntry) {
  const { blueprint, id } = item.entry;
  if (id === GATE || id === 'wg2a-0139') return 2.1;
  if (['wg2a-0039', 'wg2a-0088', 'wg2a-0237'].includes(id)) return 1.85;
  if (blueprint === 'gangway') return 2.25;
  if (blueprint === 'canopy') return 1.9;
  if (item.entry.batch1 && blueprint === 'marker') return 0.8;
  return radiusForBlueprint(blueprint, blueprint !== 'marker');
}
import { displayBlueprint, heightForBlueprint, partsForBlueprint, radiusForBlueprint, type LocalPartSpec } from './blueprints';
import { layoutChunk, sectorCentre, sectorReach, type LocalZoneAnchor, type PlacedEntry } from './layout';
import type { LocalSceneLoader } from './loader';
import type {
  LocalSceneChunkMeta,
  LocalSceneEntry,
  LocalSceneManifest,
  LocalSceneStats,
} from './types';

/** 玩家离扇区多近才去拉这个分块。 */
const LOAD_MARGIN = 18;
/** 超过这个距离就丢掉分块的摆放结果（数据仍留在 loader 的 LRU 里）。 */
const UNLOAD_MARGIN = 42;
/** 只有离玩家这么近的条目才会被实例化。 */
export const INSTANTIATE_RADIUS = 30;
/** 同时实例化的条目上限，防止候选细节淹没主世界。 */
export const MAX_ACTIVE = 96;
/** 流式调度间隔（秒）。 */
const TICK = 0.25;

interface LoadedChunk {
  meta: LocalSceneChunkMeta;
  placed: PlacedEntry[];
}

export interface LocalSceneLayerOptions {
  scene: THREE.Scene;
  loader: LocalSceneLoader;
  zones: Record<string, LocalZoneAnchor>;
  zoneIdAt: (x: number, z: number) => string;
  isSpotClear: (x: number, z: number, margin: number) => boolean;
  harborUrl?: string;
}

export class LocalSceneLayer {
  private readonly options: LocalSceneLayerOptions;
  private readonly group = new THREE.Group();
  private readonly material: THREE.MeshStandardMaterial;
  private readonly geometries = new Map<string, THREE.BufferGeometry>();
  private readonly meshes = new Map<string, THREE.InstancedMesh>();
  private readonly loaded = new Map<string, LoadedChunk>();
  private readonly loading = new Set<string>();
  private readonly placementZones = new Set<string>();
  private readonly ring: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;

  private manifest: LocalSceneManifest | null = null;
  private timer = TICK;
  private active: PlacedEntry[] = [];
  private signature = '';
  private target: PlacedEntry | null = null;
  private error: string | null = null;
  private disposed = false;
  private batch1Active = 0;
  private catalog: Awaited<ReturnType<typeof import('./harborModels').loadHarborModels>> | null = null;
  private modelRequested = false;
  private async loadModels() {
    const url = this.options.harborUrl;
    if (!url || this.modelRequested) return;
    this.modelRequested = true;
    try {
      const { loadHarborModels } = await import('./harborModels');
      const catalog = await loadHarborModels(url);
      if (this.disposed) { catalog.dispose(); return; }
      this.catalog = catalog;
      this.group.add(catalog.scene);
      this.paint(this.active);
    } catch (reason) {
      // Keep the procedural meshes and their controls usable on a failed download.
      console.warn('Harbor GLB unavailable', reason);
    }
  }

  private gateLift = 0;
  private gateOpen = false;
  private readonly lit = new Set<string>();
  private readonly lightMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });

  getTargetItem() { return this.target; }

  isOn(id: string) { return id === GATE ? this.gateOpen : this.lit.has(id); }

  toggle(id: string) {
    if (id !== this.target?.entry.id) return;
    if (id === GATE) this.gateOpen = !this.gateOpen;
    else if (harborAction(id) === 'light') {
      if (this.lit.has(id)) this.lit.delete(id); else this.lit.add(id);
      this.paint(this.active);
    }
  }

  // Only the preview adds these surfaces. Ladders, trials and the main save stay independent.
  deckHeight(x: number, z: number) {
    for (const item of this.active) {
      if (!item.entry.batch1 || item.entry.blueprint !== 'gangway') continue;
      const p = localPoint(item, x, z);
      if (Math.abs(p.x) <= 0.62 && Math.abs(p.z) <= 2.1) return 0.56;
    }
    return 0;
  }

  waterAt(x: number, z: number) {
    return !!this.catalog && inBasin(this.options.zones.world, x, z) && this.active.some(item => item.entry.id === GATE);
  }

  blocked(x: number, z: number, radius: number) {
    for (const item of this.active) {
      if (!item.entry.batch1) continue;
      if (item.entry.id === GATE && gateBlocked(item, x, z, this.gateLift, radius)) return true;
      const p = localPoint(item, x, z);
      if (item.entry.id === GATE && Math.abs(p.x + 2.553) < .59 + radius && Math.abs(p.z + .227) < .515 + radius) return true;
      if (['wg2a-0039', 'wg2a-0088', 'wg2a-0237'].includes(item.entry.id)
        && Math.abs(p.x) < 1.35 + radius && Math.abs(p.z) < 1.15 + radius) return true;
      if (item.entry.blueprint === 'gangway' && Math.abs(p.z) <= 2.1 && Math.abs(Math.abs(p.x) - 0.62) < 0.24) return true;
    }
    return false;
  }

  debugState() {
    return {
      modelReady: !!this.catalog, gateLift: this.gateLift, lights: [...this.lit], targetId: this.target?.entry.id ?? null,
      harbor: this.active.filter(item => item.entry.batch1).map(({ x, z, entry }) => ({ id: entry.id, x, z })),
    };
  }

  constructor(options: LocalSceneLayerOptions) {
    this.options = options;
    this.material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62, metalness: 0.18 });
    this.group.name = 'local-scene-preview';
    this.ring = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.05, 40),
      new THREE.MeshBasicMaterial({ color: 0xffd27d, transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
    );
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.position.y = 0.5;
    this.ring.visible = false;
    this.group.add(this.ring);
    options.scene.add(this.group);
  }

  /** 拉 manifest；失败只记错误，不影响主世界。 */
  async init(): Promise<void> {
    try {
      this.manifest = await this.options.loader.loadManifest();
    } catch (reason) {
      this.error = reason instanceof Error ? reason.message : String(reason);
    }
  }

  getTarget(): LocalSceneEntry | null {
    return this.target ? this.target.entry : null;
  }

  getTargetPosition(): { x: number; z: number } | null {
    return this.target ? { x: this.target.x, z: this.target.z } : null;
  }

  /** 立即重排（读档 / 传送后调用）。 */
  forceRefresh(): void {
    this.timer = TICK;
  }

  update(x: number, z: number, dt: number): void {
    if (this.disposed || !this.manifest) return;
    this.catalog?.animate(dt);
    const before = this.gateLift;
    const next = this.gateOpen ? Math.min(1, before + dt * 1.6) : Math.max(0, before - dt * 1.6);
    if (before !== next) {
      const gate = this.active.find(item => item.entry.id === GATE);
      if (gate && next < before && gateBlocked(gate, x, z, next, 0.55)) this.gateOpen = true;
      else this.gateLift = next;
      if (gate) {
        if (this.catalog) this.catalog.show(this.active, this.gateLift, this.lit);
        else this.paint(this.active);
      }
    }
    this.timer += dt;
    if (this.timer < TICK) return;
    this.timer = 0;
    this.stream(x, z);
  }

  /* ── streaming ── */

  private stream(x: number, z: number): void {
    const manifest = this.manifest;
    if (!manifest) return;

    for (const meta of manifest.chunks) {
      if (!meta.instantiable || !meta.sector) continue;
      const zone = this.options.zones[meta.zone];
      if (!zone) continue;
      const centre = sectorCentre(meta, zone);
      const reach = sectorReach(meta, zone);
      const arrival = harborArrival(zone);
      const distance = Math.min(Math.hypot(centre.x - x, centre.z - z),
        meta.id === HARBOR_CHUNK ? Math.hypot(arrival.x - x, arrival.z - z) - 12 : Infinity);
      const key = meta.id;
      if (distance <= reach + LOAD_MARGIN) {
        if (!this.loaded.has(key) && !this.loading.has(key)) this.loadChunk(meta, zone);
      } else if (distance > reach + UNLOAD_MARGIN && this.loaded.has(key)) {
        this.loaded.delete(key);
      }
    }

    this.streamPlacements(x, z);
    this.rebuild(x, z);
  }

  private loadChunk(meta: LocalSceneChunkMeta, zone: LocalZoneAnchor): void {
    this.loading.add(meta.id);
    this.options.loader.loadChunk(meta)
      .then((chunk) => {
        this.loading.delete(meta.id);
        if (this.disposed) return;
        const slots = meta.id === HARBOR_CHUNK ? harborLayout(chunk.entries, zone) : [];
        const placed = [...slots, ...layoutChunk(meta, chunk.entries, zone).filter(item => !item.entry.batch1)].map(item => ({
          ...item, entry: { ...item.entry, blueprint: displayBlueprint(item.entry) },
        })).filter((item) => (
          this.options.isSpotClear(item.x, item.z, footprint(item) + 0.6)
        ));
        this.loaded.set(meta.id, { meta, placed });
      })
      .catch((reason) => {
        this.loading.delete(meta.id);
        this.error = reason instanceof Error ? reason.message : String(reason);
      });
  }

  private streamPlacements(x: number, z: number): void {
    const manifest = this.manifest;
    if (!manifest) return;
    const zoneId = this.options.zoneIdAt(x, z);
    if (this.placementZones.has(zoneId)) return;
    const meta = manifest.placements.find((item) => item.zone === zoneId);
    if (!meta) return;
    this.placementZones.add(zoneId);
    this.options.loader.loadPlacements(meta).catch((reason) => {
      this.placementZones.delete(zoneId);
      this.error = reason instanceof Error ? reason.message : String(reason);
    });
  }

  /* ── instancing ── */

  private rebuild(x: number, z: number): void {
    const near: Array<{ item: PlacedEntry; distance: number }> = [];
    for (const chunk of this.loaded.values()) {
      for (const item of chunk.placed) {
        const distance = Math.hypot(item.x - x, item.z - z);
        if (distance <= INSTANTIATE_RADIUS) near.push({ item, distance });
      }
    }
    near.sort((a, b) => Number(b.item.entry.batch1) - Number(a.item.entry.batch1) || a.distance - b.distance);
    const active: PlacedEntry[] = [];
    // 优先保留附近的实体模型，避免密集扇区相邻物件穿插。
    const occupied: Array<{ x: number; z: number; radius: number }> = [];
    for (const detailed of [true, false]) {
      for (const { item } of near) {
        if (active.length >= MAX_ACTIVE) break;
        if ((item.entry.batch1 || item.entry.blueprint !== 'marker') !== detailed) continue;
        const radius = footprint(item);
        if (occupied.some(p => (p.x - item.x) ** 2 + (p.z - item.z) ** 2 < (p.radius + radius + 0.2) ** 2)) continue;
        occupied.push({ x: item.x, z: item.z, radius });
        active.push(item);
      }
    }

    const signature = active.map((item) => item.entry.id).join(',');
    if (signature !== this.signature) {
      this.signature = signature;
      this.active = active;
      this.batch1Active = active.filter((item) => item.entry.batch1).length;
      if (this.batch1Active) void this.loadModels();
      this.paint(active);
    }

    let best: PlacedEntry | null = null;
    let bestGap = Infinity;
    for (const item of active) {
      const radius = footprint(item);
      const gap = Math.hypot(item.x - x, item.z - z) - radius;
      if (gap < WORLD_CONFIG.interactionRange && gap < bestGap) {
        bestGap = gap;
        best = item;
      }
    }
    this.target = best;
    if (best) {
      const radius = footprint(best);
      this.ring.position.set(best.x, 0.5, best.z);
      this.ring.scale.setScalar(Math.max(0.8, radius * 1.1));
      this.ring.visible = true;
    } else {
      this.ring.visible = false;
    }
  }

  private geometryFor(spec: LocalPartSpec): THREE.BufferGeometry {
    const key = `${spec.shape}:${spec.size.join(',')}`;
    const cached = this.geometries.get(key);
    if (cached) return cached;
    let geometry: THREE.BufferGeometry;
    switch (spec.shape) {
      case 'cylinder':
        geometry = new THREE.CylinderGeometry(spec.size[0], spec.size[1], spec.size[2], 12);
        break;
      case 'cone':
        geometry = new THREE.ConeGeometry(spec.size[0], spec.size[2] ?? spec.size[1], 12);
        break;
      case 'sphere':
        geometry = new THREE.SphereGeometry(spec.size[0], 14, 10);
        break;
      case 'torus':
        geometry = new THREE.TorusGeometry(spec.size[0], spec.size[1], 6, 20);
        break;
      default:
        geometry = new THREE.BoxGeometry(spec.size[0], spec.size[1], spec.size[2]);
        break;
    }
    this.geometries.set(key, geometry);
    return geometry;
  }

  private meshFor(kind: string, detailed: boolean, partIndex: number, spec: LocalPartSpec): THREE.InstancedMesh {
    const key = `${kind}|${detailed ? 1 : 0}|${partIndex}`;
    const cached = this.meshes.get(key);
    if (cached) return cached;
    const mesh = new THREE.InstancedMesh(this.geometryFor(spec), spec.color === 0xffdf80 ? this.lightMaterial : this.material, MAX_ACTIVE);
    mesh.count = 0;
    mesh.castShadow = detailed;
    mesh.receiveShadow = true;
    mesh.frustumCulled = true;
    mesh.name = `local-scene:${key}`;
    this.meshes.set(key, mesh);
    this.group.add(mesh);
    return mesh;
  }

  private paint(active: PlacedEntry[]): void {
    this.catalog?.show(active, this.gateLift, this.lit);
    for (const mesh of this.meshes.values()) mesh.count = 0;
    const offset = new THREE.Vector3();
    const euler = new THREE.Euler();
    const local = new THREE.Matrix4();
    const world = new THREE.Matrix4();
    const quaternion = new THREE.Quaternion();
    const one = new THREE.Vector3(1, 1, 1);
    const color = new THREE.Color();

    for (const item of active) {
      const { entry } = item;
      if (this.catalog && entry.batch1) continue;
      const detailed = entry.blueprint !== 'marker';
      const zone = this.options.zones[entry.zone];
      const accent = zone ? new THREE.Color(0x79f7e7) : new THREE.Color(0x8f98b8);
      const custom = entry.batch1 ? harborParts(entry.id, this.gateLift, this.lit.has(entry.id)) : null;
      const parts = custom ?? (entry.id === 'wg2a-0285'
        ? [...partsForBlueprint('canopy', true), ...partsForBlueprint('bench', true)]
        : partsForBlueprint(entry.blueprint, detailed));
      const baseY = 0.45;
      parts.forEach((spec, partIndex) => {
        const kind = entry.batch1 ? entry.id + (spec.color === 0xffdf80 ? '-lit' : '') : entry.blueprint;
        const mesh = this.meshFor(kind, detailed, partIndex, spec);
        if (mesh.count >= MAX_ACTIVE) return;
        world.compose(new THREE.Vector3(item.x, baseY, item.z), quaternion.setFromEuler(euler.set(0, item.yaw, 0)), one);
        offset.set(spec.offset[0], spec.offset[1], spec.offset[2]);
        local.compose(offset, quaternion.setFromEuler(euler.set(...(spec.rotation ?? [0, 0, 0]))), one);
        mesh.setMatrixAt(mesh.count, world.clone().multiply(local));
        if (spec.accent) color.copy(accent).multiplyScalar(detailed ? 0.95 : 0.6);
        else color.setHex(spec.color ?? 0x4a5172);
        mesh.setColorAt(mesh.count, color);
        mesh.count += 1;
      });
    }
    for (const mesh of this.meshes.values()) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.count) mesh.computeBoundingSphere();
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }

  /* ── reporting ── */

  stats(): LocalSceneStats {
    const manifest = this.manifest;
    const loader = this.options.loader.stats();
    return {
      enabled: true,
      indexedChunks: manifest ? manifest.chunks.length : 0,
      indexedEntries: manifest ? manifest.counts.details : 0,
      loadedChunks: loader.chunks,
      loadedEntries: loader.entries,
      instantiated: this.active.length,
      interactable: this.target ? 1 : 0,
      batch1Instantiated: this.batch1Active,
      pendingChunks: manifest ? manifest.chunks.filter((chunk) => !chunk.instantiable).length : 0,
      placementChunksLoaded: loader.placementChunks,
      placementRowsLoaded: loader.placementRows,
      error: this.error,
    };
  }

  /** 调试 / 测试钩子：当前已实例化条目的 id。 */
  activeIds(): string[] {
    return this.active.map((item) => item.entry.id);
  }

  /** 调试 / 测试钩子：目标条目高度（标签锚点）。 */
  targetHeight(): number {
    if (!this.target) return 0;
    return heightForBlueprint(this.target.entry.blueprint, this.target.entry.blueprint !== 'marker');
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.catalog?.dispose();
    this.catalog = null;
    this.options.scene.remove(this.group);
    for (const mesh of this.meshes.values()) mesh.dispose();
    for (const geometry of this.geometries.values()) geometry.dispose();
    this.ring.geometry.dispose();
    this.ring.material.dispose();
    this.lightMaterial.dispose();
    this.material.dispose();
    this.meshes.clear();
    this.geometries.clear();
    this.loaded.clear();
    this.active = [];
    this.target = null;
    this.options.loader.reset();
  }
}
