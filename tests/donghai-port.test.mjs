import {hydrateDistrict} from './donghai-target-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import runtimeRaw from '../src/game/openWorld/localScene/donghai/port.ts';const runtime=hydrateDistrict(runtimeRaw,"port");
import {shippedTargets} from './donghai-target-fixture.mjs';
const berth={...runtime,targets:shippedTargets(runtime,'port')};

const read = path => JSON.parse(readFileSync(path,'utf8'));
const entries=read('public/local-scene/details/world__world-city-donghai-port.json').entries;
const finds = new Set();
const allowed = new Set(entries.filter(row=>!row.batch1).map(row=>row.id));
for (const r of read('scripts/scene-provenance-reviews.json').records) {
  if (r.candidateSubarea==='world:city-donghai-port' && r.category==='B') { allowed.add(r.id); finds.add(r.id); }
}
// The two original home-index IDs explicitly describe the ferry landing. A single
// new physical seat is opted in. Do not add it to the 22 non-interactive B finds.
const home=read('public/local-scene/details/world__world-city-donghai-home.json').entries;
const stone=home.find(x=>x.id==='wg2b-1144'),alias=home.find(x=>x.id==='wg2b-1344');
assert(stone && alias && stone.scene.includes('渡口') && stone.interaction.includes('落座'));
assert.equal(stone.scene,alias.scene);assert.equal(stone.interaction,alias.interaction);
allowed.add(stone.id);
function blocked(x,z) {
  return berth.blocks.some(([a,b,w,h])=>Math.hypot(Math.max(0,Math.abs(x-a)-w/2),
    Math.max(0,Math.abs(z-b)-h/2))<.27);
}
test('Fishing quay focuses are distinct, sourced, and reachable on foot from the entrance',()=>{
  const ids = new Set(berth.targets.map(t=>t.id));
  assert.equal(ids.size,berth.targets.length);
  assert.equal(finds.size,22);
  assert.deepEqual(new Set(berth.targets.filter(t=>t.id.startsWith('wg2b-')).map(t=>t.id)),new Set([...finds,stone.id]));
  assert(berth.targets.find(t=>t.id===stone.id)?.seat);assert(!ids.has(alias.id));
  for(const t of berth.targets.filter(t=>finds.has(t.id)))assert.ok(!t.action && !t.seat);
  for(const n of [185,682,1283,2083,2136,2233,2340,2434,2484,2490,2534,2734,2783]){
    assert(ids.has('wg2a-'+String(n).padStart(4,'0')),String(n));
  }
  assert(!blocked(berth.spawn[0],berth.spawn[1]));
  assert(blocked(6,0));
  assert(!blocked(6,5.3));
  const visited=new Set();
  const key=(i,j)=>i*1024+j;
  const queue=[[Math.round(berth.spawn[0]*8),Math.round(berth.spawn[1]*8)]];
  for(let k=0;k<queue.length;k++){
    const [i,j]=queue[k];
    if(visited.has(key(i,j))||Math.abs(i)>116||Math.abs(j)>108||blocked(i/8,j/8))continue;
    visited.add(key(i,j));
    queue.push([i+1,j],[i-1,j],[i,j+1],[i,j-1]);
  }
  const failures=[];
  for(const {id,stand:[x,z],at,eye,reach} of berth.targets){
    if(!allowed.has(id))failures.push(id+' has no approved source');
    if(!eye?.every(Number.isFinite))failures.push(id+' has no eye');
    if(blocked(x,z))failures.push(id+' blocked');
    if(Math.hypot(x-at[0],z-at[2])>(reach??2.35))failures.push(id+' out of range');
    if(!visited.has(key(Math.round(x*8),Math.round(z*8))))failures.push(id+' unreachable');
  }
  assert.deepEqual(failures,[]);
});

// Exercise the real GLB geometry, named pivots, normals and bindings. Texture
// pixels are reviewed separately in the browser and Blender renders.
export async function loadPort(file=berth.file){
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.register(()=>({name:'NO_BITMAPS_FOR_HEADLESS_TEST',loadTexture:async()=>new THREE.Texture()}));
  const data=readFileSync('public/local-scene/donghai/'+file);
  return (await loader.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),'')).scene;
}

test('Quay GLB has moving ships with attached moorings, moving water and legible detail geometry',async()=>{
  const root=await loadPort();
  const controller=berth.mount(root);
  assert.equal(controller.seatYaw('wg2b-1144'),0);assert.equal(controller.seatYaw('unrelated'),undefined);
  const frame={dt:1/60,time:0,hour:12,night:0,rain:0,wind:.26,x:-3,z:4,focus:null,seated:null,inspecting:false,low:false,muted:true};
  const get=name=>root.getObjectByName(name);
  controller.update(frame);
  const a=get('Trawler'), b=get('Dayboat'),rope=get('Mooring1');
  const y=a.position.y,q=rope.quaternion.clone();
  assert.equal(get('LoadedPocket_0682').parent,a);
  assert.equal(get('Near_Tackle_2434_2484_2534_2734').visible,true);
  controller.update({...frame,time:2.7,hour:23,night:1,wind:1,x:6,z:5,low:true});
  assert.notEqual(y,a.position.y);
  assert.notEqual(a.position.y,b.position.y);
  assert(q.angleTo(rope.quaternion)>.0001);
  assert.equal(get('Near_Tackle_2434_2484_2534_2734').visible,false);
  for(const name of ['Seal1283','Seal2083','Seal2233','Beacon2340','Beacon2490','Inlet','TideNet_2136']){
    const bounds=new THREE.Box3().setFromObject(get(name));
    assert(!bounds.isEmpty()&&Number.isFinite(bounds.max.y),name);
  }
  controller.update({...frame,inspecting:true});
  root.updateMatrixWorld(true);
  const ray=new THREE.Raycaster();
  const failures=[];
  for(const t of berth.targets){
    const from=new THREE.Vector3(...t.eye), to=new THREE.Vector3(...t.at);
    const delta=to.clone().sub(from);
    ray.set(from,delta.normalize());
    const closest=ray.intersectObject(root,true)[0];
    if(finds.has(t.id)){
      const node=get('LODcut_'+t.id.replace('-','_'));
      assert(node?.isMesh && node.geometry.attributes.position.count > 50, t.id);
      if (closest?.object!==node) failures.push(t.id+' occluded by '+closest?.object.name);
    }
    if(!closest||closest.point.distanceTo(to)>.35*from.distanceTo(to)+.125){
      failures.push(t.id+' '+(closest?.object?.parent?.name||'none')+' '+closest?.point.distanceTo(to).toFixed(2));
    }
  }
  assert.deepEqual(failures,[]);
  controller.dispose?.();
});

