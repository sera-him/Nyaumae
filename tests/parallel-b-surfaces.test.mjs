import {hydrateDistrict} from './donghai-target-fixture.mjs';
import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {test} from 'node:test';
import {Raycaster,Vector3,Box3} from 'three';import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import runtimeRaw from '../src/game/openWorld/localScene/donghai/transit.ts';const runtime=hydrateDistrict(runtimeRaw,"transit");import {parseDistrictTargetPayload} from '../src/game/openWorld/localScene/donghai/targetData.ts';import {bodyRadius,hitsBlock,aimTarget} from '../src/game/openWorld/localScene/donghai/travel.ts';import {coachFloor} from '../src/game/openWorld/localScene/donghai/transitLayout.ts';
const rootUrl=new URL('../',import.meta.url);
const targets=parseDistrictTargetPayload(JSON.parse(await readFile(new URL('public/local-scene/donghai/'+runtime.targetFile,rootUrl))),'transit');
const group=JSON.parse(await readFile(new URL('./parallel-b-survey.json',import.meta.url)));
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
 assert(under(eye,node),s.id+' eye '+eye?.object?.name+' parent '+parent(eye?.object));assert(dist<.040,s.id+' depth '+dist);
 assert(under(stand,node),s.id+' standing '+stand?.object?.name+' parent '+parent(stand?.object));
 if(s.id==='wg2b-0457')assert.equal(eye.object.material.name,'Transit_Opal');
 if(s.id==='wg2b-0257')assert.equal(eye.object.material.name,'Transit_Lightbox');
 if(['wg2b-0624','wg2b-0674','wg2b-0757','wg2b-0655','wg2b-0301','wg2b-0401','wg2b-0505','wg2b-0754'].includes(s.id))assert(eye.object.material.map&&eye.uv,'textured original painting');
});
test('low key physically depresses and returns, muted fallback and three real tactile cells',()=>{
 const key=g.getObjectByName('B_AccessButton'),home=key.position.z;
 tick('wg2b-0207');assert.match(ctrl.act('wg2b-0207'),/06路，幸福小区，滨海公园，东海市港口/);tick('wg2b-0207',0,8);assert(home-key.position.z>.005);tick('wg2b-0207',0,30);assert.equal(key.position.z,home);
 let out=[];for(let i=0;i<4;i++){tick('wg2b-0704');out.push(ctrl.act('wg2b-0704'))}assert.deepEqual(out,['数字号，凸点 3、4、5、6。','0，凸点 2、4、5。','6，凸点 1、2、4。','数字号，凸点 3、4、5、6。']);tick(null);tick('wg2b-0704');assert.equal(ctrl.act('wg2b-0704'),out[0]);
 const ref=[60,26,11],plate=g.getObjectByName('B_AccessPlate');for(let i=0;i<3;i++)for(let d=0;d<6;d++){
 const x=.301-.055+.0062*i+.0025*Math.floor(d/3),y=1.095-.035-.0025*(d%3),z=-.236+.014;const h=hit([x,y,z+.006],[x,y,z]);assert(under(h,'B_AccessPlate'));const raised=h.point.z-z;
 assert(ref[i]&(1<<d)?raised>.00056:raised<.00005,'dot '+i+','+d+': '+raised);
 }});
test('lamp at real lower edge and lightbox at actual print change between day and night',()=>{
 let materials={};g.traverse(n=>{if(n.material)materials[n.material.name]=n.material});tick(null);let d=[materials.Transit_Opal.emissiveIntensity,materials.Transit_Lightbox.emissiveIntensity];tick(null,1);assert(materials.Transit_Opal.emissiveIntensity>d[0]+1);assert(materials.Transit_Lightbox.emissiveIntensity>d[1]+.6);console.log('SURVEY',JSON.stringify(rows));ctrl.dispose();});
