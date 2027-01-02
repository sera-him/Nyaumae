const CACHE_PREFIX = 'neural-connection-';
const CACHE_VERSION = 'v17';
const PRECACHE_NAME = `${CACHE_PREFIX}precache-${CACHE_VERSION}`;
const STATIC_CACHE_NAME = `${CACHE_PREFIX}static-${CACHE_VERSION}`;
const MEDIA_CACHE_NAME = `${CACHE_PREFIX}media-${CACHE_VERSION}`;
const QICHAO_CACHE_NAME = CACHE_PREFIX + 'qichao-' + CACHE_VERSION;
// This Vite-emitted answer-bank asset is a small, exact URL, not a model pack.
// A dedicated two-revision cache does not evict this game's JS/CSS or district assets.
const FEMME_BANK_CACHE_NAME = CACHE_PREFIX + 'femme-bank-' + CACHE_VERSION;
const FEMME_BANK_PATTERN = /^\/assets\/femme-library-[A-Za-z0-9_-]{8,32}\.bin$/;
const FEMME_BANK_MAX_BYTES = 64 * 1024;
const FEMME_BANK_MAX_ENTRIES = 2;
const DISTRICT_TARGET_CACHE_NAME = CACHE_PREFIX + 'district-targets-' + CACHE_VERSION;
const DISTRICT_MODEL_CACHE_NAME = CACHE_PREFIX + 'district-models-' + CACHE_VERSION;
// Filled with the full content hash by the production Rollup build.
const DISTRICT_RUNTIME_REVISION='__DISTRICT_RUNTIME_REVISION__';
const DISTRICT_RUNTIME_ENABLED=/^[0-9a-f]{64}$/.test(DISTRICT_RUNTIME_REVISION);
const DISTRICT_RUNTIME_CACHE_NAME=CACHE_PREFIX+'district-runtime-'+DISTRICT_RUNTIME_REVISION.slice(0,20);
const DISTRICT_RUNTIME_INDEX='/district-runtime-'+DISTRICT_RUNTIME_REVISION.slice(0,20)+'.json';
const RUNTIME_LIMIT={files:96,entry:1024*1024,total:8*1024*1024,index:64*1024};

const CURRENT_CACHE_NAMES = [PRECACHE_NAME, STATIC_CACHE_NAME, MEDIA_CACHE_NAME, QICHAO_CACHE_NAME, FEMME_BANK_CACHE_NAME, DISTRICT_TARGET_CACHE_NAME,DISTRICT_MODEL_CACHE_NAME,...(DISTRICT_RUNTIME_ENABLED?[DISTRICT_RUNTIME_CACHE_NAME]:[])];
const OFFLINE_FALLBACK_URL = '/index.html';
const MAX_STATIC_ENTRIES = 80;
const MAX_MEDIA_ENTRIES = 60;
const DISTRICT_TARGET_PATTERN = /^\/local-scene\/donghai\/targets\/[a-z]+-[0-9a-f]{20}\.json$/i;

const DISTRICT_MODEL_PATTERN=/^\/local-scene\/donghai\/(?:[a-z0-9-]+|extras\/[a-z0-9-]+\/[a-z0-9-]+)\.glb$/i;
const REVISION_QUERY=/^\?rev=([0-9a-f]{20})$/;
const MAX_MODEL_ENTRIES=20,MAX_MODEL_BYTES=24*1024*1024,MAX_MODEL_TOTAL_BYTES=128*1024*1024;
const MARKET_PACK_PATH='/local-scene/donghai/market-regions.nmpack.bin',MARKET_PACK_SHA='2de3e7cd232edc8a4dd8e64b01da3c9a9cd2a5b078df417a28811b394e4a4b2d',MARKET_PACK_BYTES=7237212,MARKET_PACK_MIME='application/vnd.nyaumae.region-pack';
const districtModelSizes=new Map();
const STATIC_ASSETS = [
  '/',
  OFFLINE_FALLBACK_URL,
  '/text',
  '/manifest.json',
];

const STATIC_ASSET_PATTERN = /\.(?:css|js)$/i;

/**
 * 图片与音频走 stale-while-revalidate：先给缓存，再在后台换成新的。
 * 模型权重（.npz）故意不在这里：100 MB 级别的东西交给页面自己的
 * IndexedDB 仓库（src/conversation/modelStore.ts），Cache API 的内存与配额
 * 都撑不住，丢了还得整包重下。
 */
const MEDIA_ASSET_PATTERN = /\.(?:png|jpe?g|webp|avif|gif|svg|ico|mp3|ogg|wav|m4a|mp4|webm)$/i;

function isSameOrigin(request) {
  return new URL(request.url).origin === self.location.origin;
}

function isCacheableStaticAsset(request) {
  if (!isSameOrigin(request)) return false;

  const url = new URL(request.url);
  return request.destination === 'script'
    || request.destination === 'style'
    || STATIC_ASSET_PATTERN.test(url.pathname);
}

function isSuccessfulStaticResponse(response) {
  return Boolean(response)
    && response.status === 200
    && response.type === 'basic';
}

async function trimCache(cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const requests = await cache.keys();
  const staleRequests = requests.slice(0, Math.max(0, requests.length - maxEntries));

  await Promise.all(staleRequests.map((request) => cache.delete(request)));
}

async function storeStaticAsset(request, response) {
  if (!isSuccessfulStaticResponse(response)) return;

  const cache = await caches.open(STATIC_CACHE_NAME);
  await cache.put(request, response);
  await trimCache(STATIC_CACHE_NAME, MAX_STATIC_ENTRIES);
}

async function networkFirstNavigation(event) {
  try {
    const response = await fetch(event.request);

    // Cache only successful same-origin HTML. Failed responses must never
    // replace the offline shell with an error page.
    if (response.ok && response.type === 'basic') {
      event.waitUntil(
        caches.open(PRECACHE_NAME).then((cache) => (
          cache.put(OFFLINE_FALLBACK_URL, response.clone())
        ))
      );
    }

    return response;
  } catch {
    // Prefer the exact page the visitor asked for (for example the text
    // edition at /text), then fall back to the cached text-first homepage.
    return (await caches.match(event.request)) || caches.match(OFFLINE_FALLBACK_URL);
  }
}

// Separate, immutable, content-addressed runtime cache. Its activation is
// atomic at service-worker install: a failed new build leaves the old worker
// and old pinned runtime unchanged. GLB and generic static budgets stay intact.
const runtimeDigest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
async function boundedRuntimeResponse(url,limit,expected,mime){
  const r=await fetch(url,{cache:'reload',redirect:'error'});
  if(!r.ok||r.status!==200||r.type!=='basic'||!mime.test(r.headers.get('Content-Type')||'')||!r.body)throw Error('district runtime response '+url);
  const advertised=r.headers.get('Content-Length'),identity=!r.headers.get('Content-Encoding')||r.headers.get('Content-Encoding')==='identity';
  if(advertised!==null&&(!/^\d+$/.test(advertised)||Number(advertised)>limit||(identity&&expected!==null&&Number(advertised)!==expected)))throw Error('district runtime advertised length');
  const reader=r.body.getReader(),pieces=[];let n=0;
  try{for(;;){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>limit||(expected!==null&&n>expected))throw Error('district runtime size');pieces.push(value);}
  if(!n||(expected!==null&&n!==expected))throw Error('district runtime truncated');}
  catch(e){await reader.cancel(e).catch(()=>{});throw e;}finally{reader.releaseLock();}
  const bytes=new Uint8Array(n);let pos=0;for(const p of pieces){bytes.set(p,pos);pos+=p.byteLength;}
  return {bytes,mime:r.headers.get('Content-Type')};
}
async function warmDistrictRuntime(){
  if(!DISTRICT_RUNTIME_ENABLED)return;
  const index=await boundedRuntimeResponse(DISTRICT_RUNTIME_INDEX,RUNTIME_LIMIT.index,null,/^application\/json(?:;|$)/i);
  if(await runtimeDigest(index.bytes)!==DISTRICT_RUNTIME_REVISION)throw Error('district runtime index revision');
  const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(index.bytes));
  if(data.version!==1||!Array.isArray(data.resources)||!data.resources.length||data.resources.length>RUNTIME_LIMIT.files||!Number.isSafeInteger(data.total)||data.total>RUNTIME_LIMIT.total)throw Error('district runtime index limit');
  const seen=new Set();let total=0;
  for(const r of data.resources){
    if(typeof r.path!=='string'||!/^\/assets\/[A-Za-z0-9_.-]+\.(?:js|css)$/.test(r.path)||seen.has(r.path)||!Number.isSafeInteger(r.bytes)||r.bytes<1||r.bytes>RUNTIME_LIMIT.entry||!/^[0-9a-f]{64}$/.test(r.sha256))throw Error('district runtime record');
    seen.add(r.path);total+=r.bytes;if(total>RUNTIME_LIMIT.total)throw Error('district runtime total');
  }
  if(total!==data.total)throw Error('district runtime mismatched total');
  // A new dedicated version is never mixed with a prior build. Write its
  // manifest last; activate only after every pinned byte has passed SHA.
  const cache=await caches.open(DISTRICT_RUNTIME_CACHE_NAME);
  for(const r of data.resources){
    const mime=r.path.endsWith('.css')?/^text\/css(?:;|$)/i:/^(?:text|application)\/(?:java|ecma)script(?:;|$)/i;
    const v=await boundedRuntimeResponse(r.path,r.bytes,r.bytes,mime);
    if(await runtimeDigest(v.bytes)!==r.sha256)throw Error('district runtime chunk SHA');
    await cache.put(r.path,new Response(v.bytes,{headers:{'Content-Type':v.mime,'Content-Length':String(v.bytes.length),'Cache-Control':'public, immutable'}}));
  }
  await cache.put(DISTRICT_RUNTIME_INDEX,new Response(index.bytes,{headers:{'Content-Type':'application/json','Content-Length':String(index.bytes.length)}}));
}

// Keep the old offline capability after moving the library's bank out of the game JS.
// Verify the exact build digest on both network and cached bytes; bound even
// responses that omit Content-Length, reject HTML and other assets, and do
// not make all .bin (especially multi-megabyte model data) statically cacheable.
async function validFemmeBank(response, digest) {
  if (!isSuccessfulStaticResponse(response) || response.redirected) return false;
  const mime = (response.headers.get('Content-Type') || '').split(';')[0].trim().toLowerCase();
  if (mime !== 'application/octet-stream') return false;
  const declared = response.headers.get('Content-Length');
  if (declared !== null && (!/^\d+$/.test(declared) || Number(declared) < 1 || Number(declared) > FEMME_BANK_MAX_BYTES)) return false;
  const copy = response.clone();
  if (!copy.body) return false;
  const reader = copy.body.getReader();
  const buffer = new Uint8Array(FEMME_BANK_MAX_BYTES);
  let bytes = 0;
  try {
    for (;;) {
      const part = await reader.read();
      if (part.done) return bytes > 0 && await runtimeDigest(buffer.subarray(0, bytes)) === digest;
      if (bytes + part.value.byteLength > FEMME_BANK_MAX_BYTES) {
        // A cloned tee may await its other branch; abandoning must not hang a fetch.
        reader.cancel().catch(() => {});
        return false;
      }
      buffer.set(part.value, bytes);
      bytes += part.value.byteLength;
    }
  } catch {
    return false;
  } finally {
    reader.releaseLock();
  }
}

async function cacheFirstFemmeBank(event, digest) {
  let cache, repair = false;
  try {
    cache = await caches.open(FEMME_BANK_CACHE_NAME);
    const cached = await cache.match(event.request);
    if (cached) {
      if (await validFemmeBank(cached, digest)) return cached;
      repair = true;
      await cache.delete(event.request);
    }
  } catch {
    // Online play stays available if the browser denies its storage quota.
    cache = null;
  }
  try {
    const response = repair ? await fetch(event.request, { cache: 'reload' }) : await fetch(event.request);
    if (!await validFemmeBank(response, digest)) return new Response('Library question bank missing or invalid', { status: 404 });
    if (cache) event.waitUntil(cache.put(event.request, response.clone())
      .then(() => trimCache(FEMME_BANK_CACHE_NAME, FEMME_BANK_MAX_ENTRIES)).catch(() => {}));
    return response;
  } catch {
    return Response.error();
  }
}

async function cacheFirstStaticAsset(event) {
  if(DISTRICT_RUNTIME_ENABLED){
    const runtimeCache=await caches.open(DISTRICT_RUNTIME_CACHE_NAME);
    const pinned=await runtimeCache.match(event.request);
    if(pinned)return pinned;
  }
  const cache = await caches.open(STATIC_CACHE_NAME);
  const cached = await cache.match(event.request);
  if (cached) return cached;

  try {
    const response = await fetch(event.request);

    // Only JS/CSS assets reach this function. Images, video, audio, API
    // responses, opaque responses, and failures are deliberately not cached.
    if (isSuccessfulStaticResponse(response)) {
      event.waitUntil(storeStaticAsset(event.request, response.clone()));
    }

    return response;
  } catch {
    // Let the browser surface a failed asset request when no cached copy is
    // available. The document-level offline fallback is handled above.
    return Response.error();
  }
}

/** 图片与音频：先给缓存的旧图，同时后台取新的；网络失败也不影响已经看过的页面。 */
async function staleWhileRevalidateMedia(event) {
  const cache = await caches.open(MEDIA_CACHE_NAME);
  const cached = await cache.match(event.request);

  const network = fetch(event.request).then(async (response) => {
    if (isSuccessfulStaticResponse(response)) {
      await cache.put(event.request, response.clone());
      await trimCache(MEDIA_CACHE_NAME, MAX_MEDIA_ENTRIES);
    }
    return response;
  }).catch(() => cached || Response.error());

  return cached || network;
}

// Native Qichao has a distinct document, stable module URLs and lighting binary.
 // Never let its HTML overwrite the React application's offline shell.
 async function networkFirstQichao(event,url) {
  const pathname=url.pathname;
  if(pathname==='/qichao')return Response.redirect(new URL('/qichao/',url.origin).href,302);
  const document=pathname==='/qichao/'||pathname==='/qichao/index.html';
  const key=document?'/qichao/':event.request;
  const cache=await caches.open(QICHAO_CACHE_NAME);
  try{
    const response=await fetch(event.request);
    if(response.ok&&response.type==='basic'){
      const mime=response.headers.get('Content-Type')||'';
      if(document){
        if(!mime.includes('text/html')||!(await response.clone().text()).includes('id="world"'))return new Response('Qichao world document missing',{status:404});
      }else if(/\.js$/i.test(pathname)&&!/(java|ecma)script/i.test(mime))return new Response('Qichao module missing',{status:404});
      else if(/\.css$/i.test(pathname)&&!mime.includes('text/css'))return new Response('Qichao stylesheet missing',{status:404});
      else if(/\.(json|bin)$/i.test(pathname)&&mime.includes('text/html'))return new Response('Qichao data missing',{status:404});
      event.waitUntil(cache.put(key,response.clone()).then(()=>trimCache(QICHAO_CACHE_NAME,80)));
    }
    return response;
  }catch{
    return (await cache.match(key))||Response.error();
  }
 }

// Fingerprinted data is immutable: cache only actual JSON, never an SPA HTML fallback.
// Exact content-addressed district JSON, including the v2 collision data.
async function verifiedDistrictJSON(response,revision){
  if(!response||!response.ok||response.status!==200||!/(?:application\/json|\+json)/i.test(response.headers.get('Content-Type')||'')||!response.body)return false;
  const r=response.clone().body.getReader(),parts=[];let n=0;
  try{for(;;){const {done,value}=await r.read();if(done)break;n+=value.byteLength;if(n>1024*1024){void r.cancel();return false;}parts.push(value);}
    const bytes=new Uint8Array(n);let at=0;for(const p of parts){bytes.set(p,at);at+=p.byteLength;}
    return n>0&&(await runtimeDigest(bytes)).slice(0,20)===revision;
  }catch{return false;}finally{r.releaseLock();}
}
async function cacheFirstDistrictTarget(event) {
  const url=new URL(event.request.url),revision=/([0-9a-f]{20})\.json$/.exec(url.pathname)?.[1]??REVISION_QUERY.exec(url.search)?.[1];
  if(!revision)return new Response('District data revision missing',{status:409});
  const cache=await caches.open(DISTRICT_TARGET_CACHE_NAME);
  const cached=await cache.match(event.request);
  if(cached&&event.request.cache!=='reload'&&await verifiedDistrictJSON(cached,revision))return cached;
  try {
    const res=await fetch(event.request,{redirect:'error'});
    if(!isSuccessfulStaticResponse(res))return res;
    if(!/(?:application\/json|\+json)/i.test(res.headers.get('Content-Type')||''))return new Response('District data missing',{status:404});
    if(!await verifiedDistrictJSON(res,revision))return new Response('District data revision mismatch',{status:409});
    event.waitUntil(cache.put(event.request,res.clone()).then(()=>trimCache(DISTRICT_TARGET_CACHE_NAME,24)));
    return res;
  }catch{return Response.error();}
}

const RETIRED_CAMPUS_KEYS=new Set(["/local-scene/donghai/campus.glb?rev=6e39991dadd89fd99718","/local-scene/donghai/extras/campus-e/E-0062.glb?rev=b651ee4ed50c7932f770","/local-scene/donghai/extras/campus-e/E-0109.glb?rev=d64a406a78e4b7ade2f9","/local-scene/donghai/extras/campus-e2/E2-0459.glb?rev=f5b17fe9a28f738d7478","/local-scene/donghai/extras/campus-e2/E2-1206.glb?rev=8e66f1b1d8fb0d112d8e","/local-scene/donghai/extras/campus-e2/E2-0911.glb?rev=5a8bf0496e1b0c20d0e5","/local-scene/donghai/extras/campus-e2/E2-0913.glb?rev=8b93b27624c8d9d2441c","/local-scene/donghai/extras/campus-e2/E2-0065.glb?rev=f4fb563fce9fb3b301b5","/local-scene/donghai/extras/campus-e2/E2-1672.glb?rev=0ae83cd4012cf08527ef","/local-scene/donghai/extras/campus-reading/E3-0059-assembled.glb?rev=be37bdf04a03b882d8f1","/local-scene/donghai/campus-combined-v19.glb?rev=81e51bf4864feb6ae9ad"]),CURRENT_CAMPUS_KEY="/local-scene/donghai/campus-combined-v20.glb?rev=e7f75d261822b2f5fb5a";
for(const key of ["/local-scene/donghai/campus-combined-v20.glb?rev=aa308e08fdc83ebadac2","/local-scene/donghai/campus-combined-v20.glb?rev=5eada2b5a6030d024054","/local-scene/donghai/campus-combined-v20.glb?rev=97f8d50af6f763a1693e","/local-scene/donghai/campus-combined-v20.glb?rev=ba9c78003395a143c906"])RETIRED_CAMPUS_KEYS.add(key);
const CURRENT_COMMUNITY_KEY="/local-scene/donghai/community-wave5-v23.glb?rev=6be04bca3f966046ab11",RETIRED_COMMUNITY_KEYS=new Set(["/local-scene/donghai/community-wave5-v23.glb?rev=3ea9f30fb7ee30fab19b","/local-scene/donghai/community-wave5-v23.glb?rev=75d4eb1ff85183d29f45","/local-scene/donghai/community-wave5-v23.glb?rev=7fa58eace6dc436d1480","/local-scene/donghai/community-wave5-v23.glb?rev=e7d68c9460b47868a14f"]);
const UPGRADED_DISTRICT_MODELS=Object.freeze({"/local-scene/donghai/campus-combined-v20.glb":{"sha":"e7f75d261822b2f5fb5a58ddd956e1d54acebd4f506403fce264217c56381533","bytes":16095244},"/local-scene/donghai/community-wave5-v23.glb":{"sha":"6be04bca3f966046ab110598afecd724f200b19f86d757f27f7c6b502c89ab44","bytes":5437204},"/local-scene/donghai/transit.glb":{"sha":"b6b1f8ad29730baebae8e598ab2e7815e7bc0853749c4b4cce16171af30d9261","bytes":15458392,"prior":["31684965bfb1588f2979","67c2e7273655bc6176df","9e8a2ba4a1b91a56cf97","e50db7ed912da3df05b4","f6778e4bbf35ddac98f6","85c25f6f2eeb5b5114c1","a42c1fe270ef0eb66dc5"]}});
const TRANSIT_MODEL_PATH='/local-scene/donghai/transit.glb',CURRENT_TRANSIT_KEY=TRANSIT_MODEL_PATH+'?rev='+UPGRADED_DISTRICT_MODELS[TRANSIT_MODEL_PATH].sha.slice(0,20),RETIRED_TRANSIT_KEYS=new Set(UPGRADED_DISTRICT_MODELS[TRANSIT_MODEL_PATH].prior.map(rev=>TRANSIT_MODEL_PATH+'?rev='+rev));
async function districtReservedBytes(){
 let total=0;for(const name of [DISTRICT_TARGET_CACHE_NAME,...(DISTRICT_RUNTIME_ENABLED?[DISTRICT_RUNTIME_CACHE_NAME]:[])]){
  const c=await caches.open(name);for(const key of await c.keys()){const response=await c.match(key);if(!response)continue;const n=Number(response.headers.get('Content-Length'));total+=n>0?n:(await response.arrayBuffer()).byteLength;}
 }return total;
}
async function trimDistrictModels(cache,reserved){
  if(reserved===undefined)reserved=await districtReservedBytes();
  const key=r=>{const u=new URL(r.url??r,self.location.origin);return u.pathname+u.search;};
  const requests=await cache.keys();
  // Do not proactively remove old models. Existing limits only: exact retired
  // campus responses become the first eviction choices once the exact new model is cached.
  // Verify the actual replacement before it can demote its previously playable version.
  const measured=await Promise.all(requests.map(async r=>{const n=districtModelSizes.get(r.url??r)||Number((await cache.match(r))?.headers.get('Content-Length')||MAX_MODEL_BYTES);return {r,size:Number.isFinite(n)&&n>0?n:MAX_MODEL_BYTES};}));
  let total=measured.reduce((n,row)=>n+row.size,0),count=requests.length;
  if(count<=MAX_MODEL_ENTRIES&&total<=MAX_MODEL_TOTAL_BYTES-reserved)return;
  const ready=async(current,retired)=>{if(!requests.some(r=>retired.has(key(r))))return false;const r=requests.find(r=>key(r)===current);if(!r)return false;const url=new URL(r.url??r,self.location.origin),spec=UPGRADED_DISTRICT_MODELS[url.pathname];return Boolean(await verifiedVersionedModelBytes(await cache.match(r),spec.sha.slice(0,20),spec));};
  const campusReady=await ready(CURRENT_CAMPUS_KEY,RETIRED_CAMPUS_KEYS),communityReady=await ready(CURRENT_COMMUNITY_KEY,RETIRED_COMMUNITY_KEYS),transitReady=await ready(CURRENT_TRANSIT_KEY,RETIRED_TRANSIT_KEYS);
  const invalidTransitReplacement=!transitReady&&requests.some(r=>key(r)===CURRENT_TRANSIT_KEY)&&requests.some(r=>RETIRED_TRANSIT_KEYS.has(key(r)));
  // Retention is version-bounded, not a time TTL. No preemptive deletion; pressure only.
  // Unrecognized retired market keys and verified historical versions are expendable first.
  const oldestMarket=["de58351b56611b656772","3389bc8958e55e6d06e5","0124683fc165da19e8a4"];
  const evictionRank=r=>{const k=key(r);if(invalidTransitReplacement&&k===CURRENT_TRANSIT_KEY)return -1100;
    if(campusReady&&RETIRED_CAMPUS_KEYS.has(k)||communityReady&&RETIRED_COMMUNITY_KEYS.has(k)||transitReady&&RETIRED_TRANSIT_KEYS.has(k))return -1000;
    if(k===MARKET_PACK_PATH+'?rev='+MARKET_PACK_SHA.slice(0,20))return 1000;
    if(k===MARKET_PACK_PATH||k.startsWith(MARKET_PACK_PATH+'?')){const v=k.slice((MARKET_PACK_PATH+'?rev=').length);const at=oldestMarket.indexOf(v);return at<0?-100:-90+at;}
    return 0;};
  measured.sort((a,b)=>evictionRank(a.r)-evictionRank(b.r));
  for(const {r,size} of measured){if(count<=MAX_MODEL_ENTRIES&&total<=MAX_MODEL_TOTAL_BYTES-reserved)break;await cache.delete(r);districtModelSizes.delete(r.url??r);total-=size;count--;}
}
// Only exact, bounded, same-origin GLB bytes enter this independent offline cache.
const PREVIOUS_MARKET_PACKS=Object.freeze({
'0124683fc165da19e8a4':Object.freeze({sha:'0124683fc165da19e8a4d4e5f82e5bdf19358e100eb07d9b7c7bc433e00cba30',bytes:7212214}),
'de58351b56611b656772':Object.freeze({sha:'de58351b56611b656772edb7624393824fe4a37df10b2e7db91a6a9a66d15f22',bytes:7118794}),
'3389bc8958e55e6d06e5':Object.freeze({sha:'3389bc8958e55e6d06e5f05c71a61f07325c53453834e7844f488bbcbaa755fd',bytes:7160852})
});
async function readPreviouslyCachedMarketPack(event,previous){
  const miss=()=>new Response('Unknown or unavailable prior market pack revision',{status:409});
  if(!previous)return miss();
  try{const c=await caches.open(DISTRICT_MODEL_CACHE_NAME),hit=await c.match(event.request);if(!hit||hit.status!==200||hit.headers.get('X-Nyaumae-Verified-Pack')!==previous.sha||hit.headers.get('Content-Type')!==MARKET_PACK_MIME||Number(hit.headers.get('Content-Length'))!==previous.bytes)return miss();const b=await hit.clone().arrayBuffer();if(b.byteLength!==previous.bytes||[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('')!==previous.sha)return miss();return hit;}catch{return miss();}
}
async function cacheFirstMarketPack(event){
 const cache=await caches.open(DISTRICT_MODEL_CACHE_NAME);const hit=await cache.match(event.request);
 if(event.request.cache!=='reload'&&hit&&hit.headers.get('X-Nyaumae-Verified-Pack')===MARKET_PACK_SHA&&Number(hit.headers.get('Content-Length'))===MARKET_PACK_BYTES)return hit;
 try{const res=await fetch(event.request,{redirect:'error'}),mime=res.headers.get('Content-Type')?.split(';')[0].trim(),declared=res.headers.get('Content-Length');
  if(!isSuccessfulStaticResponse(res)||res.status!==200||res.redirected||!res.body||(mime!==MARKET_PACK_MIME&&mime!=='application/octet-stream')||declared!==null&&Number(declared)!==MARKET_PACK_BYTES)return new Response('Market model pack response invalid',{status:409});
  const b=new Uint8Array(MARKET_PACK_BYTES),reader=res.body.getReader();let n=0;
  try{while(true){const p=await reader.read();if(p.done)break;if(n+p.value.length>b.length)throw Error('market pack size');b.set(p.value,n);n+=p.value.length}}
  catch(e){await reader.cancel(e).catch(()=>{});throw e}finally{reader.releaseLock();}
  if(n!==b.length||[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('')!==MARKET_PACK_SHA)return new Response('Market model pack revision mismatch',{status:409});
  const safe=new Response(b,{headers:{'Content-Type':MARKET_PACK_MIME,'Content-Length':String(MARKET_PACK_BYTES),'X-Nyaumae-Verified-Pack':MARKET_PACK_SHA}});
  await cache.put(event.request,safe.clone());districtModelSizes.set(event.request.url,MARKET_PACK_BYTES);
  // The same bounded 128MiB model/target/runtime allowance remains. Measure
  // existing exact target and runtime responses when admitting this new pack.
  let reserved=0;for(const name of [DISTRICT_TARGET_CACHE_NAME,...(DISTRICT_RUNTIME_ENABLED?[DISTRICT_RUNTIME_CACHE_NAME]:[])]){
    const c=await caches.open(name);for(const key of await c.keys()){const response=await c.match(key);if(!response)continue;const declared=Number(response.headers.get('Content-Length'));reserved+=declared>0?declared:(await response.arrayBuffer()).byteLength;}
  }await trimDistrictModels(cache,reserved);
  if(!await cache.match(event.request))return new Response('Market model pack cannot fit offline budget',{status:507});return safe;
 }catch{return Response.error();}
}
// The two replaced GLB paths use exact-revision cache-only reads for old assets.
// A previous page's old URL must never receive the bytes of the new deployment.
async function verifiedVersionedModelBytes(response,revision,expected){
  try{if(!response||response.status!==200||response.redirected||!response.body||! /^(?:model\/gltf-binary|application\/octet-stream)(?:;|$)/i.test(response.headers.get('Content-Type')||''))return null;
    const limit=expected?.bytes??MAX_MODEL_BYTES,declared=response.headers.get('Content-Length'),identity=!response.headers.get('Content-Encoding')||response.headers.get('Content-Encoding')==='identity';
    if(declared!==null&&(!/^\d+$/.test(declared)||Number(declared)>MAX_MODEL_BYTES||(expected&&identity&&Number(declared)!==limit)))return null;
    const reader=response.clone().body.getReader(),pieces=[];let n=0;
    try{for(;;){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>limit)throw Error('model size');pieces.push(value);}if(n<12||(expected&&n!==limit)||(identity&&declared!==null&&Number(declared)!==n))throw Error('model length');}catch(e){void reader.cancel(e).catch(()=>{});void response.body.cancel(e).catch(()=>{});return null;}finally{reader.releaseLock();}
    const bytes=new Uint8Array(n);let at=0;for(const p of pieces){bytes.set(p,at);at+=p.byteLength;}const view=new DataView(bytes.buffer);
    if(view.getUint32(0,true)!==0x46546c67||view.getUint32(8,true)!==n)return null;const digest=await runtimeDigest(bytes);
    return (expected?digest===expected.sha:digest.slice(0,20)===revision)?bytes:null;
  }catch{return null;}
}
async function cacheFirstUpgradedDistrictModel(event,revision,current){
  const cache=await caches.open(DISTRICT_MODEL_CACHE_NAME),isCurrent=revision===current.sha.slice(0,20),hit=await cache.match(event.request);
  if(!isCurrent&&current.prior&&!current.prior.includes(revision))return new Response('Unknown prior district model revision',{status:409});
  if(hit&&await verifiedVersionedModelBytes(hit,revision,isCurrent?current:null))return hit;
  if(!isCurrent)return new Response('Unknown or unavailable prior district model revision',{status:409});
  try{const res=await fetch(event.request,{redirect:'error'}),bytes=isSuccessfulStaticResponse(res)&&await verifiedVersionedModelBytes(res,revision,current);
    if(!bytes)return new Response('District model revision mismatch',{status:409});
    const safe=new Response(bytes,{headers:{'Content-Type':'model/gltf-binary','Content-Length':String(bytes.length),'X-Nyaumae-Verified-Model':current.sha}});
    try{await cache.put(event.request,safe.clone());}catch{return safe;}
    districtModelSizes.set(event.request.url,bytes.length);
    try{await trimDistrictModels(cache);}catch{await cache.delete(event.request).catch(()=>{});districtModelSizes.delete(event.request.url);return safe;}
    return await cache.match(event.request)?safe:new Response('District model cannot fit offline budget',{status:507});
  }catch{return new Response('District model unavailable or revision mismatch',{status:409});}
}
async function cacheFirstDistrictModel(event,revision){
  const cache=await caches.open(DISTRICT_MODEL_CACHE_NAME);
  const cached=await cache.match(event.request);if(cached)return cached;
  try{
    const res=await fetch(event.request);if(!isSuccessfulStaticResponse(res))return res;
    const mime=res.headers.get('Content-Type')||'',size=Number(res.headers.get('Content-Length')||0);
    if(!/^(?:model\/gltf-binary|application\/octet-stream)(?:;|$)/i.test(mime)||size>MAX_MODEL_BYTES)return new Response('District model missing',{status:404});
    const b=await res.clone().arrayBuffer(),v=new DataView(b);
    if(b.byteLength<12||b.byteLength>MAX_MODEL_BYTES||v.getUint32(0,true)!==0x46546c67||v.getUint32(8,true)!==b.byteLength)return new Response('Invalid district model',{status:404});
    const h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,20);
    if(h!==revision)return new Response('District model revision mismatch',{status:409});
    districtModelSizes.set(event.request.url,b.byteLength);event.waitUntil(cache.put(event.request,res.clone()).then(()=>trimDistrictModels(cache)).catch(()=>{}));
    return res;
  }catch{return Response.error();}
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    Promise.all([caches.open(PRECACHE_NAME)
      .then((cache) => cache.addAll(STATIC_ASSETS)),warmDistrictRuntime()])
  );
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => Promise.all(
        cacheNames
          .filter((name) => name.startsWith(CACHE_PREFIX) && !CURRENT_CACHE_NAMES.includes(name))
          .map((name) => caches.delete(name))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !isSameOrigin(request)) return;
  const url=new URL(request.url);
  if(url.pathname==='/qichao'||url.pathname.startsWith('/qichao/')){
    event.respondWith(networkFirstQichao(event,url));
    return;
  }

  const revision=url.search.match(REVISION_QUERY)?.[1];
  if(url.pathname===MARKET_PACK_PATH){event.respondWith(revision===MARKET_PACK_SHA.slice(0,20)?cacheFirstMarketPack(event):revision&&Object.hasOwn(PREVIOUS_MARKET_PACKS,revision)?readPreviouslyCachedMarketPack(event,PREVIOUS_MARKET_PACKS[revision]):new Response('Unknown market pack revision',{status:409}));return;}
  if(DISTRICT_MODEL_PATTERN.test(url.pathname)&&revision){const upgraded=UPGRADED_DISTRICT_MODELS[url.pathname];event.respondWith(upgraded?cacheFirstUpgradedDistrictModel(event,revision,upgraded):cacheFirstDistrictModel(event,revision));return;}
  if (DISTRICT_TARGET_PATTERN.test(url.pathname)||(url.pathname==='/local-scene/donghai/names.json'&&revision)) {event.respondWith(cacheFirstDistrictTarget(event));return;}

  const bankDigest = /^\?sha256=([0-9a-f]{64})$/.exec(url.search)?.[1];
  if (request.mode !== 'navigate' && bankDigest && FEMME_BANK_PATTERN.test(url.pathname)) {
    event.respondWith(cacheFirstFemmeBank(event, bankDigest));
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstNavigation(event));
    return;
  }

  if (MEDIA_ASSET_PATTERN.test(new URL(request.url).pathname)) {
    event.respondWith(staleWhileRevalidateMedia(event));
    return;
  }

  if (isCacheableStaticAsset(request)) {
    event.respondWith(cacheFirstStaticAsset(event));
  }
});
