import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import type { StreetFrame } from './types';
import { shopInterior } from './marketLayout';

/** Both mirrors share a single clipped camera and render target. Recessed,
 * scuffed glass in the GLB remains usable at low quality or without float textures.
 */
function salonMirror(root: THREE.Group) {
  const surface = new THREE.BufferGeometry();
  const verts: number[] = [], triangles: number[] = [];
  for (const x of [-0.818, 0.818]) {
    const start = verts.length / 3;
    verts.push(x - 0.55, -0.502, 0, x + 0.55, -0.502, 0, x + 0.55, 0.502, 0, x - 0.55, 0.502, 0);
    triangles.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }
  surface.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  surface.setIndex(triangles);
  const mirror = new Reflector(surface, {
    textureWidth: 448, textureHeight: 320, color: 0x95b4ad, clipBias: 0.001, multisample: 0,
  });
  mirror.name = 'TwinBarberMirrors';
  mirror.position.set(-7.796, 1.953, 6.7);
  mirror.rotation.y = Math.PI / 2;
  mirror.visible = false;
  const render = mirror.onBeforeRender;
  let supported = true;
  let lastRender = -1;
  let clock = 0;
  mirror.onBeforeRender = function (...args) {
    if (!args[0].extensions.has('EXT_color_buffer_float') && !args[0].extensions.has('EXT_color_buffer_half_float')) {
      supported = false;
      mirror.visible = false;
      return;
    }
    // A worn shop mirror needs no more than 20 captures per second.
    if (clock - lastRender < 0.05) return;
    render.call(mirror, ...args);
    lastRender = clock;
  };
  root.add(mirror);
  return {
    update(frame: StreetFrame) {
      clock = frame.time;
      mirror.visible = supported && !frame.low && frame.x < -4.05 && Math.abs(frame.z - 6.7) < 2.11;
    },
    dispose() {
      mirror.removeFromParent();
      mirror.dispose();
      surface.dispose();
    },
  };
}

/** Small local interactions never grant ownership of goods or keys. */
export function shopFittings(
  root: THREE.Group,
  part: (key: string) => THREE.Object3D,
  surface: (key: string) => THREE.MeshStandardMaterial,
) {
  const blind = part('BlindSlats'), cord = part('BlindCord'), roll = part('BlindReel');
  const key = part('SpareKey1'), keysAtRest = key.position.clone();
  const sieve = part('MovingSieve'), rack = sieve.position.clone();
  const reflections = salonMirror(root);
  const salon = ['BarberCounter', 'SalonFabric', 'SalonSink', 'BarberTools', 'KeyRail',
    'SpareKey0', 'SpareKey1', 'SpareKey2', 'SpareKey3'].map(part);
  const laundry = ['Washers', 'CleanRack', 'IroningTable'].map(part);
  const overhead = new THREE.PointLight(0xffddb0, 0, 4.36, 2);
  overhead.position.set(-6.17, 2.78, 6.62);
  root.add(overhead);
  const bulbs = surface('Fluorescent');
  bulbs.emissive.setHex(0xffddaa);
  surface('Glazing').depthWrite = false;
  const towel = part('SalonFabric');
  let held = false, raised = false, lifted = false;
  let pull = 0, inspect = 0, take = 0;
  return {
    update(frame: StreetFrame) {
      const { dt, x, z, low, time, seated } = frame;
      const move = 1 - Math.exp(-dt * 6.7);
      pull += (Number(raised) - pull) * move;
      inspect += (Number(held) - inspect) * move;
      take += (Number(lifted) - take) * move;
      blind.scale.y = 1 - 0.84 * pull;
      roll.position.y = blind.position.y - 0.99 * blind.scale.y;
      roll.scale.x = roll.scale.y = 1 + 0.73 * pull;
      roll.rotation.z = -6 * pull;
      cord.scale.y = 1 + 0.38 * pull;
      key.position.copy(keysAtRest);
      key.position.z += 0.224 * inspect;
      key.position.y += 0.078 * inspect;
      key.rotation.z = inspect * (0.073 + 0.139 * Math.sin(4.7 * time));
      sieve.position.copy(rack);
      sieve.position.x -= 0.304 * take;
      sieve.position.y += 0.146 * take;
      sieve.rotation.z = -0.26 * take;
      towel.position.y += ((seated === 'wg2a-0520' ? -0.003 : 0) - towel.position.y) * move;
      const indoors = shopInterior(x, z);
      overhead.position.x = x < 0 ? -6.17 : 6.17;
      overhead.intensity = indoors ? (low ? 2.9 : 4.93) : 0;
      bulbs.emissiveIntensity = 0.72 + frame.night * 0.4;
      reflections.update(frame);
      // Original room walls remain visible through both windows. Cull only props.
      const radius = low ? 8 : 12;
      const seeWest = Math.hypot(x + 6.13, z - 6.7) < radius;
      const seeEast = Math.hypot(x - 6.13, z - 6.7) < radius;
      for (const node of salon) node.visible = seeWest;
      for (const node of laundry) node.visible = seeEast;
    },
    act(id: string) {
      if (id === 'wg2b-1491') {
        raised = !raised;
        return raised ? '竹帘卷了起来。' : '竹片一节节垂落。';
      }
      if (id === 'wg2b-1494') {
        held = !held;
        return held ? '提起铜钥匙，绳圈在指尖轻晃。' : '钥匙重新挂回木板上的弯钩。';
      }
      if (id === 'wg2b-1495') {
        lifted = !lifted;
        return lifted ? '两道竹篾交错编在筛底。' : '竹筛放回了原来的架层。';
      }
    },
    label(id: string) {
      if (id === 'wg2b-1491') return raised ? '放下竹帘' : '拉起竹帘';
      if (id === 'wg2b-1494') return held ? '挂回钥匙' : '提起钥匙串';
      if (id === 'wg2b-1495') return lifted ? '放回竹筛' : '拿起竹筛';
    },
    dispose() {
      reflections.dispose();
      overhead.removeFromParent();
      overhead.dispose();
    },
  };
}

