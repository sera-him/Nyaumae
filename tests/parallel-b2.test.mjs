import {hydrateDistrict} from './donghai-target-fixture.mjs';
import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {test} from 'node:test';
import {Raycaster,Vector3,Box3} from 'three';import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import runtimeRaw from '../src/game/openWorld/localScene/donghai/transit.ts';const runtime=hydrateDistrict(runtimeRaw,"transit");import {parseDistrictTargetPayload} from '../src/game/openWorld/localScene/donghai/targetData.ts';import {bodyRadius,hitsBlock,aimTarget} from '../src/game/openWorld/localScene/donghai/travel.ts';import {coachFloor} from '../src/game/openWorld/localScene/donghai/transitLayout.ts';
const rootUrl=new URL('../',import.meta.url);
const targets=parseDistrictTargetPayload(JSON.parse(await readFile(new URL('public/local-scene/donghai/'+runtime.targetFile,rootUrl))),'transit');
const group=JSON.parse(await readFile(new URL('./parallel-b2-survey.json',import.meta.url)));
globalThis.self=globalThis;globalThis.createImageBitmap=async b=>({width:2048,height:3072,close(){}});
const bytes=await readFile(new URL('public/local-scene/donghai/transit.glb',rootUrl)),g=(await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene,ctrl=runtime.mount(g,targets);g.updateMatrixWorld(true);
const tick=(id,night=0,n=1)=>{for(let i=0;i<n;i++)ctrl.update({dt:1/60,time:i/60,hour:night?23:13,night,rain:0,wind:0,x:.2,z:.4,focus:id,muted:true,low:true,seated:null,inspecting:true});g.updateMatrixWorld(true)};
function hit(origin,target){let p=new Vector3(...origin);const ray=new Raycaster(p,new Vector3(...target).sub(p).normalize());return ray.intersectObject(g,true).find(h=>{for(let k=h.object;k;k=k.parent)if(!k.visible)return false;return !h.object.material.transparent;});}
function parent(o){return o?.parent?.userData?.name??o?.parent?.name}
function under(h,n){return !!g.getObjectByName(n)?.getObjectById(h?.object?.id)}
const rows=[];
for(const s of group)test(s.id+' actual material, mounted focus, camera sightline, standing reticle',()=>{
 const f=targets.find(t=>t.id===s.id),[x,z]=f.stand,y=coachFloor(x,z)+1.58;
 assert(!hitsBlock(x,z,bodyRadius,runtime.blocks));const dir=new Vector3(...f.at).sub(new Vector3(x,y,z)).normalize();
 assert.equal(aimTarget(targets,x,y,z,dir.x,dir.y,dir.z)?.id,s.id);
 const eye=hit(f.eye,f.at),stand=hit([x,y,z],f.at),node=s.node,dist=eye?.point.distanceTo(new Vector3(...f.at));rows.push([s.id,node,parent(eye?.object),eye?.object.material?.name,Math.round(dist*1000),parent(stand?.object)]);
 console.log(s.id,JSON.stringify({eye:eye?.point.toArray(),first:parent(eye?.object),child:eye?.object?.name,mat:eye?.object.material.name,stand:parent(stand?.object),depth:dist}));assert(under(eye,node),s.id+' eye '+eye?.object?.name+' parent '+parent(eye?.object));assert(dist<.040,s.id+' depth '+dist);
 assert(under(stand,node),s.id+' standing '+stand?.object?.name+' parent '+parent(stand?.object));
 if(s.id==='wg2b-0457')assert.equal(eye.object.material.name,'Transit_Opal');
 if(s.id==='wg2b-0257')assert.equal(eye.object.material.name,'Transit_Lightbox');
 if(['wg2b-0624','wg2b-0674','wg2b-0757','wg2b-0655','wg2b-0301','wg2b-0401','wg2b-0505','wg2b-0754'].includes(s.id))assert(eye.object.material.map&&eye.uv,'textured original painting');
});
test('actual key lid opens over an empty enclosure and a retained key, and closes',()=>{
 const n=g.getObjectByName('B2_KeyLid'),closed=n.rotation.y;
 assert.match(ctrl.act('wg2b-1055'),/打开/);tick('wg2b-1055',0,75);assert(Math.abs(n.rotation.y-closed)>1.4);const box=g.getObjectByName('B2_KeySafe');assert(box.children.length>=2);
 assert.equal(ctrl.label('wg2b-1055'),'合上小扣盒');ctrl.act('wg2b-1055');tick('wg2b-1055',0,120);assert(Math.abs(n.rotation.y-closed)<.002);
});
test('card enters actual slot; fare debit and independent balance consultation agree; no debit for consultation',()=>{
 const n=g.getObjectByName('B2_LookupCard'),z=n.position.z;
 assert.match(ctrl.act('wg2b-0154'),/6.00/);tick('wg2b-0154',0,72);assert(z-n.position.z>.0338);assert.match(ctrl.act('wg2b-0154'),/退出/);tick('wg2b-0154',0,72);assert(Math.abs(n.position.z-z)<.0001);
 assert.match(ctrl.act('wg2b-0004'),/4.00/);tick('wg2b-0154',0,72);assert.match(ctrl.act('wg2b-0154'),/4.00/);tick('wg2b-0154',0,80);ctrl.act('wg2b-0154');tick('wg2b-0154',0,80);
 assert.match(ctrl.act('wg2b-0154'),/4.00/);
});
test('rear door observation frame surrounds a real through-ray rather than an opaque printed view',()=>{
 const eye=new Vector3(8.795,1.938,1.89),a=new Vector3(8.795,1.938,1.322),ray=new Raycaster(eye,a.sub(eye).normalize());
 const all=ray.intersectObject(g,true).filter(h=>h.object.visible);
 assert(all.some(h=>under(h,'B2_DoorObservationFrame')&&h.object.material.transparent),'actual transparent insert');
 const first=all.find(h=>!h.object.material.transparent);assert(first&&first.point.z<1.2,'first opaque surface is beyond rear door '+first?.object?.name+' '+first?.point.z);
 console.log('rear slit outside',first.object.name,first.point.toArray());
});
function strength(o){let m;g.getObjectByName(o).traverse(n=>{if(n.material?.name==='Transit_Amber')m=n.material});return m?.emissiveIntensity}
test('four real signals queue a crossing request, wait stable red, count down in green, then return to red',()=>{
 // controller time already advanced by earlier test. Request then wait until all green.
 assert.match(ctrl.act('wg2b-0008'),/申请/);
 let seen=false,thenRed=false,greens=[];
 for(let i=0;i<1700;i++){
   tick('wg2b-0008');
   const values=[0,1,2,3].map(x=>strength('B2_CrossingGreen_'+x));
   const off=[0,1,2,3].map(x=>strength('B2_CrossingRed_'+x));assert(new Set(values).size===1&&new Set(off).size===1);
   const on=values[0]>1;seen||=on;if(on)greens.push(i);
   if(seen&&off[0]>1){thenRed=true;break}
 }
 assert(seen&&thenRed&&greens.length>500&&greens.length<1100);
});
test('actual rear-door interior direction lamp follows the parked demo arrival phase',()=>{
 let on=false,off=false;for(let i=0;i<950;i++){tick(null);on||=strength('B2_DoorLight')>1;off||=strength('B2_DoorLight')<.1}
 assert(on&&off);
});
test('compact canopy collision-free standing point is sheltered and bench has exact seat surface',()=>{
 const f=targets.find(t=>t.id==='wg2a-0007');assert(f.seat);assert(!hitsBlock(...f.stand,bodyRadius,runtime.blocks));
 assert(ctrl.sheltered(...f.stand)&&!ctrl.sheltered(f.stand[0],f.stand[1]-2.1));
 const ray=new Raycaster(new Vector3(f.seat[0],.84,f.seat[2]),new Vector3(0,-1,0));
 const h=ray.intersectObject(g,true).find(h=>!h.object.material.transparent);assert(under(h,'B2_CompactShelter'));assert(Math.abs(h.point.y-f.seat[1])<.02);ctrl.dispose();
});
