/** Run in the integrator's staging checkout, not production. Node 24+, repo's TypeScript hook. */
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import crypto from 'node:crypto';import {pathToFileURL,fileURLToPath} from 'node:url';import {createRequire} from 'node:module';
const project=path.resolve(process.argv[2]??'.'),pack=fileURLToPath(new URL('../',import.meta.url)),req=createRequire(pathToFileURL(path.join(project,'package.json'))),three=path.resolve(path.dirname(req.resolve('three')),'..');
const imp=f=>import(pathToFileURL(f)),read=f=>fs.readFileSync(f),sha=b=>crypto.createHash('sha256').update(b).digest('hex'),json=f=>JSON.parse(read(f));const T=await imp(path.join(three,'build/three.module.js')),{GLTFLoader}=await imp(path.join(three,'examples/jsm/loaders/GLTFLoader.js'));
const dir=path.join(project,'src/game/openWorld/localScene/donghai'),{default:berth}=await imp(path.join(dir,'port.ts')),{default:targets}=await imp(path.join(dir,'portTargetAuthoring.ts')),{aimTarget,eyeHeight}=await imp(path.join(dir,'travel.ts')),{QICHAO_TRANSFER}=await imp(path.join(dir,'../../qichaoTravel.ts'));
const publicDir=path.join(project,'public/local-scene/donghai'),merged=read(path.join(publicDir,'port.glb')),gold=json(path.join(pack,'tests/baseline-first-rays.json')),cfg=json(path.join(pack,'patch/port-a-targets.json')),probes=json(path.join(pack,'tests/mesh-expectations.json'));
assert.equal(sha(merged),'8d26c1099b7e0a55c31adb2abca3c657ed4edd21554319c72e796d8ac0364985','different integration geometry; review rather than auto-accept');const l=new GLTFLoader();l.register(()=>({name:'PIXELS_TESTED_IN_BROWSER',loadTexture:async()=>new T.Texture()}));const root=(await l.parseAsync(merged.buffer.slice(merged.byteOffset,merged.byteOffset+merged.length),'')).scene,controller=berth.mount(root);
const frame={dt:0,time:0,hour:12,night:0,rain:0,wind:.26,x:0,z:5,focus:null,seated:null,inspecting:true,low:false,muted:true};
const update=(o={})=>{controller.update({...frame,...o});root.updateMatrixWorld(true)};update();const vec=a=>new T.Vector3(...a),rc=new T.Raycaster();
function human(m){let names=[];while(m&&m!==root){names.push(m.name);m=m.parent};return names.join('/')}
function cast(from,to){const a=vec(from),b=vec(to);rc.set(a,b.clone().sub(a).normalize());const hit=rc.intersectObject(root,true).filter(h=>{let n=h.object;while(n){if(!n.visible)return false;n=n.parent}return true;})[0];if(!hit)return null;return {obj:human(hit.object),mat:hit.object.material?.name,pos:hit.point.toArray().map(v=>+v.toFixed(5)),dist:+hit.point.distanceTo(b).toFixed(5),face:hit.faceIndex}}
const blocked=(x,z)=>berth.blocks.some(([a,b,w,h])=>Math.hypot(Math.max(0,Math.abs(x-a)-w/2),Math.max(0,Math.abs(z-b)-h/2))<.27);
const visited=new Set(),key=(i,j)=>i*1024+j;let queue=[[Math.round(berth.spawn[0]*8),Math.round(berth.spawn[1]*8)]];for(let k=0;k<queue.length;k++){const [i,j]=queue[k];if(visited.has(key(i,j))||Math.abs(i)>116||Math.abs(j)>108||blocked(i/8,j/8))continue;visited.add(key(i,j));queue.push([i+1,j],[i-1,j],[i,j+1],[i,j-1]);}
const walk=a=>!blocked(...a)&&visited.has(key(...a.map(x=>Math.round(x*8))));
const old=json(path.join(publicDir,'targets/port-82ccfb0ba880035d8455.json')).targets;
assert.equal(old.length,86);assert.deepEqual(targets.slice(0,86),old);assert.deepEqual(targets.slice(86),cfg);assert.equal(targets.length,106);assert.equal(new Set(targets.map(t=>t.id)).size,106);assert(walk(QICHAO_TRANSFER.stand),'Qichao stand blocked');
const payload=JSON.stringify({version:1,district:'port',targets})+'\n';assert.equal(sha(payload),'c204d9b51d21ae4959566959ebe3cb102671bb6503541a263117863448fb1c59');assert.equal(read(path.join(publicDir,berth.targetFile)).toString(),payload);
const result=[];for(const t of targets){
 assert(walk(t.stand),t.id+' walk grid');assert(Math.hypot(t.stand[0]-t.at[0],t.stand[1]-t.at[2])<=(t.reach??2.35));
}
for(const t of old){
 const h=cast(t.eye,t.at),g=gold.find(x=>x.id===t.id)?.hit;assert(h&&g,t.id);
 assert.equal(h.obj,g.obj,t.id+' old first mesh');
 assert.equal(h.face,g.face,t.id+' old face index');assert(Math.abs(h.dist-g.dist)<.001,t.id+' old hit error');
}
for(const t of cfg){
 const exp=probes[t.id];assert(exp);const [x,z]=t.stand,y=(controller.floor?.(x,z)??0)+eyeHeight,delta=vec(t.at).sub(new T.Vector3(x,y,z)).normalize();
 assert.equal(aimTarget([...targets,QICHAO_TRANSFER],x,y,z,...delta.toArray())?.id,t.id,'crowded reticle '+t.id);
 let hits=[];for(const time of [0,.45,1.5,2.75]){update({time});const hit=cast(t.eye,t.at);assert(hit,'no ray '+t.id);assert.equal(hit.obj.split('/')[0],exp,'first mesh '+t.id);assert(hit.dist<.11,t.id+' localized hit '+hit.dist);hits.push(hit)}result.push({id:t.id,at:t.at,stand:t.stand,eye:t.eye,reach:t.reach??2.35,walkGrid:true,reticle:true,phaseHits:hits});
}
const sb=root.getObjectByName('PortA_StoneBench_1144_1344'),dr=root.getObjectByName('PortA_Drip0');update({time:0});const d0=dr.position.y;update({time:.6,seated:'wg2b-1144',dt:.1});const d1=dr.position.y;assert(d0-d1>.06);assert(sb.position.y<-.0015);update({time:.7,dt:.2});assert.equal(sb.position.y,0);
assert.equal(cfg.filter(x=>x.seat).length,1);assert(!targets.some(x=>x.id==='wg2b-1344'));console.log(JSON.stringify({checks:'PASS',district:'port',originalFirstMeshAndTriangleUnchanged:old.length,allWalkable:targets.length,addedReticleAndFourPhaseGeometry:cfg.length,qichaoStandWalkable:true,dripTravel:d0-d1,stoneReleasesToMeters:sb.position.y,individual:result},null,2))
