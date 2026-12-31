import {hydrateDistrict} from './donghai-target-fixture.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { PerspectiveCamera, Vector3, Vector2, Raycaster, Box2, Box3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import runtimeRaw from '../src/game/openWorld/localScene/donghai/transit.ts';const runtime=hydrateDistrict(runtimeRaw,"transit");
import authored from '../src/game/openWorld/localScene/donghai/transitTargetAuthoring.ts';
import {parseDistrictTargetPayload} from '../src/game/openWorld/localScene/donghai/targetData.ts';
const payloadBytes=await readFile(new URL('../public/local-scene/donghai/'+runtime.targetFile,import.meta.url));
const payload=JSON.parse(payloadBytes.toString('utf8'));
const transit={...runtime,targets:parseDistrictTargetPayload(payload,'transit')};

test('transit uses an immutable data-only payload matching every authored target; renderer contains no inline copies',async()=>{
  assert.equal(runtime.targets.length,0);assert.deepEqual(transit.targets,authored);
  const revision=createHash('sha256').update(payloadBytes).digest('hex').slice(0,20);assert.equal(runtime.targetFile,'targets/transit-'+revision+'.json');
  assert.throws(()=>parseDistrictTargetPayload({...payload,version:3},'transit'));
   assert.throws(()=>parseDistrictTargetPayload({...payload,version:1},'transit'));
   assert.throws(()=>parseDistrictTargetPayload({...payload,layout:undefined},'transit'));
  assert.throws(()=>parseDistrictTargetPayload(payload,'market'));
  assert.throws(()=>parseDistrictTargetPayload({...payload,targets:[payload.targets[0],payload.targets[0]]},'transit'));
  assert.throws(()=>parseDistrictTargetPayload({...payload,targets:[{...payload.targets[0],at:[0,null,0]}]},'transit'));
  assert.throws(()=>parseDistrictTargetPayload({...payload,targets:[{...payload.targets[0],script:'alert(1)'}]},'transit'));
  const grip=payload.targets.find(t=>t.behavior?.kind==='spring-grip');assert(grip);
  assert.throws(()=>parseDistrictTargetPayload({...payload,targets:[{...grip,behavior:{...grip.behavior,script:'eval(1)'}}]},'transit'));
  assert.throws(()=>parseDistrictTargetPayload({...payload,targets:[{...grip,behavior:{...grip.behavior,node:'rotation.x'}}]},'transit'));
  assert.throws(()=>parseDistrictTargetPayload({...payload,targets:[{...grip,behavior:{...grip.behavior,phase:999}}]},'transit'));
  assert.throws(()=>parseDistrictTargetPayload({...payload,targets:[grip,{...grip,id:'wg2b-9998'}]},'transit'));
  const fixed=payload.targets.find(t=>t.behavior?.kind==='fixed-grip');assert(fixed);
  assert.throws(()=>parseDistrictTargetPayload({...payload,targets:[{...fixed,behavior:{...fixed.behavior,releaseNote:''}}]},'transit'));
  assert.throws(()=>parseDistrictTargetPayload({...payload,targets:[{...fixed,seat:[0,0,0]}]},'transit'));
  assert.throws(()=>parseDistrictTargetPayload({...payload,targets:[{...fixed,behavior:{kind:'arbitrary',node:'Handrails'}}]},'transit'));
  const placement=payload.targets.find(t=>t.behavior?.kind==='place-prop');assert(placement);
  assert.throws(()=>parseDistrictTargetPayload({...payload,targets:[{...placement,behavior:{...placement.behavior,duration:100}}]},'transit'));
  assert.throws(()=>parseDistrictTargetPayload({...payload,targets:[{...placement,behavior:{...placement.behavior,route:[[0,0,0],[100,100,100],[0,0,0]]}}]},'transit'));
  assert.equal(payload.targets.filter(t=>t.behavior && t.behavior.kind!=='clip-toggle').length,7);assert.equal(payload.targets.filter(t=>t.behavior?.kind==='clip-toggle').length,11);assert.deepEqual(payload.targets.slice(0,174),JSON.parse(await readFile(new URL('../public/local-scene/donghai/targets/transit-53da2d264978683a1f7d.json',import.meta.url),'utf8')).targets);const old=JSON.parse(await readFile(new URL('../public/local-scene/donghai/targets/transit-acc54e9faa1f524ddb1c.json',import.meta.url),'utf8'));assert.deepEqual(payload.targets.slice(0,143),old.targets);
});
import { transitSpecial } from '../src/game/openWorld/localScene/donghai/transitAnchorAuthoring.ts';
import { coachFloor, sheltered } from '../src/game/openWorld/localScene/donghai/transitLayout.ts';
import { transitTraces } from '../src/game/openWorld/localScene/donghai/transitTraces.ts';
import { departure, ridePhase } from '../src/game/openWorld/localScene/donghai/transitService.ts';
import { hitsBlock, bodyRadius, aimTarget, eyeHeight } from '../src/game/openWorld/localScene/donghai/travel.ts';

const glbFile = new URL('../public/local-scene/donghai/transit.glb', import.meta.url);
// The 09:20 historical atlas has a third vertical strip of authored notices.
test('Transit embeds the complete 2048×3072 signage atlas, not the stale 2048-square preview',async()=>{
  const bytes=await readFile(glbFile),n=bytes.readUInt32LE(12),j=JSON.parse(bytes.toString('utf8',20,20+n));
  assert.equal(j.images.length,1);
  const view=j.bufferViews[j.images[0].bufferView],start=28+n+(view.byteOffset??0);
  const image=bytes.subarray(start,start+view.byteLength);
  assert.equal(image.readUInt16BE(0),0xffd8);
  let size;
  for(let i=2;i<image.length-8;){
    if(image[i++]!==0xff)continue;
    while(image[i]===0xff)i++;
    const m=image[i++];
    if(m===0xd9||m===0xda)break;
    if(m>=0xd0&&m<=0xd7)continue;
    const length=image.readUInt16BE(i);
    if([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(m)){
      size=[image.readUInt16BE(i+5),image.readUInt16BE(i+3)];break;
    }
    if(length<2)break;i+=length;
  }
  assert.deepEqual(size,[2048,3072]);
});
const expected = ['wg2a-2303', ...['0052','0103','0201','0251','0501','0601','0951','0952','1079','1095','1145','1154','1195','1295','1345','1445','1551'].map(n=>'wg2b-'+n)];
const frame = {dt:1/60,time:2,hour:15,night:0,rain:0,wind:.44,x:0,z:0,focus:null,seated:null,inspecting:false,low:false,muted:true};

test('Transit has the exact 18 priority entries and unique, traceable targets',async()=>{
  assert.deepEqual(transitSpecial.map(f=>f.id).sort(),expected.sort());
  const ids=transit.targets.map(f=>f.id);
  assert.equal(new Set(ids).size,ids.length);
  const source=new Set();
  const dir=new URL('../public/local-scene/details/',import.meta.url);
  for(const file of await readdir(dir)){
    if(!file.endsWith('.json'))continue;
    for(const row of JSON.parse(await readFile(new URL(file,dir),'utf8')).entries) source.add(row.id);
  }
  assert.deepEqual(ids.filter(id=>!source.has(id)),[]);
});

test('Provenance stays restricted to the 24 opt-in B motifs with an explicit transit area',async()=>{
  const review=JSON.parse(await readFile(new URL('../scripts/scene-provenance-reviews.json',import.meta.url),'utf8'));
  const approved=review.records.filter(r=>r.category==='B'&&r.candidateSubarea?.endsWith('transit'));
  assert.equal(approved.length,24);
  const candidateIds=approved.map(r=>r.id).sort();
  assert.deepEqual(transitTraces.map(r=>r.id).sort(),candidateIds);
  assert.deepEqual(transit.targets.filter(t=>review.records.some(r=>r.id===t.id)).map(t=>t.id).sort(),candidateIds);
  for (const record of approved) assert.ok(record.canon.includes('候选'));
});

test('Both coach entrances are passable. Every guided stop is reachable, clear of walls and selectable.',()=>{
  const blocks=transit.blocks;
  const [x,z]=transit.spawn;
  const blocked=(a,b)=>hitsBlock(a,b,bodyRadius,blocks);
  assert.equal(blocked(x,z),false);
  for(const x of [2.258,7.817]) {
    for(let z=.08;z<=2.403;z+=.09)assert.equal(blocked(x,z),false,'door '+x+' blocked at '+z);
    assert.equal(coachFloor(x,1.22),.26);
    assert.equal(coachFloor(x,2.2),.373);
    assert.ok(sheltered(x,2.2));
  }
  for(let x=3.03;x<10.24;x+=.12)assert.equal(blocked(x,2.593),false,'blocked aisle at '+x);
  assert.ok(sheltered(-3.08,-2.20));
  assert.ok(!sheltered(-3.08,.9));
  assert.ok(blocked(5.862,1.376));
  // Flood the actual walkable space, rather than checking isolated stand points.
  const step=.125, width=238, height=222;
  const checked=new Uint8Array(width*height);
  const index=(x,z)=>(Math.round(z/step)+111)*width+Math.round(x/step)+119;
  const route=[index(x,z)];
  checked[route[0]]=1;
  for(let k=0;k<route.length;k++){
    for(const i of [route[k]-width,route[k]+width,route[k]-1,route[k]+1]){
      if(checked[i])continue;
      const x=(i%width-119)*step,z=(Math.floor(i/width)-111)*step;
      if(blocked(x,z)){checked[i]=2;continue;}
      checked[i]=1;
      route.push(i);
    }
  }
  const bad=[];
  for(const f of transit.targets) {
    const [sx,sz]=f.stand;
    const sy=coachFloor(sx,sz)+eyeHeight;
    const [dx,dy,dz]=[f.at[0]-sx,f.at[1]-sy,f.at[2]-sz];
    const d=Math.hypot(dx,dy,dz);
    const at=aimTarget(transit.targets,sx,sy,sz,dx/d,dy/d,dz/d);
    const i=index(sx,sz);
    if(![i,i-1,i+1,i-width,i+width].some(v=>checked[v]===1)||blocked(sx,sz)||at?.id!==f.id||!f.eye?.every(Number.isFinite))bad.push({id:f.id,stand:f.stand,hit:at?.id,blocked:blocked(sx,sz)});
  }
  assert.deepEqual(bad,[]);
});

test('Coastal schedule is coherent before service, between departures and after closing',()=>{
  assert.match(departure(4,1).display,/首班.*05:40/);
  assert.match(departure(12+19/60,0).display,/12:20/);
  assert.match(departure(12+19/60,1).display,/12:40/);
  assert.match(departure(22+40/60,1).display,/到站.*22:40/);
  assert.match(departure(22+41/60,0).display,/已收班/);
  assert.equal(ridePhase(2).sign,'本站   幸福小区');
  assert.equal(ridePhase(7).sign,'下一站   滨海公园');
  assert.equal(ridePhase(28).sign,'本站   东海市港口');
  assert.match(ridePhase(28).voice,/下一站，滨海公园/);
  assert.equal(ridePhase(56).here,0);
});

test('Transit GLB loads with real geometry, presses, seats, flip, lightbox, late wind and luggage controller',async()=>{
  // GLTFLoader still decodes the embedded geometry and primitive graph. A Node
  // process has no browser image decoder; browser smoke covers the actual atlas.
  const data=await readFile(glbFile);
  const info=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)).toString());
  assert.ok(info.images?.[0].bufferView!==undefined || info.images?.[0].uri?.startsWith('data:'));
  assert.equal(info.textures.length,1);
  const oldSelf=globalThis.self,oldImage=globalThis.createImageBitmap;
  globalThis.self=globalThis;
  globalThis.createImageBitmap=async blob=>{assert.ok(blob.size>4000);return {width:2048,height:2048,close(){}};};
  let root;
  try{
    const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const glb=await loader.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
    root=glb.scene;
  }finally{
    if(oldSelf===undefined)delete globalThis.self;else globalThis.self=oldSelf;
    if(oldImage===undefined)delete globalThis.createImageBitmap;else globalThis.createImageBitmap=oldImage;
  }
  const get=n=>{const o=root.getObjectByName(n);assert.ok(o,n);return o;};
  const control=transit.mount(root,transit.targets);
  // Measure the actual 46-degree game inspection view, not the count of
  // registered IDs. Project all fitting vertices, then ray-test the central
  // visible surface against the housing, bench brackets and other fittings.
  const camera=new PerspectiveCamera(46,1.6,.018,255);
  const ray=new Raycaster();
  const uv=new Vector2(),world=new Vector3(),limits=new Box2();
  root.updateMatrixWorld(true);
  const failures=[];
  for (const t of transitTraces) {
    const n=get('LODcut_Tr'+t.id.slice(-4));
    assert.ok(n.isMesh && n.geometry.index?.count>24,t.id);
    camera.position.set(...t.eye);
    camera.lookAt(...t.at);
    camera.updateMatrixWorld();
    limits.makeEmpty();
    const pos=n.geometry.getAttribute('position');
    const ordered=[];
    for(let i=0;i<pos.count;i++){
      world.fromBufferAttribute(pos,i).applyMatrix4(n.matrixWorld).project(camera);
      if(Math.abs(world.z)>1)continue;
      uv.set(world.x,world.y);
      limits.expandByPoint(uv);
      if(Math.abs(uv.x)<.94&&Math.abs(uv.y)<.94)ordered.push(uv.clone());
    }
    const dx=Math.min(1,limits.max.x)-Math.max(-1,limits.min.x);
    const dy=Math.min(1,limits.max.y)-Math.max(-1,limits.min.y);
    const pixelBox=[Math.round(dx*640),Math.round(dy*400)];
    ordered.sort((a,b)=>a.lengthSq()-b.lengthSq());
    let visible=false,first='';
    for(let k=0;k<Math.min(12,ordered.length);k++){
      const p=ordered[Math.floor(k*ordered.length/12)];
      ray.setFromCamera(p,camera);
      ray.near=.018;
      ray.far=camera.position.distanceTo(n.position)+.35;
      const fit=ray.intersectObject(n,false)[0];
      if(!fit)continue;
      const hit=ray.intersectObject(root,true).find(x=>x.object.visible&&!x.object.material?.transparent);
      first=hit?.object?.name;
      if(hit && (hit.object===n||hit.distance+.0008>=fit.distance)){visible=true;break;}
    }
    if(!visible||pixelBox[0]<75||pixelBox[1]<22)failures.push({id:t.id,pixelBox,visible,first});
  }
  assert.deepEqual(failures,[]);
  let elapsed=0;
  const tick=(k=1,extra={})=>{for(let n=0;n<k;n++)control.update({...frame,time:elapsed+=1/60,...extra});};
  tick();
  assert.ok(get('AdSoda').visible&&!get('AdCoast').visible);
  control.act('wg2b-0251');tick(49);
  assert.ok(!get('AdSoda').visible&&get('AdCoast').visible);
  for(const [id,node] of [['1095','PlasticA'],['1145','BackMap'],['1295','PlasticNotice'],['1445','PlasticB'],['1345','TransferLegend']]){
    const attr=get(node).geometry.attributes.position;
    const z=Array.from({length:attr.count},(_,i)=>attr.getZ(i));
    control.act('wg2b-'+id);tick(9);
    assert.ok(z.some((p,i)=>Math.abs(attr.getZ(i)-p)>.002),'pressure '+id);
    tick(60);
    assert.ok(z.every((p,i)=>Math.abs(attr.getZ(i)-p)<1e-6),'spring back '+id);
  }
  assert.ok(get('DirectionTab').rotation.z<0);
  control.act('wg2b-1195');tick(31);
  assert.ok(get('FlipSlat').rotation.x>3.02);
  tick(79);assert.ok(Math.abs(get('FlipSlat').rotation.x)<1e-6);
  for(const [id,node] of [['1154','OverheadCase'],['1551','PocketGoods']]){
    assert.ok(get(node).visible);
    control.act('wg2b-'+id);tick(40);assert.ok(!get(node).visible);
    control.act('wg2b-'+id);tick(40);assert.ok(get(node).visible);
  }
  const skyLights=root.children.filter(o=>o.isPointLight);
  assert.ok(skyLights.length>=2);
  tick(12,{night:1,hour:23.5,time:1.4});
  assert.ok(skyLights.some(o=>o.intensity>1));
  assert.ok(Math.abs(get('NewsFold').rotation.x)>.08);
  assert.match(control.act('wg2b-0501'),/上车/);
  tick(2,{x:4.829,z:2.518});
  assert.match(control.act('wg2b-0501'),/声音已关闭/);
  control.act('wg2b-0352');tick(50);assert.ok(get('VentWindow').rotation.x<-.40);
  // The two original design tags used to be attached to a single static vent.
  // The exact historical latch geometry is articulated and the separate limit pin now has its own slide.
  control.act('wg2b-0352');tick(60);assert(Math.abs(get('VentWindow').rotation.x)<.01);
  const latch=get('VentLatch'),pin=get('VentPin'),vent=get('VentWindow'),pinX=pin.position.x;
  assert.equal(latch.parent,vent);assert.equal(pin.parent,vent);assert.equal(get('VentPinSeat').parent,vent);
  for(const [id,name] of [['wg2b-1041','VentLatch'],['wg2b-1141','VentPin'],['wg2b-0552','AirLouver2']]){
    const t=transit.targets.find(x=>x.id===id),expected=get(name);assert(t&&t.action,id);
    root.updateMatrixWorld(true);const origin=new Vector3(...t.eye),point=new Vector3(...t.at);
    const testRay=new Raycaster(origin,point.clone().sub(origin).normalize());
    const first=testRay.intersectObject(root,true).find(x=>x.object.visible&&!x.object.material?.transparent);
    assert(first&&expected.getObjectById(first.object.id),id+' actual first hit '+first?.object.name+' point '+first?.point.toArray());
    assert(first.point.distanceTo(point)<.045,id+' camera must see the real small fitting');
  }
  assert.match(control.act('wg2b-1041'),/扣合/);tick(60);assert(latch.rotation.z>.85);
  assert.match(control.act('wg2b-0352'),/保持固定/);tick(40);assert(Math.abs(vent.rotation.x)<.01);
  assert.match(control.act('wg2b-1141'),/推入/);tick(60);assert(pin.position.x<pinX-.031);
  control.act('wg2b-1041');tick(40);assert(Math.abs(latch.rotation.z)<.01);
  assert.match(control.act('wg2b-0352'),/保持固定/);tick(40);assert(Math.abs(vent.rotation.x)<.01);
  control.act('wg2b-1141');tick(40);assert(Math.abs(pin.position.x-pinX)<.002);
  control.act('wg2b-0352');tick(50);assert(vent.rotation.x<-.40);
  assert.match(control.act('wg2b-1041'),/先关闭/);assert.match(control.act('wg2b-1141'),/先关闭/);
  control.act('wg2b-0352');tick(50);assert(Math.abs(vent.rotation.x)<.01);
  const louvers=[0,1,2,3].map(i=>get('AirLouver'+i));
  assert.match(control.act('wg2b-0552'),/出风方向/);tick(50);assert(louvers.every(o=>o.rotation.x>.3));
  assert.match(control.act('wg2b-0552'),/拨回/);tick(50);assert(louvers.every(o=>Math.abs(o.rotation.x)<.01));

  control.act('wg2b-1755');tick(50);assert.ok(get('Pleats').scale.x>.96);
  // Exact existing original meshes, five distinct authored observations; no new GLB geometry.
  tick(2,{hour:15,time:0});
  for(const [id,name] of [['wg2b-0802','BusMast'],['wg2b-0202','CoachTrim'],['wg2b-0603','SeatsAndCab'],['wg2a-0063','RoadAndPlatform'],['wg2b-1129','NewsFold']]){
    const t=transit.targets.find(x=>x.id===id),expected=get(name);assert(t,id);root.updateMatrixWorld(true);
    const from=new Vector3(...t.eye),at=new Vector3(...t.at),r=new Raycaster(from,at.clone().sub(from).normalize());
    const first=r.intersectObject(root,true).find(h=>h.object.visible&&!h.object.material?.transparent);
    assert(first&&expected.getObjectById(first.object.id),id+' actual first hit '+first?.object.name);
    assert(first.point.distanceTo(at)<.04,id+' view must reach original physical surface');
    if(id==='wg2b-0603'){assert(t.seat);assert(t.seat[0]>10&&t.seat[2]>1.6&&t.seat[2]<3.6);assert(first.object.material.map,'actual authored fabric atlas');}
  }
  // Source 0202 station dot and sign share the actual service controller.
  tick(2,{x:0,z:0});tick(2,{x:4.829,z:2.518});
  assert.match(control.act('wg2b-0202'),/幸福小区/);assert(Math.abs(get('RouteLight').position.z-2.848)<.002);
  tick(15*60,{x:4.829,z:2.518});assert.match(control.act('wg2b-0202'),/滨海公园/);assert(Math.abs(get('RouteLight').position.z-2.537)<.002);
  // Source 1129 uses the same original fold as 1079; night, not an invented button-driven motion, triggers its wind behavior.
  tick(2,{hour:15,time:1.4});assert.match(control.act('wg2b-1129'),/当前不在深夜/);const daytime=Math.abs(get('NewsFold').rotation.x);
  tick(2,{hour:23.5,night:1,time:1.4});assert.match(control.act('wg2b-1129'),/深夜穿堂风/);assert(Math.abs(get('NewsFold').rotation.x)>daytime+.08);
  // Original handles were globally grouped; only the physical ring that the visitor grasps should rebound.
  const gripIds=['0153','1441','1651','1751','1291'];
  for(const code of gripIds){
    const id='wg2b-'+code,mesh=get('Strap_'+code),t=transit.targets.find(x=>x.id===id);assert(t,id);root.updateMatrixWorld(true);
    const o=new Vector3(...t.eye),a=new Vector3(...t.at),r=new Raycaster(o,a.clone().sub(o).normalize());
    const first=r.intersectObject(root,true).find(h=>h.object.visible&&!h.object.material?.transparent);
    assert(first&&mesh.getObjectById(first.object.id),id+' real first hit '+first?.object.name+' '+first?.point.toArray());
    assert.match(control.act(id),/这只原吊环/);tick(10);assert(Math.abs(mesh.rotation.z)>.08,id+' selected grip swings');
    for(const other of gripIds.filter(x=>x!==code))assert(Math.abs(get('Strap_'+other).rotation.z)<.04,'unrelated grip '+other+' must not swing');
    tick(150);assert(Math.abs(mesh.rotation.z)<.035,id+' grip settles');
  }
  const rail=transit.targets.find(x=>x.id==='wg2b-1051');assert(rail);root.updateMatrixWorld(true);const ro=new Vector3(...rail.eye),ra=new Vector3(...rail.at),rr=new Raycaster(ro,ra.clone().sub(ro).normalize());
  const rh=rr.intersectObject(root,true).find(x=>x.object.visible&&!x.object.material?.transparent);assert(rh&&get('Handrails').getObjectById(rh.object.id),'fixed rail actual first hit '+rh?.object.name);
  const handRotation=get('Handrails').rotation.toArray();assert.match(control.act(rail.id),/握住固定横拉杆/);tick(5,{focus:rail.id});assert.equal(control.label(rail.id),'松开横拉杆');assert.deepEqual(get('Handrails').rotation.toArray(),handRotation);assert.match(control.act(rail.id),/已松开/);tick(5,{focus:rail.id});assert.equal(control.label(rail.id),'握住固定横拉杆');
  control.act(rail.id);tick(2,{focus:null});assert.equal(control.label(rail.id),'握住固定横拉杆');
  // Original shelf, real placement motion without inventory and physically polished floor.
  const shelfTarget=transit.targets.find(t=>t.id==='wg2b-1652'),pouch=get('BenchShelfPouch');assert(shelfTarget&&pouch);
  tick(10);assert(!pouch.visible);root.updateMatrixWorld(true);
  const sa=new Vector3(...shelfTarget.at),se=new Vector3(...shelfTarget.eye),sr=new Raycaster(se,sa.clone().sub(se).normalize());
  const actuallyVisible=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;};
  const sh=sr.intersectObject(root,true).find(h=>actuallyVisible(h.object)&&!h.object.material?.transparent);
  assert(sh&&get('BenchJoinery').getObjectById(sh.object.id),'actual old shelf hit '+sh?.object.name);
  assert.match(control.act(shelfTarget.id),/轻放/);tick(22);assert(pouch.visible);assert(pouch.position.z>-2.316&&pouch.position.z<-1.75,'real intermediate placement path');
  tick(55);root.updateMatrixWorld(true);assert(pouch.position.distanceTo(new Vector3(-5.12,.288,-2.316))<.0001);
  const box=new Box3().setFromObject(pouch);assert(box.min.y>=.287&&box.max.y<.426,'fits underneath original seat');assert(box.min.z>=-2.406&&box.max.z<=-2.226,'fits the narrow original shelf');
  assert.equal(control.label(shelfTarget.id),'取回小包');assert.match(control.act(shelfTarget.id),/取回/);tick(75);assert(!pouch.visible);
  const wear=transit.targets.find(t=>t.id==='wg2b-0355');assert(wear);const we=new Vector3(...wear.eye),wa=new Vector3(...wear.at),wr=new Raycaster(we,wa.clone().sub(we).normalize());
  const wh=wr.intersectObject(root,true).find(h=>h.object.visible&&!h.object.material?.transparent);
  assert(wh&&get('WornPaver').getObjectById(wh.object.id)&&wh.object.material.name==='Transit_PavingPolish','real polished center hit '+wh?.object.name+' '+wh?.object.material?.name);
  let ordinary,polish;root.traverse(n=>{for(const m of Array.isArray(n.material)?n.material:[n.material]){if(m?.name==='Transit_Paving')ordinary=m;if(m?.name==='Transit_PavingPolish')polish=m;}});assert(ordinary&&polish);
  tick(2,{rain:0});const dry=polish.roughness;assert(dry<ordinary.roughness-.2);tick(2,{rain:1});assert(polish.roughness<dry&&ordinary.roughness>polish.roughness);
  control.dispose();
  assert.equal(root.children.filter(o=>o.isPointLight).length,0);
});
