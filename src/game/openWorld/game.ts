import * as THREE from 'three';
import { AudioSystem } from './audio';
import { ENTITIES, ENTITIES_BY_ZONE, ENTITY_BY_ID, TOTAL_ENTITIES, ZONES, ZONE_BY_ID } from './atlas';
import { newlyUnlocked, type AchievementStats } from './achievements';
import { PLATFORMS, SHARDS, TOTAL_SHARDS } from './collectibles';
import { PHYSICS_CONFIG, PLAY_CONFIG, WORLD_CONFIG } from './config';
import { Effects } from './effects';
import { GameLoop } from './engine';
import { FLOW_GRACE, flowAfterAction, flowAfterIdle, flowMultiplier, type FlowAction } from './flow';
import { Input } from './input';
import { harborAction, harborArrival, toWorld } from './localScene/harbor';
import { LocalSceneLayer } from './localScene/layer';
import { createLocalSceneLoader, isLocalSceneEnabled } from './localScene/loader';
import type { LocalSceneEntry } from './localScene/types';
import type { DonghaiWalk } from './localScene/donghai/walk';
import type { Place, TripListener } from './localScene/donghai/travel';
import {loadQichaoBridge,isPendingQichaoReturn,type LocalPortPosition} from './qichaoTravel';
import { UPGRADE_BY_ID, upgradeBlocker } from './progression';
import { drawCommission, isWrongAnswer } from './quests';
import { clearSave, defaultSave, loadSave, writeQuality, writeSave } from './storage';
import { TRIAL_BY_ID, gateReached, medalForTime, trialBlocker } from './trials';
import { clubTransition, clubView, destination, emptyClub, nearby, type ClubAction } from './boardClub';
import { OpenWorldScene } from './world';
import { invalidateTreeGpu, sessionGraphicsQuality, graphicsPixelRatio } from './gpuLifetime';
import type {
  Commission,
  Difficulty,
  EntityModel,
  MeteorState,
  OpenWorldCallbacks,
  ProjectedLabel,
  Quality,
  SaveData,
  TrialRecord,
  TrialState,
  UpgradeId,
  WorldPhase,
  WorldSnapshot,
  ZoneId,
  ZoneProgress,
} from './types';

declare global {
  interface Window { __GAME_READY__?: boolean }
}

const PLAYER_RADIUS = 0.55;
const WALK_BOUNDS = WORLD_CONFIG.worldRadius - 3;
const JUMP_KEY = 'Space';
const SCAN_KEY = 'KeyF';

export class OpenWorldGame {
  private readonly canvas: HTMLCanvasElement;
  private readonly callbacks: OpenWorldCallbacks;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly camera = new THREE.PerspectiveCamera(58, 1, 0.1, 900);
  private readonly world = new OpenWorldScene();
  private readonly input: Input;
  private readonly audio = new AudioSystem();
  private readonly effects: Effects;
  private readonly loop: GameLoop;
  private readonly raycaster = new THREE.Raycaster();
  private readonly player = new THREE.Group();
  private readonly playerBody: THREE.Mesh;
  private readonly playerHalo: THREE.Mesh;
  private readonly playerResources: Array<{ dispose: () => void }> = [];
  private readonly projected = new THREE.Vector3();

  private phase: WorldPhase = 'title';
  private quality: Quality;
  private yaw = 0;
  private pitch = 0.46;
  private cameraDistance: number = WORLD_CONFIG.cameraDistance;
  private walkCycle = 0;
  private dashTimer = 0;
  private dashCooldown = 0;
  private elapsed = 0;
  private time = 0;
  private autosaveTimer = 0;
  private snapshotTimer = 0;
  private notificationTimer = 0;
  private notification = '';
  private notificationKey = 0;
  private targetId: string | null = null;
  private panelId: string | null = null;
  /** Optional local scene preview; null unless `?localScene` is present. */
  private localScene: LocalSceneLayer | null = null;
  // The legacy atlas remains available only to the existing verification harness.
  private readonly nativeOnly = !new URLSearchParams(window.location.search).has('verify');
  private tripToken = 0;
  private tripListener?: TripListener;
  district?: DonghaiWalk;
  private localTargetId: string | null = null;
  private localPanelId: string | null = null;
  private seatedAt: string | null = null;
  private readonly feet: THREE.Mesh[] = [];
  private mapOpen = false;
  private hasSave: boolean;
  private zone: ZoneId = 'hub';
  private readonly visited = new Set<string>();
  private readonly favorites = new Set<string>();
  private disposed = false;

  /* ── gameplay state ── */
  private difficulty: Difficulty = 'standard';
  private stardust = 0;
  private readonly shards = new Set<string>();
  private readonly upgrades = new Set<UpgradeId>();
  private readonly completedZones = new Set<ZoneId>();
  private commission: Commission | null = null;
  private readonly recentTargets = new Set<string>();
  private streak = 0;
  private bestStreak = 0;
  private solved = 0;
  private meteor: MeteorState | null = null;
  private meteorTimer: number = PLAY_CONFIG.meteorInterval.standard;
  private scanCooldown = 0;
  private scanReveal = 0;
  private scanReach = 0;
  private velocityY = 0;
  private onGround = true;
  private airJumps = 0;
  private gliding = false;
  private seed = 987654321;
  /* ── flow / trials / achievements ── */
  private flow = 0;
  private flowIdle = 0;
  private trial: TrialState | null = null;
  private boardClub = emptyClub();
  private readonly trialRecords: Record<string, TrialRecord> = {};
  private readonly achievements = new Set<string>();
  private achievementBanner: string | null = null;
  private meteors = 0;
  private peakHeight = 0;
  private glideSeconds = 0;
  private peakFlow = 0;
  private airSeconds = 0;
  private airClock = 0;
  private graphicsLost=false;
  private graphicsLosses=0;
  private graphicsRestores=0;
  private completeQichaoReturn?:()=>void;

  constructor(canvas: HTMLCanvasElement, callbacks: OpenWorldCallbacks, initialQuality: Quality) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.quality = sessionGraphicsQuality(initialQuality,isPendingQichaoReturn(window.location.search));
    this.hasSave = loadSave() !== null;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: this.quality === 'high', preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    // 高分屏清晰度与 GPU 负载折中：像素比封顶 2（WG5-010）。
    // resize() applies the actual high/low pixel budget before the first frame.
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.effects = new Effects(this.world.scene);
    this.input = new Input(canvas);
    this.input.onClick = (x, y) => this.handleClick(x, y);

    const visual = this.buildPlayer();
    this.playerBody = visual.body;
    this.playerHalo = visual.halo;
    this.world.scene.add(this.player);

    this.applySave(this.nativeOnly ? (loadSave() ?? defaultSave()) : defaultSave());
    this.applyGraphicsQuality(this.quality);

    // 可选的本地场景预览：默认关闭，只有 URL 带 `?localScene` 才启用。
    // 只往场景里加自己的实例化网格，不进 ENTITY_BY_ID、不写存档。
    if (!this.nativeOnly && isLocalSceneEnabled(window.location.search)) {
      const base = new URL('/local-scene', document.baseURI).toString();
      const loader = createLocalSceneLoader(base, (url) => fetch(url));
      const layer = new LocalSceneLayer({
        harborUrl: base + '/donghai/port-legacy.glb',
        scene: this.world.scene,
        loader,
        zones: Object.fromEntries(ZONES.map((zone) => [zone.id, { x: zone.x, z: zone.z, radius: zone.radius }])),
        zoneIdAt: (x, z) => this.zoneAt(x, z),
        isSpotClear: (x, z, margin) => this.world.isSpotClear(x, z, margin),
      });
      this.localScene = layer;
      void layer.init();
    }

    this.loop = new GameLoop({ update: (dt) => this.update(dt), render: () => this.render() });
    this.resize();
    window.addEventListener('resize', this.resize);
    document.addEventListener('visibilitychange', this.onVisibility);
    this.canvas.addEventListener('webglcontextlost',this.onGraphicsLost);
    this.canvas.addEventListener('webglcontextrestored',this.onGraphicsRestored);
    this.loop.start();
    this.emitSnapshot();
  }

  /* ── construction ── */

  private buildPlayer(): { body: THREE.Mesh; halo: THREE.Mesh } {
    const track = <T extends { dispose: () => void }>(resource: T): T => {
      this.playerResources.push(resource);
      return resource;
    };
    const bodyMaterial = track(new THREE.MeshStandardMaterial({ color: 0x80f4e4, emissive: 0x1b8d8a, emissiveIntensity: 0.75, roughness: 0.32, metalness: 0.42 }));
    const paleMaterial = track(new THREE.MeshStandardMaterial({ color: 0xe7f3ff, roughness: 0.28, metalness: 0.28 }));
    const darkMaterial = track(new THREE.MeshStandardMaterial({ color: 0x10182b, emissive: 0x176f80, emissiveIntensity: 0.7, roughness: 0.18, metalness: 0.72 }));
    const glowMaterial = track(new THREE.MeshBasicMaterial({ color: 0x9dfff1 }));
    const body = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.43, 0.72, 5, 10)), bodyMaterial);
    body.position.y = 1.02;
    body.castShadow = true;
    this.player.add(body);
    const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.52, 16, 12)), paleMaterial);
    head.position.y = 1.93;
    head.castShadow = true;
    this.player.add(head);
    const visor = new THREE.Mesh(track(new THREE.BoxGeometry(0.65, 0.22, 0.12)), darkMaterial);
    visor.position.set(0, 1.94, -0.46);
    this.player.add(visor);
    const halo = new THREE.Mesh(track(new THREE.TorusGeometry(0.65, 0.045, 5, 28)), glowMaterial);
    halo.position.y = 2.68;
    halo.rotation.x = Math.PI / 2;
    this.player.add(halo);
    for (const side of [-1, 1]) {
      const foot = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.15, 0.32, 3, 7)), darkMaterial);
      foot.position.set(side * 0.25, 0.27, 0);
      foot.castShadow = true;
      this.feet.push(foot);
      this.player.add(foot);
      const ear = new THREE.Mesh(track(new THREE.ConeGeometry(0.16, 0.45, 5)), bodyMaterial);
      ear.position.set(side * 0.35, 2.43, 0);
      ear.rotation.z = side * -0.28;
      this.player.add(ear);
    }
    return { body, halo };
  }

  /* ── session control ── */

  startNew(): void {
    clearSave();
    this.applySave(defaultSave());
    this.beginPlay();
  }

  continueSaved(): void {
    const save = loadSave();
    if (!save) {
      this.startNew();
      return;
    }
    this.applySave(save);
    this.beginPlay();
  }

  private beginPlay(): void {
    this.stand();
    this.phase = 'playing';
    this.mapOpen = false;
    this.panelId = null;
    this.localPanelId = null;
    this.input.setEnabled(true);
    this.audio.unlock();
    this.audio.startMusic();
    if (!this.commission) this.nextCommission();
    this.localScene?.forceRefresh();
    this.emitSnapshot();
  }

  pause(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.save();
    this.emitSnapshot();
  }

  resume(): void {
    if (this.phase !== 'paused') return;
    this.phase = 'playing';
    this.emitSnapshot();
  }

  returnToTitle(): void {
    this.save();
    this.stand();
    this.phase = 'title';
    this.mapOpen = false;
    this.panelId = null;
    this.abortTrial(true);
    this.world.setActive(null);
    this.targetId = null;
    this.input.setEnabled(true);
    this.emitSnapshot();
  }

  toggleMute(): void {
    this.audio.toggleMute();
    this.emitSnapshot();
  }

  private applyGraphicsQuality(quality: Quality): void {
    this.quality = quality;
    this.renderer.shadowMap.enabled = quality === 'high';
    this.world.setQuality(quality);
  }

  setQuality(quality: Quality): void {
    this.applyGraphicsQuality(quality);
    this.resize();
    writeQuality(quality); // Only an explicit user choice persists.
    this.emitSnapshot();
  }

  setDifficulty(difficulty: Difficulty): void {
    if (this.difficulty === difficulty) return;
    this.difficulty = difficulty;
    if (!this.meteor) this.meteorTimer = Math.min(this.meteorTimer, PLAY_CONFIG.meteorInterval[difficulty]);
    this.save();
    this.emitSnapshot();
  }

  toggleMap(): void {
    if (this.phase !== 'playing') return;
    this.mapOpen = !this.mapOpen;
    this.emitSnapshot();
  }

  closeMap(): void {
    if (!this.mapOpen) return;
    this.mapOpen = false;
    this.emitSnapshot();
  }

  setVirtualMove(x: number, z: number): void {
    this.input.setVirtualMove(x, z);
  }

  /** Jump, used by the on-screen touch buttons. */
  pressJump(): void {
    this.input.trigger(JUMP_KEY);
  }

  /* ── entities ── */

  /** Opens a panel for an entity the visitor is standing next to. */
  openEntity(id: string): void {
    const model = this.world.modelById.get(id);
    if (!model || this.phase !== 'playing') return;
    const { entity } = model;
    const firstVisit = !this.visited.has(id);
    if (firstVisit) {
      this.visited.add(id);
      this.world.setVisited(id, true);
      this.audio.setProgress(this.visited.size / TOTAL_ENTITIES);
      const gained = this.addStardust(PLAY_CONFIG.visitReward);
      this.gainFlow('visit');
      this.notify(`已点亮 ${this.visited.size} / ${TOTAL_ENTITIES}\u3000+${gained} 星尘`);
      this.checkZoneComplete(entity.zone);
      this.save();
    }
    this.judgeCommission(entity.id);
    this.panelId = id;
    this.mapOpen = false;
    this.input.setEnabled(false);
    this.audio.sfx('pickup');
    const zone = ZONE_BY_ID[entity.zone];
    this.effects.burst(entity.x, 2.2, entity.z, zone.color, 18, 4.5);
    this.emitSnapshot();
    this.callbacks.onOpenEntity(id);
  }

  /** Remote panels are for browsing. Matches and rewards require a physical visit. */
  actOnClub(entityId: string, action: ClubAction) {
    if (this.disposed || this.graphicsLost || this.phase !== 'playing' || this.trial || this.panelId !== entityId ||
        !nearby(ENTITY_BY_ID[entityId],this.player.position.x,this.player.position.z)) return false;
    const change = clubTransition(this.boardClub, entityId, action);
    if (!change) return false;
    this.boardClub = change.next;
    if (change.reward) {
      const gained = this.addStardust(change.reward);
      this.notify(`棋局首胜\u3000+${gained} 星尘`);
      this.audio.sfx('win');
    }
    this.save();
    this.emitSnapshot();
    return true;
  }

  /** Opens an entity from the atlas; only lit-up destinations may be opened remotely. */
  remoteOpen(id: string): boolean {
    if (!this.visited.has(id)) return false;
    this.openEntity(id);
    return true;
  }

  /** Stardust needed to teleport to an entity, or 0 when it is already lit up. */
  warpCost(id: string): number {
    return this.visited.has(id) ? 0 : PLAY_CONFIG.warpCost;
  }

  closePanel(): void {
    if (!this.panelId && !this.localPanelId) return;
    this.panelId = null;
    this.localPanelId = null;
    this.input.setEnabled(true);
    this.audio.sfx('ui');
    this.emitSnapshot();
  }

  toggleFavorite(id: string): boolean {
    if (!ENTITY_BY_ID[id]) return false;
    const next = !this.favorites.has(id);
    if (next) this.favorites.add(id); else this.favorites.delete(id);
    this.save();
    return next;
  }

  isFavorite(id: string): boolean {
    return this.favorites.has(id);
  }

  isVisited(id: string): boolean {
    return this.visited.has(id);
  }

  /** Moves the visitor next to an entity and turns the camera towards it. */
  travelTo(id: string): boolean {
    const entity = ENTITY_BY_ID[id];
    if (!entity || this.phase !== 'playing') return false;
    const cost = this.warpCost(id);
    if (cost > 0) {
      if (this.stardust < cost) {
        this.notify(`跃迁需要 ${cost} 星尘，还差 ${cost - this.stardust}`);
        this.emitSnapshot();
        return false;
      }
      this.stardust -= cost;
      this.notify(`跃迁 −${cost} 星尘`);
    }
    const zone = ZONE_BY_ID[entity.zone];
    let dx = zone.x - entity.x;
    let dz = zone.z - entity.z;
    const length = Math.hypot(dx, dz);
    if (length < 0.01) { dx = 0; dz = 1; } else { dx /= length; dz /= length; }
    this.stand();
    const reach = entity.radius + WORLD_CONFIG.interactionRange - 0.5;
    this.player.position.set(entity.x + dx * reach, PHYSICS_CONFIG.groundY, entity.z + dz * reach);
    this.velocityY = 0;
    this.onGround = true;
    this.yaw = Math.atan2(this.player.position.x - entity.x, this.player.position.z - entity.z);
    this.mapOpen = false;
    this.panelId = null;
    this.localPanelId = null;
    this.input.setEnabled(true);
    this.audio.sfx('dash');
    this.effects.burst(this.player.position.x, 1.4, this.player.position.z, zone.color, 14, 4);
    this.localScene?.forceRefresh();
    this.save();
    this.emitSnapshot();
    return true;
  }

  travelToZone(zoneId: ZoneId): void {
    const zone = ZONE_BY_ID[zoneId];
    if (!zone || this.phase !== 'playing') return;
    this.stand();
    if (zoneId === 'hub') {
      this.player.position.set(0, PHYSICS_CONFIG.groundY, 15);
      this.yaw = 0;
    } else {
      const reach = zone.radius - 6;
      this.player.position.set(zone.x + Math.sin(zone.angle) * reach, PHYSICS_CONFIG.groundY, zone.z - Math.cos(zone.angle) * reach);
      this.yaw = Math.atan2(this.player.position.x - zone.x, this.player.position.z - zone.z);
    }
    this.velocityY = 0;
    this.onGround = true;
    this.mapOpen = false;
    this.panelId = null;
    this.localPanelId = null;
    this.input.setEnabled(true);
    this.audio.sfx('dash');
    this.localScene?.forceRefresh();
    this.emitSnapshot();
  }

  /* ── progression ── */

  buyUpgrade(id: UpgradeId): boolean {
    const upgrade = UPGRADE_BY_ID[id];
    if (!upgrade || this.phase !== 'playing') return false;
    if (upgradeBlocker(this.upgrades, this.stardust, upgrade)) return false;
    this.stardust -= upgrade.cost;
    this.upgrades.add(id);
    this.audio.sfx('sync');
    this.notify(`已解锁「${upgrade.name.zh}」`);
    this.save();
    this.emitSnapshot();
    return true;
  }

  rerollCommission(): void {
    if (!this.commission) return;
    this.recentTargets.add(this.commission.targetId);
    this.streak = 0;
    this.nextCommission();
    this.audio.sfx('ui');
    this.emitSnapshot();
  }

  /** Fires the scan pulse; returns false when it is locked or still cooling down. */
  triggerScan(): boolean {
    if (this.phase !== 'playing' || !this.upgrades.has('scan') || this.scanCooldown > 0) return false;
    this.scanReach = this.upgrades.has('scanPlus') ? PLAY_CONFIG.scanRadiusUpgraded : PLAY_CONFIG.scanRadius;
    this.scanReveal = PLAY_CONFIG.scanRevealSeconds;
    this.scanCooldown = this.upgrades.has('scanPlus') ? PLAY_CONFIG.scanCooldownUpgraded : PLAY_CONFIG.scanCooldown;
    this.world.triggerScan(this.player.position.x, this.player.position.z, this.scanReach);
    this.audio.sfx('pulse');
    this.effects.pulse(this.player.position.x, 0.6, this.player.position.z);
    this.emitSnapshot();
    return true;
  }

  private addStardust(base: number): number {
    const gained = Math.max(1, Math.round(base * PLAY_CONFIG.difficultyScale[this.difficulty] * flowMultiplier(this.flow)));
    this.stardust += gained;
    return gained;
  }

  /** Feeds the flow meter and resets the idle clock. */
  private gainFlow(action: FlowAction): void {
    this.flow = flowAfterAction(this.flow, action);
    this.flowIdle = 0;
    if (this.flow > this.peakFlow) this.peakFlow = this.flow;
  }

  private penalize(amount: number, reason: string): void {
    if (this.difficulty !== 'hard') return;
    const lost = Math.min(this.stardust, amount);
    this.stardust -= lost;
    if (lost > 0) this.notify(`${reason}\u3000−${lost} 星尘`);
  }

  private nextCommission(): void {
    const drawn = drawCommission(this.visited, this.recentTargets, () => this.random());
    if (this.recentTargets.size > 24) this.recentTargets.clear();
    this.commission = drawn;
  }

  private judgeCommission(entityId: string): void {
    const commission = this.commission;
    if (!commission) return;
    const entity = ENTITY_BY_ID[entityId];
    if (!entity) return;
    if (entityId === commission.targetId) {
      const bonus = PLAY_CONFIG.commissionStreakBonus * Math.min(this.streak, PLAY_CONFIG.commissionMaxStreak);
      const gained = this.addStardust(commission.reward + bonus);
      this.gainFlow('commission');
      this.streak += 1;
      this.solved += 1;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      this.audio.sfx('win');
      this.notify(`委托完成\u3000+${gained} 星尘${this.streak > 1 ? `\u3000连击 ×${this.streak}` : ''}`);
      this.recentTargets.add(commission.targetId);
      this.nextCommission();
      return;
    }
    // An invited visit has its own objective. It can satisfy a commission but cannot break its streak.
    const invite = this.boardClub.active;
    if (invite && (entityId === invite.host || entityId === destination(invite))) return;
    if (!isWrongAnswer(commission, entity)) return;
    if (this.difficulty !== 'relaxed') this.streak = 0;
    this.penalize(PLAY_CONFIG.hardPenalty, '认错了目标');
    if (this.difficulty === 'relaxed') this.notify('不是这位，再读读线索');
  }

  private checkZoneComplete(zoneId: ZoneId): void {
    if (this.completedZones.has(zoneId)) return;
    const list = ENTITIES_BY_ZONE[zoneId];
    if (list.length === 0) return;
    for (const entity of list) if (!this.visited.has(entity.id)) return;
    this.completedZones.add(zoneId);
    this.world.setZoneComplete(zoneId, true);
    const gained = this.addStardust(PLAY_CONFIG.zoneBonus);
    this.gainFlow('zone');
    const zone = ZONE_BY_ID[zoneId];
    this.audio.sfx('sync');
    this.notify(`「${zone.label.zh}」全部点亮\u3000+${gained} 星尘`);
    this.effects.pulse(zone.x, 0.7, zone.z, zone.color);
  }

  /* ── simulation ── */

  private update(dt: number): void {
    if (this.disposed) return;
    if (this.tripListener) {
      this.district?.update(dt, this.quality === 'low', this.audio.muted);
      return;
    }
    if (this.nativeOnly) return;
    // Reading a panel suspends the simulation as well as the scene behind it.
    if (this.panelId || this.localPanelId) return;
    this.time += dt;

    if (this.phase === 'title') {
      if (this.input.consumeAction(JUMP_KEY) || this.input.consumeAction('Enter')) {
        if (this.hasSave) this.continueSaved(); else this.startNew();
      }
      this.input.consumeLook();
      this.world.update(this.time, dt);
      this.effects.update(dt);
      return;
    }

    if (this.phase === 'paused') {
      if (this.input.consumeAction('Escape') || this.input.consumeAction('KeyP')) this.resume();
      return;
    }

    if (this.input.consumeAction('Escape') || this.input.consumeAction('KeyP')) {
      if (this.mapOpen) this.closeMap(); else this.pause();
      return;
    }
    if (this.input.consumeAction('KeyM')) this.toggleMap();
    if (this.mapOpen) {
      this.input.consumeLook();
      this.input.consumeZoom();
      return;
    }

    this.elapsed += dt;
    this.autosaveTimer += dt;
    this.snapshotTimer += dt;
    this.dashTimer = Math.max(0, this.dashTimer - dt);
    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    this.scanCooldown = Math.max(0, this.scanCooldown - dt);
    this.scanReveal = Math.max(0, this.scanReveal - dt);
    if (this.notificationTimer > 0) {
      this.notificationTimer -= dt;
      if (this.notificationTimer <= 0) {
        this.notification = '';
        this.emitSnapshot();
      }
    }

    if (!this.panelId && !this.localPanelId) {
      const look = this.input.consumeLook();
      this.yaw += look.yaw;
      this.pitch = THREE.MathUtils.clamp(this.pitch + look.pitch, 0.2, 1.05);
      this.cameraDistance = THREE.MathUtils.clamp(
        this.cameraDistance + this.input.consumeZoom() * 0.9,
        WORLD_CONFIG.cameraMinDistance,
        WORLD_CONFIG.cameraMaxDistance,
      );
      if (this.input.consumeAction('ShiftLeft') || this.input.consumeAction('ShiftRight')) this.dash();
      if (this.input.consumeAction(SCAN_KEY)) this.triggerScan();
      if (this.input.consumeAction('KeyE')) {
        this.interact();
        if (this.panelId || this.localPanelId) return;
      }
      if (this.input.consumeAction('KeyX')) this.abortTrial();
      this.updatePlayer(dt);
      this.updateInteraction();
      this.updateLocalScene(dt);
      this.updateShards();
      this.updateMeteor(dt);
      this.updateTrial(dt);
      this.flowIdle += dt;
      this.flow = flowAfterIdle(this.flow, this.flowIdle, dt, this.difficulty);
    } else {
      this.input.consumeLook();
      this.input.consumeZoom();
    }

    this.world.update(this.time, dt);
    this.effects.update(dt);

    if (this.autosaveTimer >= WORLD_CONFIG.autosaveSeconds) {
      this.autosaveTimer = 0;
      this.save();
    }
    if (this.snapshotTimer >= 0.15) {
      this.snapshotTimer = 0;
      this.checkAchievements();
      this.emitSnapshot();
    }
  }

  /** Highest surface the visitor can stand on at a spot, given their height. */
  private surfaceAt(x: number, z: number, y: number): number {
    let surface: number = PHYSICS_CONFIG.groundY + (this.localScene?.deckHeight(x, z) ?? 0);
    for (const platform of PLATFORMS) {
      if (Math.hypot(x - platform.x, z - platform.z) > platform.radius) continue;
      const top = PHYSICS_CONFIG.groundY + platform.height;
      if (y >= top - PHYSICS_CONFIG.landTolerance && top > surface) surface = top;
    }
    return surface;
  }

  private updatePlayer(dt: number): void {
    let moveX = this.input.moveX;
    let moveZ = this.input.moveZ;
    const length = Math.hypot(moveX, moveZ);
    if (length > 1) { moveX /= length; moveZ /= length; }
    const moving = Math.abs(moveX) + Math.abs(moveZ) > 0.02;
    if (this.seatedAt) {
      if (moving || this.dashTimer > 0 || this.input.consumeAction(JUMP_KEY)) this.stand();
      else return;
    }
    const dashing = this.dashTimer > 0;
    const speed = WORLD_CONFIG.playerSpeed * (dashing ? WORLD_CONFIG.dashMultiplier : 1);
    const sin = Math.sin(this.yaw);
    const cos = Math.cos(this.yaw);
    const velocityX = (moveX * cos - moveZ * sin) * speed;
    const velocityZ = (-moveX * sin - moveZ * cos) * speed;
    let nextX = this.player.position.x + velocityX * dt;
    let nextZ = this.player.position.z + velocityZ * dt;

    const radial = Math.hypot(nextX, nextZ);
    if (radial > WALK_BOUNDS) {
      nextX = nextX / radial * WALK_BOUNDS;
      nextZ = nextZ / radial * WALK_BOUNDS;
    }
    // Entities only block the visitor while they are down at ground level.
    if (this.player.position.y < 2.6) {
      for (const collider of this.world.colliders) {
        const dx = nextX - collider.x;
        const dz = nextZ - collider.z;
        const distance = Math.hypot(dx, dz);
        const minimum = collider.radius + PLAYER_RADIUS;
        if (distance < minimum && distance > 0.001) {
          nextX = collider.x + dx / distance * minimum;
          nextZ = collider.z + dz / distance * minimum;
        }
      }
    }

    // Keep the shoreline walkable. A model streaming in around the player must not trap them.
    if (this.localScene?.waterAt(nextX, nextZ) && !this.localScene.waterAt(this.player.position.x, this.player.position.z)) {
      if (this.localScene.waterAt(nextX, this.player.position.z)) nextX = this.player.position.x;
      if (this.localScene.waterAt(nextX, nextZ)) nextZ = this.player.position.z;
    }
    if (this.localScene && this.player.position.y < 2.6 && this.localScene.blocked(nextX, nextZ, PLAYER_RADIUS)) {
      if (!this.localScene.blocked(nextX, this.player.position.z, PLAYER_RADIUS)) nextZ = this.player.position.z;
      else if (!this.localScene.blocked(this.player.position.x, nextZ, PLAYER_RADIUS)) nextX = this.player.position.x;
      else { nextX = this.player.position.x; nextZ = this.player.position.z; }
    }

    /* vertical */
    const jump = this.input.consumeAction(JUMP_KEY);
    if (jump) {
      if (this.onGround) {
        this.velocityY = PHYSICS_CONFIG.jumpSpeed;
        this.onGround = false;
        this.airJumps = this.upgrades.has('doubleJump') ? 1 : 0;
        this.audio.sfx('ui');
      } else if (this.airJumps > 0) {
        this.airJumps -= 1;
        this.velocityY = PHYSICS_CONFIG.doubleJumpSpeed;
        this.audio.sfx('dash');
        this.effects.burst(nextX, this.player.position.y + 0.2, nextZ, 0x9dfff1, 10, 3);
      }
    }
    this.gliding = !this.onGround && this.upgrades.has('glide') && this.input.isDown(JUMP_KEY) && this.velocityY < 0;
    this.velocityY -= PHYSICS_CONFIG.gravity * dt;
    if (this.gliding && this.velocityY < -PHYSICS_CONFIG.glideFall) this.velocityY = -PHYSICS_CONFIG.glideFall;
    if (this.velocityY < -PHYSICS_CONFIG.maxFall) this.velocityY = -PHYSICS_CONFIG.maxFall;
    const previousY = this.player.position.y;
    let nextY = previousY + this.velocityY * dt;
    const surface = this.surfaceAt(nextX, nextZ, Math.max(previousY, nextY));
    if (nextY <= surface) {
      if (!this.onGround && this.velocityY < -6) {
        this.effects.burst(nextX, surface + 0.1, nextZ, 0x79f7e7, 8, 2.4);
      }
      nextY = surface;
      this.velocityY = 0;
      this.onGround = true;
      this.gliding = false;
      this.airJumps = this.upgrades.has('doubleJump') ? 1 : 0;
    } else {
      this.onGround = false;
    }

    this.player.position.set(nextX, nextY, nextZ);

    const height = nextY - PHYSICS_CONFIG.groundY;
    if (height > this.peakHeight) this.peakHeight = height;
    if (this.onGround) {
      this.airClock = 0;
    } else {
      this.airClock += dt;
      if (this.airClock > this.airSeconds) this.airSeconds = this.airClock;
      if (this.gliding) this.glideSeconds += dt;
    }

    if (moving) {
      this.player.rotation.y = Math.atan2(-velocityX, -velocityZ);
      this.walkCycle += dt * (dashing ? 18 : 11);
      this.playerBody.position.y = 1.02 + Math.abs(Math.sin(this.walkCycle)) * 0.09;
      this.playerBody.rotation.z = Math.sin(this.walkCycle) * 0.045;
      this.playerHalo.rotation.z += dt * 2.2;
    } else {
      this.playerBody.position.y = 1.02 + Math.sin(this.time * 2.1) * 0.025;
      this.playerBody.rotation.z *= 0.85;
      this.playerHalo.rotation.z += dt * 0.5;
    }

    const zone = this.zoneAt(nextX, nextZ);
    if (zone !== this.zone) {
      this.zone = zone;
      this.emitSnapshot();
    }
  }

  private atHarbor() {
    const { x, z } = this.player.position;
    return x > ZONE_BY_ID.world.x + 30 && x < ZONE_BY_ID.world.x + 54 && Math.abs(z - ZONE_BY_ID.world.z) <= 17;
  }

  private zoneAt(x: number, z: number): ZoneId {
    for (const zone of ZONES) {
      if (zone.id === 'hub') continue;
      if (Math.hypot(x - zone.x, z - zone.z) <= zone.radius) return zone.id;
    }
    return 'hub';
  }

  private updateInteraction(): void {
    const px = this.player.position.x;
    const pz = this.player.position.z;
    let best: EntityModel | null = null;
    let bestDistance = Infinity;
    for (const model of this.world.models) {
      const { entity } = model;
      const gap = Math.hypot(entity.x - px, entity.z - pz) - entity.radius;
      if (gap < WORLD_CONFIG.interactionRange && gap < bestDistance) {
        bestDistance = gap;
        best = model;
      }
    }
    const id = best ? best.entity.id : null;
    if (id === this.targetId) return;
    this.targetId = id;
    this.world.setActive(id);
    this.emitSnapshot();
  }

  private interact(): void {
    if (this.targetId) { this.openEntity(this.targetId); return; }
    if (this.localTargetId) this.openLocalEntry(this.localTargetId);
  }

  /* ── local scene preview (optional, `?localScene`) ── */

  /** A first-person visit can start at the title without starting or overwriting a save. */
  async visitDonghai(place: Place, report: TripListener, resume?:LocalPortPosition, onExit?:()=>void) {
    if (this.disposed || this.graphicsLost || this.trial || this.panelId || this.localPanelId || this.mapOpen || this.phase === 'paused') return;
    if (this.district) return this.district.visit(place);
    const token = ++this.tripToken;
    this.tripListener = report;
    // The atlas is hidden for the entire local visit. Release only its GPU 
    // allocations now; CPU meshes, textures, progress and transforms remain 
    // intact and Three uploads them again when the atlas is shown.
    invalidateTreeGpu(this.world.scene);
    this.flushDistrictGraphics();
    this.input.setEnabled(false);
    this.callbacks.onLabels([]);
    try {
      const { DonghaiWalk } = await import('./localScene/donghai/walk');
      if (this.disposed || token !== this.tripToken) return;
      this.district = new DonghaiWalk(this.input, report, onExit ?? (() => this.leaveDonghai()), () => this.audio.sfx('ui'),
        place, this.quality === 'low', this.audio.muted, state=>this.departQichao(state), resume,this.flushDistrictGraphics);
    } catch (err) {
      if (token !== this.tripToken) return;
      this.leaveDonghai();
      throw err;
    }
  }

  /** Save the atlas only if actually playing; title visits never overwrite it. */
  private async departQichao(position:LocalPortPosition):Promise<boolean>{
    const district=this.district;
    if(!district||this.disposed||(this.phase!=='playing'&&this.phase!=='title'))return false;
    try{
      const bridge=await loadQichaoBridge();
      if(this.district!==district||this.disposed||(this.phase!=='playing'&&this.phase!=='title'))return false;
      const atlasPhase=this.phase;
      if(atlasPhase==='playing'&&!this.save())return false;
      return bridge.beginQichao({...position,atlasPhase,atlasCandidateScenes:new URLSearchParams(window.location.search).has('localScene')},undefined,undefined,undefined,()=>{this.dispose(false);return new Promise<void>(resolve=>window.setTimeout(resolve,200));});
    }catch{return false;}
  }

  /** Consume a validated same-tab return only after the original port is loaded. */
  async resumeFromQichao(report:TripListener,onExit?:()=>void){
    const url=new URL(window.location.href);
    if(url.searchParams.get('returnFrom')!=='qichao')return;
    const bridge=await loadQichaoBridge();
    if(this.disposed)return;
    const origin=bridge.peekDonghaiReturn();
    const clearFlag=()=>{const current=new URL(window.location.href);current.searchParams.delete('returnFrom');window.history.replaceState(null,'',current)};
    if(!origin){clearFlag();return;}
    if(!this.nativeOnly&&origin.atlasPhase==='playing'&&loadSave())this.continueSaved();
    let consumed=false;
    await this.visitDonghai('port',state=>{
      report(state);
      // A decoded scene is not a successful GPU frame. Do not consume the
      // once-only return origin until the port actually renders.
      if(!consumed&&state?.place==='port'&&!state.loading&&!state.failed){
        this.completeQichaoReturn=()=>{if(consumed)return;consumed=true;bridge.consumeDonghaiReturn();clearFlag();};
      }
    },origin,onExit);
  }

  leaveDonghai() {
    this.completeQichaoReturn=undefined;
    this.tripToken++;
    const report = this.tripListener;
    this.tripListener = undefined;
    this.district?.dispose();
    this.district = undefined;
    this.input.setEnabled(true);
    this.input.resetAll();
    report?.(null);
  }

  /** Streams the chunks near the visitor and refreshes the nearest preview entry. */
  private updateLocalScene(dt: number): void {
    if (!this.localScene) return;
    this.localScene.update(this.player.position.x, this.player.position.z, dt);
    const entry = this.localScene.getTarget();
    const id = entry ? entry.id : null;
    if (id === this.localTargetId) return;
    this.localTargetId = id;
    this.emitSnapshot();
  }

  /**
   * Opens a candidate detail from the local preview.
   * Deliberately does not light anything up, grant stardust or touch the save:
   * these entries are candidates and never enter the main world.
   */
  openLocalEntry(id: string): void {
    if (!this.localScene || this.phase !== 'playing') return;
    const entry: LocalSceneEntry | null = this.localScene.getTarget();
    if (!entry || entry.id !== id) return;
    this.localPanelId = id;
    this.mapOpen = false;
    this.input.setEnabled(false);
    this.audio.sfx('ui');
    this.emitSnapshot();
    this.callbacks.onOpenLocalScene?.(entry);
  }

  private stand() {
    if (!this.seatedAt) return;
    this.seatedAt = null;
    for (const foot of this.feet) {
      foot.rotation.x = 0;
      foot.position.set(foot.position.x, 0.27, 0);
    }
    this.playerBody.rotation.x = 0;
    this.player.position.y = PHYSICS_CONFIG.groundY;
  }

  visitHarbor() {
    if (!this.localScene || this.phase !== 'playing' || this.trial || this.panelId || this.localPanelId) return;
    this.stand();
    const spot = harborArrival(ZONE_BY_ID.world);
    this.player.position.set(spot.x, PHYSICS_CONFIG.groundY, spot.z);
    this.velocityY = this.dashTimer = 0;
    this.onGround = true;
    this.yaw = spot.yaw;
    this.mapOpen = false;
    this.localScene.forceRefresh();
    this.updateInteraction();
    this.updateLocalScene(0);
    this.emitSnapshot();
  }

  useHarborItem(id: string) {
    const layer = this.localScene;
    const item = layer?.getTargetItem();
    if (!layer || !item || id !== item.entry.id || this.localPanelId !== id) return;
    if (harborAction(id) === 'sit') {
      if (this.seatedAt) this.stand();
      else {
        const p = toWorld(item, 0, 0.12);
        this.seatedAt = id;
        this.dashTimer = this.velocityY = 0;
        this.onGround = true;
        this.player.position.set(p.x, PHYSICS_CONFIG.groundY + 0.47, p.z);
        this.player.rotation.y = item.yaw + Math.PI;
        this.playerBody.rotation.x = 0.11;
        for (const foot of this.feet) {
          foot.rotation.x = -1.08;
          foot.position.set(foot.position.x, 0.23, -0.5);
        }
      }
    } else layer.toggle(id);
    this.emitSnapshot();
  }

  private dash(): void {
    if (this.dashCooldown > 0) return;
    this.dashTimer = 0.34;
    this.dashCooldown = this.upgrades.has('dash') ? PLAY_CONFIG.dashCooldownUpgraded : PLAY_CONFIG.dashCooldown;
    this.audio.sfx('dash');
    this.effects.burst(this.player.position.x, this.player.position.y + 1.2, this.player.position.z, 0x79f7e7, 10, 3.2);
  }

  private updateShards(): void {
    const px = this.player.position.x;
    const pz = this.player.position.z;
    const py = this.player.position.y + 1;
    const reach = this.upgrades.has('magnet') ? PLAY_CONFIG.pickupRadiusMagnet : PLAY_CONFIG.pickupRadius;
    let collected = false;
    for (const shard of SHARDS) {
      if (this.shards.has(shard.id)) continue;
      if (Math.abs(py - shard.y) > 1.9) continue;
      if (Math.hypot(shard.x - px, shard.z - pz) > reach) continue;
      this.shards.add(shard.id);
      this.world.setShardCollected(shard.id, true);
      const gained = this.addStardust(shard.value);
      this.gainFlow('shard');
      this.audio.sfx('pickup');
      this.effects.burst(shard.x, shard.y, shard.z, 0xffd27d, 10, 3.4);
      if (!collected) this.notify(`星屑 ${this.shards.size} / ${TOTAL_SHARDS}\u3000+${gained} 星尘`);
      collected = true;
    }
    if (collected) {
      this.save();
      this.emitSnapshot();
    }
  }

  private random(): number {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  private spawnMeteor(): void {
    const px = this.player.position.x;
    const pz = this.player.position.z;
    for (let attempt = 0; attempt < 40; attempt += 1) {
      const angle = this.random() * Math.PI * 2;
      const radius = 30 + this.random() * (WORLD_CONFIG.worldRadius - 48);
      const x = Math.sin(angle) * radius;
      const z = -Math.cos(angle) * radius;
      if (Math.hypot(x - px, z - pz) < 45) continue;
      if (!this.world.isSpotClear(x, z, 3.5)) continue;
      const duration = PLAY_CONFIG.meteorLifetime[this.difficulty];
      this.meteor = { active: true, x, z, remaining: duration, duration, reward: PLAY_CONFIG.meteorReward };
      this.world.setMeteor(x, z);
      this.audio.sfx('sync');
      this.notify('流星坠落！赶在熄灭前找到它');
      this.emitSnapshot();
      return;
    }
    this.meteorTimer = 15;
  }

  private clearMeteor(): void {
    this.meteor = null;
    this.world.setMeteor(null);
    this.meteorTimer = PLAY_CONFIG.meteorInterval[this.difficulty];
  }

  private updateMeteor(dt: number): void {
    if (!this.meteor) {
      this.meteorTimer -= dt;
      if (this.meteorTimer <= 0) this.spawnMeteor();
      return;
    }
    const meteor = this.meteor;
    meteor.remaining -= dt;
    const distance = Math.hypot(meteor.x - this.player.position.x, meteor.z - this.player.position.z);
    if (distance <= PLAY_CONFIG.meteorRadius) {
      const speedBonus = Math.round((meteor.remaining / meteor.duration) * meteor.reward * 0.5);
      const gained = this.addStardust(meteor.reward + speedBonus);
      this.meteors += 1;
      this.gainFlow('meteor');
      this.audio.sfx('win');
      this.effects.burst(meteor.x, 1.6, meteor.z, 0xffb347, 26, 6);
      this.effects.pulse(meteor.x, 0.7, meteor.z, 0xffb347);
      this.notify(`捕获流星\u3000+${gained} 星尘`);
      this.clearMeteor();
      this.save();
      this.emitSnapshot();
      return;
    }
    if (meteor.remaining <= 0) {
      this.audio.sfx('lose');
      this.penalize(PLAY_CONFIG.hardPenalty, '流星熄灭了');
      if (this.difficulty !== 'hard') this.notify('流星熄灭了');
      this.clearMeteor();
      this.emitSnapshot();
    }
  }

  /* ── trials ── */

  /** Starts a course: drops the visitor at the first gate and starts the clock. */
  startTrial(id: string): boolean {
    const course = TRIAL_BY_ID[id];
    if (!course || this.phase !== 'playing' || this.panelId) return false;
    if (trialBlocker(course, this.upgrades)) return false;
    const first = course.gates[0];
    const second = course.gates[1] ?? first;
    this.player.position.set(first.x, PHYSICS_CONFIG.groundY, first.z);
    this.velocityY = 0;
    this.onGround = true;
    this.yaw = Math.atan2(first.x - second.x, first.z - second.z);
    this.trial = { courseId: id, gate: 0, gates: course.gates.length, elapsed: 0 };
    this.world.setTrialCourse(course.gates);
    this.world.setTrialNext(0);
    this.mapOpen = false;
    this.input.setEnabled(true);
    this.audio.sfx('sync');
    this.notify(`赛道开始：${course.name.zh}`);
    this.emitSnapshot();
    return true;
  }

  abortTrial(silent = false): void {
    if (!this.trial) return;
    this.trial = null;
    this.world.setTrialCourse(null);
    if (!silent) this.notify('已退出赛道');
    this.emitSnapshot();
  }

  private updateTrial(dt: number): void {
    const trial = this.trial;
    if (!trial) return;
    const course = TRIAL_BY_ID[trial.courseId];
    if (!course) {
      this.abortTrial(true);
      return;
    }
    trial.elapsed += dt;
    const gate = course.gates[trial.gate];
    const position = this.player.position;
    if (gate && gateReached(gate, position.x, position.y, position.z)) {
      trial.gate += 1;
      this.gainFlow('gate');
      this.audio.sfx('pickup');
      this.effects.burst(gate.x, gate.y + 1, gate.z, 0xffd27d, 14, 4.5);
      if (trial.gate >= course.gates.length) {
        this.finishTrial(course.id, trial.elapsed);
        return;
      }
      this.world.setTrialNext(trial.gate);
      this.emitSnapshot();
    }
    // A run that can no longer earn bronze is not worth forcing to the end.
    if (trial.elapsed > course.par.bronze * 1.5) {
      this.notify('超时，赛道已结束');
      this.abortTrial(true);
    }
  }

  private finishTrial(id: string, seconds: number): void {
    const course = TRIAL_BY_ID[id];
    this.trial = null;
    this.world.setTrialCourse(null);
    if (!course) return;
    const medal = medalForTime(course, seconds);
    const previous = this.trialRecords[id];
    const improved = !previous || seconds < previous.time;
    if (improved) this.trialRecords[id] = { time: Math.round(seconds * 100) / 100, medal };
    // A medal pays once; a better medal than before only pays the difference.
    const payout = medal === 'none'
      ? 0
      : previous
        ? Math.max(0, course.reward[medal] - course.reward[previous.medal === 'none' ? 'bronze' : previous.medal])
        : course.reward[medal];
    const gained = payout > 0 ? this.addStardust(payout) : 0;
    this.audio.sfx(medal === 'none' ? 'lose' : 'win');
    this.effects.pulse(this.player.position.x, 0.7, this.player.position.z, 0xffd27d);
    const label = medal === 'gold' ? '金牌' : medal === 'silver' ? '银牌' : medal === 'bronze' ? '铜牌' : '完赛';
    this.notify(`${course.name.zh}\u3000${label}\u3000${seconds.toFixed(1)}s${gained > 0 ? `\u3000+${gained} 星尘` : ''}${previous && improved ? '\u3000新纪录' : ''}`);
    this.checkAchievements();
    this.save();
    this.emitSnapshot();
  }

  /* ── achievements ── */

  private buildStats(): AchievementStats {
    return {
      visited: this.visited.size,
      shards: this.shards.size,
      solved: this.solved,
      bestStreak: this.bestStreak,
      meteors: this.meteors,
      zonesCompleted: this.completedZones.size,
      upgrades: this.upgrades.size,
      elapsed: this.elapsed,
      peakHeight: this.peakHeight,
      glideSeconds: this.glideSeconds,
      peakFlow: this.peakFlow,
      medals: Object.fromEntries(Object.entries(this.trialRecords).map(([id, record]) => [id, record.medal])),
      favorites: this.favorites.size,
      airSeconds: this.airSeconds,
    };
  }

  private checkAchievements(): void {
    const stats = this.buildStats();
    const unlocked = newlyUnlocked(stats, this.achievements);
    if (unlocked.length === 0) return;
    for (const item of unlocked) {
      this.achievements.add(item.id);
      const gained = Math.max(1, Math.round(item.reward * PLAY_CONFIG.difficultyScale[this.difficulty]));
      this.stardust += gained;
      this.achievementBanner = item.id;
      this.notify(`成就「${item.name.zh}」\u3000+${gained} 星尘`);
    }
    this.audio.sfx('win');
    this.save();
  }

  dismissAchievement(): void {
    this.achievementBanner = null;
    this.emitSnapshot();
  }

  private handleClick(clientX: number, clientY: number): void {
    if (this.tripListener) return;
    if (this.phase !== 'playing' || this.panelId || this.localPanelId || this.mapOpen) return;
    const picked = this.pick(clientX, clientY);
    if (picked) this.openEntity(picked);
  }

  /** Analytic pick against each entity's vertical cylinder — no mesh raycast needed. */
  private pick(clientX: number, clientY: number): string | null {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const ray = this.raycaster.ray;
    const flat = ray.direction.x * ray.direction.x + ray.direction.z * ray.direction.z;
    if (flat < 1e-6) return null;
    let best: string | null = null;
    let bestT = Infinity;
    for (const model of this.world.models) {
      const { entity } = model;
      const ox = ray.origin.x - entity.x;
      const oz = ray.origin.z - entity.z;
      const t = -(ox * ray.direction.x + oz * ray.direction.z) / flat;
      if (t <= 0 || t >= bestT) continue;
      const distance = Math.hypot(ox + ray.direction.x * t, oz + ray.direction.z * t);
      if (distance > entity.radius + 0.7) continue;
      const height = ray.origin.y + ray.direction.y * t;
      if (height < 0 || height > model.labelY + 0.8) continue;
      bestT = t;
      best = entity.id;
    }
    return best;
  }

  /* ── persistence ── */

  private applySave(save: SaveData): void {
    this.player.position.set(save.playerX, PHYSICS_CONFIG.groundY, save.playerZ);
    this.velocityY = 0;
    this.onGround = true;
    this.yaw = save.yaw;
    this.elapsed = save.elapsed;
    this.difficulty = save.difficulty;
    this.stardust = save.stardust;
    this.solved = save.solved;
    this.bestStreak = save.bestStreak;
    this.streak = 0;
    this.meteorTimer = save.meteorTimer > 0 ? save.meteorTimer : PLAY_CONFIG.meteorInterval[save.difficulty];
    this.meteor = null;
    this.world.setMeteor(null);
    this.scanCooldown = 0;
    this.scanReveal = 0;
    this.visited.clear();
    this.favorites.clear();
    this.shards.clear();
    this.upgrades.clear();
    this.completedZones.clear();
    for (const model of this.world.models) {
      const visited = save.visited.includes(model.entity.id);
      this.world.setVisited(model.entity.id, visited);
      if (visited) this.visited.add(model.entity.id);
    }
    for (const id of save.favorites) this.favorites.add(id);
    for (const id of save.shards) {
      this.shards.add(id);
      this.world.setShardCollected(id, true);
    }
    for (const id of save.upgrades) this.upgrades.add(id);
    for (const zone of ZONES) {
      const done = save.completedZones.includes(zone.id);
      this.world.setZoneComplete(zone.id, done);
      if (done) this.completedZones.add(zone.id);
    }
    this.zone = this.zoneAt(save.playerX, save.playerZ);
    this.audio.setProgress(this.visited.size / TOTAL_ENTITIES);
    this.commission = null;
    this.nextCommission();
    this.meteors = save.meteors;
    this.peakHeight = save.peakHeight;
    this.glideSeconds = save.glideSeconds;
    this.peakFlow = save.peakFlow;
    this.airSeconds = save.airSeconds;
    this.airClock = 0;
    this.flow = 0;
    this.flowIdle = 0;
    for (const key of Object.keys(this.trialRecords)) delete this.trialRecords[key];
    Object.assign(this.trialRecords, save.trialRecords);
    this.boardClub = save.boardClub;
    this.achievements.clear();
    for (const id of save.achievements) this.achievements.add(id);
    this.achievementBanner = null;
    this.trial = null;
    this.world.setTrialCourse(null);
  }

  private save(): boolean {
    const data: SaveData = {
      boardClub: this.boardClub,
      version: 5,
      playerX: this.player.position.x,
      playerZ: this.player.position.z,
      yaw: this.yaw,
      visited: [...this.visited],
      favorites: [...this.favorites],
      elapsed: this.elapsed,
      difficulty: this.difficulty,
      stardust: this.stardust,
      shards: [...this.shards],
      upgrades: [...this.upgrades],
      solved: this.solved,
      bestStreak: this.bestStreak,
      completedZones: [...this.completedZones],
      meteorTimer: this.meteor ? 0 : Math.max(0, this.meteorTimer),
      meteors: this.meteors,
      peakHeight: this.peakHeight,
      glideSeconds: this.glideSeconds,
      peakFlow: this.peakFlow,
      airSeconds: this.airSeconds,
      trialRecords: { ...this.trialRecords },
      achievements: [...this.achievements],
    };
    const saved=writeSave(data);
    if(saved)this.hasSave=true;
    return saved;
  }

  private notify(text: string): void {
    this.notification = text;
    this.notificationKey += 1;
    this.notificationTimer = 2.8;
  }

  /* ── output ── */

  private snapshot(): WorldSnapshot {
    const zones = {} as Record<ZoneId, ZoneProgress>;
    for (const zone of ZONES) {
      const list = ENTITIES_BY_ZONE[zone.id];
      let visited = 0;
      for (const entity of list) if (this.visited.has(entity.id)) visited += 1;
      zones[zone.id] = { visited, total: list.length };
    }
    const target = this.targetId ? ENTITY_BY_ID[this.targetId] : null;
    let meteorBearing: number | null = null;
    let meteorDistance: number | null = null;
    if (this.meteor) {
      const dx = this.meteor.x - this.player.position.x;
      const dz = this.meteor.z - this.player.position.z;
      const forwardX = -Math.sin(this.yaw);
      const forwardZ = -Math.cos(this.yaw);
      const rightX = Math.cos(this.yaw);
      const rightZ = -Math.sin(this.yaw);
      meteorBearing = Math.atan2(dx * rightX + dz * rightZ, dx * forwardX + dz * forwardZ);
      meteorDistance = Math.hypot(dx, dz);
    }
    return {
      phase: this.phase,
      zone: this.zone,
      targetId: this.targetId,
      targetLabel: target ? target.label.zh : null,
      targetHint: target ? target.hint.zh : null,
      visited: this.visited.size,
      total: TOTAL_ENTITIES,
      playerX: this.player.position.x,
      playerZ: this.player.position.z,
      yaw: this.yaw,
      muted: this.audio.muted,
      quality: this.quality,
      mapOpen: this.mapOpen,
      mapVisited: this.mapOpen ? [...this.visited] : null,
      hasSave: this.hasSave,
      panelId: this.panelId,
      zones,
      boardClub: clubView(this.boardClub, this.panelId, this.player.position.x, this.player.position.z, this.yaw,
        this.boardClub.active ? this.warpCost(destination(this.boardClub.active)) : 0),
      notification: this.notification,
      notificationKey: this.notificationKey,
      elapsed: this.elapsed,
      difficulty: this.difficulty,
      stardust: this.stardust,
      shards: this.shards.size,
      shardsTotal: TOTAL_SHARDS,
      upgrades: [...this.upgrades],
      commission: this.commission,
      streak: this.streak,
      bestStreak: this.bestStreak,
      solved: this.solved,
      meteor: this.meteor ? { ...this.meteor } : null,
      meteorBearing,
      meteorDistance,
      scanCooldown: this.scanCooldown,
      scanUnlocked: this.upgrades.has('scan'),
      completedZones: [...this.completedZones],
      airborne: !this.onGround,
      gliding: this.gliding,
      flow: this.flow,
      flowMultiplier: flowMultiplier(this.flow),
      flowGrace: Math.max(0, FLOW_GRACE[this.difficulty] - this.flowIdle),
      trial: this.trial ? { ...this.trial } : null,
      trialRecords: { ...this.trialRecords },
      achievements: [...this.achievements],
      stats: this.buildStats(),
      achievementBanner: this.achievementBanner,
      localScene: this.localScene ? {
        enabled: true,
        targetId: this.localTargetId,
        targetName: this.localScene.getTarget()?.name ?? null,
        targetCanon: this.localScene.getTarget()?.canon ?? null,
        panelId: this.localPanelId,
        seated: !!this.seatedAt,
        switchedOn: this.localScene.isOn(this.localTargetId ?? ''),
        atHarbor: this.atHarbor(),
        stats: this.localScene.stats(),
      } : null,
    };
  }

  private emitSnapshot(): void {
    if (this.disposed) return;
    this.callbacks.onSnapshot(this.snapshot());
  }

  private emitLabels(): void {
    const px = this.player.position.x;
    const pz = this.player.position.z;
    const scanning = this.scanReveal > 0;
    const candidates: Array<{ model: EntityModel; distance: number; revealed: boolean }> = [];
    for (const model of this.world.models) {
      const distance = Math.hypot(model.entity.x - px, model.entity.z - pz);
      const near = distance <= WORLD_CONFIG.labelRange;
      const revealed = scanning && !model.visited && distance <= this.scanReach;
      if (near || revealed) candidates.push({ model, distance, revealed: revealed && !near });
    }
    candidates.sort((a, b) => a.distance - b.distance);
    const labels: ProjectedLabel[] = [];
    const limit = scanning ? WORLD_CONFIG.maxLabels + 10 : WORLD_CONFIG.maxLabels;
    for (const { model, distance, revealed } of candidates.slice(0, limit)) {
      const { entity } = model;
      this.projected.set(entity.x, model.labelY, entity.z).project(this.camera);
      if (this.projected.z < -1 || this.projected.z > 1) continue;
      const x = (this.projected.x + 1) / 2;
      const y = (1 - this.projected.y) / 2;
      if (x < -0.05 || x > 1.05 || y < -0.05 || y > 1.05) continue;
      labels.push({
        id: entity.id,
        text: entity.label.zh,
        textEn: entity.label.en,
        caption: entity.caption,
        x,
        y,
        distance,
        active: entity.id === this.targetId,
        visited: model.visited,
        kind: entity.kind,
        color: ZONE_BY_ID[entity.zone].cssColor,
        revealed,
      });
    }
    this.callbacks.onLabels(labels);
  }

  private readonly flushDistrictGraphics=()=>{
    const gl=this.renderer.getContext();
    if(this.graphicsLost||gl.isContextLost())return;
    // One synchronous barrier per district transition, never in the frame loop:
    // discard old-scene render-list references and complete queued GPU deletes.
    this.renderer.setRenderTarget(null);
    this.renderer.renderLists.dispose();
    this.renderer.resetState();
    gl.finish();
  };
  private readonly onGraphicsLost=(event:Event)=>{
    event.preventDefault();
    if(this.disposed||this.graphicsLost)return;
    this.graphicsLost=true;this.graphicsLosses++;
    this.loop.stop();this.input.resetAll();
    // Three's restore handler replaces its cache but old resource listeners may
    // still reference the prior GPU generation. Detach those while lost.
    this.renderer.renderLists.dispose();
    invalidateTreeGpu(this.world.scene);
    this.district?.invalidateGpu();
    this.district?.pauseForGraphics();
    this.notify('图形上下文暂时丢失，正在等待恢复；进度保留。');
    this.emitSnapshot();
  };
  private readonly onGraphicsRestored=()=>{
    if(this.disposed||!this.graphicsLost)return;
    this.graphicsLost=false;this.graphicsRestores++;
    // Restore in-session at low quality after an actual driver reset; keep
    // the user's stored preference, atlas progress and current street.
    this.applyGraphicsQuality('low');
    this.renderer.resetState();this.resize();this.district?.resumeGraphics();
    this.notify('图形已恢复，暂用低负载画质；已保留进度。');
    this.emitSnapshot();this.loop.start();
  };
  private render(): void {
    if (this.disposed || this.graphicsLost || this.renderer.getContext().isContextLost() || this.panelId || this.localPanelId) return;
    if (this.tripListener) {
      const rendered=this.district?.render(this.renderer);
      if(rendered&&this.nativeOnly)window.__GAME_READY__=true;
      if(rendered&&this.completeQichaoReturn&&this.district?.debug().place==='port'&&!this.renderer.getContext().isContextLost()){
        const complete=this.completeQichaoReturn;this.completeQichaoReturn=undefined;complete();
      }
      return;
    }
    if (this.nativeOnly) return;
    if (this.phase === 'title') {
      const orbit = this.time * 0.05;
      this.camera.position.set(Math.sin(orbit) * 52, 24, Math.cos(orbit) * 52);
      this.camera.lookAt(0, 4.5, 0);
    } else {
      const horizontal = Math.cos(this.pitch) * this.cameraDistance;
      const yaw = this.yaw;
      this.camera.position.set(
        this.player.position.x + Math.sin(yaw) * horizontal,
        this.player.position.y + 1.3 + Math.sin(this.pitch) * this.cameraDistance,
        this.player.position.z + Math.cos(yaw) * horizontal,
      );
      this.camera.lookAt(this.player.position.x, this.player.position.y + 3.2, this.player.position.z);
    }
    this.renderer.render(this.world.scene, this.camera);
    window.__GAME_READY__ = true;
    if (this.phase === 'playing' && !this.panelId) this.emitLabels();
  }

  private readonly resize = (): void => {
    const width = this.canvas.parentElement?.clientWidth || window.innerWidth;
    const height = this.canvas.parentElement?.clientHeight || window.innerHeight;
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
    this.world.setViewport(width, height);
    if(this.graphicsLost||this.renderer.getContext().isContextLost())return;
    const ratio=graphicsPixelRatio(this.quality,width,height,window.devicePixelRatio||1);
    if(Math.abs(this.renderer.getPixelRatio()-ratio)>1e-6)this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(width, height, false);
  };

  private readonly onVisibility = (): void => {
    if (this.tripListener) return;
    if (document.hidden && this.phase === 'playing' && !this.panelId && !this.localPanelId) this.pause();
  };

  /* ── debug / probes ── */

  getProbe(): { x: number; y: number; z: number } {
    return { x: this.player.position.x, y: this.player.position.y, z: this.player.position.z };
  }

  getDebugSnapshot(): Record<string, unknown> {
    return {
      boardClub: this.boardClub,
      district: this.district?.debug() ?? null,
      graphics: { quality:this.quality,pixelRatio:this.renderer.getPixelRatio(),drawPixels:this.canvas.width*this.canvas.height,calls: this.renderer.info.render.calls, triangles: this.renderer.info.render.triangles, ...this.renderer.info.memory,programs:this.renderer.info.programs?.length??0,contextLost:this.graphicsLost||this.renderer.getContext().isContextLost(),losses:this.graphicsLosses,restores:this.graphicsRestores },
      phase: this.phase,
      zone: this.zone,
      targetId: this.targetId,
      panelId: this.panelId,
      visited: this.visited.size,
      total: TOTAL_ENTITIES,
      entities: ENTITIES.length,
      stardust: this.stardust,
      shards: this.shards.size,
      shardsTotal: TOTAL_SHARDS,
      difficulty: this.difficulty,
      upgrades: [...this.upgrades],
      solved: this.solved,
      streak: this.streak,
      commission: this.commission ? this.commission.targetId : null,
      meteor: this.meteor ? { ...this.meteor } : null,
      platforms: PLATFORMS.length,
      airborne: !this.onGround,
      flow: this.flow,
      flowMultiplier: flowMultiplier(this.flow),
      trial: this.trial ? { ...this.trial } : null,
      trialRecords: { ...this.trialRecords },
      achievements: [...this.achievements],
      meteors: this.meteors,
      peakHeight: this.peakHeight,
      peakFlow: this.peakFlow,
      localScene: this.localScene
        ? { ...this.localScene.stats(), ...this.localScene.debugState(), seated: !!this.seatedAt, activeIds: this.localScene.activeIds(), targetHeight: this.localScene.targetHeight() }
        : null,
      ...this.getProbe(),
    };
  }

  debugTravel(id: string): void {
    this.travelTo(id);
  }

  /** Test hook: puts the visitor somewhere and settles them on the ground. */
  debugPlace(x: number, y: number, z: number): void {
    this.stand();
    this.player.position.set(x, y, z);
    this.velocityY = 0;
    this.onGround = false;
    this.localScene?.forceRefresh();
  }

  debugGrant(stardust: number): void {
    this.stardust += stardust;
    this.emitSnapshot();
  }

  /** Test hook: the gate positions of a course. */
  debugTrialGates(id: string): Array<{ x: number; y: number; z: number }> {
    const course = TRIAL_BY_ID[id];
    return course ? course.gates.map((gate) => ({ x: gate.x, y: gate.y, z: gate.z })) : [];
  }

  dispose(loseContext=true): void {
    if (this.disposed) return;
    this.disposed = true;
    this.loop.stop();
    this.tripListener = undefined;
    this.district?.dispose();
    this.district = undefined;
    this.canvas.removeEventListener('webglcontextlost',this.onGraphicsLost);
    this.canvas.removeEventListener('webglcontextrestored',this.onGraphicsRestored);
    window.removeEventListener('resize', this.resize);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.input.dispose();
    this.audio.dispose();
    this.effects.dispose();
    for (const resource of this.playerResources) resource.dispose();
    this.localScene?.dispose();
    this.localScene = null;
    this.world.dispose();
    // Normal site exit still releases the renderer and forces loss. A native
    // same-tab transport is a document transition: explicitly release the
    // resources, without a synthetic context-loss event that Chromium may
    // rate-limit when the next renderer starts immediately.
    try{if(!this.renderer.getContext().isContextLost()){this.renderer.setRenderTarget(null);this.renderer.getContext().finish();}}catch{ /* The context may disappear during disposal. */ }
    this.renderer.dispose();
    if(loseContext&&!this.renderer.getContext().isContextLost())this.renderer.forceContextLoss();
  }
}
