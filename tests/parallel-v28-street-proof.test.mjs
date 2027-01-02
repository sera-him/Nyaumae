import {priorDistrict} from './donghai-wave10-history.mjs';
import {w29,priorAsset,priorRevision} from './donghai-wave9-history.mjs';
import {test} from 'node:test';import assert from'node:assert/strict';import {historicalFS as fs} from './donghai-wave10-history.mjs';import{createHash}from'node:crypto';
import streetLive from '../src/game/openWorld/localScene/donghai/street.ts';const street=priorDistrict(streetLive,"street");
import {streetBlocks,streetReturn,streetSpawn}from'../src/game/openWorld/localScene/donghai/streetController.ts';
import {parseDistrictPayload,resolveDistrictLayout}from'../src/game/openWorld/localScene/donghai/targetData.ts';
import {MODEL_REVISIONS,REGION_PACK_MEMBERS}from'./donghai-wave10-history.mjs';
const p='public/local-scene/donghai/',w='world/donghai/wave8-street-details/',raw=f=>fs.readFileSync(f),read=f=>JSON.parse(raw(f)),sha=b=>createHash('sha256').update(b).digest('hex'),proof=read('tests/v28-street-source-proof.json');
test('W28 only approved original 26 sources; prior 804 exact names and 28 street targets, 20 new physical observations, 6 held',()=>{
 const names=read(p+'names.json'),old=read(p+street.fallback.targetFile),data=read(p+street.targetFile),source=read('public/local-scene/details/world__world-city-donghai-street.json'),selection=read(w+'source-selection.json');
 assert.equal(sha(raw('public/local-scene/details/world__world-city-donghai-street.json')),proof.sourceSHA);
 assert.equal(sha(raw(w+'source-selection.json')),proof.manifest.sourceSelection.sha256);
 assert.equal(Object.keys(names).length,w29.nativeIfPassed);for(const[id,name]of Object.entries(proof.previousNames))assert.equal(names[id],name);
 assert.deepEqual(Object.keys(names).filter(id=>!proof.previousNames[id]).sort(),[...proof.newIds,...w29.newIds].sort());
 assert.equal(selection.rows.length,26);for(const r of selection.rows){assert.deepEqual(source.entries.find(x=>x.id===r.sourceEntry.id),r.sourceEntry);assert.equal(r.statusV26,'preview-record-only')}
 assert.deepEqual(data.targets.slice(0,28),old.targets);assert.deepEqual(data.targets,read(w+'combined-targets-v1-exact.json').targets);assert.deepEqual(data.targets.slice(28).map(t=>t.id),proof.newIds);
 assert(data.targets.slice(28).every(t=>!t.action&&!t.behavior&&!t.seat));
 assert.equal(sha(raw(p+street.fallback.targetFile)),proof.oldTarget.sha256);assert.equal(sha(raw(w+'combined-targets-v1-exact.json')),proof.manifest.baseTargetAndAppend.combinedTargetSHA);
 for(const id of proof.heldIds)assert(!names[id]);const disposition=read('scripts/donghai/parallel-source-disposition-v28.json');assert.equal(Object.keys(disposition.physical).length,20);assert.equal(disposition.held.length,6);assert.equal(disposition.aliases.length,0);
 const m=parseDistrictPayload(data,'street'),resolved=resolveDistrictLayout(street,m);
 assert.deepEqual(street.blocks,[]);assert.deepEqual(resolved.blocks,[...streetBlocks,...read(w+'additional-blocks.json')]);assert.deepEqual(resolved.fallback.blocks,streetBlocks);assert.deepEqual(street.spawn,streetSpawn);assert.equal(street.controls[0].id,streetReturn.id);
 assert.equal(sha(raw('scripts/donghai/static-layouts-v28-street.json')),proof.layoutAuthorSHA);
});
test('W28 exact lossless GLB append, old BIN and old arrays, one cache model identity and existing resource limits',()=>{
 const old=raw(p+street.fallback.file),now=raw(p+street.file),addon=raw(w+'source.glb');
 assert.equal(sha(old),proof.priorModelSHA);assert.equal(sha(now),proof.newModelSHA);assert.equal(sha(addon),proof.manifest.assets.appendGLB.sha256);
 const decode=b=>{const n=b.readUInt32LE(12);return{j:JSON.parse(b.toString('utf8',20,20+n)),bin:b.subarray(28+n)}};const a=decode(old),b=decode(now),c=decode(addon);
 assert.deepEqual(b.bin.subarray(0,a.bin.length),a.bin);assert.deepEqual(b.bin.subarray(a.bin.length),c.bin);
 for(const k of ['nodes','materials','meshes','textures','images','accessors','bufferViews','samplers','animations'])assert.deepEqual((b.j[k]??[]).slice(0,(a.j[k]??[]).length),a.j[k]??[]);
 assert.deepEqual(b.j.scenes[0].nodes.slice(0,a.j.scenes[0].nodes.length),a.j.scenes[0].nodes);
 assert.equal(b.j.nodes.at(-1).name,'W28S_DetailRoot');assert.equal(b.j.meshes.length,56);
 const prims=b.j.meshes.flatMap(m=>m.primitives),tri=prims.reduce((n,x)=>n+b.j.accessors[x.indices??x.attributes.POSITION].count/3,0);assert.equal(tri,47419);assert.equal(prims.length,114);
 assert.equal(now.length,3598196);assert.equal(addon.length,699320);assert.equal(sha(raw(w+'source.blend')),proof.manifest.assets.editableBlend.sha256);
 assert.equal(Object.keys(MODEL_REVISIONS).length,11);assert(!Object.hasOwn(MODEL_REVISIONS,street.fallback.file));assert.equal(MODEL_REVISIONS[street.file],proof.newModelSHA.slice(0,20));
 const active=Object.entries(MODEL_REVISIONS).reduce((n,[f,rev])=>{const b=raw(p+f);assert.equal(sha(b).slice(0,20),rev);return n+b.length},0);assert.equal(active,w29.newActiveBytes);assert(active<=112*1048576);
 const logical=new Set(Object.keys(MODEL_REVISIONS).filter(f=>!f.endsWith('.nmpack.bin')).map(f=>sha(raw(p+f))));for(const m of Object.values(REGION_PACK_MEMBERS))logical.add(m.rawSHA256);assert.equal(logical.size,13)
});
