import {w29,priorAsset,priorRevision} from './donghai-wave9-history.mjs';
import {historicalHydrateDistrict as hydrateDistrict} from './donghai-wave10-history.mjs';
import {test} from 'node:test';import assert from 'node:assert/strict';import {historicalFS as fs} from './donghai-wave10-history.mjs';import * as T from 'three';import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import campusRaw from '../src/game/openWorld/localScene/donghai/campus.ts';const campus=hydrateDistrict(campusRaw,"campus");
import {campusReadingControls,campusReadingTargets} from '../src/game/openWorld/localScene/donghai/campusReadingConfig.ts';
import {hitsBlock,bodyRadius,eyeHeight,aimTarget} from '../src/game/openWorld/localScene/donghai/travel.ts';
import {prepareBlock,releaseTree} from '../src/game/openWorld/localScene/donghai/resources.ts';
import {parseDistrictTargetPayload} from '../src/game/openWorld/localScene/donghai/targetData.ts';
const base='public/local-scene/donghai/',all=parseDistrictTargetPayload(JSON.parse(fs.readFileSync(base+campus.targetFile)),'campus'),old=JSON.parse(fs.readFileSync(base+'targets/campus-29483fccac0166b2f9a8.json')).targets;
const ctrlData=id=>campusReadingControls.find(x=>x.id==='campus-reading-'+id);
test('E3 existing reading corner exact three-source GLB, previous 18 unchanged, real door path, six seats and lamps, page/lending, and scene-owned disposal',async()=>{
 assert.equal(old.length,18);assert.equal(all.length,w29.regions.campus.newCount);assert.deepEqual(all.slice(0,47),JSON.parse(fs.readFileSync(base+"targets/campus-1868760e8f991f5bbcc4.json","utf8")).targets);assert.deepEqual(all.slice(0,22),JSON.parse(fs.readFileSync(base+"targets/campus-d60d7342100356fe034d.json","utf8")).targets);for(const t of old)assert.deepEqual(all.find(x=>x.id===t.id),t);assert.deepEqual(all.slice(18,22),campusReadingTargets);assert.equal(campusReadingControls.length,14);
 const l=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);l.register(()=>({name:'Blank',loadTexture:async()=>new T.Texture()}));
 const load=async f=>{const b=fs.readFileSync(base+f),g=await l.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');g.scene.animations=g.animations;return g.scene;};
 const r=await load(campus.file);for(const e of campus.extras){const o=await load(e.file);o.name='DistrictExtra:'+e.file;o.position.set(...e.at);o.rotation.y=e.yaw??0;r.add(o);}
 const metrics=prepareBlock(r);assert(metrics.triangles<=320000);const c=campus.mount(r,all);
 const f={dt:1/60,time:0,hour:14,night:0,rain:0,wind:.3,x:campus.spawn[0],z:campus.spawn[1],yaw:0,focus:null,seated:null,inspecting:false,low:true,muted:true};
 const tick=(n=1)=>{for(let i=0;i<n;i++){f.time+=f.dt;c.update(f);}r.updateMatrixWorld(true);};
 const move=t=>{f.x=t.stand[0];f.z=t.stand[1];f.focus=t.id;c.syncPlayer(f.x,f.z,0);tick();};
 const blocked=(x,z)=>hitsBlock(x,z,bodyRadius,campus.blocks)||!!c.blocked?.(x,z,bodyRadius);
 const flood=()=>{const q=[[Math.round(campus.spawn[0]*8),Math.round(campus.spawn[1]*8)]],seen=new Set(),key=(x,z)=>x*1000+z;for(let i=0;i<q.length;i++){const [x,z]=q[i],k=key(x,z);if(seen.has(k)||blocked(x/8,z/8)||Math.abs(x)>116||Math.abs(z)>108)continue;seen.add(k);q.push([x-1,z],[x+1,z],[x,z-1],[x,z+1]);}return (x,z)=>seen.has(key(Math.round(x*8),Math.round(z*8)));};
 tick(10);const originalDoor=old.find(t=>t.id==='wg2b-0009');move(originalDoor);c.act(originalDoor.id);tick(140);assert(r.getObjectByName('ClassDoor').rotation.y>1.5);const closed=flood();assert(old.every(t=>closed(...t.stand)));assert(!closed(...all[18].stand),'closed reading-room door must not be bypassed');const door=ctrlData('door');assert(closed(...door.stand)&&!blocked(...door.stand));
 const hinge=r.getObjectByName('LibraryDoorHinge'),head=r.getObjectByName('ReturnLamp_Pivot'),page=r.getObjectByName('StudyPagePivot'),book=r.getObjectByName('PracticeLoanBook');assert(hinge&&head&&page&&book);
 move(door);assert.match(c.act(door.id),/推开/);tick(140);assert(Math.abs(hinge.rotation.y+1.535)<.003);
 const open=flood();for(const t of [...all.slice(0,22),...campusReadingControls]){assert(!blocked(...t.stand)&&open(...t.stand),t.id+' real stand not reachable');}
 const nearRay=(t,eye)=>{const a=new T.Vector3(...eye),b=new T.Vector3(...t.at),dir=b.clone().sub(a).normalize();const ray=new T.Raycaster(a,dir,.002,a.distanceTo(b)+.3);return ray.intersectObject(r,true).find(h=>{for(let o=h.object;o;o=o.parent)if(!o.visible)return false;return !h.object.material?.transparent&&h.object.material?.opacity>.5;});};
 const wrappers=['E3HostSource','E3TableSource','E3TableSource','E3ReturnLampSource'];
 for(let i=0;i<4;i++){const t=all[18+i],w=r.getObjectByName(wrappers[i]);for(const eye of [t.eye,[t.stand[0],eyeHeight,t.stand[1]]]){const hit=nearRay(t,eye);console.log('E3 actual first ray',t.id,hit?.object.name);assert(hit&&(w.getObjectById(hit.object.id)||(t.id==='wg2b-0111'&&/FolioCoversAndLeaves|StudyPage/.test(hit.object.name)&&r.getObjectByName('E3HostSource').getObjectById(hit.object.id))),t.id+' first visible '+hit?.object.name);}}
 const lights=Array.from({length:6},(_,i)=>r.getObjectByName('SeatLamp'+(i+1)+'_Glow').children.find(o=>o.isPointLight));assert(lights.every(Boolean));
 for(let i=0;i<6;i++){const s=ctrlData('seat-'+(i+1));move(s);assert(c.seatAllowed(s.id,true),s.id);f.seated=s.id;assert(c.act(s.id));tick();assert(Number.isFinite(c.seatYaw(s.id)));assert(c.seatedAlternateAct(s.id));tick(70);if(i===2)assert(Math.abs(page.rotation.z)>1);else assert(lights[i].intensity>2);assert(c.seatAllowed(s.id,false));f.seated=null;tick();}
 // Every actual lamp can also be operated directly from its own physical standing point.
 for(let i=0;i<6;i++){const t=i===2?all.find(x=>x.id==='wg2b-0762'):ctrlData('lamp-'+(i+1));move(t);const before=lights[i].intensity;assert(c.act(t.id));tick();assert.notEqual(lights[i].intensity,before);}
 const folio=all.find(x=>x.id==='wg2b-0111');move(folio);const oldPage=page.rotation.z;assert(c.act(folio.id));tick(90);assert(Math.abs(page.rotation.z-oldPage)>1);
 const ret=all.find(x=>x.id==='wg2b-1258');move(ret);const oldHead=head.quaternion.clone();assert(c.act(ret.id));tick(100);assert(oldHead.angleTo(head.quaternion)>.1);
 const loan=ctrlData('loan'),basket=ctrlData('basket'),beforeBook=book.position.clone();move(loan);assert(c.act(loan.id));tick(10);move(basket);tick(10);assert(book.position.distanceTo(beforeBook)>.1);assert(c.act(basket.id));tick(100);assert(book.position.distanceTo(new T.Vector3(2.13,.082,-1.66))<.02);assert(c.act(basket.id));tick();assert(book.position.distanceTo(beforeBook)<.001);
 move(door);assert(c.act(door.id));tick(140);assert(Math.abs(hinge.rotation.y)<.003);
 const group=r.getObjectByName('DistrictExtra:extras/campus-reading/E3-0059-assembled.glb'),gs=new Set();group.traverse(o=>{if(o.isMesh)gs.add(o.geometry);});let disposed=0;for(const g of gs)g.addEventListener('dispose',()=>disposed++);
 c.dispose();assert(r.getObjectById(group.id),'shared main scene must still own all reading resources for releaseTree');releaseTree(r);assert.equal(disposed,gs.size);console.log('E3 exact physical test',JSON.stringify({old:old.length,newOriginal:4,controls:campusReadingControls.length,triangles:metrics.triangles,draws:metrics.draws,resourcesReleased:disposed}));
});
