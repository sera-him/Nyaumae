import {hydrateDistrict} from './donghai-target-fixture.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import marketRaw,{marketHours} from '../src/game/openWorld/localScene/donghai/market.ts';const market=hydrateDistrict(marketRaw,"market");
import {marketFeatures as original} from '../src/game/openWorld/localScene/donghai/marketTargetAuthoring.ts';
import {shippedTargets} from './donghai-target-fixture.mjs';
const marketFeatures=shippedTargets(market,'market').filter(t=>original.some(x=>x.id===t.id));

const bytes = await readFile(new URL('../public/local-scene/donghai/market.glb', import.meta.url));
assert.equal(bytes.toString('ascii', 0, 4), 'glTF');
const size = bytes.readUInt32LE(12);
const doc = JSON.parse(bytes.toString('utf8', 20, size + 20));
const sourceImages = doc.images?.length ?? 0;
const draws = doc.meshes.flatMap(o => o.primitives);
const triangles = draws.reduce((sum, part) => sum + doc.accessors[part.indices].count / 3, 0);
// The headless loader has no browser image decoder. Keep all geometry,
// material names and transformations while skipping only the texture fetch.
for (const material of doc.materials) delete material.pbrMetallicRoughness?.baseColorTexture;
const chunk = Buffer.from(JSON.stringify(doc));
const padded = Buffer.concat([chunk, Buffer.alloc((4 - (chunk.length % 4)) % 4, 32)]);
const copy = Buffer.concat([bytes.subarray(0, 20), padded, bytes.subarray(size + 20)]);
copy.writeUInt32LE(copy.length, 8);
copy.writeUInt32LE(padded.length, 12);
const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(copy.buffer.slice(copy.byteOffset, copy.byteOffset + copy.byteLength), '');
const ctrl = market.mount(scene);
const obj = name => scene.getObjectByName(name);
const frame = (hour, time = 1, night = 0, rain = 0) => {
  ctrl.update({ hour, time, night, rain, wind: 0.71, dt: 1 / 30, x: 0, z: 2, focus: null,
    seated: null, inspecting: false, low: false, muted: true });
  scene.updateMatrixWorld(true);
};
const blocked = (x, z, radius = 0.27) => market.blocks.some(([cx, cz, w, d]) =>
  Math.hypot(Math.max(0, Math.abs(x - cx) - w / 2), Math.max(0, Math.abs(z - cz) - d / 2)) < radius)
  || ctrl.blocked(x, z, radius);

test('The market has a packed atlas, spatial detail and articulated figures', () => {
  assert.ok(sourceImages > 0);
  assert.ok(triangles > 100000 && triangles < 230000, String(triangles));
  assert.ok(draws.length <= 135, String(draws.length));
  assert.ok(bytes.length < 16 * 1024 * 1024);
  for (const primitive of draws) {
    assert.ok(typeof primitive.attributes.COLOR_0 === 'number');
    assert.ok(typeof primitive.attributes.TEXCOORD_0 === 'number');
  }
  assert.equal(obj('ScalePan').parent, obj('Steelyard'));
  assert.equal(obj('Steelyard').parent, obj('Vendor'));
  assert.equal(obj('BuyerLeft').parent, obj('Buyer'));
});

test('All 19 special designs have individual inspectable coordinates', () => {
  const ids = marketFeatures.map(o => o.id);
  assert.equal(ids.length, new Set(ids).size);
  const required = ['wg2b-0047', 'wg2b-0324', 'wg2b-1061',
    ...[28,128,667,2078,2117,2128,2528,2778,363,1956,2153,2306,2462,2501,2502,2559]
      .map(n => 'wg2a-' + String(n).padStart(4, '0'))];
  for (const id of required) assert.ok(ids.includes(id), id);
  for (const h of [9, 17, 21, 1]) {
    frame(h);
    for (const item of marketFeatures) {
      assert.equal(blocked(...item.stand), false, item.id + ' blocked at ' + h);
      const distance = Math.hypot(item.stand[0] - item.at[0], item.stand[1] - item.at[2]);
      assert.ok(distance <= (item.reach ?? 2.35), item.id + ' is out of reach');
      assert.ok(item.eye && item.eye.every(Number.isFinite));
    }
  }
});

test('Stands connect to the entrance through paths wide enough for the player', () => {
  frame(17);
  const q = [[0, 120]];
  const key = (x, z) => (x + 150) * 300 + z + 140;
  const visited = new Set([key(0, 120)]);
  for (let p = 0; p < q.length; p++) {
    const [x, z] = q[p];
    for (const [u,v] of [[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]]) {
      if (Math.abs(u) > 146 || Math.abs(v) > 136 || visited.has(key(u, v)) || blocked(u / 10, v / 10)) continue;
      q.push([u, v]);
      visited.add(key(u, v));
    }
  }
  for (const item of marketFeatures) {
    const [x,z] = item.stand;
    assert.ok(q.some(([u,v]) => Math.hypot(u / 10 - x, v / 10 - z) < 0.16), item.id);
  }
});

test('Close-up cameras face real geometry. List any foreground obstructions.', () => {
  frame(17);
  const issues = [];
  for (const item of marketFeatures) {
    const eye = new THREE.Vector3(...item.eye);
    const direction = new THREE.Vector3(...item.at).sub(eye);
    const distance = direction.length();
    const ray = new THREE.Raycaster(eye, direction.normalize(), 0.01, distance + 0.55);
    const hit = ray.intersectObject(scene, true)[0];
    const label = hit?.object.name || hit?.object.parent?.name;
    if (!hit || (distance - hit.distance > 0.31)) issues.push([item.id, label, hit && (distance-hit.distance).toFixed(3)]);
    if (process.env.MARKET_RAYS) console.log(item.id, label, hit ? (distance-hit.distance).toFixed(3) : 'none');
  }
  assert.deepEqual(issues, []);
});

test('Weighing, browsing, closure, cloth roll, lamps and weather run independently', () => {
  frame(9, 1);
  const buyer = obj('BuyerLeft').rotation.z;
  const spin = obj('BarberSpiral').rotation.y;
  assert.ok(obj('Vendor').visible && !obj('Cook').visible);
  assert.ok(marketHours(17).day && marketHours(17).supper);
  assert.ok(ctrl.act('wg2b-0047').includes('秤'));
  assert.notEqual(ctrl.act('wg2b-0324'), ctrl.act('wg2b-0324'));
  frame(9, 2);
  assert.notEqual(obj('BuyerLeft').rotation.z, buyer);
  assert.notEqual(obj('BarberSpiral').rotation.y, spin);
  assert.ok(!obj('GutterDrips').visible && !obj('Puddle0').visible);
  frame(21, 3, 1, 0.8);
  assert.ok(obj('Cook').visible && obj('GutterDrips').visible && obj('Puddle0').visible);
  assert.equal(ctrl.label('wg2a-2078'), '关闭摊灯');
  assert.match(ctrl.act('wg2a-2078'), /熄/);
  frame(21, 4, 1, 0.3);
  assert.equal(ctrl.label('wg2a-2078'), '点亮摊灯');
  for (let i = 0; i < 175; i++) frame(1, 5 + i / 30, 1);
  assert.ok(!obj('Cook').visible && !obj('Vendor').visible);
  assert.ok(obj('NightCanvas').scale.y < 0.05);
  assert.match(ctrl.act('wg2a-2078'), /断/);
  assert.equal(ctrl.sheltered(1.8,2.55), true);
  assert.equal(ctrl.sheltered(0,3), false);
  assert.equal(ctrl.floor(0,11), 0);
  assert.equal(ctrl.floor(0,5), 0.115);
  const totalLights = () => scene.children.filter(o => o.isPointLight).length;
  assert.equal(totalLights(), 3);
  ctrl.dispose();
  assert.equal(totalLights(), 0);
});

