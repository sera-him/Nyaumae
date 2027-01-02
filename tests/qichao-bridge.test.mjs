import {w29,priorAsset,priorRevision} from './donghai-wave9-history.mjs';
import {historicalHydrateDistrict as hydrateDistrict} from './donghai-wave10-history.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {historicalReadFileSync as readFileSync} from './donghai-wave10-history.mjs';
import {QICHAO_TRANSFER,QICHAO_TRANSFER_ID,isPendingQichaoReturn} from '../src/game/openWorld/qichaoTravel.ts';
import {bodyRadius,hitsBlock} from '../src/game/openWorld/localScene/donghai/travel.ts';
import runtimeRaw from '../src/game/openWorld/localScene/donghai/port.ts';const runtime=hydrateDistrict(runtimeRaw,"port");
import {shippedTargets} from './donghai-target-fixture.mjs';
const port={...runtime,targets:shippedTargets(runtime,'port')};
import {BRIDGE_KEY,beginQichao,canReturnToDonghai,returnToDonghai,peekDonghaiReturn,consumeDonghaiReturn,QICHAO_ARRIVAL,DONGHAI_RETURN,DONGHAI_RETURN_CANDIDATES} from '../public/qichao/bridge.js';
const storage=()=>{const values=new Map();return{getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)}};
test('main and native world use a byte-identical canonical bridge implementation',()=>{assert.deepEqual(readFileSync('src/game/openWorld/qichaoBridgeRuntime.js'),readFileSync('public/qichao/bridge.js'));});
const origin={x:-.85,z:11.02,yaw:.5,pitch:-.1,hour:17,weather:'mist',auto:false,atlasPhase:'title',atlasCandidateScenes:false};
test('physical transfer sign has a free stand and preserves all 86 original port targets',()=>{
 const old=JSON.parse(readFileSync('public/local-scene/donghai/targets/port-82ccfb0ba880035d8455.json','utf8')).targets;
 assert.equal(old.length,86);assert.equal(port.targets.length,w29.regions.port.newCount);assert.deepEqual(port.targets.slice(0,142),JSON.parse(readFileSync("public/local-scene/donghai/targets/port-8df6a767cd0bea6876ad.json","utf8")).targets);assert.deepEqual(port.targets.slice(0,130),JSON.parse(readFileSync("public/local-scene/donghai/targets/port-7eeca2f9a2eaa8cbec8a.json","utf8")).targets);const first=JSON.parse(readFileSync('public/local-scene/donghai/targets/port-c204d9b51d21ae495956.json','utf8')).targets;assert.equal(first.length,106);assert.deepEqual(port.targets.slice(0,106),first);assert.deepEqual(port.targets.slice(0,86),old);assert(!port.targets.some(t=>t.id===QICHAO_TRANSFER_ID));
 assert(!hitsBlock(...QICHAO_TRANSFER.stand,bodyRadius,port.blocks));
 assert(hitsBlock(QICHAO_TRANSFER.at[0],QICHAO_TRANSFER.at[2],bodyRadius,port.blocks));
});
test('native candidate route uses fixed same-origin paths, exact origin and one-use return',()=>{
 const s=storage(),routes=[],nav={replace:uri=>routes.push(uri)},now=1000000;
 assert(beginQichao(origin,s,nav,now));assert.deepEqual(routes,[QICHAO_ARRIVAL]);assert(canReturnToDonghai(s,now));assert.equal(peekDonghaiReturn(s,now),null);
 assert(returnToDonghai(s,nav,now));assert.deepEqual(routes,[QICHAO_ARRIVAL,DONGHAI_RETURN]);
 assert.deepEqual(consumeDonghaiReturn(s,now),origin);assert.equal(consumeDonghaiReturn(s,now),null);assert(!returnToDonghai(s,nav,now));
 const player={...origin,atlasPhase:'playing',atlasCandidateScenes:true};assert(beginQichao(player,s,nav,now));assert(returnToDonghai(s,nav,now));assert.equal(routes.at(-1),DONGHAI_RETURN_CANDIDATES);assert.deepEqual(consumeDonghaiReturn(s,now),player);
});
test('a GPU release barrier precedes the same fixed navigation and preserves the token',async()=>{
 const s=storage(),routes=[],nav={replace:uri=>routes.push(uri)},now=1000000;let done;
 assert(beginQichao(origin,s,nav,now,()=>new Promise(r=>{done=r})));
 assert.deepEqual(routes,[]);assert(canReturnToDonghai(s,now));
 done();await Promise.resolve();assert.deepEqual(routes,[QICHAO_ARRIVAL]);
 assert(returnToDonghai(s,nav,now,()=>new Promise(r=>{done=r})));
 assert.deepEqual(routes,[QICHAO_ARRIVAL]);assert.deepEqual(peekDonghaiReturn(s,now),origin);
 done();await Promise.resolve();assert.deepEqual(routes,[QICHAO_ARRIVAL,DONGHAI_RETURN]);assert.deepEqual(consumeDonghaiReturn(s,now),origin);
});
test('no navigation on corrupt, expired, out-of-bounds or inaccessible storage',()=>{
 const s=storage(),routes=[],nav={replace:uri=>routes.push(uri)},now=1000000;
 assert(!beginQichao({...origin,x:99},s,nav,now));assert(!beginQichao({...origin,weather:'bad'},s,nav,now));
 s.setItem(BRIDGE_KEY,'{"v":1,"stage":"outbound","origin":{"href":"https://example.invalid"}}');
 assert(!returnToDonghai(s,nav,now));assert.deepEqual(routes,[]);
 assert(beginQichao(origin,s,nav,now));assert(!returnToDonghai(s,nav,now+13*60*60*1000));
 assert(!beginQichao(origin,{setItem(){throw Error('blocked')}},nav,now));
});


test('compact return mode requires both the route flag and a valid unconsumed token',()=>{
 const s=storage(),nav={replace(){}},now=1000000;
 assert.equal(isPendingQichaoReturn('?returnFrom=qichao',s,now),false);
 assert(beginQichao(origin,s,nav,now));assert.equal(isPendingQichaoReturn('?returnFrom=qichao',s,now),false);
 assert(returnToDonghai(s,nav,now));assert.equal(isPendingQichaoReturn('',s,now),false);
 assert.equal(isPendingQichaoReturn('?returnFrom=qichao',s,now),true);
 assert.equal(isPendingQichaoReturn('?returnFrom=qichao',s,now+13*60*60*1000),false);
 assert(consumeDonghaiReturn(s,now));assert.equal(isPendingQichaoReturn('?returnFrom=qichao',s,now),false);
});
