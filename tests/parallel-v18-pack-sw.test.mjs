
import {historicalFS as fs} from './donghai-wave10-history.mjs';import vm from 'node:vm';import{test}from 'node:test';import assert from 'node:assert/strict';import{createHash,webcrypto}from 'node:crypto';
const pack=fs.readFileSync('public/local-scene/donghai/market-regions.nmpack.bin'),origin='https://local.test',path='/local-scene/donghai/market-regions.nmpack.bin',sha='de58351b56611b656772edb7624393824fe4a37df10b2e7db91a6a9a66d15f22',url=origin+path+'?rev='+sha.slice(0,20),mime='application/vnd.nyaumae.region-pack',hash=b=>createHash('sha256').update(new Uint8Array(b)).digest('hex');
function make(){const dict=new Map(),handlers={},calls=[];let fetcher,failPut=false;
 const caches={async open(name){if(!dict.has(name))dict.set(name,new Map());const m=dict.get(name);const key=r=>typeof r==='string'?r:r.url;return {async keys(){return [...m.keys()].map(url=>new Request(url))},async match(r){return m.get(key(r))?.clone()},async put(r,b){if(failPut)throw Error('fixture write failure');m.set(key(r),b.clone())},async delete(r){return m.delete(key(r))}}},async keys(){return[...dict.keys()]},async delete(n){return dict.delete(n)}};
 const ctx={self:{location:{origin},addEventListener(k,f){handlers[k]=f},clients:{},skipWaiting(){}},caches,URL,Request,Response,Headers,Uint8Array,ArrayBuffer,DataView,crypto:webcrypto,console,fetch:async r=>{calls.push(r.url);if(!fetcher)throw Error('offline');return fetcher(r)}};
 vm.runInNewContext(fs.readFileSync('public/sw.js','utf8'),ctx);
 const set=(bytes=pack,type=mime,declared=bytes.length)=>{fetcher=()=>{const response=new Response(bytes,{headers:{'content-type':type,'content-length':String(declared)}});Object.defineProperty(response,'type',{value:'basic'});return response}};
 const event=(r=url,options={})=>{let result;const req=new Request(r,options),waits=[];handlers.fetch({request:req,respondWith(x){result=x},waitUntil(x){waits.push(x)}});return Promise.resolve(result).then(async res=>{await Promise.all(waits);return res})};
 return {set,offline(){fetcher=undefined},event,caches,calls,fail(){failPut=true},ctx}
}
test('production SW accepts exact dedicated pack, rejects wrong version, caches exact bytes and cold offline response',async()=>{
 const h=make();h.set();const a=await h.event();assert.equal(a.status,200);assert.equal(a.headers.get('content-type'),mime);assert.equal(a.headers.get('x-nyaumae-verified-pack'),sha);assert.equal(hash(await a.arrayBuffer()),sha);
 h.offline();const off=await h.event();assert.equal(hash(await off.arrayBuffer()),sha);assert.equal(h.calls.length,1);
 assert.equal((await h.event(origin+path+'?rev=00000000000000000000')).status,409);assert.equal(h.calls.length,1)
});
test('production SW wrong full SHA, type, length or failed cache commit cannot admit pack; good old cache retained on bad retry',async()=>{
 for(const [data,type,declared]of [[Buffer.from(pack).fill(0,0,1),mime,pack.length],[pack,'text/html',pack.length],[pack,mime,pack.length+1],[pack.subarray(0,-1),mime,pack.length]]){const h=make();h.set(data,type,declared);const r=await h.event();assert.equal(r.status,409);const cache=await h.caches.open('neural-connection-district-models-v17');assert.equal((await cache.keys()).length,0)}
 const h=make();h.set();h.fail();assert.equal((await h.event()).type,'error');assert.equal((await (await h.caches.open('neural-connection-district-models-v17')).keys()).length,0);
 const keep=make();keep.set();await keep.event();keep.set(Buffer.from(pack).fill(0,0,1));assert.equal((await keep.event(url,{cache:'reload'})).status,409);keep.offline();assert.equal(hash(await (await keep.event()).arrayBuffer()),sha)
});
test('production model cache physical max 20 remains; existing response is trimmed by normal LRU, correct pack persists',async()=>{
 const h=make(),cache=await h.caches.open('neural-connection-district-models-v17');for(let i=0;i<20;i++)await cache.put(origin+'/old-'+i,new Response('x',{headers:{'content-length':'1'}}));
 h.set();assert.equal((await h.event()).status,200);assert.equal((await cache.keys()).length,20);assert.equal(hash(await (await cache.match(url)).arrayBuffer()),sha);assert.equal(await cache.match(origin+'/old-0'),undefined)
});

