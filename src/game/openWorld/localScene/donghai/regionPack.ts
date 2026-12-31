
/** Exact, bounded gzip-member stream. This module has no renderer or shared cache state. */
export type RegionMember={id:string;offset:number;encodedBytes:number;encodedSHA256:string;rawBytes:number;rawSHA256:string};
export const REGION_PACK_MIME='application/vnd.nyaumae.region-pack';
const MiB=1048576,sha=async(b:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
const verifyRaw=async(raw:Uint8Array<ArrayBuffer>,p:RegionMember,signal:AbortSignal)=>{const h=new DataView(raw.buffer);if(h.getUint32(0,true)!==0x46546c67||h.getUint32(4,true)!==2||h.getUint32(8,true)!==raw.length||await sha(raw)!==p.rawSHA256)throw Error('regional GLB integrity');signal.throwIfAborted();return raw.buffer};
/** Read the full byte-identical old asset only if its known packed replacement failed. */
export async function readRegionDirect(res:Response,p:RegionMember,signal:AbortSignal):Promise<ArrayBuffer>{
 const mime=res.headers.get('content-type')?.split(';')[0].trim(),declared=res.headers.get('content-length');
 if(res.status!==200||res.redirected||res.type==='opaque'||!res.body||mime!=='model/gltf-binary'&&mime!=='application/octet-stream'||!Number.isSafeInteger(p.rawBytes)||p.rawBytes<20||p.rawBytes>16*MiB||!/^([0-9a-f]{64})$/.test(p.rawSHA256)||declared!==null&&Number(declared)!==p.rawBytes)throw Error('invalid regional full fallback');
 const raw=new Uint8Array(p.rawBytes),reader=res.body.getReader();let n=0;
 try{for(;;){signal.throwIfAborted();const r=await reader.read();if(r.done)break;if(n+r.value.length>raw.length)throw Error('oversize regional fallback');raw.set(r.value,n);n+=r.value.length}if(n!==raw.length)throw Error('short regional fallback')}
 catch(e){await reader.cancel(e).catch(()=>{});throw e}finally{reader.releaseLock()}
 return verifyRaw(raw,p,signal)
}
export async function readRegionMember(res:Response,p:RegionMember,total:number,signal:AbortSignal):Promise<ArrayBuffer>{
 const mime=res.headers.get('content-type')?.split(';')[0].trim();
 if(res.status!==200||res.redirected||res.type==='opaque'||!res.body||mime!==REGION_PACK_MIME&&mime!=='application/octet-stream'||!Number.isSafeInteger(total)||total<=0||total>24*MiB||![p.offset,p.encodedBytes,p.rawBytes].every(Number.isSafeInteger)||p.offset<0||p.encodedBytes<18||p.offset+p.encodedBytes>total||p.rawBytes<20||p.rawBytes>16*MiB||typeof DecompressionStream!=='function'||!/^[0-9a-f]{64}$/.test(p.rawSHA256)||!/^[0-9a-f]{64}$/.test(p.encodedSHA256))throw Error('invalid regional model container');
 const declared=res.headers.get('content-length');if(declared!==null&&Number(declared)!==total)throw Error('wrong regional container length');
 // No full encoded pack or old GLB retained here. Read only the requested exact member.
 let member:Uint8Array<ArrayBuffer>|null=new Uint8Array(p.encodedBytes),read=0;const reader=res.body.getReader();
 try{for(;;){signal.throwIfAborted();const v=await reader.read();if(v.done)break;const end=read+v.value.length;if(end>total)throw Error('oversize regional container');const a=Math.max(read,p.offset),b=Math.min(end,p.offset+p.encodedBytes);if(b>a)member.set(v.value.subarray(a-read,b-read),a-p.offset);read=end}if(read!==total||await sha(member)!==p.encodedSHA256)throw Error('regional member integrity')}
 catch(e){await reader.cancel(e).catch(()=>{});throw e}finally{reader.releaseLock()}
 signal.throwIfAborted();
 const input=new ReadableStream<Uint8Array<ArrayBuffer>>({start(c){c.enqueue(member!);c.close()}});member=null;
 const raw=new Uint8Array(p.rawBytes);let n=0;const decoder=input.pipeThrough(new DecompressionStream('gzip')).getReader();
 try{for(;;){signal.throwIfAborted();const v=await decoder.read();if(v.done)break;if(n+v.value.length>raw.length)throw Error('oversize regional member');raw.set(v.value,n);n+=v.value.length}if(n!==raw.length)throw Error('short regional member')}
 catch(e){await decoder.cancel(e).catch(()=>{});throw e}finally{decoder.releaseLock()}
 return verifyRaw(raw,p,signal);
}

