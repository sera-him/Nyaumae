import {w29,priorAsset,priorRevision} from './donghai-wave9-history.mjs';
import {historicalHydrateDistrict as hydrateDistrict} from './donghai-wave10-history.mjs';
import {test} from 'node:test';import assert from 'node:assert/strict';import {historicalFS as fs} from './donghai-wave10-history.mjs';import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {parseDistrictTargetPayload} from '../src/game/openWorld/localScene/donghai/targetData.ts';import {bodyRadius,hitsBlock,aimTarget,eyeHeight} from '../src/game/openWorld/localScene/donghai/travel.ts';import {prepareBlock,releaseTree} from '../src/game/openWorld/localScene/donghai/resources.ts';import campusRaw from '../src/game/openWorld/localScene/donghai/campus.ts';const campus=hydrateDistrict(campusRaw,"campus");
const base='public/local-scene/donghai/',read=f=>JSON.parse(fs.readFileSync(f,'utf8')),all=parseDistrictTargetPayload(read(base+campus.targetFile),'campus');
test('E native loaded GLTF animation clips and exact chapter candidate surfaces; office stays absent',async()=>{
 const l=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);l.register(()=>({name:'NodeTestTexture',loadTexture:async()=>new THREE.Texture()}));
 const load=async f=>{const b=fs.readFileSync(base+f),g=await l.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');g.scene.animations=g.animations;return g.scene;};
 const r=await load(campus.file);for(const x of campus.extras){const n=await load(x.file);n.name='DistrictExtra:'+x.file;n.position.set(...x.at);n.rotation.y=x.yaw??0;r.add(n);}
 assert(!all.some(x=>x.id==='wg2b-0264'));assert.equal(all.length,w29.regions.campus.newCount);assert.deepEqual(all.slice(0,47),JSON.parse(fs.readFileSync(base+"targets/campus-1868760e8f991f5bbcc4.json","utf8")).targets);assert.deepEqual(all.slice(0,22),JSON.parse(fs.readFileSync(base+"targets/campus-d60d7342100356fe034d.json","utf8")).targets);for(const original of JSON.parse(fs.readFileSync(base+'targets/campus-29483fccac0166b2f9a8.json','utf8')).targets)assert.deepEqual(all.find(x=>x.id===original.id),original);const old=JSON.parse(fs.readFileSync(base+'targets/campus-0f8755b7318c1f8c489e.json','utf8')).targets;assert.equal(old.length,12);for(const t of old)assert.deepEqual(all.find(x=>x.id===t.id),t);const m=prepareBlock(r);assert(m.triangles<320000);
 const ctrl=campus.mount(r,all),f={dt:1/60,time:0,hour:14,night:0,rain:0,wind:.4,x:0,z:10,focus:null,seated:null,inspecting:false,low:true,muted:true};
 const tick=(n=60)=>{for(let i=0;i<n;i++){f.time+=f.dt;ctrl.update(f);}r.updateMatrixWorld(true);};tick(4);ctrl.act('wg2b-0009');tick(100);
 const blocked=(x,z)=>hitsBlock(x,z,bodyRadius,campus.blocks)||!!ctrl.blocked?.(x,z,bodyRadius),seen=new Set(),q=[[Math.round(campus.spawn[0]*8),Math.round(campus.spawn[1]*8)]],key=(x,z)=>x*1000+z;
 for(let i=0;i<q.length;i++){const [x,z]=q[i],k=key(x,z);if(seen.has(k)||blocked(x/8,z/8)||Math.abs(x)>115||Math.abs(z)>115)continue;seen.add(k);q.push([x-1,z],[x+1,z],[x,z-1],[x,z+1]);}
 function ray(eye,at){const p=new THREE.Vector3(...eye),v=new THREE.Vector3(...at).sub(p).normalize(),rc=new THREE.Raycaster(p,v);return rc.intersectObject(r,true).find(h=>{for(let o=h.object;o;o=o.parent)if(!o.visible)return false;return !h.object.material?.transparent&&h.object.material?.opacity>.5;});}
 for(const [id,name,pivot] of [['wg2b-0062','E0062_Lectern','D62_RollPagePivot'],['wg2b-0109','E0109_JanitorCupboard','C109_LeftHinge']]){
  const t=all.find(x=>x.id===id),[x,z]=t.stand,p=new THREE.Vector3(...t.at),a=p.clone().sub(new THREE.Vector3(x,eyeHeight,z)).normalize();
  assert(!blocked(x,z)&&seen.has(key(Math.round(x*8),Math.round(z*8))),id+' path');assert.equal(aimTarget(all,x,eyeHeight,z,...a.toArray())?.id,id);
  const h=ray(t.eye,t.at);assert(h&&r.getObjectByName(name).getObjectById(h.object.id),id+' physical first hit '+h?.object.name);
  const node=r.getObjectByName(pivot),q0=node.quaternion.clone();assert.equal(ctrl.label(id),t.action);ctrl.act(id);tick(100);assert(q0.angleTo(node.quaternion)>.6,id+' original GLTF clip moves actual hinge');
  ctrl.act(id);tick(100);assert(q0.angleTo(node.quaternion)<.002,id+' exact return');assert.equal(ctrl.label(id),t.action);
 }
 ctrl.dispose();releaseTree(r);console.log('E two actual authored clips and original campus route, metrics',m.triangles,m.draws);
});
