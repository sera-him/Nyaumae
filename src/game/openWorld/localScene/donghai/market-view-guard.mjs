import {loadViewIndex} from './view-index.mjs';
const rootPath='/local-scene/donghai/view-index/';
export const marketViewData=Object.freeze({
 manifest:{file:'market-6101cff9c73e4a19be70.json',sha256:'6101cff9c73e4a19be705e667a79176bccec83255b14328bd97a525edbd1bd99',bytes:101970,mime:/(?:application\/json|\+json)/i},
 cells:{file:'market-cells-00e1355a255591cb3890.bin',sha256:'00e1355a255591cb389000c7217a06b08de286fe9ac803e6e6e115011fa1567e',bytes:253056,mime:/^(?:application\/octet-stream|application\/binary)(?:;|$)/i}
});
const digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
async function exact(spec,signal,request){
 const r=await request(rootPath+spec.file,{signal,redirect:'error'});if(!r.ok||!spec.mime.test(r.headers.get('Content-Type')??''))throw Error('Invalid market index response');
 const advertised=r.headers.get('Content-Length');if(advertised&&Number(advertised)!==spec.bytes)throw Error('Index length mismatch');
 const reader=r.body?.getReader();if(!reader)throw Error('Index data body missing');let count=0;const out=new Uint8Array(spec.bytes);
 try{for(;;){signal.throwIfAborted();const {done,value}=await reader.read();if(done)break;if(count+value.byteLength>out.byteLength)throw Error('Index exceeds bound');out.set(value,count);count+=value.byteLength;}if(count!==out.length||await digest(out)!==spec.sha256)throw Error('Index fingerprint mismatch');return out.buffer;}
 catch(error){await reader.cancel().catch(()=>{});throw error;}finally{reader.releaseLock();}
}
export async function openMarketViewOptimization(root,signal,request=fetch,ms=900){
 const abort=new AbortController(),onAbort=()=>abort.abort(),timer=setTimeout(onAbort,ms);signal.addEventListener('abort',onAbort,{once:true});let opt;
 try{
  if(signal.aborted)return undefined;
  const [manifest,cells]=await Promise.all([exact(marketViewData.manifest,abort.signal,request),exact(marketViewData.cells,abort.signal,request)]);
  abort.signal.throwIfAborted();
  opt=await loadViewIndex(root,JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(manifest)),cells);
  if(abort.signal.aborted||signal.aborted){opt.dispose();return undefined;}
 }catch{return undefined;}finally{clearTimeout(timer);signal.removeEventListener('abort',onAbort);}
 let disabled=false,last={omittedConservatively:0,indexUploadBytes:0,fullFallback:true};
 return {
  beforeRender(camera,low,shadows,singleMainPass){if(disabled)return;try{last=opt.update(camera,{singlePassNoShadows:low&&!shadows&&singleMainPass});}catch{try{opt.dispose();}finally{disabled=true;}}},
  restore(){if(!disabled)opt.restoreAll();},
  info(){return {enabled:!disabled,optimized:!last.fullFallback,...last,extraCpuBytes:opt.stats.extraCpuBytes};},
  dispose(){if(!disabled){disabled=true;opt.dispose();}}
 };
}
