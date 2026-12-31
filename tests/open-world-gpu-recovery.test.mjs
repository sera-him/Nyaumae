import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {invalidateTreeGpu,sessionGraphicsQuality,graphicsPixelRatio} from '../src/game/openWorld/gpuLifetime.ts';

test('GPU loss invalidation detaches owned resources without destroying scene, CPU texture or transform',()=>{
 const root=new THREE.Scene(),geometry=new THREE.BoxGeometry(1,2,3);
 const image={width:1,height:1,close(){throw Error('CPU image must stay available for GPU restoration')}};
 const tex=new THREE.Texture(image),mat=new THREE.MeshStandardMaterial({map:tex}),depth=new THREE.MeshDepthMaterial();
 const a=new THREE.Mesh(geometry,mat),b=new THREE.Mesh(geometry,mat);a.position.x=2;a.customDepthMaterial=depth;b.customDepthMaterial=depth;
 const lamp=new THREE.DirectionalLight();lamp.shadow.map=new THREE.WebGLRenderTarget(16,16);
 root.add(a,b,lamp);const cpu=geometry.attributes.position.array, counters=new Map();
 for(const o of [geometry,tex,mat,depth,lamp.shadow.map]){counters.set(o,0);o.addEventListener('dispose',()=>counters.set(o,1+counters.get(o)));}
 invalidateTreeGpu(root);
 assert.equal(root.children.length,3);assert.equal(a.position.x,2);assert.equal(geometry.attributes.position.array,cpu);assert.equal(tex.image,image);
 assert.deepEqual([...counters.values()],[1,1,1,1,1]);assert.equal(lamp.shadow.map,null);
});


test('validated cross-world returns start low without changing the preferred quality; low framebuffers are bounded',()=>{
 assert.equal(sessionGraphicsQuality('high',true),'low');
 assert.equal(sessionGraphicsQuality('high',false),'high');
 assert.equal(sessionGraphicsQuality('low',false),'low');
 assert.equal(graphicsPixelRatio('high',2560,1440,3),2);
 const ratio=graphicsPixelRatio('low',1920,1080,2);
 assert(ratio<1&&1920*1080*ratio*ratio<=360000.001);
 assert.equal(graphicsPixelRatio('low',320,240,1),1);
});
