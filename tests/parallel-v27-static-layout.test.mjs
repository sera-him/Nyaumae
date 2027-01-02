import {priorDistrict} from './donghai-wave10-history.mjs';
import {w29,priorAsset,priorRevision} from './donghai-wave9-history.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {historicalFS as fs} from './donghai-wave10-history.mjs';
import {createHash} from 'node:crypto';
import {parseDistrictPayload,parseDistrictTargetPayload,resolveDistrictLayout} from '../src/game/openWorld/localScene/donghai/targetData.ts';
import {hitsBlock,bodyRadius} from '../src/game/openWorld/localScene/donghai/travel.ts';
import {TARGET_PAYLOADS} from './donghai-wave10-history.mjs';
const p='public/local-scene/donghai/',raw=f=>fs.readFileSync(f),read=f=>JSON.parse(raw(f)),sha=b=>createHash('sha256').update(b).digest('hex');
const proof=read('tests/v27-source-layout-proof.json'),layoutFile='scripts/donghai/static-layouts-v27.json',source=read(layoutFile);
test('V27 exact 13 targets, 804 original anchors, 11 active models and all seven old collision layouts including old fallbacks',async()=>{
 assert.equal(sha(raw(layoutFile)),proof.sourceLayoutSHA);const w28=read('tests/v28-street-source-proof.json'),names=read(p+'names.json');assert.equal(sha(JSON.stringify(w28.previousNames)+'\n'),proof.oldNamesSHA);for(const[id,name]of Object.entries(w28.previousNames))assert.equal(names[id],name);
 for(const a of proof.active.assets){assert.equal(sha(priorAsset(a.file)),a.sha256);assert.equal(priorAsset(a.file).length,a.bytes)}
 let count=0;
 for(const [place,old] of Object.entries(proof.oldTargets)){
  const original=raw(p+old.file),file=TARGET_PAYLOADS[place],data=raw(p+file),r=JSON.parse(data);
  assert.equal(sha(original),old.sha256);assert.equal(file,'targets/'+place+'-'+sha(data).slice(0,20)+'.json');
  assert.deepEqual(r.targets.slice(0,JSON.parse(original).targets.length),JSON.parse(original).targets);count+=r.targets.length;
  const {default:liveStreet}=await import('../src/game/openWorld/localScene/donghai/'+place+'.ts');const s=priorDistrict(liveStreet,place);
  const parsed=parseDistrictPayload(r,place);
  if(place==="street"){assert.equal(r.version,2);assert.equal(r.targets.length,48);assert.deepEqual(r.targets.slice(28).map(t=>t.id),w28.newIds);const migrated=resolveDistrictLayout(s,parsed);assert.deepEqual(migrated.blocks,read("scripts/donghai/static-layouts-v28-street.json").street.blocks);assert.deepEqual(migrated.fallback.blocks,read("scripts/donghai/static-layouts-v28-street.json").street.fallbackBlocks);continue;}if(!source[place]){assert.equal(file,old.file);assert.deepEqual(data,original);assert.equal(resolveDistrictLayout(s,parsed),s);continue;}
  assert.equal(r.version,2);const priorLayout=w29.regions[place]?.oldLayout??r.layout;assert.equal(sha(JSON.stringify(priorLayout)),proof.layoutHashes[place]);const expectedLayout={...source[place],blocks:[...source[place].blocks,...(w29.regions[place]?.newBlocks??[])]};
  assert.deepEqual(parsed.layout,expectedLayout);assert.deepEqual(s.blocks,[]);assert(s.layoutExternal);
  const loaded=resolveDistrictLayout(s,parsed);assert.deepEqual(loaded.blocks,expectedLayout.blocks);
  if(s.fallback)assert.deepEqual(loaded.fallback.blocks,source[place].fallbackBlocks);
  for(let x=-15;x<=15;x+=.5)for(let z=-14;z<=14;z+=.5)assert.equal(hitsBlock(x,z,bodyRadius,loaded.blocks),hitsBlock(x,z,bodyRadius,expectedLayout.blocks));
  assert.deepEqual(s.blocks,[]);assert.deepEqual(loaded.targets,s.targets);assert.deepEqual(parseDistrictTargetPayload(r,place),parsed.targets);
 }
 assert.equal(count,w29.nativeIfPassed);assert.equal(Object.keys(source).length,7);assert.equal(proof.active.activeBytes,103993542);
});
test('V27 strict bounded layout rejection and old v1 compatibility',async()=>{
 const {default:s}=await import('../src/game/openWorld/localScene/donghai/residence.ts');
 const current=read(p+s.targetFile),old=read(p+proof.oldTargets.residence.file);
 assert.equal(old.version,1);assert.equal(parseDistrictPayload(old,'residence').layout,undefined);
 assert.throws(()=>resolveDistrictLayout(s,parseDistrictPayload(old,'residence')));
 for(const bad of [null,{},[],{blocks:[]},{blocks:[[0,0,-1,1]]},{blocks:[[0,0,1,1,100]]},{blocks:[[0,0,1,1,0,0]]},{blocks:[[null,0,1,1]]},{blocks:[[65,0,1,1]]},{blocks:[[0,0,1,1]],unknown:true},{blocks:Array.from({length:1025},()=>[0,0,1,1])}]){
  assert.throws(()=>parseDistrictPayload({...current,layout:bad},'residence'));
 }
 const noFallback=parseDistrictPayload({...current,layout:{blocks:current.layout.blocks}},'residence');assert.throws(()=>resolveDistrictLayout(s,noFallback));
 assert.throws(()=>parseDistrictPayload({...current,version:1},'residence'));
 assert.throws(()=>parseDistrictPayload(current,'market'));
 const original=read(p+proof.oldTargets.ferry.file),{default:ferry}=await import('../src/game/openWorld/localScene/donghai/ferry.ts');
 assert.throws(()=>resolveDistrictLayout(ferry,parseDistrictPayload({...original,version:2,layout:{blocks:[[0,0,1,1]]}},'ferry')));
});
