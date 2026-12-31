import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { ZONE_BY_ID } from '../src/game/openWorld/atlas.ts';
import { LocalSceneLayer } from '../src/game/openWorld/localScene/layer.ts';
import { createLocalSceneLoader } from '../src/game/openWorld/localScene/loader.ts';
import { GATE, HARBOR_CHUNK, harborAction, harborArrival, harborLayout, harborParts, inBasin, toWorld } from '../src/game/openWorld/localScene/harbor.ts';
import { displayBlueprint } from '../src/game/openWorld/localScene/blueprints.ts';

const zone = ZONE_BY_ID.world;
const entries = JSON.parse(readFileSync('public/local-scene/details/' + HARBOR_CHUNK + '.json')).entries;
const slots = harborLayout(entries, zone);

test('All 24 harbor items have separate locations and physical models', () => {
  assert.equal(slots.length, 24);
  assert.equal(slots.filter(s => harborAction(s.entry.id) === 'sit').length, 6);
  for (const a of slots) {
    assert.ok(harborParts(a.entry.id, 0, false) || displayBlueprint(a.entry) !== 'marker', a.entry.id);
    assert.ok(Math.hypot(a.x, a.z) < 142);
    for (const b of slots) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 5);
  }
});

test('Streaming the harbor provides gate clearance, deck height and independent lamp switches', async () => {
  const scene = new THREE.Scene();
  const loader = createLocalSceneLoader('public/local-scene', async url => ({
    ok: true, status: 200, json: async () => JSON.parse(readFileSync(url, 'utf8')),
  }));
  const layer = new LocalSceneLayer({ scene, loader, zones: { world: zone }, zoneIdAt: () => 'world', isSpotClear: () => true });
  await layer.init();
  const start = harborArrival(zone);
  layer.update(start.x, start.z, 0.5);
  await new Promise(resolve => setImmediate(resolve));
  layer.update(start.x, start.z, 0.5);
  assert.equal(layer.stats().error, null);
  assert.equal(layer.stats().batch1Instantiated, 24);
  assert.equal(layer.getTarget().id, GATE);
  const gate = slots.find(s => s.entry.id === GATE);
  assert.equal(layer.blocked(gate.x, gate.z, 0.55), true);
  layer.toggle(GATE);
  layer.update(start.x, start.z, 0.8);
  assert.equal(layer.blocked(gate.x, gate.z, 0.55), false);
  layer.toggle(GATE);
  layer.update(gate.x, gate.z, 0.8);
  assert.equal(layer.isOn(GATE), true, 'boom cannot lower through a player');
  const deck = slots.find(s => s.entry.id === 'wg2a-0133');
  assert.equal(layer.deckHeight(deck.x, deck.z), 0.56);
  const rail = toWorld(deck, 0.62, 0);
  assert.ok(layer.blocked(rail.x, rail.z, 0.55));
  for (const id of ['wg2a-0390', 'wg2a-0139']) {
    const lamp = slots.find(s => s.entry.id === id);
    layer.update(lamp.x, lamp.z, 0.5);
    layer.toggle(id);
    assert.equal(layer.isOn(id), true);
  }
  layer.update(0, 0, 1);
  assert.equal(layer.stats().instantiated, 0);
  layer.dispose();
  assert.equal(scene.children.length, 0);
});


test('The exported GLB resolves all harbor IDs, pivot and light nodes with vertex colors', async () => {
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  const binary = readFileSync('public/local-scene/harbor.glb');
  const {scene} = await new GLTFLoader().parseAsync(binary.buffer.slice(binary.byteOffset, binary.byteOffset + binary.byteLength), '');
  for (const {entry} of slots) {
    const group = scene.getObjectByName('Port_' + entry.id.slice(-4));
    assert.ok(group, entry.id);
    const bounds = new THREE.Box3().setFromObject(group);
    assert.ok(!bounds.isEmpty() && Math.abs(bounds.min.y) < (entry.id===GATE ? 0.3 : 0.1), entry.id);
    group.traverse(obj => {
      if (obj.isMesh) assert.equal(obj.geometry.attributes.color.count, obj.geometry.attributes.position.count);
    });
  }
  const boat = scene.getObjectByName('FishingBoat');
  const tender = scene.getObjectByName('Tender');
  assert.equal(boat.parent, scene.getObjectByName('Port_0090'));
  assert.equal(tender.parent, boat.parent);
  assert.ok(inBasin(zone, zone.x+57.4, zone.z-2.15));
  assert.equal(inBasin(zone, zone.x+50.5, zone.z), false);
  const boom = scene.getObjectByName('Boom');
  assert.ok(Math.abs(boom.position.x + 1.65) < 0.001 && Math.abs(boom.position.y - 1.15) < 0.001);
  assert.ok(scene.getObjectByName('Light_139') && scene.getObjectByName('Light_390'));
});

test('Reviewed placements and shapes resolve only to existing entities and eligible records', async () => {
  const { ENTITY_BY_ID } = await import('../src/game/openWorld/atlas.ts');
  const list = JSON.parse(readFileSync('src/content/generated/collectionLookups.json'));
  const shapes = JSON.parse(readFileSync('src/content/generated/reviewedBlueprints.json'));
  assert.equal(new Set(list.map(r=>r.id)).size, 368);
  assert.ok(list.every(r=>r.label && ENTITY_BY_ID[r.target]?.panel.type === 'page'));
  const manifest = JSON.parse(readFileSync('public/local-scene/manifest.json'));
  const eligible = manifest.chunks.filter(r=>r.instantiable)
    .flatMap(r=>JSON.parse(readFileSync('public/local-scene/'+r.file)).entries).filter(r=>!r.batch1);
  const rendered = eligible.filter(item=>displayBlueprint(item)!=='marker');
  assert.equal(rendered.length, 324);
  const followup = JSON.parse(readFileSync('scripts/scene-shape-reviews.json'));
  const amended = Object.values(followup.records);
  assert.equal(amended.length, 133);
  const byId = new Map(eligible.map(item=>[item.id, item]));
  for (const row of amended) {
    const original = byId.get(row.id);
    assert.ok(original.appearance.includes(row.evidence),row.name);
    assert.equal(displayBlueprint(original),row.resolution===row.choice ? row.choice : 'marker',row.name);
  }
  assert.equal(shapes['wg2a-2733'],'bench');
  assert.equal(shapes['wg2a-2610'],'sign');
  assert.equal(shapes['wg2a-0185'],undefined); // a berth is not a boat
  assert.equal(shapes['wg2a-2117'],undefined); // a scoop is not a standing net
  assert.equal(rendered.length, Object.keys(shapes).length);
  assert.ok(rendered.every(r=>displayBlueprint(r)===shapes[r.id]));
});

test('Reviewed collection runtime packing preserves every target/label/synonym and row order; audit source IDs remain intact',()=>{
  const source=JSON.parse(readFileSync('src/content/generated/collectionLookups.json','utf8'));
  const pack=JSON.parse(readFileSync('src/content/generated/collectionLookupsRuntime.json','utf8'));
  assert.deepEqual(pack.rows.map(([i,label,synonym])=>({target:pack.targets[i],label,synonym:synonym??''})),source.map(({target,label,synonym})=>({target,label,synonym})));
  assert.equal(new Set(source.map(x=>x.id)).size,source.length);
});
