import * as THREE from 'three';
import { DISTRICTS } from './content';
import type { BeaconEntity, DistrictDefinition, DistrictId, Quality, ShardEntity } from './types';

function mulberry32(seed: number): () => number {
  return () => {
    let value = seed += 0x6D2B79F5;
    value = Math.imul(value ^ value >>> 15, value | 1);
    value ^= value + Math.imul(value ^ value >>> 7, value | 61);
    return ((value ^ value >>> 14) >>> 0) / 4294967296;
  };
}

export class OpenWorldScene {
  readonly scene = new THREE.Scene();
  readonly shards: ShardEntity[] = [];
  readonly beacons = new Map<DistrictId, BeaconEntity>();
  readonly colliders: Array<{ x: number; z: number; radius: number }> = [];
  readonly centralCore = new THREE.Group();
  private readonly geometries = new Set<THREE.BufferGeometry>();
  private readonly materials = new Set<THREE.Material>();
  private readonly textures = new Set<THREE.Texture>();
  private readonly animated: THREE.Object3D[] = [];
  private readonly decorations: THREE.InstancedMesh[] = [];
  private readonly skyMaterial: THREE.ShaderMaterial;
  private centralOrb!: THREE.Mesh;
  private centralRing!: THREE.Mesh;
  private centralGlow!: THREE.Sprite;
  private centralLabel!: THREE.Sprite;
  private stars!: THREE.Points;
  private readonly glowTexture: THREE.CanvasTexture;

  constructor() {
    this.scene.background = new THREE.Color(0x070818);
    this.scene.fog = new THREE.FogExp2(0x090b20, 0.0052);
    this.glowTexture = this.createGlowTexture();
    this.skyMaterial = this.buildSky();
    this.buildLights();
    this.buildIsland();
    this.buildHub();
    for (const district of DISTRICTS) this.buildDistrict(district);
    this.buildDecorations();
    this.buildStars();
  }

  private trackGeometry<T extends THREE.BufferGeometry>(geometry: T): T {
    this.geometries.add(geometry);
    return geometry;
  }

  private trackMaterial<T extends THREE.Material>(material: T): T {
    this.materials.add(material);
    return material;
  }

  private standard(color: number, options: Partial<THREE.MeshStandardMaterialParameters> = {}): THREE.MeshStandardMaterial {
    return this.trackMaterial(new THREE.MeshStandardMaterial({ color, roughness: 0.56, metalness: 0.22, ...options }));
  }

  private basic(color: number, options: Partial<THREE.MeshBasicMaterialParameters> = {}): THREE.MeshBasicMaterial {
    return this.trackMaterial(new THREE.MeshBasicMaterial({ color, ...options }));
  }

  private mesh(geometry: THREE.BufferGeometry, material: THREE.Material, parent: THREE.Object3D): THREE.Mesh {
    const mesh = new THREE.Mesh(this.trackGeometry(geometry), material);
    parent.add(mesh);
    return mesh;
  }

  private createGlowTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const context = canvas.getContext('2d')!;
    const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.15, 'rgba(255,255,255,.72)');
    gradient.addColorStop(0.45, 'rgba(255,255,255,.18)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 128, 128);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    this.textures.add(texture);
    return texture;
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
    const sprite = new THREE.Sprite(material);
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
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(13.5, 3.375, 1);
    return sprite;
  }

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
    const sky = new THREE.Mesh(this.trackGeometry(new THREE.SphereGeometry(280, 32, 18)), material);
    this.scene.add(sky);
    return material;
  }

  private buildLights(): void {
    const hemisphere = new THREE.HemisphereLight(0xa7dfff, 0x24123f, 2.15);
    this.scene.add(hemisphere);
    const sun = new THREE.DirectionalLight(0xffe1c2, 3.1);
    sun.position.set(-45, 70, 25);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -90;
    sun.shadow.camera.right = 90;
    sun.shadow.camera.top = 90;
    sun.shadow.camera.bottom = -90;
    sun.shadow.camera.near = 5;
    sun.shadow.camera.far = 180;
    sun.shadow.bias = -0.00035;
    this.scene.add(sun);
    const coreLight = new THREE.PointLight(0x63f4e3, 55, 48, 2);
    coreLight.position.set(0, 8, 0);
    this.scene.add(coreLight);
  }

  private buildIsland(): void {
    const rock = this.standard(0x17192f, { roughness: 0.94, metalness: 0.04 });
    const top = this.standard(0x252b45, { roughness: 0.82, metalness: 0.08 });
    const underside = this.mesh(new THREE.CylinderGeometry(98, 38, 30, 64, 4), rock, this.scene);
    underside.position.y = -16.5;
    const ground = this.mesh(new THREE.CylinderGeometry(100, 98, 3, 96), top, this.scene);
    ground.position.y = -1.1;
    ground.receiveShadow = true;
    const rim = this.mesh(new THREE.TorusGeometry(99.4, 0.16, 6, 128), this.basic(0x5ccbc8, { transparent: true, opacity: 0.34 }), this.scene);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.43;
    const voidDisc = this.mesh(new THREE.CircleGeometry(260, 64), this.basic(0x080719, { transparent: true, opacity: 0.85 }), this.scene);
    voidDisc.rotation.x = -Math.PI / 2;
    voidDisc.position.y = -34;

    const pathMaterial = this.standard(0x343958, { roughness: 0.64, metalness: 0.28 });
    const lineMaterial = this.basic(0x77e8d8, { transparent: true, opacity: 0.28 });
    for (const district of DISTRICTS) {
      const path = this.mesh(new THREE.BoxGeometry(5.4, 0.24, 45), pathMaterial, this.scene);
      path.position.set(Math.sin(district.angle) * 29, 0.3, -Math.cos(district.angle) * 29);
      path.rotation.y = district.angle;
      path.receiveShadow = true;
      const line = this.mesh(new THREE.BoxGeometry(0.12, 0.03, 44), lineMaterial, this.scene);
      line.position.copy(path.position);
      line.position.y = 0.44;
      line.rotation.y = district.angle;
    }
  }

  private buildHub(): void {
    const platform = this.mesh(new THREE.CylinderGeometry(18, 19.5, 0.5, 64), this.standard(0x303651, { metalness: 0.35 }), this.scene);
    platform.position.y = 0.25;
    platform.receiveShadow = true;
    const ringsMaterial = this.basic(0x6df6e2, { transparent: true, opacity: 0.55 });
    for (const radius of [5.5, 11.5, 17]) {
      const ring = this.mesh(new THREE.TorusGeometry(radius, 0.07, 4, 64), ringsMaterial, this.scene);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.54;
    }
    this.centralCore.position.y = 0.5;
    this.scene.add(this.centralCore);
    const base = this.mesh(new THREE.CylinderGeometry(3.1, 4.2, 1.1, 12), this.standard(0x363c5b, { metalness: 0.55 }), this.centralCore);
    base.position.y = 0.55;
    base.castShadow = true;
    const pillar = this.mesh(new THREE.CylinderGeometry(0.65, 1.4, 5.4, 8), this.standard(0x58647d, { metalness: 0.65 }), this.centralCore);
    pillar.position.y = 3.3;
    pillar.castShadow = true;
    this.centralOrb = this.mesh(new THREE.IcosahedronGeometry(1.5, 2), this.standard(0x78f7e7, { emissive: 0x2bc8bd, emissiveIntensity: 2.2, roughness: 0.18 }), this.centralCore);
    this.centralOrb.position.y = 6.4;
    this.centralRing = this.mesh(new THREE.TorusGeometry(2.6, 0.11, 6, 48), this.basic(0x8ffff0), this.centralCore);
    this.centralRing.position.y = 6.4;
    this.centralRing.rotation.x = Math.PI / 2.8;
    this.centralGlow = this.makeGlow(0x63f4e3, 13, 0.48);
    this.centralGlow.position.y = 6.4;
    this.centralCore.add(this.centralGlow);
    this.centralLabel = this.makeLabel('星界馆', 'AURORA ATLAS / NEURAL CORE', '#74f7e7');
    this.centralLabel.position.set(0, 11, 0);
    this.centralCore.add(this.centralLabel);
    this.colliders.push({ x: 0, z: 0, radius: 3.5 });
    this.animated.push(this.centralRing, this.centralOrb);
  }

  private buildDistrict(district: DistrictDefinition): void {
    const group = new THREE.Group();
    group.position.set(district.x, 0, district.z);
    group.rotation.y = district.angle;
    this.scene.add(group);

    const platform = this.mesh(new THREE.CylinderGeometry(17.5, 18.5, 0.42, 48), this.standard(0x2b3049, { metalness: 0.25 }), group);
    platform.position.y = 0.21;
    platform.receiveShadow = true;
    const underside = this.mesh(new THREE.CylinderGeometry(15, 2.4, 17, 12, 3), this.standard(0x191a31, { roughness: 0.92 }), group);
    underside.position.y = -8.4;
    const trim = this.mesh(new THREE.TorusGeometry(17.1, 0.1, 5, 64), this.basic(district.color, { transparent: true, opacity: 0.52 }), group);
    trim.rotation.x = Math.PI / 2;
    trim.position.y = 0.45;

    const activeMaterial = this.standard(district.color, { emissive: district.color, emissiveIntensity: 1.8, roughness: 0.24 });
    const dormantMaterial = this.standard(0x494b65, { emissive: 0x171827, emissiveIntensity: 0.25, roughness: 0.7 });
    const beaconGroup = new THREE.Group();
    beaconGroup.position.y = 0.44;
    group.add(beaconGroup);
    const base = this.mesh(new THREE.CylinderGeometry(1.45, 2, 0.75, 8), this.standard(0x424965, { metalness: 0.5 }), beaconGroup);
    base.position.y = 0.38;
    const stem = this.mesh(new THREE.CylinderGeometry(0.23, 0.65, 1.6, 8), dormantMaterial, beaconGroup);
    stem.position.y = 1.35;
    const orb = this.mesh(new THREE.OctahedronGeometry(0.75, 1), dormantMaterial, beaconGroup);
    orb.position.y = 2.55;
    const ring = this.mesh(new THREE.TorusGeometry(1.45, 0.08, 5, 32), dormantMaterial, beaconGroup);
    ring.position.y = 2.55;
    ring.rotation.x = Math.PI / 2.5;
    const glow = this.makeGlow(district.color, 6.5, 0.12);
    glow.position.y = 2.55;
    beaconGroup.add(glow);
    this.beacons.set(district.id, { district: district.id, group: beaconGroup, orb, ring, glow, activeMaterial, dormantMaterial, synced: false, channel: 0 });

    this.buildGate(district, group);
    this.buildArchitecture(district, group);
    this.buildShards(district, group);

    const label = this.makeLabel(district.label, district.caption, district.cssColor);
    label.position.set(0, 9.5, -7);
    group.add(label);
  }

  private buildGate(district: DistrictDefinition, parent: THREE.Group): void {
    const gate = new THREE.Group();
    gate.position.set(0, 0.45, 10.5);
    parent.add(gate);
    const frame = this.standard(0x58617a, { metalness: 0.66, roughness: 0.3 });
    const accent = this.basic(district.color, { transparent: true, opacity: 0.8 });
    for (const side of [-1, 1]) {
      const pillar = this.mesh(new THREE.BoxGeometry(0.42, 4.6, 0.55), frame, gate);
      pillar.position.set(side * 2.1, 2.3, 0);
      pillar.castShadow = true;
      const strip = this.mesh(new THREE.BoxGeometry(0.07, 3.8, 0.59), accent, gate);
      strip.position.set(side * 2.1, 2.3, 0);
    }
    const top = this.mesh(new THREE.BoxGeometry(4.65, 0.42, 0.55), frame, gate);
    top.position.y = 4.55;
    const portal = this.mesh(new THREE.PlaneGeometry(3.75, 3.85), this.basic(district.color, {
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }), gate);
    portal.position.y = 2.25;
    const glow = this.makeGlow(district.color, 6, 0.24);
    glow.position.set(0, 2.3, 0.2);
    gate.add(glow);
    this.animated.push(portal);
  }

  private buildArchitecture(district: DistrictDefinition, parent: THREE.Group): void {
    const architecture = new THREE.Group();
    architecture.position.set(0, 0.45, -7);
    parent.add(architecture);
    const accent = this.standard(district.color, { emissive: district.color, emissiveIntensity: 0.65, roughness: 0.32 });
    const dark = this.standard(0x3b405c, { metalness: 0.55, roughness: 0.38 });
    const pale = this.standard(0xb9c5d8, { metalness: 0.18, roughness: 0.5 });

    if (district.id === 'miia') {
      const moon = this.mesh(new THREE.TorusGeometry(2.8, 0.42, 8, 40, Math.PI * 1.55), accent, architecture);
      moon.position.y = 3.5;
      moon.rotation.z = -0.55;
      for (let index = 0; index < 5; index += 1) {
        const petal = this.mesh(new THREE.SphereGeometry(0.3 + index * 0.035, 8, 6), accent, architecture);
        const angle = index * Math.PI * 0.4;
        petal.position.set(Math.cos(angle) * 3.7, 1.4 + index * 0.7, Math.sin(angle) * 1.2);
      }
    } else if (district.id === 'world') {
      const globe = this.mesh(new THREE.IcosahedronGeometry(1.55, 2), accent, architecture);
      globe.position.y = 3.6;
      for (let index = 0; index < 3; index += 1) {
        const ring = this.mesh(new THREE.TorusGeometry(2.8, 0.1, 6, 40), index === 1 ? pale : accent, architecture);
        ring.position.y = 3.6;
        ring.rotation.set(index * 0.8, index * 0.65, index * 0.45);
      }
    } else if (district.id === 'stories') {
      for (let index = -1; index <= 1; index += 1) {
        const left = this.mesh(new THREE.BoxGeometry(2.3, 0.24, 3.3), pale, architecture);
        left.position.set(index * 3 - 1.05, 1.4 + Math.abs(index) * 0.4, 0);
        left.rotation.z = -0.22;
        const right = this.mesh(new THREE.BoxGeometry(2.3, 0.24, 3.3), pale, architecture);
        right.position.set(index * 3 + 1.05, 1.4 + Math.abs(index) * 0.4, 0);
        right.rotation.z = 0.22;
        const spine = this.mesh(new THREE.BoxGeometry(0.16, 0.35, 3.35), accent, architecture);
        spine.position.set(index * 3, 1.23 + Math.abs(index) * 0.4, 0);
      }
    } else if (district.id === 'characters') {
      for (let index = 0; index < 3; index += 1) {
        const angle = index / 3 * Math.PI * 2;
        const figure = new THREE.Group();
        figure.position.set(Math.cos(angle) * 2.7, 0, Math.sin(angle) * 1.6);
        architecture.add(figure);
        const body = this.mesh(new THREE.CapsuleGeometry(0.48, 1.15, 4, 8), index === 1 ? pale : accent, figure);
        body.position.y = 1.25;
        const head = this.mesh(new THREE.SphereGeometry(0.55, 12, 8), pale, figure);
        head.position.y = 2.65;
      }
      const relation = this.mesh(new THREE.TorusGeometry(3.5, 0.07, 4, 40), accent, architecture);
      relation.rotation.x = Math.PI / 2;
      relation.position.y = 0.4;
    } else if (district.id === 'math') {
      const knot = this.mesh(new THREE.TorusKnotGeometry(1.65, 0.28, 72, 8, 2, 3), accent, architecture);
      knot.position.y = 3.5;
      for (const side of [-1, 1]) {
        const monolith = this.mesh(new THREE.BoxGeometry(0.75, 4.4, 0.75), dark, architecture);
        monolith.position.set(side * 3.4, 2.2, 0);
        monolith.rotation.z = side * 0.16;
      }
    } else if (district.id === 'playground') {
      for (let index = 0; index < 5; index += 1) {
        const block = this.mesh(new THREE.BoxGeometry(1.55, 1.55, 1.55), index % 2 ? pale : accent, architecture);
        block.position.set((index % 3 - 1) * 1.8, 0.85 + Math.floor(index / 3) * 1.7, (index % 2 - 0.5) * 1.4);
        block.rotation.y = index * 0.25;
      }
      const target = this.mesh(new THREE.TorusGeometry(2.2, 0.22, 8, 32), accent, architecture);
      target.position.set(0, 4.4, 0);
    } else if (district.id === 'ai') {
      for (let index = -1; index <= 1; index += 1) {
        const spire = this.mesh(new THREE.CylinderGeometry(0.18, 0.85, 4.8 + (1 - Math.abs(index)) * 2.2, 6), dark, architecture);
        spire.position.set(index * 2.4, 2.4 + (1 - Math.abs(index)) * 1.1, 0);
        const tip = this.mesh(new THREE.OctahedronGeometry(0.5), accent, architecture);
        tip.position.set(index * 2.4, 5 + (1 - Math.abs(index)) * 2.2, 0);
      }
      const signal = this.mesh(new THREE.TorusGeometry(3.5, 0.08, 5, 40), accent, architecture);
      signal.position.y = 4;
      signal.rotation.x = Math.PI / 2.5;
    } else {
      const base = this.mesh(new THREE.CylinderGeometry(2.8, 3.4, 1.2, 12), dark, architecture);
      base.position.y = 0.6;
      const dome = this.mesh(new THREE.SphereGeometry(2.55, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), pale, architecture);
      dome.position.y = 1.2;
      const telescope = this.mesh(new THREE.CylinderGeometry(0.38, 0.58, 4.2, 10), accent, architecture);
      telescope.position.set(0.8, 3.4, 0);
      telescope.rotation.z = -0.72;
    }
    architecture.traverse((object) => {
      if (object instanceof THREE.Mesh) object.castShadow = true;
    });
    this.colliders.push({ x: district.x - Math.sin(district.angle) * 7, z: district.z - Math.cos(district.angle) * 7, radius: 3.6 });
  }

  private buildShards(district: DistrictDefinition, parent: THREE.Group): void {
    const geometry = this.trackGeometry(new THREE.OctahedronGeometry(0.48, 0));
    const material = this.standard(district.color, { emissive: district.color, emissiveIntensity: 1.7, roughness: 0.2 });
    const offsets = [[-6.2, -1.8], [5.8, 1.8], [-3.5, 6.2]];
    for (let index = 0; index < offsets.length; index += 1) {
      const [localX, localZ] = offsets[index];
      const shard = new THREE.Mesh(geometry, material);
      shard.position.set(localX, 1.25, localZ);
      const glow = this.makeGlow(district.color, 2.6, 0.32);
      shard.add(glow);
      parent.add(shard);
      const worldX = district.x + localX * Math.cos(district.angle) + localZ * Math.sin(district.angle);
      const worldZ = district.z - localX * Math.sin(district.angle) + localZ * Math.cos(district.angle);
      this.shards.push({ id: `${district.id}:${index}`, district: district.id, mesh: shard, x: worldX, z: worldZ, baseY: 1.25, collected: false, phase: index * 2.1 + district.angle });
    }
  }

  private buildDecorations(): void {
    const random = mulberry32(20261123);
    const count = 112;
    const crystals = new THREE.InstancedMesh(
      this.trackGeometry(new THREE.ConeGeometry(0.34, 1.6, 5)),
      this.standard(0x7585aa, { emissive: 0x27354d, emissiveIntensity: 0.4, roughness: 0.4 }),
      count,
    );
    const dummy = new THREE.Object3D();
    for (let index = 0; index < count; index += 1) {
      const district = DISTRICTS[index % DISTRICTS.length];
      const angle = random() * Math.PI * 2;
      const radius = 11.5 + random() * 4.2;
      dummy.position.set(district.x + Math.cos(angle) * radius, 0.75, district.z + Math.sin(angle) * radius);
      dummy.rotation.set((random() - 0.5) * 0.25, random() * Math.PI, (random() - 0.5) * 0.25);
      const scale = 0.55 + random() * 1.15;
      dummy.scale.set(scale, scale, scale);
      dummy.updateMatrix();
      crystals.setMatrixAt(index, dummy.matrix);
    }
    crystals.instanceMatrix.needsUpdate = true;
    crystals.castShadow = true;
    this.scene.add(crystals);
    this.decorations.push(crystals);
  }

  private buildStars(): void {
    const random = mulberry32(7419);
    const count = 560;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const color = new THREE.Color();
    for (let index = 0; index < count; index += 1) {
      const theta = random() * Math.PI * 2;
      const phi = Math.acos(0.08 + random() * 0.92);
      const radius = 155 + random() * 90;
      positions[index * 3] = Math.sin(phi) * Math.cos(theta) * radius;
      positions[index * 3 + 1] = Math.cos(phi) * radius + 25;
      positions[index * 3 + 2] = Math.sin(phi) * Math.sin(theta) * radius;
      color.set(index % 7 === 0 ? 0xffc7e4 : index % 5 === 0 ? 0xa99aff : 0xb9fff4);
      colors[index * 3] = color.r;
      colors[index * 3 + 1] = color.g;
      colors[index * 3 + 2] = color.b;
    }
    const geometry = this.trackGeometry(new THREE.BufferGeometry());
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const material = this.trackMaterial(new THREE.PointsMaterial({ size: 0.62, vertexColors: true, transparent: true, opacity: 0.82, depthWrite: false }));
    this.stars = new THREE.Points(geometry, material);
    this.scene.add(this.stars);
  }

  gatePosition(district: DistrictDefinition): { x: number; z: number } {
    return {
      x: district.x + Math.sin(district.angle) * 10.5,
      z: district.z + Math.cos(district.angle) * 10.5,
    };
  }

  setShardCollected(id: string, collected: boolean): void {
    const shard = this.shards.find((item) => item.id === id);
    if (shard) {
      shard.collected = collected;
      shard.mesh.visible = !collected;
    }
  }

  setBeaconSynced(id: DistrictId, synced: boolean): void {
    const beacon = this.beacons.get(id);
    if (!beacon) return;
    beacon.synced = synced;
    const material = synced ? beacon.activeMaterial : beacon.dormantMaterial;
    beacon.orb.material = material;
    beacon.ring.material = material;
    (beacon.glow.material as THREE.SpriteMaterial).opacity = synced ? 0.58 : 0.12;
  }

  setViewport(width: number, height: number): void {
    // The hub already has an HTML location label; avoid projecting its large
    // world-space caption through the compact portrait HUD.
    this.centralLabel.visible = width > 720 || width >= height;
  }

  setQuality(quality: Quality): void {
    this.stars.visible = quality === 'high';
    for (const decoration of this.decorations) decoration.count = quality === 'high' ? decoration.instanceMatrix.count : Math.floor(decoration.instanceMatrix.count * 0.55);
  }

  update(time: number, dt: number): void {
    this.skyMaterial.uniforms.uTime.value = time;
    this.stars.rotation.y += dt * 0.003;
    this.centralOrb.rotation.y += dt * 0.42;
    this.centralOrb.position.y = 6.4 + Math.sin(time * 1.25) * 0.18;
    this.centralRing.rotation.z += dt * 0.2;
    for (const shard of this.shards) {
      if (shard.collected) continue;
      shard.mesh.rotation.y += dt * 1.15;
      shard.mesh.rotation.x = Math.sin(time * 0.7 + shard.phase) * 0.22;
      shard.mesh.position.y = shard.baseY + Math.sin(time * 1.8 + shard.phase) * 0.24;
    }
    for (const beacon of this.beacons.values()) {
      beacon.orb.rotation.y += dt * (beacon.synced ? 1.4 : 0.45);
      beacon.ring.rotation.z += dt * (beacon.synced ? 0.65 : 0.18);
      beacon.orb.position.y = 2.55 + Math.sin(time * 1.5 + DISTRICTS.findIndex((item) => item.id === beacon.district)) * 0.12;
    }
  }

  dispose(): void {
    for (const geometry of this.geometries) geometry.dispose();
    for (const material of this.materials) material.dispose();
    for (const texture of this.textures) texture.dispose();
    this.scene.clear();
  }
}
