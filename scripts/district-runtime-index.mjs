import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
export const LIMIT={files:96,entry:1024*1024,total:8*1024*1024};
const sha=b=>createHash('sha256').update(b).digest('hex');
/** Only actual emitted entry/real-world runtime chunks and their actual static imports/CSS.
 * No artificial JS exemption, no external service, no broad site-asset wildcard. */
export function collectDistrictRuntime(bundle){
 const roots=Object.values(bundle).filter(x=>x.type==='chunk'&&(Object.keys(x.modules??{}).some(id=>{const p=id.replace(/\\/g,'/');return /\/src\/(?:game\/openWorld\/localScene\/donghai\/|pages\/openWorld\/|pages\/OpenWorld\.tsx$)/i.test(p)})));
 if(!roots.some(x=>Object.keys(x.modules??{}).some(id=>id.replace(/\\/g,'/').includes('/src/game/openWorld/localScene/donghai/'))))throw Error('Missing real district chunks');
 const seen=new Set(),base=new Set();
 const walk=(name,set)=>{if(set.has(name))return;const x=bundle[name];if(!x)throw Error('Missing district runtime import '+name);if(!/^assets\/[A-Za-z0-9_.-]+\.(?:js|css)$/.test(name))throw Error('Unexpected district runtime '+name);set.add(name);if(x.type==='chunk'){for(const i of x.imports??[])walk(i,set);for(const css of x.viteMetadata?.importedCss??[])walk(css,set);}};
 for(const x of roots)walk(x.fileName,seen);
 // The first online navigation can load the application shell before the newly
 // activated worker controls the page. Pin its actual exact emitted static
 // entry closure too, so the first subsequent offline navigation can start.
 // Never include unrelated lazy or independent secondary application entries.
 const ingress=Object.values(bundle).filter(x=>x.type==='chunk'&&x.isEntry&&[x.facadeModuleId??'',...Object.keys(x.modules??{})].some(id=>/(?:^|[\\/])(?:index\.html|src[\\/]main\.[jt]sx?)$/i.test(id)));
 if(ingress.length!==1)throw Error('Expected one exact application shell entry');
 for(const x of ingress)walk(x.fileName,base);
 const initial=seen.size;for(const name of base)seen.add(name);console.log('district runtime exact closure: '+initial+' district, '+base.size+' main shell, '+seen.size+' total bounded resources');
 const resources=[...seen].sort().map(file=>{const x=bundle[file],bytes=Buffer.from(x.type==='chunk'?x.code:x.source);if(!bytes.length||bytes.length>LIMIT.entry)throw Error('District runtime file budget '+file);return {path:'/'+file,bytes:bytes.length,sha256:sha(bytes)};});
 const total=resources.reduce((n,r)=>n+r.bytes,0);if(!resources.length||resources.length>LIMIT.files||total>LIMIT.total)throw Error('District runtime cache budget '+resources.length+'/'+total);
 return {version:1,total,resources};
}
export function districtRuntimeCachePlugin(){
 // Vite's CSS and import-analysis plugins can rewrite/remove pure-CSS chunks
 // after ordinary generateBundle hooks. Select the final bundle graph and
 // seal the actual emitted bytes in the post-ordered writeBundle hook.
 return {name:'exact-district-runtime-cache',apply:'build',enforce:'post',writeBundle:{order:'post',async handler(opts,bundle){
  const selected=collectDistrictRuntime(bundle),dir=path.resolve(opts.dir??'dist'),resources=[];
  for(const r of selected.resources){const bytes=await readFile(path.resolve(dir,r.path.slice(1)));if(!bytes.length||bytes.length>LIMIT.entry)throw Error('Emitted district runtime file budget '+r.path);resources.push({path:r.path,bytes:bytes.length,sha256:sha(bytes)});}
  const total=resources.reduce((n,r)=>n+r.bytes,0);
  if(resources.length>LIMIT.files||total>LIMIT.total)throw Error('Emitted district runtime budget');
  const data={version:1,total,resources},json=JSON.stringify(data)+String.fromCharCode(10),hash=sha(json);
  await writeFile(path.resolve(dir,'district-runtime-'+hash.slice(0,20)+'.json'),json,'utf8');
  const output=path.resolve(dir,'sw.js'),source=await readFile(output,'utf8');if(!source.includes('__DISTRICT_RUNTIME_REVISION__'))throw Error('Missing SW revision placeholder');
  await writeFile(output,source.replace('__DISTRICT_RUNTIME_REVISION__',hash),'utf8');console.log('exact emitted district offline runtime',resources.length,'files',total,'bytes',hash);
 }}};
}