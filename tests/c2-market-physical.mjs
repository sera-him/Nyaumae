import {hydrateDistrict} from './donghai-target-fixture.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import marketRaw from '../src/game/openWorld/localScene/donghai/market.ts';const market=hydrateDistrict(marketRaw,"market");
import {marketShops2Targets as rows} from '../src/game/openWorld/localScene/donghai/marketShops2Targets.ts';
import {hitsBlock,aimTarget,bodyRadius} from '../src/game/openWorld/localScene/donghai/travel.ts';
import {parseDistrictTargetPayload} from '../src/game/openWorld/localScene/donghai/targetData.ts';
const b=fs.readFileSync('public/local-scene/donghai/market.glb'),ld=new GLTFLoader();ld.register(()=>({name:'NoNodeDOM',loadTexture:async()=>new THREE.Texture()}));
const first=await ld.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
const src=JSON.parse(fs.readFileSync(process.argv[2]||'tests/c2-market-geometry.json'));
const targets=parseDistrictTargetPayload(JSON.parse(fs.readFileSync('public/local-scene/donghai/'+market.targetFile)),'market');
const p=first.scene,ctrl=market.mount(p),frame={dt:1/60,time:0,hour:13,night:0,rain:0,wind:.4,x:0,z:11,focus:null,seated:null,inspecting:false,low:true,muted:true};
const tick=(n=1)=>{for(let i=0;i<n;i++){frame.time+=frame.dt;ctrl.update(frame);}p.updateMatrixWorld(true);};tick(5);
const blocked=(x,z)=>hitsBlock(x,z,bodyRadius,market.blocks)||ctrl.blocked(x,z,bodyRadius),seen=new Set(),q=[[0,96]],key=(x,z)=>(x+180)*400+(z+130);
seen.add(key(0,96));
for(let i=0;i<q.length;i++){const [x,z]=q[i];for(const [a,b] of [[x-1,z],[x+1,z],[x,z-1],[x,z+1]]){let k=key(a,b);if(seen.has(k)||blocked(a/8,b/8))continue;seen.add(k);q.push([a,b]);}}
function observed(o,ns,face){const ranges=o.userData?.sourceFaces;if(ranges){const hit=ranges.find(r=>face>=r.start&&face<r.end);if(!hit)throw Error('Missing static face provenance');return hit.source;}let t=o;while(t){if(ns.includes(t.name))return t.name;t=t.parent;}return o.name;}
function ray(eye,at,nodes){
 const d=new THREE.Vector3(...at).sub(new THREE.Vector3(...eye)),l=d.length(),rc=new THREE.Raycaster(new THREE.Vector3(...eye),d.normalize(),.002,l+.12);
 const hits=rc.intersectObject(p,true).filter(h=>{let o=h.object;while(o){if(!o.visible)return false;o=o.parent;}return true;});
 return hits.length?{node:observed(hits[0].object,nodes,hits[0].faceIndex),error:+(hits[0].distance-l).toFixed(4),face:hits[0].faceIndex}:null;
}
let problems=[];const proof=[];
for(const t of rows){const nodes=src[t.id].nodes;const from=[t.stand[0],(ctrl.floor(...t.stand)??.115)+1.58,t.stand[1]],d=new THREE.Vector3(...t.at).sub(new THREE.Vector3(...from)).normalize(),selected=aimTarget(targets,...from,...d)?.id,r=ray(t.eye,t.at,nodes),reachable=seen.has(key(Math.round(t.stand[0]*8),Math.round(t.stand[1]*8)))&&!blocked(...t.stand),valid=Boolean(r&&nodes.includes(r.node)&&Math.abs(r.error)<.085&&reachable&&selected===t.id);
 const result={id:t.id,reachable,selected,near:r,verified:valid};proof.push(result);if(!valid)problems.push(result);}
const materials={};p.traverse(o=>{if(o.isMesh) for(const m of (Array.isArray(o.material)?o.material:[o.material]))materials[m.name]=m;});
const rills=p.getObjectByName('C_RainRills');assert(rills&&!rills.visible);frame.rain=1;tick(10);assert(rills.visible&&Math.abs(rills.position.z)>.0001);frame.rain=0;tick();assert(!rills.visible);
let m=materials.Market_Bulb,coat=materials.Corner_street;assert(m&&coat);let day=coat.roughness;
assert.equal(m.emissiveIntensity,0);assert.match(ctrl.act('wg2a-2028'),/亮/);tick();assert(m.emissiveIntensity>1);assert.match(ctrl.label('wg2a-2078'),/关闭/);assert.match(ctrl.act('wg2a-2078'),/熄/);tick();assert.equal(m.emissiveIntensity,0);
frame.hour=23.7;frame.night=1;tick();assert.match(ctrl.act('wg2a-2028'),/断/);assert.equal(m.emissiveIntensity,0);assert(coat.roughness<day*.5);assert.match(ctrl.act('wg2a-0004'),/候选/);
const slats=p.getObjectByName('BlindSlats');const initial=slats.scale.y;ctrl.act('wg2b-1491');tick(95);assert(slats.scale.y<initial*.2);ctrl.act('wg2b-1491');tick(110);assert(Math.abs(slats.scale.y-initial)<.001);
const c2Names=['C2_bunsglow','C2_houseglow','C2_streetglow'];
frame.night=0;frame.hour=14;tick();assert(c2Names.every(n=>materials[n].emissiveIntensity===0));
assert.equal(ctrl.sheltered(-11.15,9.6),true);assert.equal(ctrl.sheltered(-11.15,10.37),false);
assert.equal(ctrl.sheltered(3.62,-4.52),true);
for(const [id,pattern] of [['wg2a-0021',/阿芳包子铺/],['wg2a-0023',/奶黄包2/],['wg2a-0076',/现蒸包子/],['wg2a-0074',/竹器/],['wg2a-0062',/非正式/]]) {const v=ctrl.act(id);assert.match(v,pattern);}
const dry=materials.C2_woodwet.color.r;frame.rain=1;tick(4);assert(materials.C2_woodwet.color.r<dry*.9);frame.rain=0;tick();assert.equal(materials.C2_woodwet.color.r,dry);
const lights=p.children.filter(o=>o.isPointLight);assert.equal(lights.length,3);
frame.night=1;frame.hour=20;frame.x=11;frame.z=10;tick();assert(c2Names.every(n=>materials[n].emissiveIntensity>.2));
assert(lights.some(l=>l.position.y>7&&l.intensity>=40));frame.x=-11;tick();assert(lights.some(l=>l.position.x<-10&&l.intensity>0));
frame.x=3;frame.z=-10;tick();assert(lights.some(l=>l.position.z<-10&&l.intensity>0));frame.x=0;frame.z=11;tick();assert(lights.some(l=>Math.abs(l.position.x+1.95)<.001));
ctrl.dispose();const reopened=market.mount(p);frame.hour=15;frame.night=0;reopened.update(frame);assert.equal(m.emissiveIntensity,0);assert.match(reopened.label('wg2a-2028'),/点亮/);reopened.dispose();
const report={total:rows.length,original:targets.length-rows.length,floodReachableGrid:seen.size,actions:['candidate reads 0021/0023/0076/0074/0062','C2 real fabric sheltered, dry-wood rain darkening and recovery','all three new glow materials, nearest-offrange light assignment, bounded 3 real lights','rain-driven channel mesh visible and moves, then dries','street-name read','dual switch shared bulb + lockout + reset','night coefficient on original colour map','existing curtain raise / restore'],proof,problems};
console.log(JSON.stringify(report,null,2));process.exitCode=problems.length?1:0;
