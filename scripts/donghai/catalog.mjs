/** Rebuild the small visitor-facing name table. Never publish audit files or load pending chunks. */
import { mkdirSync,readFileSync,writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';
import assert from 'node:assert/strict';
import { writeTargetPayloads } from './targets.mjs';
import { DISTRICT_MODELS,DISTRICT_PACKS,writeResourceRevisions } from './resourceRevisions.mjs';

const read=file=>JSON.parse(readFileSync(file,'utf8'));
const base='public/local-scene/';
const source=read(base+'manifest.json');
const entries=new Map();
for(const meta of source.chunks) {
  if(!meta.instantiable)continue;
  for(const row of read(base+meta.file).entries)entries.set(row.id,row);
}
assert.equal(entries.size,4460);
// A: verified motif. B: a unique candidate area. Both remain explicitly opt-in.
const reviewed=read('scripts/scene-provenance-reviews.json').records;
for(const row of reviewed)if(row.category==='A'||row.category==='B')entries.set(row.id,row);
const dir='src/game/openWorld/localScene/donghai';
const names={}, overview={}, used=new Set(),modelFiles=new Set();
writeResourceRevisions(); // validate exact active pack and seed typed member metadata before area bundles
const external=await writeTargetPayloads();
mkdirSync(resolve('tmp/donghai'),{recursive:true});
for(const area of ['residence','market','shops','shopsb','shopsc','transit','port','ferry','campus','community','street','parking','bridge']){
  const file=area+'.ts';
  const bundle=await build({entryPoints:[resolve(dir,file)],bundle:true,platform:'node',format:'esm',packages:'external',write:false});
  const output=resolve('tmp/donghai/catalog-module.mjs');
  writeFileSync(output,bundle.outputFiles[0].contents);
  const {default:street}=await import((await import('node:url')).pathToFileURL(output).href+'?module='+file);
  if(!street?.targets)continue;
  modelFiles.add(street.file);for(const extra of street.extras??[])modelFiles.add(extra.file);
  const data=external[area];assert.equal(street.targetFile,data?.file,'generated target revision '+area);
  const targets=[...(data?.targets??street.targets),...(street.additionalTargets??[])];
  overview[area]=targets.length;
  for(const {id} of targets) {
    assert(entries.has(id),'No approved source for '+id);
    assert(!used.has(id),'Duplicate location for '+id);
    used.add(id);
    const raw=entries.get(id).name;
    names[id]=raw.replaceAll('旧旧','旧').replace(/片片$/, '片').replace(/(柜|牌|盒|灯|串|网|垫|罩|架|钟|表|兜|箱|格|座|袋|报|绳|联|笼|板|球|瓶|标|摊|针|店|灯座垫|布|罩片)片$/, '$1');
  }
}
writeFileSync(base+'donghai/names.json',JSON.stringify(names)+'\n');
assert.deepEqual([...modelFiles].sort(),[...DISTRICT_MODELS,...Object.keys(DISTRICT_PACKS)].sort(),'Any new runtime GLB requires an exact revision');
writeResourceRevisions();
console.log(overview,used.size,'live anchors');
