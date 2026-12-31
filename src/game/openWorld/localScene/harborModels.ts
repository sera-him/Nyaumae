import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type { PlacedEntry } from './layout';
import { PHYSICS_CONFIG } from '../config';
import { GATE } from './harbor';
import { releaseTree } from './donghai/resources';

/** One GLB shared across all 24 slots. Its Blender catalog coordinates are replaced at placement. */
export async function loadHarborModels(url: string) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const { scene } = await loader.loadAsync(url).catch(error => {
    if (!url.endsWith('/donghai/port-legacy.glb')) throw error;
    return loader.loadAsync(url.replace('/donghai/port-legacy.glb', '/harbor.glb'));
  });
  const nodes = new Map<string, THREE.Object3D>();
  const bulbs = new Map<string, THREE.MeshStandardMaterial>();
  scene.traverse(obj => {
    if (obj.name.startsWith('Port_')) {
      obj.visible = false;
      nodes.set('wg2a-' + obj.name.slice(5), obj);
    }
    if (!(obj instanceof THREE.Mesh)) return;
    obj.receiveShadow = obj.castShadow = true;
    if (obj.name.startsWith('Light_')) {
      const lit = obj.material.clone() as THREE.MeshStandardMaterial;
      obj.material = lit;
      bulbs.set('wg2a-' + obj.name.slice(6).padStart(4, '0'), lit);
    }
  });
  const arm = scene.getObjectByName('Boom');
  const hulls = ['FishingBoat', 'Tender'].map(name => scene.getObjectByName(name));
  let tide = 0;
  const dispose = () => {
    releaseTree(scene);
  };
  if (nodes.size !== 24 || !nodes.has(GATE) || !arm || bulbs.size !== 2) {
    dispose();
    throw new Error('Incomplete harbor model');
  }
  return {
    scene, dispose,
    animate(dt: number) {
      if (!nodes.get(GATE)?.visible) return;
      tide += dt;
      hulls.forEach((hull, index) => {
        if (!hull) return;
        const phase = tide * 1.27 + index * 0.74;
        hull.position.y = 0.05 + Math.sin(phase) * 0.038;
        hull.rotation.x = Math.sin(phase + 0.8) * (index ? 0.041 : 0.022);
        hull.rotation.z = Math.cos(phase) * 0.009;
      });
    },
    show(items: PlacedEntry[], lift: number, lights: Set<string>) {
      for (const node of nodes.values()) node.visible = false;
      for (const item of items) {
        if (!item.entry.batch1) continue;
        const node = nodes.get(item.entry.id);
        if (!node) continue;
        node.position.set(item.x, PHYSICS_CONFIG.groundY, item.z);
        node.rotation.y = item.yaw;
        node.visible = true;
      }
      arm.rotation.z = lift * 1.48;
      for (const [id, material] of bulbs) {
        const on = lights.has(id);
        material.color.setHex(on ? 0xffdfa3 : 0x536475);
        material.emissive.setHex(on ? 0xffa544 : 0);
        material.emissiveIntensity = on ? 2.8 : 0;
      }
    },
  };
}

