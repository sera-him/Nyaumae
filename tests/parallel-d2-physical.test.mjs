import {w29,priorAsset,priorRevision} from './donghai-wave9-history.mjs';
import {historicalHydrateDistrict as hydrateDistrict} from './donghai-wave10-history.mjs';
import {test} from 'node:test';import assert from 'node:assert/strict';import {historicalFS as fs} from './donghai-wave10-history.mjs';import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {parseDistrictTargetPayload} from '../src/game/openWorld/localScene/donghai/targetData.ts';import {bodyRadius,hitsBlock,aimTarget,eyeHeight} from '../src/game/openWorld/localScene/donghai/travel.ts';import {prepareBlock,releaseTree} from '../src/game/openWorld/localScene/donghai/resources.ts';
import residenceRaw from '../src/game/openWorld/localScene/donghai/residence.ts';const residence=hydrateDistrict(residenceRaw,"residence");
const read=f=>JSON.parse(fs.readFileSync(f,'utf8')),base='public/local-scene/donghai/',all=parseDistrictTargetPayload(read(base+residence.targetFile),'residence'),survey=read('tests/parallel-d2-survey.json');
test('D2 31 original storage and referred physical surfaces, full assembled residence paths',async()=>{
 const l=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);l.register(()=>({name:'NodeTestTexture',loadTexture:async()=>new THREE.Texture()}));
 const load=async f=>{const b=fs.readFileSync(base+f);const g=await l.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');g.scene.animations=g.animations;return g.scene;};
 const root=await load(residence.file);for(const x of residence.extras){const n=await load(x.file);n.name='DistrictExtra:'+x.file;n.position.set(...x.at);n.rotation.y=x.yaw??0;root.add(n);}
 const metrics=prepareBlock(root);assert(metrics.triangles<320000);assert.equal(all.length,w29.regions.residence.newCount);assert.deepEqual(all.slice(0,122),read(base+"targets/residence-bc8dfd469c41f68bfceb.json").targets);assert.deepEqual(all.slice(0,97),read(base+"targets/residence-c6602e5010117e322733.json").targets);assert.deepEqual(all.slice(0,73),read(base+"targets/residence-f6b259c8f2340b2fb307.json").targets);const v13=read(base+'targets/residence-6b134fd88c580b299851.json').targets;assert.equal(v13.length,42);for(const t of v13)assert.deepEqual(all.find(x=>x.id===t.id),t);
 const ctrl=residence.mount(root,all),f={dt:1/60,time:0,hour:14,night:0,rain:0,wind:.4,x:0,z:10.8,focus:null,seated:null,inspecting:false,low:true,muted:true};
 const tick=(n=60)=>{for(let i=0;i<n;i++){f.time+=f.dt;ctrl.update(f);}root.updateMatrixWorld(true);};tick(5);
 const blocked=(x,z)=>hitsBlock(x,z,bodyRadius,residence.blocks)||!!ctrl.blocked?.(x,z,bodyRadius),seen=new Set(),q=[[Math.round(residence.spawn[0]*8),Math.round(residence.spawn[1]*8)]],key=(x,z)=>x*1000+z;
 for(let i=0;i<q.length;i++){const [x,z]=q[i],k=key(x,z);if(seen.has(k)||blocked(x/8,z/8)||Math.abs(x)>105||Math.abs(z)>114)continue;seen.add(k);q.push([x-1,z],[x+1,z],[x,z-1],[x,z+1]);}
 const ray=(eye,at)=>{const v=new THREE.Vector3(...eye),p=new THREE.Vector3(...at),r=new THREE.Raycaster(v,p.clone().sub(v).normalize());return r.intersectObject(root,true).find(h=>{for(let o=h.object;o;o=o.parent)if(!o.visible)return false;return !h.object.material?.transparent&&h.object.material?.opacity>.5;});};
 ctrl.act('wg2a-0145');tick(120);assert(root.getObjectByName('CurtainR').scale.z<.3);
 for(const s of survey){const t=all.find(x=>x.id===s.id),[x,z]=t.stand,p=new THREE.Vector3(...t.at),v=p.clone().sub(new THREE.Vector3(x,eyeHeight,z)).normalize();assert(t,s.id);assert(!blocked(x,z)&&seen.has(key(Math.round(x*8),Math.round(z*8))),s.id+' walk');assert.equal(aimTarget(all,x,eyeHeight,z,...v.toArray())?.id,s.id);const hit=ray(t.eye,t.at);assert(hit,s.id);assert(root.getObjectByName(s.node)?.getObjectById(hit.object.id),s.id+' close first mesh '+hit.object.name);assert(hit.point.distanceTo(p)<.045,s.id+' depth error');const stand=ray([x,eyeHeight,z],t.at);assert(stand&&root.getObjectByName(s.node)?.getObjectById(stand.object.id),s.id+' standing obstruction '+stand?.object.name);assert(stand.point.distanceTo(p)<.045,s.id+' standing surface depth');}
 ctrl.dispose();releaseTree(root);console.log('D2 31 exact original mounted surfaces and approach paths',metrics.triangles,metrics.draws);
});


test('exact reticle outranks a nearby adjacent object; true collinearity still chooses nearer and reach is unchanged',()=>{
 const t=[{id:'front-offset',at:[.04,1.58,-1],stand:[0,0]},{id:'exact',at:[0,1.58,-1.6],stand:[0,0]}];assert.equal(aimTarget(t,0,1.58,0,0,0,-1)?.id,'exact');
 t[0].at[0]=0;assert.equal(aimTarget(t,0,1.58,0,0,0,-1)?.id,'front-offset');t[0].reach=.8;assert.equal(aimTarget(t,0,1.58,0,0,0,-1)?.id,'exact');
});
