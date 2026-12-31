import {hydrateDistrict} from './donghai-target-fixture.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import marketRaw from '../src/game/openWorld/localScene/donghai/market.ts';const market=hydrateDistrict(marketRaw,"market");
import {restoredMarketFeatures as restoredAuthor} from '../src/game/openWorld/localScene/donghai/marketTargetAuthoring.ts';
import {shippedTargets} from './donghai-target-fixture.mjs';
const restoredMarketFeatures=shippedTargets(market,'market').filter(t=>restoredAuthor.some(x=>x.id===t.id));
import {bodyRadius,hitsBlock} from '../src/game/openWorld/localScene/donghai/travel.ts';
const b=await readFile('public/local-scene/donghai/market.glb'),loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
loader.register(()=>({name:'UseBlankTexture',loadTexture:async()=>new THREE.Texture()}));
const {scene}=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
const ctrl=market.mount(scene),part=n=>{const o=scene.getObjectByName(n);assert.ok(o,n);return o;};
const f={dt:1/60,time:0,hour:15,night:0,rain:0,wind:.4,x:0,z:11,focus:null,seated:null,inspecting:false,low:false,muted:true};
const ticks=n=>{for(let i=0;i<n;i++){f.time+=f.dt;ctrl.update(f);}scene.updateMatrixWorld(true);};
ticks(30);
test('Original staged market retains new original geometries and pivots, and all newly mapped approaches are reachable',()=>{
 assert.equal(restoredMarketFeatures.length,9);
 for(const n of ['OldPaver','BlindSlats','BlindReel','BlindCord','KeyRail','SpareKey0','SievesRack','MovingSieve','StreetTraces','ShopMessages'])part(n);
 const blocked=(x,z)=>hitsBlock(x,z,bodyRadius,market.blocks)||ctrl.blocked(x,z,bodyRadius);
 const q=[[0,96]],seen=new Set();
 for(let i=0;i<q.length;i++){const [x,z]=q[i],k=x*1000+z;if(seen.has(k)||blocked(x/8,z/8))continue;seen.add(k);q.push([x-1,z],[x+1,z],[x,z-1],[x,z+1]);}
 for(const t of restoredMarketFeatures){
  assert(!blocked(...t.stand),t.id+' stand blocked');
  const k=Math.round(t.stand[0]*8)*1000+Math.round(t.stand[1]*8);assert([k,k-1,k+1,k-1000,k+1000].some(k=>seen.has(k)),t.id+' inaccessible');
  const eye=new THREE.Vector3(...t.eye),aim=new THREE.Vector3(...t.at).sub(eye),d=aim.length();
  const ray=new THREE.Raycaster(eye,aim.normalize(),.01,d+.65),hit=ray.intersectObject(scene,true)[0];
  assert(hit,t.id+' missing real geometry');assert(hit.distance>=d-.55,t.id+' foreground obstruction '+hit.object.name);
 }
});
test('Original bamboo pivots now have damped lift, pull-and-release, and the real sieve returns to its rack',()=>{
 const blind=part('BlindSlats'),reel=part('BlindReel'),sieve=part('MovingSieve'),home=sieve.position.clone(),y=reel.position.y;
 assert.match(ctrl.act('wg2b-0243'),/回落/);ticks(12);assert(Math.abs(blind.rotation.z)>.05);ticks(155);
 assert.match(ctrl.act('wg2b-1491'),/提起/);ticks(60);assert(blind.scale.y<.15);assert(reel.position.y>y+.82);
 assert.match(ctrl.act('wg2b-1491'),/放下/);ticks(80);assert(blind.scale.y>.97);
 assert.match(ctrl.act('wg2b-1495'),/放回/);ticks(55);assert(sieve.position.y>home.y+.08);ticks(100);assert(sieve.position.distanceTo(home)<.001);
 assert.match(ctrl.act('wg2b-0172'),/候选顾客留言/);assert.match(ctrl.act('wg2b-0172'),/候选顾客留言/);
});
