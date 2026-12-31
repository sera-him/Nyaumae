/** Original-world test: real ridge GLBs, western port placement, fallback and teardown. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {atmosphere,portRidgePlacement} from '../src/game/openWorld/localScene/donghai/atmosphere.ts';
import {releaseTree} from '../src/game/openWorld/localScene/donghai/resources.ts';
const f={dt:1/60,time:0,hour:15.75,night:0,rain:0,wind:.4,x:0,z:0,focus:null,seated:null,inspecting:false,low:true,muted:true};
const disk={
  low:fs.readFileSync('public/local-scene/donghai/ridge-study/ridge-low.glb'),
  high:fs.readFileSync('public/local-scene/donghai/ridge-study/ridge-high.glb'),
};
async function eventually(fn){const until=Date.now()+30000;do{if(fn())return;await new Promise(r=>setTimeout(r,30));}while(Date.now()<until);throw new Error('Timeout waiting for actual GLB load');}
test('Port ridge is placed landward, excludes fallback, obeys low quality, and abort releases',async()=>{
  const original=globalThis.fetch;const requested=[];
  globalThis.fetch=async(url,opts)=>{const match=/ridge-(low|high)\.glb$/.exec(String(url));assert.ok(match,String(url));requested.push(match[1]);return new Response(disk[match[1]],{status:200});};
  const scene=new THREE.Scene(),abort=new AbortController(),eye=new THREE.Vector3(0,1.58,12);
  const advance=atmosphere(scene,'port',true,abort.signal);
  try {
    assert.equal(advance.ridgeInfo().fallbackVisible,true);
    await eventually(()=>advance.ridgeInfo().status==='loaded');
    advance(f,'clear',eye);
    assert.deepEqual(requested,['low']);
    assert.equal(advance.ridgeInfo().fallbackVisible,false);
    assert.equal(advance.ridgeInfo().state.visible,'low');
    const group=scene.getObjectByName('Donghai_Ridge_Study');assert.ok(group);
    assert.equal(group.position.x,portRidgePlacement.position[0]);
    const box=new THREE.Box3().setFromObject(group);
    assert.ok(box.max.x<-25,'ridge projects into player area / east sea');
    assert.ok(box.min.x>-147,'ridge exceeds existing western ground');
    assert.ok(box.max.y<25 && box.max.y>15,'unexpected scale');
    const highFrame={...f,low:false};
    advance(highFrame,'clear',eye);
    assert.equal(advance.ridgeInfo().state.visible,'low','far camera loads high prematurely');
    eye.set(-12,1.58,0);advance(highFrame,'clear',eye);
    await eventually(()=>advance.ridgeInfo().state?.visible==='high');
    assert.deepEqual(requested,['low','high']);
    assert.equal(group.children.filter(o=>o.visible).length,1,'both levels are drawn');
    advance(f,'clear',eye);assert.equal(advance.ridgeInfo().state.visible,'low');
    let disposed=0;group.traverse(o=>{if(o.isMesh)o.geometry.addEventListener('dispose',()=>disposed++);});
    abort.abort();
    assert.equal(scene.getObjectByName('Donghai_Ridge_Study'),undefined);
    assert.ok(disposed>=16,'not all levels disposed');
  }finally {advance.dispose();releaseTree(scene);globalThis.fetch=original}
});
test('Failed low model preserves circular fallback; the other districts do not request the port asset',async()=>{
  const original=globalThis.fetch;let calls=0;
  globalThis.fetch=async()=>{calls++;return new Response('missing',{status:404});};
  const scene=new THREE.Scene(),port=atmosphere(scene,'port',true);
  try{
    await eventually(()=>port.ridgeInfo().status==='fallback'&&calls===1);
    assert.equal(port.ridgeInfo().fallbackVisible,true);
    assert.equal(scene.getObjectByName('Donghai_Ridge_Study'),undefined);
  }finally{port.dispose();releaseTree(scene)}
  for(const place of ['residence','market','transit','campus']){
    const s=new THREE.Scene(),a=atmosphere(s,place,true);
    assert.equal(a.ridgeInfo().status,'not-requested');
    assert.equal(a.ridgeInfo().fallbackVisible,true);
    a.dispose();releaseTree(s);
  }
  globalThis.fetch=original;assert.equal(calls,1);
});
