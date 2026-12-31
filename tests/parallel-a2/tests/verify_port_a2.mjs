/** Run in the integrator's staging checkout, not production. Node 24+, repo's TypeScript hook. */
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import crypto from 'node:crypto';import {pathToFileURL,fileURLToPath} from 'node:url';import {createRequire} from 'node:module';
const project=path.resolve(process.argv[2]??'.'),pack=fileURLToPath(new URL('../',import.meta.url)),req=createRequire(pathToFileURL(path.join(project,'package.json'))),three=path.resolve(path.dirname(req.resolve('three')),'..');
const imp=f=>import(pathToFileURL(f)),read=f=>fs.readFileSync(f),sha=b=>crypto.createHash('sha256').update(b).digest('hex'),json=f=>JSON.parse(read(f));const T=await imp(path.join(three,'build/three.module.js')),{GLTFLoader}=await imp(path.join(three,'examples/jsm/loaders/GLTFLoader.js'));
const dir=path.join(project,'src/game/openWorld/localScene/donghai'),{default:berth}=await imp(path.join(dir,'port.ts')),{default:targets}=await imp(path.join(dir,'portTargetAuthoring.ts')),{aimTarget,eyeHeight}=await imp(path.join(dir,'travel.ts')),{QICHAO_TRANSFER}=await imp(path.join(dir,'../../qichaoTravel.ts'));
const publicDir=path.join(project,'public/local-scene/donghai'),merged=read(path.join(publicDir,'port.glb')),gold=json(path.join(pack,'tests/baseline-a1-first-rays.json')),cfg=json(path.join(pack,'patch/port-a2-targets.json')),probes=json(path.join(pack,'tests/mesh-expectations-a2.json'));
assert.equal(sha(merged),'641d7c989860378f0560745fd36a59a1d63b2a99d1e0750436d84b9d8c8c9170','different integration geometry; review rather than auto-accept');assert.equal(sha(merged.subarray(28+merged.readUInt32LE(12),28+merged.readUInt32LE(12)+21577680)),'1864cc6ef87cff555c1a20dd8e862f6b011ac46d51e084f41da7cdbeaf63ada1','original exact BIN prefix');const l=new GLTFLoader();l.register(()=>({name:'PIXELS_TESTED_IN_BROWSER',loadTexture:async()=>new T.Texture()}));const root=(await l.parseAsync(merged.buffer.slice(merged.byteOffset,merged.byteOffset+merged.length),'')).scene,controller=berth.mount(root);
const frame={dt:0,time:0,hour:12,night:0,rain:0,wind:.26,x:0,z:5,focus:null,seated:null,inspecting:true,low:false,muted:true};
const update=(o={})=>{controller.update({...frame,...o});root.updateMatrixWorld(true)};update();const vec=a=>new T.Vector3(...a),rc=new T.Raycaster();
function human(m){let names=[];while(m&&m!==root){names.push(m.name);m=m.parent};return names.join('/')}
function cast(from,to){const a=vec(from),b=vec(to);rc.set(a,b.clone().sub(a).normalize());const hit=rc.intersectObject(root,true).filter(h=>{let n=h.object;while(n){if(!n.visible)return false;n=n.parent}return true;})[0];if(!hit)return null;return {obj:human(hit.object),mat:hit.object.material?.name,pos:hit.point.toArray().map(v=>+v.toFixed(5)),dist:+hit.point.distanceTo(b).toFixed(5),face:hit.faceIndex}}
const blocked=(x,z)=>berth.blocks.some(([a,b,w,h])=>Math.hypot(Math.max(0,Math.abs(x-a)-w/2),Math.max(0,Math.abs(z-b)-h/2))<.27);
const visited=new Set(),key=(i,j)=>i*1024+j;let queue=[[Math.round(berth.spawn[0]*8),Math.round(berth.spawn[1]*8)]];for(let k=0;k<queue.length;k++){const [i,j]=queue[k];if(visited.has(key(i,j))||Math.abs(i)>116||Math.abs(j)>108||blocked(i/8,j/8))continue;visited.add(key(i,j));queue.push([i+1,j],[i-1,j],[i,j+1],[i,j-1]);}
const walk=a=>!blocked(...a)&&visited.has(key(...a.map(x=>Math.round(x*8))));
const old=json(path.join(publicDir,'targets/port-c204d9b51d21ae495956.json')).targets;
assert.equal(old.length,106);assert.deepEqual(targets.slice(0,106),old);assert.deepEqual(targets.slice(106,130),cfg);assert.equal(targets.length,142);assert.equal(new Set(targets.map(t=>t.id)).size,142);assert(walk(QICHAO_TRANSFER.stand),'Qichao stand blocked');
const payload=JSON.stringify({version:1,district:'port',targets})+'\n';assert.deepEqual(targets.slice(0,130),json(path.join(publicDir,'targets/port-7eeca2f9a2eaa8cbec8a.json')).targets);assert.equal(read(path.join(publicDir,berth.targetFile)).toString(),payload);
const result=[];for(const t of targets){
 assert(walk(t.stand),t.id+' walk grid');assert(Math.hypot(t.stand[0]-t.at[0],t.stand[1]-t.at[2])<=(t.reach??2.35));
}
for(const t of old){
 const h=cast(t.eye,t.at),g=gold[t.id];assert(h&&g,t.id);
 assert.equal(h.obj,g.obj,t.id+' old first mesh');
 assert.equal(h.face,g.face,t.id+' old face index');assert(Math.abs(h.dist-g.dist)<.001,t.id+' old hit error');
}
for(const t of cfg){
 const exp=probes[t.id];assert(exp);const [x,z]=t.stand,y=(controller.floor?.(x,z)??0)+eyeHeight,delta=vec(t.at).sub(new T.Vector3(x,y,z)).normalize();
 assert.equal(aimTarget([...targets,QICHAO_TRANSFER],x,y,z,...delta.toArray())?.id,t.id,'crowded reticle '+t.id);
 let hits=[];for(const time of [0,.6,1.8,3.2]){update({time,x,z});const hit=cast(t.eye,t.at);assert(hit,'no ray '+t.id);assert.equal(hit.obj.split('/')[0],exp,'first mesh '+t.id);assert(hit.dist<.11,t.id+' localized hit '+hit.dist);hits.push(hit)}result.push({id:t.id,at:t.at,stand:t.stand,eye:t.eye,reach:t.reach??2.35,walkGrid:true,reticle:true,phaseHits:hits});
}
const floats=['PortA2_FloatTimber_0339','PortA2_FloatingScraps_0389'].map(n=>root.getObjectByName(n));update({time:0});const prev=floats.map(o=>o.position.clone());update({time:1.5});const displacement=floats.map((o,i)=>o.position.distanceTo(prev[i]));assert(displacement.every(n=>n>.005));assert.equal(cfg.filter(x=>x.seat).length,1);assert.equal(cfg.find(x=>x.seat)?.id,'wg2a-0485');console.log(JSON.stringify({checks:'PASS',district:'port',originalFirstMeshAndTriangleUnchanged:old.length,allWalkable:targets.length,addedReticleAndFourPhaseGeometry:cfg.length,qichaoStandWalkable:true,floatTravelM:displacement,individual:result},null,2))
