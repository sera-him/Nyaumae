import * as THREE from 'three';
import { AudioSystem } from './audio';
import { DISTRICTS, DISTRICT_BY_ID, PERKS } from './content';
import { GAME_CONFIG } from './config';
import { Effects } from './effects';
import { GameLoop } from './engine';
import { Input } from './input';
import { GameStateMachine } from './state';
import { clearSave, defaultSave, loadSave, writeQuality, writeSave } from './storage';
import type { DistrictDefinition, DistrictId, EnemyEntity, GameSnapshot, OpenWorldCallbacks, Quality, SaveData } from './types';
import { OpenWorldScene } from './world';

declare global {
  interface Window { __GAME_READY__?: boolean }
}

type Interaction =
  | { kind: 'gate'; district: DistrictDefinition }
  | { kind: 'beacon'; district: DistrictDefinition }
  | { kind: 'core' }
  | null;

export class OpenWorldGame {
  readonly input: Input;
  readonly audio = new AudioSystem();
  private readonly canvas: HTMLCanvasElement;
  private readonly callbacks: OpenWorldCallbacks;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly camera = new THREE.PerspectiveCamera(58, 1, 0.1, 520);
  private readonly world = new OpenWorldScene();
  private readonly effects: Effects;
  private readonly state = new GameStateMachine();
  private readonly loop: GameLoop;
  private readonly player = new THREE.Group();
  private readonly playerBody: THREE.Mesh;
  private readonly playerHalo: THREE.Mesh;
  private readonly playerResources: Array<{ dispose: () => void }> = [];
  private readonly enemies: EnemyEntity[] = [];
  private readonly collectedIds = new Set<string>();
  private readonly syncedIds = new Set<DistrictId>();
  private readonly defeatedIds = new Set<string>();
  private quality: Quality;
  private health: number = GAME_CONFIG.maxHealth;
  private energy: number = GAME_CONFIG.maxEnergy;
  private inspiration = 0;
  private elapsed = 0;
  private won = false;
  private bestTime: number | null = null;
  private hasSave = false;
  private yaw = 0;
  private pitch = 0.5;
  private cameraDistance: number = GAME_CONFIG.cameraDistance;
  private pulseCooldown = 0;
  private dashTimer = 0;
  private invulnerable = 0;
  private interaction: Interaction = null;
  private prompt = '';
  private currentDistrict: DistrictId | 'hub' = 'hub';
  private notification = '';
  private notificationKey = 0;
  private notificationTimer = 0;
  private mapOpen = false;
  private autosaveTimer = 0;
  private snapshotTimer = 0;
  private time = 0;
  private shake = 0;
  private walkCycle = 0;
  private fps = 60;
  private fpsFrames = 0;
  private fpsLast = performance.now();
  private readonly gpu: string;
  private disposed = false;

  constructor(canvas: HTMLCanvasElement, callbacks: OpenWorldCallbacks, initialQuality: Quality) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.quality = initialQuality;
    this.hasSave = loadSave() !== null;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: initialQuality === 'high', preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const gl = this.renderer.getContext();
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    this.gpu = debugInfo ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)) : String(gl.getParameter(gl.RENDERER));
    this.input = new Input(canvas);
    this.effects = new Effects(this.world.scene);
    const playerVisual = this.buildPlayer();
    this.playerBody = playerVisual.body;
    this.playerHalo = playerVisual.halo;
    this.world.scene.add(this.player);
    this.buildEnemies();
    this.resetToSave(defaultSave());
    this.setQuality(initialQuality);
    this.loop = new GameLoop({ update: (dt) => this.update(dt), render: () => this.render() });
    this.resize();
    window.addEventListener('resize', this.resize);
    document.addEventListener('visibilitychange', this.onVisibility);
    this.state.onChange(() => this.emitSnapshot());
    this.loop.start();
    this.emitSnapshot();
  }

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
      this.player.add(foot);
      const ear = new THREE.Mesh(track(new THREE.ConeGeometry(0.16, 0.45, 5)), bodyMaterial);
      ear.position.set(side * 0.35, 2.43, 0);
      ear.rotation.z = side * -0.28;
      this.player.add(ear);
    }
    return { body, halo };
  }

  private buildEnemies(): void {
    for (const district of DISTRICTS) {
      for (let index = 0; index < 2; index += 1) {
        const kind: EnemyEntity['kind'] = index === 0 ? 'chaser' : (DISTRICTS.indexOf(district) % 2 === 0 ? 'skitter' : 'guardian');
        const color = kind === 'guardian' ? 0xffb174 : kind === 'skitter' ? 0xd893ff : 0xff718e;
        const group = new THREE.Group();
        const bodyMaterial = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.9, roughness: 0.36, metalness: 0.25 });
        const body = new THREE.Mesh(new THREE.IcosahedronGeometry(kind === 'guardian' ? 0.95 : 0.7, 1), bodyMaterial);
        body.position.y = 1.05;
        body.castShadow = true;
        group.add(body);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(kind === 'guardian' ? 1.25 : 0.95, 0.07, 5, 24), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.7 }));
        this.playerResources.push(bodyMaterial, body.geometry, ring.geometry, ring.material);
        ring.position.y = 1.05;
        ring.rotation.x = Math.PI / 2.4;
        group.add(ring);
        this.world.scene.add(group);
        const localX = index === 0 ? -5 : 5;
        const localZ = index === 0 ? 3.2 : -1.5;
        const x = district.x + localX * Math.cos(district.angle) + localZ * Math.sin(district.angle);
        const z = district.z - localX * Math.sin(district.angle) + localZ * Math.cos(district.angle);
        const maxHp = kind === 'guardian' ? 3 : 2;
        this.enemies.push({
          id: `${district.id}:${index}`, district: district.id, kind, group, body, ring,
          x, z, homeX: x, homeZ: z, hp: maxHp, maxHp, alive: true,
          attackCooldown: 0, age: index * 1.7, hitFlash: 0, charge: 0,
        });
      }
    }
  }

  private resetToSave(save: SaveData): void {
    this.collectedIds.clear();
    this.syncedIds.clear();
    this.defeatedIds.clear();
    for (const id of save.collectedIds) this.collectedIds.add(id);
    for (const id of save.syncedIds) this.syncedIds.add(id);
    for (const id of save.defeatedIds) this.defeatedIds.add(id);
    this.inspiration = save.inspiration;
    this.elapsed = save.elapsed;
    this.won = save.won;
    this.bestTime = save.bestTime;
    for (const shard of this.world.shards) this.world.setShardCollected(shard.id, this.collectedIds.has(shard.id));
    for (const district of DISTRICTS) this.world.setBeaconSynced(district.id, this.syncedIds.has(district.id));
    for (const enemy of this.enemies) {
      enemy.alive = !this.defeatedIds.has(enemy.id);
      enemy.hp = enemy.maxHp;
      enemy.x = enemy.homeX;
      enemy.z = enemy.homeZ;
      enemy.group.visible = enemy.alive;
      enemy.group.position.set(enemy.x, 0.45, enemy.z);
      enemy.attackCooldown = 0;
      enemy.hitFlash = 0;
    }
    this.health = Math.min(save.health, this.maxHealth);
    this.energy = save.energy;
    this.player.position.set(save.playerX, 0.45, save.playerZ);
    this.player.rotation.y = 0;
    this.yaw = 0;
    this.pitch = 0.5;
    this.pulseCooldown = 0;
    this.dashTimer = 0;
    this.invulnerable = 0;
    this.interaction = null;
    this.mapOpen = false;
    this.audio.setProgress(this.syncedIds.size);
  }

  get maxHealth(): number { return GAME_CONFIG.maxHealth + (this.syncedIds.size >= 6 ? 25 : 0); }

  startNew(): void {
    clearSave();
    this.resetToSave(defaultSave());
    this.hasSave = true;
    this.save();
    this.beginPlay();
    this.notify('旅程开始：先收集附近碎片，再寻找各区域信标');
  }

  continueSaved(): void {
    const save = loadSave() ?? defaultSave();
    this.resetToSave(save);
    this.beginPlay();
    this.notify(this.won ? '世界已修复，可以自由探索或进入任意区域' : '已读取本机旅程，进度与位置恢复');
  }

  private beginPlay(): void {
    if (this.state.state !== 'playing') this.state.transition('playing');
    this.audio.unlock();
    this.audio.startMusic();
    this.input.resetAll();
  }

  restartCheckpoint(): void {
    const save = loadSave() ?? defaultSave();
    save.health = this.maxHealth;
    save.energy = GAME_CONFIG.maxEnergy;
    save.playerX = 0;
    save.playerZ = 9;
    this.resetToSave(save);
    this.beginPlay();
    this.notify('已从星界馆检查点恢复，区域进度保留');
  }

  pause(): void {
    if (this.state.state !== 'playing') return;
    this.mapOpen = false;
    this.save();
    this.state.transition('paused');
    this.input.resetAll();
  }

  resume(): void {
    if (this.state.state !== 'paused') return;
    this.state.transition('playing');
    this.input.resetAll();
  }

  returnToTitle(): void {
    if (this.state.state === 'playing' || this.state.state === 'paused') this.save();
    if (this.state.state !== 'title') this.state.transition('title');
    this.mapOpen = false;
    this.input.resetAll();
  }

  toggleMute(): void {
    this.audio.toggleMute();
    this.emitSnapshot();
  }

  setQuality(quality: Quality): void {
    this.quality = quality;
    writeQuality(quality);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality === 'high' ? 1.65 : 1));
    this.renderer.shadowMap.enabled = quality === 'high';
    this.world.setQuality(quality);
    this.resize();
    this.emitSnapshot();
  }

  toggleMap(): void {
    if (this.state.state !== 'playing') return;
    this.mapOpen = !this.mapOpen;
    this.input.resetAll();
    this.audio.sfx('ui');
    this.emitSnapshot();
  }

  teleport(districtId: DistrictId): void {
    if (!this.syncedIds.has(districtId)) return;
    const district = DISTRICT_BY_ID[districtId];
    const gate = this.world.gatePosition(district);
    this.player.position.set(gate.x, 0.45, gate.z);
    this.mapOpen = false;
    this.invulnerable = 1;
    this.effects.burst(gate.x, 1, gate.z, district.color, 28, 5);
    this.notify(`已沿神经连接抵达${district.label}`);
    this.emitSnapshot();
  }

  action(action: 'pulse' | 'interact' | 'dash' | 'map'): void {
    const codes = { pulse: 'Space', interact: 'KeyE', dash: 'ShiftLeft', map: 'KeyM' } as const;
    this.input.trigger(codes[action]);
  }

  setVirtualMove(x: number, z: number): void { this.input.setVirtualMove(x, z); }

  private update(dt: number): void {
    if (this.disposed) return;
    this.time += dt;
    this.fpsFrames += 1;
    if (this.state.state === 'title') {
      if (this.input.consumeAction('Space')) {
        if (this.hasSave) this.continueSaved();
        else this.startNew();
      }
      this.input.consumeLook();
      this.world.update(this.time, dt);
      this.effects.update(dt);
      return;
    }
    if (this.state.state === 'paused') {
      if (this.input.consumeAction('Escape') || this.input.consumeAction('KeyP')) this.resume();
      return;
    }
    if (this.state.state === 'victory' || this.state.state === 'gameover') {
      this.world.update(this.time, dt * 0.35);
      this.effects.update(dt);
      return;
    }
    if (this.input.consumeAction('Escape') || this.input.consumeAction('KeyP')) {
      if (this.mapOpen) this.toggleMap(); else this.pause();
      return;
    }
    if (this.input.consumeAction('KeyM')) this.toggleMap();
    if (this.mapOpen) {
      this.input.consumeLook();
      return;
    }

    this.elapsed += dt;
    this.autosaveTimer += dt;
    this.snapshotTimer += dt;
    this.notificationTimer -= dt;
    if (this.notificationTimer <= 0 && this.notification) this.notification = '';
    this.pulseCooldown = Math.max(0, this.pulseCooldown - dt);
    this.dashTimer = Math.max(0, this.dashTimer - dt);
    this.invulnerable = Math.max(0, this.invulnerable - dt);
    this.shake = Math.max(0, this.shake - dt * 2.6);
    const look = this.input.consumeLook();
    this.yaw += look.yaw;
    this.pitch = THREE.MathUtils.clamp(this.pitch + look.pitch, 0.22, 0.95);
    this.cameraDistance = THREE.MathUtils.clamp(this.cameraDistance + this.input.consumeZoom() * 0.8, 6.5, 15);
    if (this.input.consumeAction('Space')) this.pulse();
    if (this.input.consumeAction('ShiftLeft') || this.input.consumeAction('ShiftRight')) this.dash();
    if (this.input.consumeAction('KeyE')) this.interact();

    this.updatePlayer(dt);
    this.updateEnemies(dt);
    this.updateShards();
    this.updateBeacons(dt);
    this.updateInteraction();
    this.world.update(this.time, dt);
    this.effects.update(dt);
    const regenBonus = this.syncedIds.size >= 2 ? 1.3 : 1;
    this.energy = Math.min(GAME_CONFIG.maxEnergy, this.energy + GAME_CONFIG.energyRegen * regenBonus * dt);
    if (this.currentDistrict !== 'hub' && this.syncedIds.has(this.currentDistrict)) {
      const district = DISTRICT_BY_ID[this.currentDistrict];
      if (this.distanceTo(district.x, district.z) < 6) this.health = Math.min(this.maxHealth, this.health + 4.5 * dt);
    }
    if (this.autosaveTimer >= GAME_CONFIG.autosaveSeconds) {
      this.autosaveTimer = 0;
      this.save();
    }
    if (this.snapshotTimer >= 0.12) {
      this.snapshotTimer = 0;
      this.emitSnapshot();
    }
  }

  private updatePlayer(dt: number): void {
    let moveX = this.input.moveX;
    let moveZ = this.input.moveZ;
    const length = Math.hypot(moveX, moveZ);
    if (length > 1) { moveX /= length; moveZ /= length; }
    const moving = Math.abs(moveX) + Math.abs(moveZ) > 0.02;
    const perkSpeed = this.syncedIds.size >= 4 ? 1.1 : 1;
    const speed = GAME_CONFIG.playerSpeed * perkSpeed * (this.dashTimer > 0 ? GAME_CONFIG.dashMultiplier : 1);
    const sin = Math.sin(this.yaw);
    const cos = Math.cos(this.yaw);
    const velocityX = (moveX * cos - moveZ * sin) * speed;
    const velocityZ = (-moveX * sin - moveZ * cos) * speed;
    let nextX = this.player.position.x + velocityX * dt;
    let nextZ = this.player.position.z + velocityZ * dt;
    const radial = Math.hypot(nextX, nextZ);
    if (radial > 96) { nextX = nextX / radial * 96; nextZ = nextZ / radial * 96; }
    for (const collider of this.world.colliders) {
      const dx = nextX - collider.x;
      const dz = nextZ - collider.z;
      const distance = Math.hypot(dx, dz);
      const minimum = collider.radius + 0.55;
      if (distance < minimum && distance > 0.001) {
        nextX = collider.x + dx / distance * minimum;
        nextZ = collider.z + dz / distance * minimum;
      }
    }
    this.player.position.x = nextX;
    this.player.position.z = nextZ;
    if (moving) {
      this.player.rotation.y = Math.atan2(-velocityX, -velocityZ);
      this.walkCycle += dt * (this.dashTimer > 0 ? 18 : 11);
      this.playerBody.position.y = 1.02 + Math.abs(Math.sin(this.walkCycle)) * 0.09;
      this.playerBody.rotation.z = Math.sin(this.walkCycle) * 0.045;
      this.playerHalo.rotation.z += dt * 2.2;
    } else {
      this.playerBody.position.y = 1.02 + Math.sin(this.time * 2.1) * 0.025;
      this.playerBody.rotation.z *= 0.85;
      this.playerHalo.rotation.z += dt * 0.5;
    }
    this.playerBody.scale.setScalar(this.invulnerable > 0 && Math.floor(this.time * 18) % 2 === 0 ? 0.92 : 1);
    this.currentDistrict = 'hub';
    let nearest = 20;
    for (const district of DISTRICTS) {
      const distance = this.distanceTo(district.x, district.z);
      if (distance < nearest) { nearest = distance; this.currentDistrict = district.id; }
    }
  }

  private updateEnemies(dt: number): void {
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      enemy.age += dt;
      enemy.attackCooldown = Math.max(0, enemy.attackCooldown - dt);
      enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);
      const dx = this.player.position.x - enemy.x;
      const dz = this.player.position.z - enemy.z;
      const distance = Math.max(0.001, Math.hypot(dx, dz));
      let velocityX = 0;
      let velocityZ = 0;
      if (distance < 21) {
        const difficulty = 1 + this.syncedIds.size * 0.035;
        const speed = (enemy.kind === 'guardian' ? 1.65 : enemy.kind === 'skitter' ? 2.8 : 2.35) * difficulty;
        if (enemy.kind === 'skitter' && distance > 4) {
          const strafe = Math.sin(enemy.age * 1.8) * 0.85;
          velocityX = (dx / distance + -dz / distance * strafe) * speed;
          velocityZ = (dz / distance + dx / distance * strafe) * speed;
        } else if (distance > (enemy.kind === 'guardian' ? 1.8 : 1.25)) {
          velocityX = dx / distance * speed;
          velocityZ = dz / distance * speed;
        }
        if (distance < 1.55 && enemy.attackCooldown <= 0) {
          enemy.attackCooldown = enemy.kind === 'guardian' ? 1.45 : 1.05;
          this.damage(enemy.kind === 'guardian' ? 16 : 11);
          this.player.position.x += dx / distance * 0.85;
          this.player.position.z += dz / distance * 0.85;
        }
      } else {
        const homeDx = enemy.homeX - enemy.x;
        const homeDz = enemy.homeZ - enemy.z;
        const homeDistance = Math.hypot(homeDx, homeDz);
        if (homeDistance > 1) {
          velocityX = homeDx / homeDistance * 0.8;
          velocityZ = homeDz / homeDistance * 0.8;
        }
      }
      enemy.x += velocityX * dt;
      enemy.z += velocityZ * dt;
      enemy.group.position.set(enemy.x, 0.45 + Math.sin(enemy.age * 2.4) * 0.12, enemy.z);
      enemy.group.rotation.y = Math.atan2(-velocityX, -velocityZ);
      enemy.body.rotation.y += dt * (enemy.kind === 'skitter' ? 2.4 : 0.8);
      enemy.ring.rotation.z += dt * (enemy.kind === 'guardian' ? 0.45 : 1.1);
      const material = enemy.body.material as THREE.MeshStandardMaterial;
      material.emissiveIntensity = enemy.hitFlash > 0 ? 3.2 : 0.9;
      const hitScale = enemy.hitFlash > 0 ? 1.18 : 1;
      enemy.body.scale.setScalar(hitScale);
    }
  }

  private updateShards(): void {
    for (const shard of this.world.shards) {
      if (shard.collected || this.distanceTo(shard.x, shard.z) > 1.55) continue;
      this.collectShard(shard.id);
    }
  }

  private collectShard(id: string): void {
    const shard = this.world.shards.find((item) => item.id === id);
    if (!shard || shard.collected) return;
    this.collectedIds.add(id);
    this.world.setShardCollected(id, true);
    this.inspiration += 1;
    this.energy = Math.min(GAME_CONFIG.maxEnergy, this.energy + 22);
    const district = DISTRICT_BY_ID[shard.district];
    this.effects.burst(shard.x, 1.3, shard.z, district.color, 18, 4.5);
    this.audio.sfx('pickup');
    const localCount = this.localCollected(shard.district);
    this.notify(`${district.label} · 记忆碎片 ${localCount}/3 · 能量恢复`);
    this.save();
  }

  private updateBeacons(dt: number): void {
    for (const district of DISTRICTS) {
      const beacon = this.world.beacons.get(district.id)!;
      if (beacon.channel <= 0 || beacon.synced) continue;
      if (this.distanceTo(district.x, district.z) > 4.2) {
        beacon.channel = 0;
        this.notify('同步中断：请留在信标旁边');
        continue;
      }
      beacon.channel += dt / 1.35;
      beacon.group.scale.setScalar(1 + Math.sin(this.time * 18) * 0.035);
      if (beacon.channel >= 1) this.syncDistrict(district.id);
    }
  }

  private updateInteraction(): void {
    this.interaction = null;
    this.prompt = '';
    let nearestDistance = Infinity;
    for (const district of DISTRICTS) {
      const beaconDistance = this.distanceTo(district.x, district.z);
      if (beaconDistance < 4.1 && beaconDistance < nearestDistance) {
        nearestDistance = beaconDistance;
        this.interaction = { kind: 'beacon', district };
      }
      const gate = this.world.gatePosition(district);
      const gateDistance = this.distanceTo(gate.x, gate.z);
      if (gateDistance < 3.4 && gateDistance < nearestDistance) {
        nearestDistance = gateDistance;
        this.interaction = { kind: 'gate', district };
      }
    }
    if (this.distanceTo(0, 0) < 5.8 && nearestDistance > 3) this.interaction = { kind: 'core' };
    if (!this.interaction) return;
    if (this.interaction.kind === 'gate') {
      this.prompt = `E 进入「${this.interaction.district.label}」原页面`;
      return;
    }
    if (this.interaction.kind === 'core') {
      this.prompt = this.won ? '中央核心运行稳定 · 世界已修复' : this.syncedIds.size === DISTRICTS.length ? 'E 重启中央神经核心' : `中央核心沉睡中 · 还需同步 ${DISTRICTS.length - this.syncedIds.size} 个区域`;
      return;
    }
    const district = this.interaction.district;
    const beacon = this.world.beacons.get(district.id)!;
    if (beacon.synced) this.prompt = '信标已同步 · 靠近可恢复稳定度';
    else if (beacon.channel > 0) this.prompt = `正在同步 ${Math.min(99, Math.floor(beacon.channel * 100))}% · 请保持靠近`;
    else if (this.localCollected(district.id) < 2) this.prompt = `信标缺少共鸣 · 本区碎片 ${this.localCollected(district.id)}/2`;
    else if (this.localEnemies(district.id) > 0) this.prompt = `信标受到干扰 · 剩余 ${this.localEnemies(district.id)} 个噪声`;
    else this.prompt = 'E 开始同步信标 · 保持靠近片刻';
  }

  private interact(): void {
    if (!this.interaction) return;
    if (this.interaction.kind === 'gate') {
      this.save();
      this.audio.sfx('ui');
      this.callbacks.onNavigate(this.interaction.district.route);
      return;
    }
    if (this.interaction.kind === 'core') {
      if (this.syncedIds.size === DISTRICTS.length && !this.won) this.victory();
      else if (!this.won) this.notify(`核心还需要 ${DISTRICTS.length - this.syncedIds.size} 个区域的共鸣`);
      return;
    }
    const id = this.interaction.district.id;
    const beacon = this.world.beacons.get(id)!;
    if (beacon.synced || beacon.channel > 0) return;
    if (this.localCollected(id) < 2) {
      this.notify('至少收集两枚本区碎片，才能建立共鸣');
      return;
    }
    if (this.localEnemies(id) > 0) {
      this.notify('先用能量脉冲净化本区噪声');
      return;
    }
    beacon.channel = 0.001;
    this.audio.sfx('ui');
    this.notify('同步开始，请留在信标旁边');
  }

  private syncDistrict(id: DistrictId): void {
    if (this.syncedIds.has(id)) return;
    const district = DISTRICT_BY_ID[id];
    const beacon = this.world.beacons.get(id)!;
    beacon.channel = 0;
    beacon.group.scale.setScalar(1);
    this.syncedIds.add(id);
    this.world.setBeaconSynced(id, true);
    this.inspiration += 3;
    this.health = Math.min(this.maxHealth, this.health + 35);
    this.energy = GAME_CONFIG.maxEnergy;
    this.effects.burst(district.x, 2.4, district.z, district.color, 48, 7);
    this.effects.pulse(district.x, 0.6, district.z, district.color);
    this.audio.sfx('sync');
    this.audio.setProgress(this.syncedIds.size);
    const perk = PERKS.find((item) => item.at === this.syncedIds.size);
    this.notify(`${district.label}信标已同步${perk ? ` · 解锁：${perk.text}` : ' · 区域恢复运行'}`);
    this.shake = 0.35;
    this.save();
    this.emitSnapshot();
  }

  private pulse(): void {
    if (this.pulseCooldown > 0) return;
    if (this.energy < GAME_CONFIG.pulseCost) {
      this.notify('能量不足：收集碎片或稍等恢复');
      this.audio.sfx('ui');
      return;
    }
    this.energy -= GAME_CONFIG.pulseCost;
    this.pulseCooldown = GAME_CONFIG.pulseCooldown;
    this.effects.pulse(this.player.position.x, 0.55, this.player.position.z);
    this.effects.burst(this.player.position.x, 1, this.player.position.z, 0x79f7e7, 10, 3.5);
    this.audio.sfx('pulse');
    this.shake = Math.max(this.shake, 0.12);
    const radius = GAME_CONFIG.pulseRadius + (this.syncedIds.size >= 2 ? 1.5 : 0);
    let hits = 0;
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      const dx = enemy.x - this.player.position.x;
      const dz = enemy.z - this.player.position.z;
      const distance = Math.hypot(dx, dz);
      if (distance > radius) continue;
      hits += 1;
      enemy.hp -= 1;
      enemy.hitFlash = 0.18;
      if (distance > 0.01) {
        enemy.x += dx / distance * 1.25;
        enemy.z += dz / distance * 1.25;
      }
      this.effects.burst(enemy.x, 1.1, enemy.z, 0xff8da4, 12, 4);
      if (enemy.hp <= 0) this.defeatEnemy(enemy);
    }
    if (hits > 0) this.audio.sfx('hit');
  }

  private defeatEnemy(enemy: EnemyEntity): void {
    if (!enemy.alive) return;
    enemy.alive = false;
    enemy.group.visible = false;
    this.defeatedIds.add(enemy.id);
    this.inspiration += 2;
    this.energy = Math.min(GAME_CONFIG.maxEnergy, this.energy + 18);
    this.effects.burst(enemy.x, 1.1, enemy.z, 0xff88ae, 26, 6);
    this.notify(`噪声已净化 · +2 灵感 · 本区剩余 ${this.localEnemies(enemy.district)}`);
    this.save();
  }

  private dash(): void {
    const cost = this.syncedIds.size >= 4 ? 12 : 18;
    if (this.dashTimer > 0 || this.energy < cost) return;
    this.energy -= cost;
    this.dashTimer = 0.28;
    this.invulnerable = Math.max(this.invulnerable, 0.2);
    this.effects.burst(this.player.position.x, 0.7, this.player.position.z, 0x83dfff, 9, 2.5);
    this.audio.sfx('dash');
  }

  private damage(amount: number): void {
    if (this.invulnerable > 0 || this.state.state !== 'playing') return;
    this.health -= amount;
    this.invulnerable = 0.75;
    this.shake = 0.6;
    this.audio.sfx('hit');
    this.effects.burst(this.player.position.x, 1, this.player.position.z, 0xff5f7e, 20, 5);
    for (const beacon of this.world.beacons.values()) beacon.channel = 0;
    if (this.health <= 0) {
      this.health = 0;
      this.state.transition('gameover');
      this.audio.sfx('lose');
      this.save(true);
    } else {
      this.notify(`稳定度受损 -${amount} · 冲刺可短暂回避伤害`);
    }
  }

  private victory(): void {
    this.won = true;
    this.bestTime = this.bestTime === null ? this.elapsed : Math.min(this.bestTime, this.elapsed);
    this.effects.burst(0, 6, 0, 0x79f7e7, 80, 11);
    this.effects.pulse(0, 0.6, 0);
    this.audio.sfx('win');
    this.state.transition('victory');
    this.save();
  }

  continueAfterVictory(): void {
    if (this.state.state === 'victory') this.state.transition('playing');
    this.notify('自由探索已开启 · 所有原页面入口保持开放');
  }

  private localCollected(id: DistrictId): number {
    let count = 0;
    for (let index = 0; index < 3; index += 1) if (this.collectedIds.has(`${id}:${index}`)) count += 1;
    return count;
  }

  private localEnemies(id: DistrictId): number {
    let count = 0;
    for (const enemy of this.enemies) if (enemy.district === id && enemy.alive) count += 1;
    return count;
  }

  private distanceTo(x: number, z: number): number {
    return Math.hypot(this.player.position.x - x, this.player.position.z - z);
  }

  private notify(text: string): void {
    this.notification = text;
    this.notificationKey += 1;
    this.notificationTimer = 3.4;
    this.emitSnapshot();
  }

  private save(recoverAtHub = false): void {
    const save: SaveData = {
      version: 2,
      collectedIds: [...this.collectedIds],
      syncedIds: [...this.syncedIds],
      defeatedIds: [...this.defeatedIds],
      inspiration: this.inspiration,
      health: recoverAtHub ? this.maxHealth : Math.max(1, this.health),
      energy: recoverAtHub ? GAME_CONFIG.maxEnergy : this.energy,
      playerX: recoverAtHub ? 0 : this.player.position.x,
      playerZ: recoverAtHub ? 9 : this.player.position.z,
      elapsed: this.elapsed,
      won: this.won,
      bestTime: this.bestTime,
    };
    this.hasSave = writeSave(save) || this.hasSave;
  }

  private snapshot(): GameSnapshot {
    return {
      phase: this.state.state,
      health: this.health,
      maxHealth: this.maxHealth,
      energy: this.energy,
      inspiration: this.inspiration,
      collected: this.collectedIds.size,
      totalShards: this.world.shards.length,
      synced: this.syncedIds.size,
      currentDistrict: this.currentDistrict,
      prompt: this.prompt,
      notification: this.notification,
      notificationKey: this.notificationKey,
      muted: this.audio.muted,
      quality: this.quality,
      mapOpen: this.mapOpen,
      hasSave: this.hasSave,
      elapsed: this.elapsed,
      bestTime: this.bestTime,
      won: this.won,
      playerX: this.player.position.x,
      playerZ: this.player.position.z,
      yaw: this.yaw,
      districts: DISTRICTS.map((district) => ({
        id: district.id,
        collected: this.localCollected(district.id),
        total: 3,
        enemies: this.localEnemies(district.id),
        synced: this.syncedIds.has(district.id),
      })),
    };
  }

  private emitSnapshot(): void {
    if (!this.disposed) this.callbacks.onSnapshot(this.snapshot());
  }

  private render(): void {
    if (this.disposed) return;
    if (this.state.state === 'title') {
      const orbit = this.time * 0.055;
      this.camera.position.set(Math.sin(orbit) * 36, 18, Math.cos(orbit) * 36);
      this.camera.lookAt(0, 3.2, 0);
    } else {
      const horizontal = Math.cos(this.pitch) * this.cameraDistance;
      const shakeX = Math.sin(this.time * 83) * this.shake * 0.28;
      const shakeY = Math.cos(this.time * 71) * this.shake * 0.2;
      this.camera.position.set(
        this.player.position.x + Math.sin(this.yaw) * horizontal + shakeX,
        this.player.position.y + 1.3 + Math.sin(this.pitch) * this.cameraDistance + shakeY,
        this.player.position.z + Math.cos(this.yaw) * horizontal,
      );
      this.camera.lookAt(this.player.position.x, this.player.position.y + 4, this.player.position.z);
    }
    this.renderer.render(this.world.scene, this.camera);
    window.__GAME_READY__ = true;
    const now = performance.now();
    if (now - this.fpsLast >= 1000) {
      this.fps = this.fpsFrames * 1000 / (now - this.fpsLast);
      this.fpsFrames = 0;
      this.fpsLast = now;
    }
  }

  private readonly resize = (): void => {
    const width = this.canvas.parentElement?.clientWidth || window.innerWidth;
    const height = this.canvas.parentElement?.clientHeight || window.innerHeight;
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
    this.world.setViewport(width, height);
    this.renderer.setSize(width, height, false);
  };

  private readonly onVisibility = (): void => {
    if (document.hidden && this.state.state === 'playing') this.pause();
  };

  getProbe(): { x: number; y: number; z: number } {
    return { x: this.player.position.x, y: this.player.position.y, z: this.player.position.z };
  }

  getDebugSnapshot(): Record<string, unknown> {
    return {
      ...this.snapshot(),
      fps: this.fps,
      drawCalls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
      activeEnemies: this.enemies.filter((enemy) => enemy.alive).length,
      gpu: this.gpu,
    };
  }

  debugTeleport(id: DistrictId | 'hub'): void {
    const point = id === 'hub' ? { x: 0, z: 7 } : this.world.gatePosition(DISTRICT_BY_ID[id]);
    this.player.position.set(point.x, 0.45, point.z);
    this.invulnerable = 2;
  }

  debugApproachEnemy(id: DistrictId): void {
    const enemy = this.enemies.find((item) => item.district === id && item.alive);
    if (!enemy) return;
    this.player.position.set(enemy.x, 0.45, enemy.z + 2);
    this.energy = GAME_CONFIG.maxEnergy;
    this.invulnerable = 2;
    this.pulseCooldown = 0;
  }

  debugPrepareDistrict(id: DistrictId): void {
    for (let index = 0; index < 2; index += 1) {
      const shard = this.world.shards.find((item) => item.id === `${id}:${index}`);
      if (shard && !shard.collected) {
        this.player.position.set(shard.x, 0.45, shard.z);
        this.collectShard(shard.id);
      }
    }
    for (const enemy of this.enemies) if (enemy.district === id && enemy.alive) this.defeatEnemy(enemy);
    const district = DISTRICT_BY_ID[id];
    this.player.position.set(district.x + 2.4, 0.45, district.z);
    this.updateInteraction();
  }

  debugDamage(amount: number): void {
    this.invulnerable = 0;
    this.damage(amount);
  }

  dispose(): void {
    if (this.disposed) return;
    if (this.state.state === 'playing') this.save();
    this.disposed = true;
    this.loop.stop();
    window.removeEventListener('resize', this.resize);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.input.dispose();
    this.audio.dispose();
    this.effects.dispose();
    for (const resource of this.playerResources) resource.dispose();
    this.world.dispose();
    this.renderer.dispose();
    window.__GAME_READY__ = false;
  }
}
