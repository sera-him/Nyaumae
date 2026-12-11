import * as THREE from 'three';
import { WORLD_CONFIG } from './config';

interface PulseWave {
  mesh: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  age: number;
  active: boolean;
}

/** Bounded visual-effects pools: no runtime mesh creation during play. */
export class Effects {
  private readonly scene: THREE.Scene;
  private readonly points: THREE.Points;
  private readonly positions = new Float32Array(WORLD_CONFIG.maxParticles * 3);
  private readonly colors = new Float32Array(WORLD_CONFIG.maxParticles * 3);
  private readonly baseColors = new Float32Array(WORLD_CONFIG.maxParticles * 3);
  private readonly velocities = new Float32Array(WORLD_CONFIG.maxParticles * 3);
  private readonly lives = new Float32Array(WORLD_CONFIG.maxParticles);
  private readonly maxLives = new Float32Array(WORLD_CONFIG.maxParticles);
  private readonly waves: PulseWave[] = [];
  private cursor = 0;
  private seed = 918273;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    for (let index = 0; index < WORLD_CONFIG.maxParticles; index += 1) this.positions[index * 3 + 1] = -1000;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));
    const material = new THREE.PointsMaterial({
      size: 0.22,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.points = new THREE.Points(geometry, material);
    this.points.frustumCulled = false;
    scene.add(this.points);
    for (let index = 0; index < WORLD_CONFIG.maxPulseWaves; index += 1) {
      const material = new THREE.MeshBasicMaterial({ color: 0x79f7e7, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
      const mesh = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48), material);
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      scene.add(mesh);
      this.waves.push({ mesh, age: 0, active: false });
    }
  }

  private random(): number {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  burst(x: number, y: number, z: number, colorValue: number, count = 14, speed = 4): void {
    const color = new THREE.Color(colorValue);
    for (let amount = 0; amount < count; amount += 1) {
      const index = this.cursor;
      this.cursor = (this.cursor + 1) % WORLD_CONFIG.maxParticles;
      const offset = index * 3;
      const angle = this.random() * Math.PI * 2;
      const horizontal = speed * (0.35 + this.random() * 0.65);
      this.positions[offset] = x;
      this.positions[offset + 1] = y;
      this.positions[offset + 2] = z;
      this.velocities[offset] = Math.cos(angle) * horizontal;
      this.velocities[offset + 1] = speed * (0.25 + this.random() * 0.75);
      this.velocities[offset + 2] = Math.sin(angle) * horizontal;
      this.baseColors[offset] = color.r;
      this.baseColors[offset + 1] = color.g;
      this.baseColors[offset + 2] = color.b;
      this.lives[index] = 0.45 + this.random() * 0.55;
      this.maxLives[index] = this.lives[index];
    }
  }

  pulse(x: number, y: number, z: number, color = 0x79f7e7): void {
    const wave = this.waves.find((item) => !item.active) ?? this.waves[0];
    wave.active = true;
    wave.age = 0;
    wave.mesh.visible = true;
    wave.mesh.position.set(x, y, z);
    wave.mesh.scale.setScalar(0.4);
    wave.mesh.material.color.setHex(color);
    wave.mesh.material.opacity = 0.85;
  }

  update(dt: number): void {
    for (let index = 0; index < WORLD_CONFIG.maxParticles; index += 1) {
      if (this.lives[index] <= 0) continue;
      this.lives[index] -= dt;
      const offset = index * 3;
      if (this.lives[index] <= 0) {
        this.positions[offset + 1] = -1000;
        this.colors[offset] = 0;
        this.colors[offset + 1] = 0;
        this.colors[offset + 2] = 0;
        continue;
      }
      this.velocities[offset + 1] -= 7.5 * dt;
      this.positions[offset] += this.velocities[offset] * dt;
      this.positions[offset + 1] += this.velocities[offset + 1] * dt;
      this.positions[offset + 2] += this.velocities[offset + 2] * dt;
      const fade = this.lives[index] / this.maxLives[index];
      this.colors[offset] = this.baseColors[offset] * fade;
      this.colors[offset + 1] = this.baseColors[offset + 1] * fade;
      this.colors[offset + 2] = this.baseColors[offset + 2] * fade;
    }
    (this.points.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
    (this.points.geometry.getAttribute('color') as THREE.BufferAttribute).needsUpdate = true;
    for (const wave of this.waves) {
      if (!wave.active) continue;
      wave.age += dt;
      const progress = wave.age / 0.48;
      if (progress >= 1) {
        wave.active = false;
        wave.mesh.visible = false;
        continue;
      }
      wave.mesh.scale.setScalar(0.5 + progress * WORLD_CONFIG.pulseRadius * 1.25);
      wave.mesh.material.opacity = (1 - progress) * 0.8;
    }
  }

  dispose(): void {
    this.scene.remove(this.points);
    this.points.geometry.dispose();
    (this.points.material as THREE.Material).dispose();
    for (const wave of this.waves) {
      this.scene.remove(wave.mesh);
      wave.mesh.geometry.dispose();
      wave.mesh.material.dispose();
    }
  }
}
