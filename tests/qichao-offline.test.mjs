import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createHash,webcrypto} from 'node:crypto';
const origin='https://example.invalid';
function harness(){
 const handlers={},stores=new Map(),key=req=>new URL(req.url??req,origin).href;
 const caches={async open(name){if(!stores.has(name))stores.set(name,new Map());const m=stores.get(name);return{
  match:async req=>m.get(key(req)),put:async(req,val)=>m.set(key(req),val),keys:async()=>[...m.keys()],delete:async req=>m.delete(key(req))
 }},async match(req){for(const m of stores.values())if(m.has(key(req)))return m.get(key(req))}};
 let next=null;
 const self={location:{origin},addEventListener(type,fn){handlers[type]=fn}};
 runInNewContext(readFileSync('public/sw.js','utf8'),{self,caches,URL,Response,crypto:webcrypto,fetch:async()=>{if(!next)throw Error('offline');return next}});
 return async(path,data=null,mime='text/html',status=200)=>{
  next=data===null?null:{data,status,type:'basic',ok:status===200,headers:new Headers({'Content-Type':mime}),get body(){return new Response(this.data).body},clone(){return {...this,body:new Response(this.data).body}},async text(){return this.data},async arrayBuffer(){const b=Buffer.from(this.data);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}};
  const waits=[];let result;handlers.fetch({request:{url:origin+path,method:'GET',mode:mime==='text/html'?'navigate':'cors'},respondWith:r=>{result=r},waitUntil:r=>{waits.push(r)}});
  const response=await result;await Promise.all(waits);return response;
 };
}
test('main shell and Qichao native document have isolated offline caches, plus slash redirect',async()=>{
 const load=harness();await load('/','main');assert.equal((await load('/qichao/')).type,'error');
 const world='<canvas id="world"></canvas>';
 await load('/qichao/',world);assert.equal((await load('/qichao/')).data,world);
 assert.equal((await load('/qichao/index.html')).data,world);assert.equal((await load('/')).data,'main');
 assert.equal((await load('/qichao')).headers.get('location'),origin+'/qichao/');
});
test('stable Qichao modules update online, preserve offline bytes, fail on HTML masquerade',async()=>{
 const load=harness(),path='/qichao/bridge.js';
 await load(path,'old','text/javascript');await load(path,'new','text/javascript');
 assert.equal((await load(path)).data,'new');
 assert.equal((await load(path,'wrong','text/html')).status,404);
 assert.equal((await load(path,'missing','text/plain',404)).status,404);
 assert.equal((await load(path)).data,'new');
 await load('/qichao/lit.bin','light','application/octet-stream');assert.equal((await load('/qichao/lit.bin')).data,'light');
});


test('fingerprinted district JSON caches only valid JSON by exact revision without overwriting native or main documents',async()=>{
 const load=harness(),a='/local-scene/donghai/targets/transit-'+createHash('sha256').update('{"version":1,"targets":[]}').digest('hex').slice(0,20)+'.json',b='/local-scene/donghai/targets/transit-1234567890abcdef1235.json';
 await load('/','main');await load(a,'{"version":1,"targets":[]}','application/json');
 assert.equal((await load(a)).data,'{"version":1,"targets":[]}');
 assert.equal((await load(a,'different','application/json')).data,'{"version":1,"targets":[]}');
 assert.equal((await load(b,'HTML fallback','text/html')).status,404);assert.equal((await load(b,'{"version":2,"targets":[]}','application/json')).status,409);assert.equal((await load(b)).type,'error');
 assert.equal((await load('/')).data,'main');
});


test('each immutable GLB revision has exact binary integrity, independent bounded offline cache, names and rejection of fallback',async()=>{
 const load=harness(),file='/local-scene/donghai/port.glb',b=Buffer.alloc(12);b.write('glTF');b.writeUInt32LE(2,4);b.writeUInt32LE(b.length,8);
 const rev=createHash('sha256').update(b).digest('hex').slice(0,20),u=file+'?rev='+rev,wrong=file+'?rev='+('0'.repeat(20));
 assert.equal((await load(wrong,b,'model/gltf-binary')).status,409);assert.equal((await load(wrong)).type,'error');
 assert.equal((await load(wrong,'fallback','text/html')).status,404);
 assert.equal((await load(wrong,Buffer.from('not gltf'),'application/octet-stream')).status,404);
 await load(u,b,'model/gltf-binary');assert.deepEqual((await load(u)).data,b);
 const names='/local-scene/donghai/names.json?rev='+createHash('sha256').update('{"x":"name"}').digest('hex').slice(0,20);await load(names,'{"x":"name"}','application/json');assert.equal((await load(names)).data,'{"x":"name"}');
 assert.equal((await load(file+'?rev='+('1'.repeat(20)))).type,'error');
 for(let j=0;j<21;j++)await load('/local-scene/donghai/extras/x/model-'+j+'.glb?rev='+rev,b,'application/octet-stream');
 assert.equal((await load(u)).type,'error');assert.deepEqual((await load('/local-scene/donghai/extras/x/model-20.glb?rev='+rev)).data,b);
 assert.equal((await load(names)).data,'{"x":"name"}');
});
