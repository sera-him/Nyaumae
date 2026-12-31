import {hydrateDistrict} from './donghai-target-fixture.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {bodyRadius,hitsBlock} from '../src/game/openWorld/localScene/donghai/travel.ts';
import {prepareBlock,releaseTree} from '../src/game/openWorld/localScene/donghai/resources.ts';
import communityRuntime from '../src/game/openWorld/localScene/donghai/community.ts';
import parkingRuntime from '../src/game/openWorld/localScene/donghai/parking.ts';
import bridgeRuntime from '../src/game/openWorld/localScene/donghai/bridge.ts';
import marketRuntimeRaw from '../src/game/openWorld/localScene/donghai/market.ts';const marketRuntime=hydrateDistrict(marketRuntimeRaw,"market");
import {shippedTargets} from './donghai-target-fixture.mjs';
const community={...communityRuntime,targets:shippedTargets(communityRuntime,'community')};
const parking={...parkingRuntime,targets:shippedTargets(parkingRuntime,'parking')};
const bridge={...bridgeRuntime,targets:shippedTargets(bridgeRuntime,'bridge')};
const market={...marketRuntime,targets:shippedTargets(marketRuntime,'market')};
const frame={dt:1/30,time:1,hour:15,night:0,rain:0,wind:.3,x:0,z:11,focus:null,seated:null,inspecting:false,low:false,muted:true};
async function readModel(file){
  const b=await readFile(new URL('../public/local-scene/donghai/'+file,import.meta.url));
  assert.equal(b.toString('ascii',0,4),'glTF');
  const j=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
  assert.ok(j.images?.length,'packed materials');
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.register(()=>({name:'UseBlankTexture',loadTexture:async()=>new THREE.Texture()}));
  const {scene,animations}=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
  scene.animations=animations;return scene;
}
const ids=['wg2b-0041','wg2b-0042','wg2b-0043','wg2b-1486','wg2b-1589','wg2b-1639','wg2b-1689','wg2b-1739','wg2b-1789'];
test('Only the nine eligible reviewed motifs are added; every source remains candidate',async()=>{
  const j=JSON.parse(await readFile(new URL('../scripts/scene-provenance-reviews.json',import.meta.url)));
  const actual=[community,parking,bridge].flatMap((s,i)=>s.targets.slice(0,[6,1,1][i])).concat(market.targets.filter(t=>t.id==='wg2b-1486')).map(t=>t.id).sort();
  assert.deepEqual(actual,ids);assert.equal(new Set(actual).size,9);
  for(const id of actual)assert.ok(['A','B'].includes(j.records.find(r=>r.id===id).category));
});
for(const street of [community,parking,bridge,market]) test(street.file+' physical geometry / reachable approaches / unblocked inspection rays',async()=>{
 const root=await readModel(street.file);
 for(const extra of street.extras??[]){
  const detail=await readModel(extra.file);detail.position.set(...extra.at);root.add(detail);
 }
 const metrics=prepareBlock(root);
 assert.ok(metrics.triangles>1000&&metrics.triangles<240000,metrics.triangles);
 const ctrl=street.mount(root,street.targets);ctrl.update?.(frame);root.updateMatrixWorld(true);
 const blocked=(x,z)=>hitsBlock(x,z,bodyRadius,street.blocks)||!!ctrl.blocked?.(x,z,bodyRadius);
 const q=[[Math.round(street.spawn[0]*8),Math.round(street.spawn[1]*8)]],seen=new Set();
 for(let i=0;i<q.length;i++){
   const [x,z]=q[i],key=x*1000+z;
   if(seen.has(key)||blocked(x/8,z/8))continue;
   seen.add(key);q.push([x+1,z],[x-1,z],[x,z+1],[x,z-1]);
 }
 const targets=street===market?market.targets.filter(t=>t.id==='wg2b-1486'):street.targets;
 for(const t of targets){
   assert.equal(blocked(...t.stand),false,t.id);
   const key=Math.round(t.stand[0]*8)*1000+Math.round(t.stand[1]*8);
   assert.ok([key,key+1,key-1,key+1000,key-1000].some(k=>seen.has(k)),t.id+' disconnected');
   assert.ok(Math.hypot(t.stand[0]-t.at[0],t.stand[1]-t.at[2])<=(t.reach??2.35),t.id);
   const eye=new THREE.Vector3(...t.eye),aim=new THREE.Vector3(...t.at).sub(eye),dist=aim.length();
   const ray=new THREE.Raycaster(eye,aim.normalize(),.01,dist+.7);
   const hit=ray.intersectObject(root,true).find(h=>h.object.visible);
   assert.ok(hit,t.id+' missing physical surface');
   assert.ok(hit.distance>=dist-.65,t.id+' occluded: '+hit.object.name+' '+hit.distance+' / '+dist);
 }
 if(street===community){
   for(const id of ids.slice(4))assert.ok(root.getObjectByName(id),id);
   const birds=Array.from({length:7},(_,i)=>root.getObjectByName('ResidentPigeon'+i));
   assert.ok(birds.every(Boolean));
   assert.equal(birds.filter(o=>o.visible).length,6);
   ctrl.update({...frame,time:25});assert.equal(birds.filter(o=>o.visible).length,7);
   const wing=root.getObjectByName('PigeonWing0L'),before=wing.rotation.z;
   assert.match(ctrl.act('wg2b-0041'),/7只/);
   ctrl.update({...frame,time:25.1});assert.notEqual(wing.rotation.z,before);
 }
 if(street===parking){assert(root.getObjectByName('wg2b-0043-preserved-items'));assert.match(ctrl.act('wg2b-0043'),/不拾取/);}
 if(street===bridge){
  const head=root.getObjectByName('MotherCatHead'),before=head.rotation.y;
  for(let j=0;j<4;j++)assert(root.getObjectByName('Kitten'+j));
  for(let j=0;j<30;j++)ctrl.update({...frame,x:2.0,z:-.55,time:j/30});
  assert.ok(Math.abs(head.rotation.y-before)>.1);assert.match(ctrl.act('wg2b-0042'),/不触碰/);
  assert(blocked(3.56,-1.94),'nest must be protected from player');
 }
 if(street===market){
  assert.equal(street.extras?.some(e=>e.targetIds.includes('wg2b-1486'))??false,false,'do not introduce a duplicate loose tile');
  // Source OldPaver at (.45,.115,4.47) is merged into the exported mesh
  // by the original market batch packer. Sample its millimetre carved profile.
  const heights=[];
  for(let x=-.09;x<=.09;x+=.012)for(let z=-.07;z<=.07;z+=.012){
   const r=new THREE.Raycaster(new THREE.Vector3(.45+x,.45,4.47+z),new THREE.Vector3(0,-1,0));
   const h=r.intersectObject(root,true)[0];if(h)heights.push(h.point.y);
  }
  assert.ok(heights.length>80);
  assert.ok(root.getObjectByName('OldPaver'),'original authored paver is physically installed');
  assert.ok(Math.max(...heights)-Math.min(...heights)>.0005,'existing paver has recessed details');
  assert.ok(Math.max(...heights)<.12&&Math.min(...heights)>.108,'paver sits flush with the old pavement');
 }
 ctrl.dispose?.();releaseTree(root);assert.equal(root.children.length,0);
 console.log(street.file,metrics.triangles,metrics.draws,targets.length,'physical targets');
});
