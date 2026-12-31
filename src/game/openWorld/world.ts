import * as THREE from 'three';
import { ENTITIES, ZONES } from './atlas';
import { PLATFORMS, SHARDS } from './collectibles';
import { WORLD_CONFIG } from './config';
import { portraitCandidates } from './portrait';
import type { EntityKind, EntityModel, Quality, WorldEntity, ZoneDefinition, ZoneId } from './types';
import type { TrialGate } from './trials';

/* ─── Entity part blueprints ─────────────────────────────────────────────── */

interface PartSpec {
  geometry: THREE.BufferGeometry;
  /** Local offset inside the entity's own frame. */
  offset: [number, number, number];
  rotation?: [number, number, number];
  /** Accent parts take the zone colour and brighten once visited. */
  accent?: boolean;
  fixed?: number;
}

const KINDS: EntityKind[] = ['stele', 'npc', 'arcade', 'pod', 'terminal', 'index'];

function partsFor(kind: EntityKind): PartSpec[] {
  switch (kind) {
    case 'stele':
      return [
        { geometry: new THREE.CylinderGeometry(0.95, 1.12, 0.32, 8), offset: [0, 0.16, 0], fixed: 0x363c5c },
        { geometry: new THREE.BoxGeometry(1.5, 3.0, 0.36), offset: [0, 1.82, 0], fixed: 0x4c5478 },
        { geometry: new THREE.BoxGeometry(1.64, 0.18, 0.5), offset: [0, 3.41, 0], accent: true },
        { geometry: new THREE.BoxGeometry(0.12, 2.1, 0.42), offset: [0, 1.8, 0], accent: true },
      ];
    case 'npc':
      return [
        { geometry: new THREE.CylinderGeometry(0.62, 0.74, 0.18, 14), offset: [0, 0.09, 0], fixed: 0x31385a },
        { geometry: new THREE.CapsuleGeometry(0.4, 0.95, 4, 10), offset: [0, 1.0, 0], fixed: 0x8f98b8 },
        { geometry: new THREE.SphereGeometry(0.36, 16, 12), offset: [0, 2.06, 0], fixed: 0xe2e8f6 },
        { geometry: new THREE.TorusGeometry(0.5, 0.065, 6, 22), offset: [0, 1.6, 0], rotation: [Math.PI / 2, 0, 0], accent: true },
      ];
    case 'arcade':
      return [
        { geometry: new THREE.BoxGeometry(1.42, 2.0, 0.95), offset: [0, 1.0, 0], fixed: 0x2a3050 },
        { geometry: new THREE.BoxGeometry(1.52, 0.36, 1.06), offset: [0, 2.2, 0], accent: true },
        { geometry: new THREE.PlaneGeometry(1.06, 0.78), offset: [0, 1.42, 0.5], rotation: [-0.3, 0, 0], accent: true },
        { geometry: new THREE.BoxGeometry(1.1, 0.16, 0.42), offset: [0, 0.92, 0.56], rotation: [-0.5, 0, 0], fixed: 0x5a6388 },
      ];
    case 'pod':
      return [
        { geometry: new THREE.CylinderGeometry(2.0, 2.2, 0.34, 20), offset: [0, 0.17, 0], fixed: 0x2c3352 },
        { geometry: new THREE.SphereGeometry(1.55, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), offset: [0, 0.34, 0], fixed: 0x3d4670 },
        { geometry: new THREE.SphereGeometry(0.46, 16, 12), offset: [0, 1.25, 0], accent: true },
        { geometry: new THREE.TorusGeometry(1.62, 0.07, 6, 28), offset: [0, 0.42, 0], rotation: [Math.PI / 2, 0, 0], accent: true },
      ];
    case 'terminal':
      return [
        { geometry: new THREE.CylinderGeometry(0.6, 0.72, 0.14, 12), offset: [0, 0.07, 0], fixed: 0x30375a },
        { geometry: new THREE.CylinderGeometry(0.15, 0.2, 1.3, 8), offset: [0, 0.72, 0], fixed: 0x4b5379 },
        { geometry: new THREE.BoxGeometry(1.6, 1.02, 0.12), offset: [0, 1.72, 0.12], rotation: [-0.34, 0, 0], fixed: 0x2b3150 },
        { geometry: new THREE.PlaneGeometry(1.4, 0.84), offset: [0, 1.74, 0.2], rotation: [-0.34, 0, 0], accent: true },
      ];
    case 'index':
    default:
      return [
        { geometry: new THREE.CylinderGeometry(2.5, 2.8, 0.42, 28), offset: [0, 0.21, 0], fixed: 0x2f3657 },
        { geometry: new THREE.CylinderGeometry(0.46, 0.62, 2.5, 10), offset: [0, 1.6, 0], accent: true },
        { geometry: new THREE.TorusGeometry(1.7, 0.08, 6, 40), offset: [0, 3.1, 0], rotation: [Math.PI / 2, 0, 0], accent: true },
        { geometry: new THREE.OctahedronGeometry(0.62, 0), offset: [0, 3.9, 0], accent: true },
      ];
  }
}

const LABEL_HEIGHT: Record<EntityKind, number> = {
  stele: 4.1,
  npc: 3.25,
  arcade: 3.0,
  pod: 3.1,
  terminal: 2.9,
  index: 5.2,
};

interface InstancedPart {
  mesh: THREE.InstancedMesh;
  accent: boolean;
  entities: WorldEntity[];
}

/* ─── Scene ──────────────────────────────────────────────────────────────── */

export class OpenWorldScene {
  readonly scene = new THREE.Scene();
  readonly models: EntityModel[] = [];
  readonly modelById = new Map<string, EntityModel>();
  readonly colliders: Array<{ x: number; z: number; radius: number }> = [];

  private readonly geometries = new Set<THREE.BufferGeometry>();
  private readonly materials = new Set<THREE.Material>();
  private readonly textures = new Set<THREE.Texture>();
  private readonly animated: THREE.Object3D[] = [];
  private readonly instanced: InstancedPart[] = [];
  private readonly decorations: THREE.InstancedMesh[] = [];
  private readonly portraits = new Map<string, THREE.Sprite>();
  private readonly skyMaterial: THREE.ShaderMaterial;
  private readonly glowTexture: THREE.CanvasTexture;
  private readonly sharedMaterial: THREE.MeshStandardMaterial;
  private glowPoints!: THREE.Points;
  private glowColors!: THREE.BufferAttribute;
  private readonly glowIndex = new Map<string, number>();
  private readonly highlighter = new THREE.Group();
  private stars!: THREE.Points;
  private shardMesh!: THREE.InstancedMesh;
  private readonly shardIndex = new Map<string, number>();
  private readonly shardTaken = new Set<string>();
  private readonly meteor = new THREE.Group();
  private meteorAge = 0;
  private readonly scanRing: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  private scanAge = -1;
  private scanReach = 0;
  private readonly zoneBeams = new Map<ZoneId, THREE.Mesh>();
  /** Gate rings for the running trial course; hidden when no trial is active. */
  private readonly trialGates: Array<{ group: THREE.Group; ring: THREE.Mesh; beam: THREE.Mesh }> = [];
  private trialNext = -1;

  constructor() {
    this.scene.background = new THREE.Color(0x070818);
    this.scene.fog = new THREE.FogExp2(0x090b20, 0.0034);
    this.glowTexture = this.createGlowTexture();
    this.sharedMaterial = this.trackMaterial(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.52, metalness: 0.28 }));
    this.skyMaterial = this.buildSky();
    this.buildLights();
    this.buildIsland();
    this.buildHub();
    for (const zone of ZONES) if (zone.id !== 'hub') this.buildZone(zone);
    this.buildEntities();
    this.buildGlow();
    this.buildPortraits();
    this.buildHighlighter();
    this.buildDecorations();
    this.buildStars();
    this.buildPlatforms();
    this.buildShards();
    this.buildMeteor();
    this.scanRing = this.buildScanRing();
    this.buildZoneBeams();
    this.buildTrialGates();
  }

  /* ── tracking ── */

  private trackGeometry<T extends THREE.BufferGeometry>(geometry: T): T {
    this.geometries.add(geometry);
    return geometry;
  }

  private trackMaterial<T extends THREE.Material>(material: T): T {
    this.materials.add(material);
    return material;
  }

  private mesh(geometry: THREE.BufferGeometry, material: THREE.Material, parent: THREE.Object3D): THREE.Mesh {
    const mesh = new THREE.Mesh(this.trackGeometry(geometry), material);
    parent.add(mesh);
    return mesh;
  }

  private standard(color: number, options: Partial<THREE.MeshStandardMaterialParameters> = {}): THREE.MeshStandardMaterial {
    return this.trackMaterial(new THREE.MeshStandardMaterial({ color, roughness: 0.56, metalness: 0.22, ...options }));
  }

  private basic(color: number, options: Partial<THREE.MeshBasicMaterialParameters> = {}): THREE.MeshBasicMaterial {
    return this.trackMaterial(new THREE.MeshBasicMaterial({ color, ...options }));
  }

  /* ── textures ── */

  private createGlowTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const context = canvas.getContext('2d')!;
    const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.18, 'rgba(255,255,255,.62)');
    gradient.addColorStop(0.5, 'rgba(255,255,255,.14)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 128, 128);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    this.textures.add(texture);
    return texture;
  }

  // Three shares the default sprite quad across renderers. Its dispose listeners
  // would retain every previous WebGL context after navigating away.
  private spriteQuad?: THREE.BufferGeometry;

  private makeSprite(material: THREE.SpriteMaterial): THREE.Sprite {
    const sprite = new THREE.Sprite(material);
    this.spriteQuad ??= this.trackGeometry(sprite.geometry.clone());
    sprite.geometry = this.spriteQuad;
    return sprite;
  }

  private makeGlow(color: number, scale: number, opacity = 0.65): THREE.Sprite {
    const material = this.trackMaterial(new THREE.SpriteMaterial({
      map: this.glowTexture,
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }));
    const sprite = this.makeSprite(material);
    sprite.scale.setScalar(scale);
    return sprite;
  }

  private makeLabel(title: string, subtitle: string, color: string): THREE.Sprite {
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 192;
    const context = canvas.getContext('2d')!;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.textAlign = 'center';
    context.shadowColor = color;
    context.shadowBlur = 24;
    context.fillStyle = '#f7f5ff';
    context.font = '600 58px "Noto Sans SC", sans-serif';
    context.fillText(title, 384, 82);
    context.shadowBlur = 0;
    context.fillStyle = color;
    context.font = '500 24px "JetBrains Mono", monospace';
    context.fillText(subtitle, 384, 132);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    this.textures.add(texture);
    const material = this.trackMaterial(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
    const sprite = this.makeSprite(material);
    sprite.scale.set(15, 3.75, 1);
    return sprite;
  }

  /* ── environment ── */

  private buildSky(): THREE.ShaderMaterial {
    const material = this.trackMaterial(new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { uTime: { value: 0 } },
      vertexShader: `varying vec3 vWorld; void main(){ vec4 world = modelMatrix * vec4(position,1.0); vWorld = world.xyz; gl_Position = projectionMatrix * viewMatrix * world; }`,
      fragmentShader: `
        varying vec3 vWorld; uniform float uTime;
        void main(){
          float h = normalize(vWorld).y * .5 + .5;
          vec3 low = vec3(.055,.035,.14);
          vec3 mid = vec3(.025,.07,.15);
          vec3 high = vec3(.008,.012,.045);
          vec3 color = mix(low, mid, smoothstep(.0,.42,h));
          color = mix(color, high, smoothstep(.42,1.,h));
          float band = exp(-pow((h-.36)*8.,2.)) * .11;
          color += vec3(.08,.28,.30) * band * (1. + sin(uTime*.08)*.08);
          gl_FragColor = vec4(color,1.);
        }`,
    }));
    const sky = new THREE.Mesh(this.trackGeometry(new THREE.SphereGeometry(420, 32, 18)), material);
    this.scene.add(sky);
    return material;
  }

  private buildLights(): void {
    this.scene.add(new THREE.HemisphereLight(0xa7dfff, 0x24123f, 2.25));
    const sun = new THREE.DirectionalLight(0xffe1c2, 3.0);
    sun.position.set(-70, 110, 40);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -150;
    sun.shadow.camera.right = 150;
    sun.shadow.camera.top = 150;
    sun.shadow.camera.bottom = -150;
    sun.shadow.camera.near = 5;
    sun.shadow.camera.far = 320;
    sun.shadow.bias = -0.0005;
    this.scene.add(sun);
    const coreLight = new THREE.PointLight(0x63f4e3, 70, 70, 2);
    coreLight.position.set(0, 9, 0);
    this.scene.add(coreLight);
  }

  private buildIsland(): void {
    const radius = WORLD_CONFIG.worldRadius;
    const rock = this.standard(0x17192f, { roughness: 0.94, metalness: 0.04 });
    const top = this.standard(0x252b45, { roughness: 0.82, metalness: 0.08 });
    const underside = this.mesh(new THREE.CylinderGeometry(radius - 2, radius * 0.38, 46, 72, 4), rock, this.scene);
    underside.position.y = -25.5;
    const ground = this.mesh(new THREE.CylinderGeometry(radius, radius - 2, 3, 112), top, this.scene);
    ground.position.y = -1.1;
    ground.receiveShadow = true;
    const rim = this.mesh(new THREE.TorusGeometry(radius - 0.6, 0.2, 6, 160), this.basic(0x5ccbc8, { transparent: true, opacity: 0.32 }), this.scene);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.43;
    const voidDisc = this.mesh(new THREE.CircleGeometry(420, 64), this.basic(0x080719, { transparent: true, opacity: 0.85 }), this.scene);
    voidDisc.rotation.x = -Math.PI / 2;
    voidDisc.position.y = -52;

    const pathMaterial = this.standard(0x343958, { roughness: 0.64, metalness: 0.28 });
    const lineMaterial = this.basic(0x77e8d8, { transparent: true, opacity: 0.26 });
    for (const zone of ZONES) {
      if (zone.id === 'hub') continue;
      const length = WORLD_CONFIG.zoneRadius - WORLD_CONFIG.hubRadius - 6;
      const middle = WORLD_CONFIG.hubRadius + 2 + length / 2;
      const path = this.mesh(new THREE.BoxGeometry(6.2, 0.24, length), pathMaterial, this.scene);
      path.position.set(Math.sin(zone.angle) * middle, 0.3, -Math.cos(zone.angle) * middle);
      path.rotation.y = zone.angle;
      path.receiveShadow = true;
      const line = this.mesh(new THREE.BoxGeometry(0.14, 0.03, length - 1), lineMaterial, this.scene);
      line.position.copy(path.position);
      line.position.y = 0.44;
      line.rotation.y = zone.angle;
    }
  }

  private buildHub(): void {
    const radius = WORLD_CONFIG.hubRadius;
    const platform = this.mesh(new THREE.CylinderGeometry(radius, radius + 1.5, 0.5, 72), this.standard(0x303651, { metalness: 0.35 }), this.scene);
    platform.position.y = 0.25;
    platform.receiveShadow = true;
    const ringMaterial = this.basic(0x6df6e2, { transparent: true, opacity: 0.5 });
    for (const ringRadius of [7, 13, radius - 1]) {
      const ring = this.mesh(new THREE.TorusGeometry(ringRadius, 0.08, 4, 72), ringMaterial, this.scene);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.54;
    }
  }

  private buildZone(zone: ZoneDefinition): void {
    const group = new THREE.Group();
    group.position.set(zone.x, 0, zone.z);
    group.rotation.y = zone.angle;
    this.scene.add(group);

    const platform = this.mesh(new THREE.CylinderGeometry(zone.radius, zone.radius + 1, 0.42, 64), this.standard(0x2b3049, { metalness: 0.25 }), group);
    platform.position.y = 0.21;
    platform.receiveShadow = true;
    const underside = this.mesh(new THREE.CylinderGeometry(zone.radius - 2.5, 2.6, 20, 12, 3), this.standard(0x191a31, { roughness: 0.92 }), group);
    underside.position.y = -9.9;
    const trim = this.mesh(new THREE.TorusGeometry(zone.radius - 0.4, 0.11, 5, 96), this.basic(zone.color, { transparent: true, opacity: 0.5 }), group);
    trim.rotation.x = Math.PI / 2;
    trim.position.y = 0.45;

    this.buildLandmark(zone, group);
    this.colliders.push({ x: zone.x, z: zone.z, radius: 4.2 });

    const label = this.makeLabel(zone.label.zh, zone.caption, zone.cssColor);
    label.position.set(0, 11.5, -5);
    group.add(label);
  }

  /** A small themed sculpture at the heart of each zone. */
  private buildLandmark(zone: ZoneDefinition, parent: THREE.Group): void {
    const architecture = new THREE.Group();
    architecture.position.set(0, 0.45, 0);
    parent.add(architecture);
    const accent = this.standard(zone.color, { emissive: zone.color, emissiveIntensity: 0.6, roughness: 0.32 });
    const dark = this.standard(0x3b405c, { metalness: 0.55, roughness: 0.38 });
    const pale = this.standard(0xb9c5d8, { metalness: 0.18, roughness: 0.5 });

    const base = this.mesh(new THREE.CylinderGeometry(3.0, 3.5, 0.5, 16), dark, architecture);
    base.position.y = 0.25;

    if (zone.id === 'miia') {
      const moon = this.mesh(new THREE.TorusGeometry(2.4, 0.36, 8, 40, Math.PI * 1.55), accent, architecture);
      moon.position.y = 3.6;
      moon.rotation.z = -0.55;
      for (let index = 0; index < 5; index += 1) {
        const petal = this.mesh(new THREE.SphereGeometry(0.28 + index * 0.03, 8, 6), accent, architecture);
        const angle = index * Math.PI * 0.4;
        petal.position.set(Math.cos(angle) * 3.2, 1.4 + index * 0.6, Math.sin(angle) * 1.1);
      }
    } else if (zone.id === 'world') {
      const globe = this.mesh(new THREE.IcosahedronGeometry(1.45, 2), accent, architecture);
      globe.position.y = 3.7;
      for (let index = 0; index < 3; index += 1) {
        const ring = this.mesh(new THREE.TorusGeometry(2.6, 0.09, 6, 40), index === 1 ? pale : accent, architecture);
        ring.position.y = 3.7;
        ring.rotation.set(index * 0.8, index * 0.65, index * 0.45);
        this.animated.push(ring);
      }
      this.animated.push(globe);
    } else if (zone.id === 'stories') {
      for (let index = -1; index <= 1; index += 1) {
        const left = this.mesh(new THREE.BoxGeometry(2.0, 0.22, 2.9), pale, architecture);
        left.position.set(index * 2.7 - 0.95, 1.5 + Math.abs(index) * 0.4, 0);
        left.rotation.z = -0.22;
        const right = this.mesh(new THREE.BoxGeometry(2.0, 0.22, 2.9), pale, architecture);
        right.position.set(index * 2.7 + 0.95, 1.5 + Math.abs(index) * 0.4, 0);
        right.rotation.z = 0.22;
        const spine = this.mesh(new THREE.BoxGeometry(0.15, 0.32, 2.95), accent, architecture);
        spine.position.set(index * 2.7, 1.33 + Math.abs(index) * 0.4, 0);
      }
    } else if (zone.id === 'characters') {
      for (let index = 0; index < 3; index += 1) {
        const angle = index / 3 * Math.PI * 2;
        const figure = new THREE.Group();
        figure.position.set(Math.cos(angle) * 2.2, 0.5, Math.sin(angle) * 1.4);
        architecture.add(figure);
        const body = this.mesh(new THREE.CapsuleGeometry(0.42, 1.0, 4, 8), index === 1 ? pale : accent, figure);
        body.position.y = 1.1;
        const head = this.mesh(new THREE.SphereGeometry(0.48, 12, 8), pale, figure);
        head.position.y = 2.35;
      }
      const relation = this.mesh(new THREE.TorusGeometry(3.1, 0.06, 4, 40), accent, architecture);
      relation.rotation.x = Math.PI / 2;
      relation.position.y = 0.9;
      this.animated.push(relation);
    } else if (zone.id === 'math') {
      const knot = this.mesh(new THREE.TorusKnotGeometry(1.4, 0.24, 72, 8, 2, 3), accent, architecture);
      knot.position.y = 3.5;
      this.animated.push(knot);
      for (const side of [-1, 1]) {
        const monolith = this.mesh(new THREE.BoxGeometry(0.66, 3.9, 0.66), dark, architecture);
        monolith.position.set(side * 3.0, 2.0, 0);
        monolith.rotation.z = side * 0.16;
      }
    } else if (zone.id === 'playground') {
      for (let index = 0; index < 5; index += 1) {
        const block = this.mesh(new THREE.BoxGeometry(1.35, 1.35, 1.35), index % 2 ? pale : accent, architecture);
        block.position.set((index % 3 - 1) * 1.6, 1.3 + Math.floor(index / 3) * 1.5, (index % 2 - 0.5) * 1.2);
        block.rotation.y = index * 0.25;
      }
      const target = this.mesh(new THREE.TorusGeometry(2.0, 0.2, 8, 32), accent, architecture);
      target.position.y = 4.6;
      this.animated.push(target);
    } else if (zone.id === 'ai') {
      for (let index = -1; index <= 1; index += 1) {
        const spire = this.mesh(new THREE.CylinderGeometry(0.16, 0.75, 4.2 + (1 - Math.abs(index)) * 2.0, 6), dark, architecture);
        spire.position.set(index * 2.1, 2.4 + (1 - Math.abs(index)) * 1.0, 0);
        const tip = this.mesh(new THREE.OctahedronGeometry(0.45), accent, architecture);
        tip.position.set(index * 2.1, 4.8 + (1 - Math.abs(index)) * 2.0, 0);
        this.animated.push(tip);
      }
      const signal = this.mesh(new THREE.TorusGeometry(3.0, 0.07, 5, 40), accent, architecture);
      signal.position.y = 3.8;
      signal.rotation.x = Math.PI / 2.5;
      this.animated.push(signal);
    } else {
      const dome = this.mesh(new THREE.SphereGeometry(2.2, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), pale, architecture);
      dome.position.y = 0.5;
      const telescope = this.mesh(new THREE.CylinderGeometry(0.34, 0.52, 3.8, 10), accent, architecture);
      telescope.position.set(0.7, 3.0, 0);
      telescope.rotation.z = -0.72;
    }

    architecture.traverse((object) => {
      if (object instanceof THREE.Mesh) object.castShadow = true;
    });
  }

  /* ── entities ── */

  private buildEntities(): void {
    const byKind = new Map<EntityKind, WorldEntity[]>();
    for (const entity of ENTITIES) {
      const list = byKind.get(entity.kind) ?? [];
      list.push(entity);
      byKind.set(entity.kind, list);
      const model: EntityModel = { entity, labelY: LABEL_HEIGHT[entity.kind], visited: false };
      this.models.push(model);
      this.modelById.set(entity.id, model);
      this.colliders.push({ x: entity.x, z: entity.z, radius: entity.radius });
    }

    const offset = new THREE.Vector3();
    const euler = new THREE.Euler();
    const local = new THREE.Matrix4();
    const world = new THREE.Matrix4();
    const quaternion = new THREE.Quaternion();
    const one = new THREE.Vector3(1, 1, 1);
    const color = new THREE.Color();

    for (const kind of KINDS) {
      const list = byKind.get(kind);
      if (!list || list.length === 0) continue;
      for (const part of partsFor(kind)) {
        const mesh = new THREE.InstancedMesh(this.trackGeometry(part.geometry), this.sharedMaterial, list.length);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        list.forEach((entity, index) => {
          const zone = ZONES.find((item) => item.id === entity.zone)!;
          const facing = entity.zone === 'hub' ? 0 : Math.atan2(zone.x - entity.x, zone.z - entity.z);
          world.compose(new THREE.Vector3(entity.x, 0.45, entity.z), quaternion.setFromEuler(euler.set(0, facing, 0)), one);
          offset.set(part.offset[0], part.offset[1], part.offset[2]);
          local.compose(offset, quaternion.setFromEuler(euler.set(...(part.rotation ?? [0, 0, 0]))), one);
          mesh.setMatrixAt(index, world.clone().multiply(local));
          if (part.accent) color.setHex(zone.color).multiplyScalar(0.45);
          else color.setHex(part.fixed ?? 0x4a5172);
          mesh.setColorAt(index, color);
        });
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        this.scene.add(mesh);
        this.instanced.push({ mesh, accent: Boolean(part.accent), entities: list });
      }
    }
  }

  private buildGlow(): void {
    const count = ENTITIES.length;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    ENTITIES.forEach((entity, index) => {
      positions[index * 3] = entity.x;
      positions[index * 3 + 1] = LABEL_HEIGHT[entity.kind] - 0.3;
      positions[index * 3 + 2] = entity.z;
      this.glowIndex.set(entity.id, index);
      colors[index * 3] = 0.2;
      colors[index * 3 + 1] = 0.2;
      colors[index * 3 + 2] = 0.25;
    });
    const geometry = this.trackGeometry(new THREE.BufferGeometry());
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.glowColors = new THREE.BufferAttribute(colors, 3);
    geometry.setAttribute('color', this.glowColors);
    const material = this.trackMaterial(new THREE.PointsMaterial({
      size: 4.2,
      map: this.glowTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    }));
    this.glowPoints = new THREE.Points(geometry, material);
    this.scene.add(this.glowPoints);
  }

  private buildPortraits(): void {
    const loader = new THREE.TextureLoader();
    for (const model of this.models) {
      const entity = model.entity;
      if (entity.kind !== 'npc' || entity.panel.type !== 'character') continue;
      const canvas = document.createElement('canvas');
      canvas.width = 160;
      canvas.height = 160;
      const context = canvas.getContext('2d')!;
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      this.textures.add(texture);
      const draw = (image?: HTMLImageElement) => {
        context.clearRect(0, 0, 160, 160);
        context.save();
        context.beginPath();
        context.arc(80, 80, 70, 0, Math.PI * 2);
        context.closePath();
        context.clip();
        if (image) {
          context.drawImage(image, 0, 0, 160, 160);
        } else {
          context.fillStyle = '#2a3156';
          context.fillRect(0, 0, 160, 160);
          context.fillStyle = '#dfe6f5';
          context.font = '600 64px "Noto Sans SC", sans-serif';
          context.textAlign = 'center';
          context.textBaseline = 'middle';
          context.fillText(entity.label.zh.slice(0, 1), 80, 84);
        }
        context.restore();
        context.lineWidth = 6;
        context.strokeStyle = 'rgba(255,255,255,.82)';
        context.beginPath();
        context.arc(80, 80, 70, 0, Math.PI * 2);
        context.stroke();
        texture.needsUpdate = true;
      };
      draw();
      const sprite = this.makeSprite(this.trackMaterial(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false })));
      sprite.scale.set(1.25, 1.25, 1);
      sprite.position.set(entity.x, 3.05, entity.z);
      this.scene.add(sprite);
      this.portraits.set(entity.id, sprite);

      const candidates = portraitCandidates(entity.panel.type === 'character' ? entity.panel.id : '');
      const tryLoad = (index: number): void => {
        const source = candidates[index];
        if (!source) return;
        loader.load(source, (loaded) => {
          draw(loaded.image as HTMLImageElement);
          loaded.dispose();
        }, undefined, () => tryLoad(index + 1));
      };
      if (candidates.length > 0) tryLoad(0);
    }
  }

  private buildHighlighter(): void {
    const ring = this.mesh(new THREE.TorusGeometry(1.5, 0.07, 6, 40), this.basic(0xffffff, { transparent: true, opacity: 0.85 }), this.highlighter);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.62;
    const beam = this.mesh(
      new THREE.CylinderGeometry(0.9, 1.4, 7, 20, 1, true),
      this.basic(0x9ffff0, { transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }),
      this.highlighter,
    );
    beam.position.y = 4.1;
    const glow = this.makeGlow(0x9ffff0, 7, 0.4);
    glow.position.y = 1.4;
    this.highlighter.add(glow);
    this.highlighter.visible = false;
    this.scene.add(this.highlighter);
    this.animated.push(ring);
  }

  private buildDecorations(): void {
    let seed = 20261123;
    const random = () => {
      seed += 0x6D2B79F5;
      let value = seed;
      value = Math.imul(value ^ (value >>> 15), value | 1);
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
    const perZone = 26;
    const zones = ZONES.filter((zone) => zone.id !== 'hub');
    const crystals = new THREE.InstancedMesh(
      this.trackGeometry(new THREE.ConeGeometry(0.36, 1.7, 5)),
      this.standard(0x7585aa, { emissive: 0x27354d, emissiveIntensity: 0.4, roughness: 0.4 }),
      zones.length * perZone,
    );
    const dummy = new THREE.Object3D();
    let cursor = 0;
    for (const zone of zones) {
      for (let index = 0; index < perZone; index += 1) {
        const angle = random() * Math.PI * 2;
        const radius = zone.radius - 2.2 + random() * 1.6;
        dummy.position.set(zone.x + Math.cos(angle) * radius, 0.8, zone.z + Math.sin(angle) * radius);
        dummy.rotation.set((random() - 0.5) * 0.25, random() * Math.PI, (random() - 0.5) * 0.25);
        const scale = 0.55 + random() * 1.15;
        dummy.scale.set(scale, scale, scale);
        dummy.updateMatrix();
        crystals.setMatrixAt(cursor, dummy.matrix);
        cursor += 1;
      }
    }
    crystals.instanceMatrix.needsUpdate = true;
    crystals.castShadow = true;
    this.scene.add(crystals);
    this.decorations.push(crystals);
  }

  private buildStars(): void {
    const count = 720;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const color = new THREE.Color();
    let seed = 7419;
    const random = () => {
      seed += 0x6D2B79F5;
      let value = seed;
      value = Math.imul(value ^ (value >>> 15), value | 1);
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
    for (let index = 0; index < count; index += 1) {
      const theta = random() * Math.PI * 2;
      const phi = Math.acos(0.08 + random() * 0.92);
      const radius = 230 + random() * 130;
      positions[index * 3] = Math.sin(phi) * Math.cos(theta) * radius;
      positions[index * 3 + 1] = Math.cos(phi) * radius + 30;
      positions[index * 3 + 2] = Math.sin(phi) * Math.sin(theta) * radius;
      color.set(index % 7 === 0 ? 0xffc7e4 : index % 5 === 0 ? 0xa99aff : 0xb9fff4);
      colors[index * 3] = color.r;
      colors[index * 3 + 1] = color.g;
      colors[index * 3 + 2] = color.b;
    }
    const geometry = this.trackGeometry(new THREE.BufferGeometry());
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.stars = new THREE.Points(geometry, this.trackMaterial(new THREE.PointsMaterial({ size: 0.9, vertexColors: true, transparent: true, opacity: 0.82, depthWrite: false })));
    this.scene.add(this.stars);
  }

  /* ── gameplay props ── */

  private buildPlatforms(): void {
    if (PLATFORMS.length === 0) return;
    const body = new THREE.InstancedMesh(
      this.trackGeometry(new THREE.CylinderGeometry(1, 0.72, 0.6, 20)),
      this.standard(0x2f3659, { metalness: 0.45, roughness: 0.4 }),
      PLATFORMS.length,
    );
    const trim = new THREE.InstancedMesh(
      this.trackGeometry(new THREE.TorusGeometry(1, 0.05, 6, 36)),
      this.basic(0x8ff7e6, { transparent: true, opacity: 0.75 }),
      PLATFORMS.length,
    );
    const dummy = new THREE.Object3D();
    PLATFORMS.forEach((platform, index) => {
      dummy.position.set(platform.x, 0.45 + platform.height - 0.3, platform.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(platform.radius, 1, platform.radius);
      dummy.updateMatrix();
      body.setMatrixAt(index, dummy.matrix);
      dummy.position.y = 0.45 + platform.height + 0.02;
      dummy.rotation.set(Math.PI / 2, 0, 0);
      dummy.updateMatrix();
      trim.setMatrixAt(index, dummy.matrix);
    });
    body.castShadow = true;
    body.receiveShadow = true;
    body.instanceMatrix.needsUpdate = true;
    trim.instanceMatrix.needsUpdate = true;
    this.scene.add(body, trim);
  }

  private buildShards(): void {
    const mesh = new THREE.InstancedMesh(
      this.trackGeometry(new THREE.OctahedronGeometry(0.42, 0)),
      this.trackMaterial(new THREE.MeshStandardMaterial({ color: 0xffe7a3, emissive: 0xffbe4d, emissiveIntensity: 1.1, roughness: 0.18, metalness: 0.65 })),
      SHARDS.length,
    );
    mesh.frustumCulled = false;
    SHARDS.forEach((shard, index) => {
      this.shardIndex.set(shard.id, index);
    });
    this.shardMesh = mesh;
    this.scene.add(mesh);
    this.paintShards(0);
  }

  private paintShards(time: number): void {
    const dummy = new THREE.Object3D();
    SHARDS.forEach((shard, index) => {
      if (this.shardTaken.has(shard.id)) {
        dummy.position.set(shard.x, -200, shard.z);
        dummy.scale.setScalar(0.001);
      } else {
        dummy.position.set(shard.x, shard.y + Math.sin(time * 2.2 + index) * 0.16, shard.z);
        dummy.rotation.set(0, time * 1.4 + index * 0.7, 0);
        dummy.scale.setScalar(shard.elevated ? 1.25 : 1);
      }
      dummy.updateMatrix();
      this.shardMesh.setMatrixAt(index, dummy.matrix);
    });
    this.shardMesh.instanceMatrix.needsUpdate = true;
  }

  private buildMeteor(): void {
    const core = this.mesh(new THREE.IcosahedronGeometry(1.1, 1), this.standard(0xffd27d, { emissive: 0xff9b2f, emissiveIntensity: 1.6, roughness: 0.25 }), this.meteor);
    core.position.y = 1.6;
    const beam = this.mesh(
      new THREE.CylinderGeometry(0.5, 1.5, 60, 16, 1, true),
      this.basic(0xffb347, { transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }),
      this.meteor,
    );
    beam.position.y = 30;
    const ring = this.mesh(new THREE.TorusGeometry(3.2, 0.09, 6, 48), this.basic(0xffc46b, { transparent: true, opacity: 0.8 }), this.meteor);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.55;
    const glow = this.makeGlow(0xffa53d, 9, 0.55);
    glow.position.y = 1.6;
    this.meteor.add(glow);
    this.meteor.visible = false;
    this.scene.add(this.meteor);
  }

  private buildScanRing(): THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial> {
    const ring = new THREE.Mesh(
      this.trackGeometry(new THREE.RingGeometry(0.94, 1, 72)),
      this.trackMaterial(new THREE.MeshBasicMaterial({ color: 0x8ff7e6, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.visible = false;
    this.scene.add(ring);
    return ring;
  }

  private buildZoneBeams(): void {
    for (const zone of ZONES) {
      if (zone.id === 'hub') continue;
      const beam = this.mesh(
        new THREE.CylinderGeometry(1.6, 2.6, 90, 20, 1, true),
        this.basic(zone.color, { transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }),
        this.scene,
      );
      beam.position.set(zone.x, 45, zone.z);
      beam.visible = false;
      this.zoneBeams.set(zone.id, beam);
    }
  }

  /* ── state ── */

  /** Builds a fixed pool of gate rings; courses never create meshes at runtime. */
  private buildTrialGates(): void {
    const ringGeometry = this.trackGeometry(new THREE.TorusGeometry(1, 0.07, 8, 44));
    const beamGeometry = this.trackGeometry(new THREE.CylinderGeometry(0.42, 0.9, 26, 16, 1, true));
    for (let index = 0; index < 20; index += 1) {
      const group = new THREE.Group();
      const ring = new THREE.Mesh(ringGeometry, this.basic(0x8ff7e6, { transparent: true, opacity: 0.85 }));
      ring.rotation.x = Math.PI / 2;
      const beam = new THREE.Mesh(beamGeometry, this.basic(0x8ff7e6, { transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
      beam.position.y = 13;
      group.add(ring, beam);
      group.visible = false;
      this.scene.add(group);
      this.trialGates.push({ group, ring, beam });
    }
  }

  /** Lays out the gates of a course; pass null to clear them. */
  setTrialCourse(gates: TrialGate[] | null): void {
    for (const slot of this.trialGates) slot.group.visible = false;
    this.trialNext = -1;
    if (!gates) return;
    gates.slice(0, this.trialGates.length).forEach((gate, index) => {
      const slot = this.trialGates[index];
      slot.group.position.set(gate.x, gate.y + (gate.air ? 0 : 0.12), gate.z);
      slot.group.scale.setScalar(gate.radius);
      slot.group.visible = true;
    });
  }

  /** Highlights the gate that has to be crossed next. */
  setTrialNext(index: number): void {
    this.trialNext = index;
  }

  setVisited(id: string, visited: boolean): void {
    const model = this.modelById.get(id);
    if (!model || model.visited === visited) return;
    model.visited = visited;
    const entity = model.entity;
    const zone = ZONES.find((item) => item.id === entity.zone)!;
    const color = new THREE.Color();
    for (const part of this.instanced) {
      if (!part.accent) continue;
      const index = part.entities.indexOf(entity);
      if (index < 0) continue;
      color.setHex(zone.color).multiplyScalar(visited ? 1.2 : 0.45);
      part.mesh.setColorAt(index, color);
      if (part.mesh.instanceColor) part.mesh.instanceColor.needsUpdate = true;
    }
    const glowIndex = this.glowIndex.get(id);
    if (glowIndex !== undefined) {
      color.setHex(zone.color).multiplyScalar(visited ? 0.95 : 0.22);
      this.glowColors.setXYZ(glowIndex, color.r, color.g, color.b);
      this.glowColors.needsUpdate = true;
    }
  }

  setActive(id: string | null): void {
    if (!id) {
      this.highlighter.visible = false;
      return;
    }
    const model = this.modelById.get(id);
    if (!model) {
      this.highlighter.visible = false;
      return;
    }
    const { entity } = model;
    const scale = Math.max(1, entity.radius * 1.05);
    this.highlighter.position.set(entity.x, 0, entity.z);
    this.highlighter.scale.set(scale, 1, scale);
    this.highlighter.visible = true;
  }

  /** True when a ground spot is free of entities, landmarks and platforms. */
  isSpotClear(x: number, z: number, margin: number): boolean {
    if (Math.hypot(x, z) > WORLD_CONFIG.worldRadius - 8) return false;
    for (const collider of this.colliders) {
      if (Math.hypot(x - collider.x, z - collider.z) < collider.radius + margin) return false;
    }
    for (const platform of PLATFORMS) {
      if (Math.hypot(x - platform.x, z - platform.z) < platform.radius + margin) return false;
    }
    return true;
  }

  setShardCollected(id: string, collected: boolean): void {
    if (collected) this.shardTaken.add(id); else this.shardTaken.delete(id);
  }

  /** Shows the meteor at a spot; pass null to clear it. */
  setMeteor(x: number | null, z = 0): void {
    if (x === null) {
      this.meteor.visible = false;
      return;
    }
    if (!this.meteor.visible) this.meteorAge = 0;
    this.meteor.position.set(x, 0, z);
    this.meteor.visible = true;
  }

  /** Starts an expanding scan ring at the visitor's feet. */
  triggerScan(x: number, z: number, reach: number): void {
    this.scanAge = 0;
    this.scanReach = reach;
    this.scanRing.position.set(x, 0.62, z);
    this.scanRing.visible = true;
  }

  setZoneComplete(zone: ZoneId, done: boolean): void {
    const beam = this.zoneBeams.get(zone);
    if (beam) beam.visible = done;
  }

  setViewport(width: number, height: number): void {
    // Portrait phones cannot afford the big world-space zone captions.
    this.scene.traverse((object) => {
      if (object instanceof THREE.Sprite && object.scale.x > 12) object.visible = width > 720 || width >= height;
    });
  }

  setQuality(quality: Quality): void {
    this.stars.visible = quality === 'high';
    for (const decoration of this.decorations) {
      decoration.count = quality === 'high' ? decoration.instanceMatrix.count : Math.floor(decoration.instanceMatrix.count * 0.55);
    }
  }

  update(time: number, dt: number): void {
    this.skyMaterial.uniforms.uTime.value = time;
    this.stars.rotation.y += dt * 0.003;
    for (const object of this.animated) {
      object.rotation.y += dt * 0.35;
      object.rotation.z += dt * 0.12;
    }
    if (this.highlighter.visible) {
      const ring = this.highlighter.children[0];
      if (ring) ring.rotation.z += dt * 0.9;
    }
    this.paintShards(time);

    if (this.meteor.visible) {
      this.meteorAge += dt;
      const fall = Math.max(0, 1 - this.meteorAge / 1.1);
      this.meteor.position.y = fall * fall * 70;
      const core = this.meteor.children[0];
      if (core) core.rotation.y += dt * 1.8;
      const ring = this.meteor.children[2];
      if (ring) ring.scale.setScalar(1 + Math.sin(time * 4) * 0.06);
    }

    if (this.scanAge >= 0) {
      this.scanAge += dt;
      const progress = this.scanAge / 1.1;
      if (progress >= 1) {
        this.scanAge = -1;
        this.scanRing.visible = false;
      } else {
        this.scanRing.scale.setScalar(1 + progress * this.scanReach);
        this.scanRing.material.opacity = (1 - progress) * 0.7;
      }
    }

    for (let index = 0; index < this.trialGates.length; index += 1) {
      const slot = this.trialGates[index];
      if (!slot.group.visible) continue;
      const next = index === this.trialNext;
      const passed = this.trialNext >= 0 && index < this.trialNext;
      const ring = slot.ring.material as THREE.MeshBasicMaterial;
      const beam = slot.beam.material as THREE.MeshBasicMaterial;
      ring.color.setHex(passed ? 0x5d6a85 : next ? 0xffd27d : 0x8ff7e6);
      beam.color.setHex(passed ? 0x5d6a85 : next ? 0xffd27d : 0x8ff7e6);
      ring.opacity = passed ? 0.25 : next ? 0.75 + Math.sin(time * 6) * 0.25 : 0.5;
      beam.opacity = passed ? 0.03 : next ? 0.22 : 0.08;
    }
  }

  dispose(): void {
    for (const geometry of this.geometries) geometry.dispose();
    for (const material of this.materials) material.dispose();
    for (const texture of this.textures) texture.dispose();
    this.scene.clear();
  }
}
