import {hydrateDistrict} from './donghai-target-fixture.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { districts, hitsBlock, bodyRadius, eyeHeight, sunset, aimTarget } from '../src/game/openWorld/localScene/donghai/travel.ts';
import { releaseTree, prepareBlock } from '../src/game/openWorld/localScene/donghai/resources.ts';
import {parseDistrictTargetPayload} from '../src/game/openWorld/localScene/donghai/targetData.ts';

const json=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const base='public/local-scene/donghai/';
const scenes={},payloadEvidence=[];
for(const key of Object.keys(districts)){
  const {default:s}=await import('../src/game/openWorld/localScene/donghai/'+key+'.ts');
  assert.equal(s.targets.length,0,key);assert.equal(s.additionalTargets?.length??0,0,key);
  const bytes=fs.readFileSync(base+s.targetFile);
  const payload=parseDistrictTargetPayload(JSON.parse(bytes.toString('utf8')),key);
  const {default:authored}=await import('../src/game/openWorld/localScene/donghai/'+key+'TargetAuthoring.ts');
  payloadEvidence.push({key,file:s.targetFile,bytes,authored,payload});
  scenes[key]={...hydrateDistrict(s,key),targets:payload};
}
const assets=async file=>{
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.register(()=>({name:'UseBlankTexture',loadTexture:async()=>new THREE.Texture()}));
  const bytes=fs.readFileSync(base+file);
  const gltf=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');gltf.scene.animations=gltf.animations;return gltf.scene;
};
const names=json(base+'names.json');
const frame={dt:1/60,time:0,hour:15,night:0,rain:0,wind:.4,x:0,z:6,focus:null,seated:null,inspecting:false,low:false,muted:true};
test('All eleven prior and one original ferry immutable shipped payloads match their independent editable sources, hashes and strict limits',()=>{
  const prior=payloadEvidence.filter(p=>p.key!=='ferry'&&p.key!=='street');assert.equal(prior.length,11);assert.deepEqual(prior.map(p=>p.key).sort(),['bridge','campus','community','market','parking','port','residence','shops','shopsb','shopsc','transit']);assert.equal(payloadEvidence.length,13);const currentStreet=payloadEvidence.find(p=>p.key==='street').payload,w30=json('tests/fixtures/donghai-w30/runtime-proof.json').regions.street,oldStreet=json(base+w30.oldTarget).targets;assert.equal(oldStreet.length,48);assert.equal(w30.newTargets.length,11);assert.equal(currentStreet.length,59);assert.deepEqual(currentStreet,[...oldStreet,...w30.newTargets]);assert.equal(payloadEvidence.find(p=>p.key==='ferry').payload.length,28);const paths=new Set();
  for(const {key,file,bytes,authored,payload} of payloadEvidence){
    assert.deepEqual(payload,authored,key);
    assert.equal(file,'targets/'+key+'-'+createHash('sha256').update(bytes).digest('hex').slice(0,20)+'.json');
    assert(!paths.has(file));paths.add(file);
    assert(bytes.byteLength<=1024*1024);
  }
  assert.equal(scenes.port.targets.find(t=>t.id==='wg2a-0037').reach,13);
});
test('Every held design has its own reachable anchor. Unconfirmed lore remains separate.',()=>{
  const ids=Object.values(scenes).flatMap(s=>[...s.targets,...(s.additionalTargets??[])].map(t=>t.id));
  assert.equal(ids.length,new Set(ids).size);
  assert.deepEqual(Object.keys(names).sort(),[...ids].sort());
  const decisions=Object.values(json('scripts/scene-shape-reviews.json').records);
  const priority=decisions.filter(a=>['detail','behavior','composite','special'].includes(a.resolution));
  assert.equal(priority.length,60);
  assert.deepEqual(priority.filter(t=>!ids.includes(t.id)).map(t=>t.id),[]);
  const pending=json('scripts/scene-provenance-reviews.json').records;
  assert.equal(pending.length,140);
  assert.deepEqual(pending.filter(a=>a.category==='C'&&ids.includes(a.id)),[]);
  for(const target of Object.values(scenes).flatMap(s=>[...s.targets,...(s.additionalTargets??[])])){
    assert.ok(target.eye&&target.eye.every(Number.isFinite),target.id);
    assert.ok(target.at.every(Number.isFinite)&&target.stand.every(Number.isFinite),target.id);
    assert.ok(names[target.id],target.id);
  }
});
test('Twilight is continuous at the horizon and midnight',()=>{
  assert.equal(sunset(22),1); assert.equal(sunset(12),0);
  assert.ok(sunset(18)>.32&&sunset(18)<.86);
  assert.ok(Math.abs(sunset(24)-sunset(0))<.001);
  assert(hitsBlock(.5,.5,.27,[[0,0,2,.218,-Math.PI/4]]));
  assert(!hitsBlock(.5,-.5,.27,[[0,0,2,.218,-Math.PI/4]]));
});

for(const key of ['campus','residence']){
  const area=scenes[key];
  test(key+' entrance, motion, collision, focus, geometry and disposal',async()=>{
    const root=await assets(area.file);
    // Match DonghaiWalk.visit: assert against the assembled scene, not an incomplete base-only fixture.
    for(const extra of area.extras??[]){
      const detail=await assets(extra.file);detail.name='DistrictExtra:'+extra.file;detail.position.set(...extra.at);detail.rotation.y=extra.yaw??0;root.add(detail);
    }
    const metrics=prepareBlock(root);
    assert.ok(metrics.triangles>12000&&metrics.triangles<320000);
    const c=area.mount(root,area.targets);
    const node=name=>{const n=root.getObjectByName(name);assert.ok(n,name);return n;};
    const f={...frame,x:area.spawn[0],z:area.spawn[1]};
    const animate=(n=60)=>{for(let i=0;i<n;i++){f.time+=f.dt;c.update?.(f);}};
    animate(10);
    const blocked=(x,z)=>hitsBlock(x,z,bodyRadius,area.blocks,area.walkDomain)||c.blocked?.(x,z,bodyRadius);
    assert(!blocked(f.x,f.z),'blocked spawn');
    if(key==='campus') {
      assert(blocked(-2.05,.047));
      c.act('wg2b-0009');animate();
      assert(!blocked(-2.05,.047),'door aperture remains blocked');
      c.act('wg2b-0308');animate();assert.equal(node('Course1').visible,true);
      c.act('wg2b-0308');animate();assert.equal(node('Course2').visible,true);
      c.act('wg2b-0308');animate();assert.equal(node('Course0').visible,true);
      c.act('wg2b-0562');animate();assert.equal(node('ScorePage1').visible,true);
      c.act('wg2b-0562');animate();
      assert.equal(c.actionView('wg2b-0060'),undefined);
      c.act('wg2b-0060');
      const view=c.actionView('wg2b-0060');
      const eye=new THREE.Vector3(...view.eye);
      const ray=new THREE.Raycaster(eye,new THREE.Vector3(...view.at).sub(eye).normalize());
      root.updateMatrixWorld(true);
      const seesDoor=()=>!!node('GearDoor').getObjectById(ray.intersectObject(root,true)[0].object.id);
      assert(seesDoor(),'the first visible surface should belong to the cabinet door');
      animate();assert(node('GearDoor').rotation.y>1);
      root.updateMatrixWorld(true);
      assert(!seesDoor(),'the camera should see into the open cabinet');
      assert.equal(c.actionView('wg2b-0308'),undefined);
      c.act('wg2b-0060');assert(c.actionView('wg2b-0060'));
      animate();assert.equal(c.actionView('wg2b-0060'),undefined);
      assert(blocked(-4.05,-7.81),'closed reading door must block the path');
      c.syncPlayer(-3.93,-7.19,0);assert.match(c.act('campus-reading-door'),/推开/);animate(140);
      assert(!blocked(-4.05,-7.81),'opened reading door must allow its physical aperture');
      c.syncPlayer(2.79,-10.32,0);f.x=2.79;f.z=-10.32;c.act('campus-canteen-door');animate(140);f.x=area.spawn[0];f.z=area.spawn[1];c.syncPlayer(f.x,f.z,0);
    }else{
      c.act('wg2b-0096');animate();assert(node('MailFlap1').rotation.x<-.8);
      c.act('wg2b-0096');animate();assert(Math.abs(node('MailFlap1').rotation.x)<.02);
      c.act('wg2a-0145');animate();assert(node('CurtainR').scale.z<.3);
      for(const [id,label] of [['wg2b-0139','EastSeat'],['wg2b-0847','WestSeat']]){
        f.seated=id;animate(8);assert(node(label).position.y<.421);f.seated=null;animate();
      }
      // Historical bedside model is reused, not a new proxy or phone action.
      const phone=area.targets.find(t=>t.id==='wg2a-0042');
      assert(phone && !phone.action);
      root.updateMatrixWorld(true);
      const phonePt=new THREE.Vector3(...phone.at),phoneEye=new THREE.Vector3(...phone.eye);
      const phoneRay=new THREE.Raycaster(phoneEye,phonePt.clone().sub(phoneEye).normalize());
      const first=phoneRay.intersectObject(root,true).find(h=>h.object.visible&&h.object.material.opacity>.5);
      assert(first && node('ChargeAndSpectacles').getObjectById(first.object.id), 'phone camera sees its actual original mesh');
      assert(first.point.distanceTo(phonePt)<.006, 'phone is not hidden behind bedside furnishings');
      const [px,pz]=phone.stand,pd=phonePt.clone().sub(new THREE.Vector3(px,eyeHeight,pz)).normalize();
      assert.equal(aimTarget(area.targets,px,eyeHeight,pz,pd.x,pd.y,pd.z)?.id,phone.id);
      c.act('wg2a-2449');animate();assert.equal(c.label('wg2a-2449'),'点亮台灯');
      c.act('wg2a-2449');animate();
    }
    const queue=[[Math.round(f.x*8),Math.round(f.z*8)]],seen=new Set();
    for(let i=0;i<queue.length;i++){
      const [x,z]=queue[i],hash=x*1000+z;
      if(seen.has(hash)||blocked(x/8,z/8))continue;
      seen.add(hash);queue.push([x-1,z],[x+1,z],[x,z-1],[x,z+1]);
    }
    const failed=[];
    root.updateMatrixWorld(true);
    const ray=new THREE.Raycaster();
    for(const focus of area.targets){
      const {id,at,eye,stand:[x,z],reach}=focus;
      if(blocked(x,z))failed.push(id+' blocked');
      const hash=Math.round(x*8)*1000+Math.round(z*8);
      if(![hash,hash+1,hash-1,hash+1000,hash-1000].some(h=>seen.has(h)))failed.push(id+' no path');
      if(Math.hypot(x-at[0],z-at[2])>(reach??2.35))failed.push(id+' out of reach');
      const pt=new THREE.Vector3(...at),origin=new THREE.Vector3(...eye);
      ray.set(origin,pt.clone().sub(origin).normalize());
      const hits=ray.intersectObject(root,true).filter(h=>h.object.visible&&h.object.material.opacity>.5);
      if(id==='wg2b-1207'){const h=ray.intersectObject(root,true)[0];if(!h||h.distance<.03||h.object.name!=='W4E_GauzeCurtainPivot_Fabric')failed.push(id+' translucent real gauze camera');}else if(!hits.length||hits[0].distance<.03)failed.push(id+' camera');
      assert(eyeHeight>1.2);
    }
    console.log(key,'triangles',metrics.triangles,'draws',metrics.draws,'walking cells',seen.size);
    assert.deepEqual(failed,[]);
    let disposed=0;
    root.traverse(o=>{if(o.geometry)o.geometry.addEventListener('dispose',()=>disposed++);});
    c.dispose?.();releaseTree(root);assert(disposed>3);assert.equal(root.children.length,0);
  });
}
test('The updated harbor retains every original position and all moving pieces',async()=>{
  const root=await assets('port-legacy.glb');
  const ids=json('public/local-scene/manifest.json').batch1.ids;
  assert.equal(ids.length,24);
  for(const name of [...ids.map(id=>'Port_'+id.slice(-4)),'Boom','Light_139','Light_390','FishingBoat','Tender'])assert(root.getObjectByName(name),name);
  releaseTree(root);
});
