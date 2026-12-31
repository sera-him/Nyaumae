import {hydrateDistrict} from './donghai-target-fixture.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import marketRaw from '../src/game/openWorld/localScene/donghai/market.ts';const market=hydrateDistrict(marketRaw,"market");
import {prepareBlock,releaseTree} from '../src/game/openWorld/localScene/donghai/resources.ts';
import {openMarketViewOptimization,marketViewData} from '../src/game/openWorld/localScene/donghai/market-view-guard.mjs';
const path='../public/local-scene/donghai/';
const source=readFileSync(new URL(path+'market.glb',import.meta.url)),length=source.readUInt32LE(12),doc=JSON.parse(source.toString('utf8',20,length+20));
for(const m of doc.materials)delete m.pbrMetallicRoughness?.baseColorTexture;
const j=Buffer.from(JSON.stringify(doc)),pad=Buffer.concat([j,Buffer.alloc((4-j.length%4)%4,32)]),glb=Buffer.concat([source.subarray(0,20),pad,source.subarray(length+20)]);glb.writeUInt32LE(glb.length,8);glb.writeUInt32LE(pad.length,12);
test('C3 case: exact original GLB + standard .bin strict SHA and MIME; real camera low culling, high/full and offline safe fallback',async()=>{
 const {scene:root}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),'');
 const block=prepareBlock(root),controller=market.mount(root,[]);
 const manifest=JSON.parse(readFileSync(new URL(path+'view-index/'+marketViewData.manifest.file,import.meta.url),'utf8')),index=readFileSync(new URL(path+'view-index/'+marketViewData.cells.file,import.meta.url));
 const before=new Map();root.traverse(o=>{if(o.isMesh&&o.geometry.index){const a=o.geometry.index;before.set(o.uuid,{index:a,count:a.count,data:Buffer.from(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength))})}})
 const req=async url=>url.endsWith('.json')?new Response(readFileSync(new URL(path+'view-index/'+marketViewData.manifest.file,import.meta.url)),{headers:{'content-type':'application/json'}}):new Response(index,{headers:{'content-type':'application/octet-stream'}});
 // Invalid payloads or missing media MIME must fail open without mutating geometry.
 assert.equal(await openMarketViewOptimization(root,new AbortController().signal,async()=>{throw Error('offline')},5000),undefined);
 assert.equal(await openMarketViewOptimization(root,new AbortController().signal,async u=>u.endsWith('.json')?req(u):new Response(index),5000),undefined);
 const exactReq=async url=>{const file=url.split('/').at(-1),spec=file.endsWith('.json')?marketViewData.manifest:marketViewData.cells;return new Response(readFileSync(new URL(path+'view-index/'+file,import.meta.url)),{headers:{'content-type':spec===marketViewData.manifest?'application/json':'application/octet-stream'}});};
 const corrupt=Buffer.from(index);corrupt[0]^=1;assert.equal(await openMarketViewOptimization(root,new AbortController().signal,async u=>u.endsWith('.json')?req(u):new Response(corrupt,{headers:{'content-type':'application/octet-stream'}}),5000),undefined);
 const opt=await openMarketViewOptimization(root,new AbortController().signal,exactReq,5000);assert(opt,'actual prepared original scene must accept exact index');
 const c=new T.PerspectiveCamera(46,880/550,.018,255);c.position.set(-11.12,1.84,9.97);c.lookAt(-11.17,2.04,8.58);c.updateMatrixWorld(true);c.updateProjectionMatrix();
 opt.beforeRender(c,true,false,true);const a=opt.info();assert(a.enabled&&a.optimized&&a.omittedConservatively>0);console.log('actual prepared market low view',a);
 opt.beforeRender(c,false,true,true);assert(opt.info().fullFallback);
 opt.restore();opt.dispose();for(const x of before.values())assert.deepEqual(Buffer.from(x.index.array.buffer,x.index.array.byteOffset,x.index.array.byteLength),x.data);
 controller.dispose?.();releaseTree(root);assert(block.triangles>100000);
});