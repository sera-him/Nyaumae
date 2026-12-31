import {hydrateDistrict} from './donghai-target-fixture.mjs';
import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {test} from 'node:test';
import {Raycaster,Vector3,Box3,AnimationMixer,LoopOnce} from 'three';import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import runtimeRaw from '../src/game/openWorld/localScene/donghai/transit.ts';const runtime=hydrateDistrict(runtimeRaw,"transit");import {parseDistrictTargetPayload} from '../src/game/openWorld/localScene/donghai/targetData.ts';import {bodyRadius,hitsBlock,aimTarget} from '../src/game/openWorld/localScene/donghai/travel.ts';import {coachFloor,sheltered} from '../src/game/openWorld/localScene/donghai/transitLayout.ts';
const rootUrl=new URL('../',import.meta.url),targets=parseDistrictTargetPayload(JSON.parse(await readFile(new URL('public/local-scene/donghai/'+runtime.targetFile,rootUrl))),'transit'),group=JSON.parse(await readFile(new URL('./parallel-b4-survey.json',import.meta.url)));
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:2048,height:3072,close(){}});
const bytes=await readFile(new URL('public/local-scene/donghai/transit.glb',rootUrl)),glb=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),''),g=glb.scene,ctrl=runtime.mount(g,targets);g.updateMatrixWorld(true);
const tick=(id,rain=0,n=1,hour=13)=>{for(let i=0;i<n;i++)ctrl.update({dt:1/60,time:i/60,hour,night:hour>22?1:0,rain,wind:0,x:.2,z:.4,focus:id,muted:true,low:true,seated:null,inspecting:true});g.updateMatrixWorld(true)};
function hits(origin,target){let p=new Vector3(...origin);const ray=new Raycaster(p,new Vector3(...target).sub(p).normalize());return ray.intersectObject(g,true).filter(h=>{for(let k=h.object;k;k=k.parent)if(!k.visible)return false;return true;});}
function first(origin,target,expected){let arr=hits(origin,target),opaque=arr.find(h=>!h.object.material.transparent);let any=arr[0];return {opaque,any,good:under(opaque,expected)||under(any,expected)}}
function parent(o){return o?.parent?.userData?.name??o?.parent?.name}
function under(h,n){return !!h&&!!g.getObjectByName(n)?.getObjectById(h.object.id)}
function record(h){return h?{parent:parent(h.object),child:h.object.name,mat:h.object.material.name,point:h.point.toArray()}:null}
tick(null,1,120);
const rows=[];
for(const s of group)test(s.id+' actual placed physical surface, clear standing and focus',()=>{
 const f=targets.find(t=>t.id===s.id),[x,z]=f.stand,y=coachFloor(x,z)+1.58;
 const dir=new Vector3(...f.at).sub(new Vector3(x,y,z)).normalize(),aim=aimTarget(targets,x,y,z,dir.x,dir.y,dir.z)?.id;
 const a=first(f.eye,f.at,s.node),b=first([x,y,z],f.at,s.node),data={id:s.id,node:s.node,eye:record(a.opaque),anyEye:record(a.any),stand:record(b.opaque),anyStand:record(b.any),blocked:hitsBlock(x,z,bodyRadius,runtime.blocks),aim};
 rows.push(data);console.log(JSON.stringify(data));
 assert(!data.blocked,s.id+' stand blocked');assert.equal(aim,s.id);
 assert(a.good,s.id+' eye first surface '+a.opaque?.object?.name+' / '+a.any?.object?.name);
 assert(b.good,s.id+' stand first surface '+b.opaque?.object?.name+' / '+b.any?.object?.name);
});
test('real glTF toggle/pulse animation channels transform the original moving objects, no geometry-name fitting',()=>{
 const names=glb.animations.map(x=>x.name).sort();assert.deepEqual(names,['W4B_BikeBellPulse','W4B_ManualBinOpen','W4B_PedalBinOpen','W5B_FoldArm','W5B_NoticeDoor','W5B_OpenUmbrella','W5B_RaincoatMove','W5B_RearBeltGripPulse','W5B_ScheduleSlide','W5B_TicketSlide','W5B_VentAngle']);
 const mixer=new AnimationMixer(g);
 for(const [clipName,nodes,axis,target] of [
   ['W4B_ManualBinOpen',['W4B_BinManualLid'],'x',1.2],
   ['W4B_PedalBinOpen',['W4B_BinFootLid','W4B_BinPedal'],'x',1.2],
   ['W4B_BikeBellPulse',['W4B_CoastBell'],'x',.12]
 ]){
  const clip=glb.animations.find(x=>x.name===clipName),action=mixer.clipAction(clip),r=nodes.map(n=>g.getObjectByName(n));
  assert.equal(clip.tracks.length,nodes.length);action.reset().setLoop(LoopOnce,1);action.clampWhenFinished=true;action.play();mixer.update(.0001);
  const start=r.map(x=>x.quaternion.clone());mixer.update(clipName.includes('Pulse')?clip.duration*.26:clip.duration*.95);
  assert(start[0].angleTo(r[0].quaternion)>target);
  if(nodes.length>1)assert(start[1].angleTo(r[1].quaternion)>.20);
  if(clipName.includes('Pulse')){mixer.update(clip.duration);assert(start[0].angleTo(r[0].quaternion)<.01)}
  else{
    action.paused=false;action.enabled=true;action.time=clip.duration;action.setEffectiveTimeScale(-1);mixer.update(clip.duration+.01);
    assert(start[0].angleTo(r[0].quaternion)<.02)
  }
  action.stop();r.forEach((q,i)=>q.quaternion.copy(start[i]));mixer.uncacheAction(clip,g);
 }
 mixer.stopAllAction();
});
test('rainfall and bin fullness really change geometry visibility and vertical drip position',()=>{
 tick(null,0,500,8);const drip=g.getObjectByName('W4B_RainDrips'),pool=g.getObjectByName('W4B_BinPuddle'),fill=g.getObjectByName('W4B_BinFill');
 assert(!drip.visible&&!pool.visible&&!fill.visible);tick(null,1,60,15);assert(drip.visible&&pool.visible&&fill.visible);
 let initial=drip.position.y;tick(null,1,10,15);assert.notEqual(drip.position.y,initial);
 tick(null,0,500,8);assert(!drip.visible&&!pool.visible&&!fill.visible);
});
test('charging shelter, long bicycle roof, cloth roof, terminal and seat have actual sheltered floor and no damage to base movement',()=>{
 for(const [x,z] of [[7,-5.99],[.9,10.2],[9.4,10.2],[3.1,-6.80],[2.3,-4.80]])assert(sheltered(x,z));
 const f=targets.find(r=>r.id==='wg2b-0651');assert(f.seat);
 const ray=new Raycaster(new Vector3(f.seat[0],f.seat[1]+.20,f.seat[2]),new Vector3(0,-1,0));
 const h=ray.intersectObject(g,true).find(h=>!h.object.material.transparent);assert(under(h,'W4B_DriverRestBench'));assert(Math.abs(h.point.y-f.seat[1])<.02);
 const old=ctrl.act('wg2b-0858');assert.match(old,/4.00/);ctrl.dispose();
});
