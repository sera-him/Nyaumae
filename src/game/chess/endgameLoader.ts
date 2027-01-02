import { installEndgame, missingEndgames, type EndgamePack } from './endgame';
import type { GameState } from './types';
import elephant from './tables/elephant.bin?url';
import pawn from './tables/pawn.bin?url';
import majors from './tables/majors.bin?url';

const files: Record<EndgamePack, string> = { E: elephant, P: pawn, majors };
const skipped = new Set<EndgamePack>();
// Three stable, independent slots. Exact compressed bytes only (935901 bytes total).
// This cache is not the district, question bank or generic service-worker cache.
const tableSpec = {"E":[331177,"ee95425379f06b96dc27bef08ad7ea93c65da34af642fba59cd44a86bcafc3c2"],"P":[320680,"815fbab7cfc134ad1d110f9cde8c977d65879e99ab550220c13bb4e0ccc6e969"],"majors":[284044,"2533a3a1fe41834d9815f9d4a7ed85c8140f045677568daed0a8247cda940448"]} as const;
async function exactTable(body: ReadableStream<Uint8Array<ArrayBuffer>> | null, pack: EndgamePack) {
  if (!body) return null;
  const [size,expected] = tableSpec[pack];
  const bytes = new Uint8Array(size), reader = body.getReader();
  let offset = 0;
  try {
    for (;;) {
      const {done,value}=await reader.read();
      if(done)break;
      if(offset+value.byteLength>size)throw Error('Endgame table size');
      bytes.set(value,offset);offset+=value.byteLength;
    }
    if(offset!==size)return null;
    const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
    return digest===expected?bytes:null;
  } catch { void reader.cancel().catch(()=>{});return null; } finally { reader.releaseLock(); }
}
async function cachedTable(url:string,pack:EndgamePack) {
  const address=new URL(url,location.href);
  if(address.origin!==location.origin)throw Error('Endgame table origin');
  const key=new URL('/__nyaumae_chess_endgame_cache/'+pack,location.origin).href;
  let cache:Cache|undefined,bytes:Uint8Array<ArrayBuffer>|null=null;
  try { cache=await globalThis.caches?.open('nyaumae-chess-endgames-v1'); const hit=await cache?.match(key);bytes=await exactTable(hit?.body??null,pack); }catch{ /* Storage is optional. */ }
  if(!bytes){
    const response=await fetch(address.href,{signal:AbortSignal.timeout(1800),redirect:'error'});
    if(!response.ok||response.redirected||!response.body)throw Error('Endgame cache unavailable');
    bytes=await exactTable(response.body,pack);
    if(!bytes)throw Error('Invalid endgame table');
    try{await cache?.put(key,new Response(bytes,{headers:{'Content-Type':'application/octet-stream','Content-Length':String(bytes.length)}}));}catch{ /* Quota or browser capability must not stop the exact online data. */ }
  }
  return new Response(bytes).body!;
}


async function read(pack: EndgamePack) {
  if (skipped.has(pack)) return;
  try {
    const url = files[pack];
    let stream: ReadableStream<Uint8Array<ArrayBuffer>>;
    if (url.startsWith('data:')) {
      // 单文件试玩版不发网络请求。
      const encoded = url.slice(url.indexOf(',') + 1);
      stream = new Blob([Uint8Array.from(atob(encoded), c => c.charCodeAt(0))]).stream();
    } else {
      stream = await cachedTable(url,pack);
    }
    const raw = await new Response(stream.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    installEndgame(pack, new Uint8Array(raw));
  } catch {
    // 旧浏览器、离线或缓存受损时，改用同一算法现场推算。每个文件仅尝试一次。
    skipped.add(pack);
  }
}

export async function prepareEndgame(state: GameState) {
  if (typeof DecompressionStream !== 'undefined') await Promise.all(missingEndgames(state).map(read));
}
