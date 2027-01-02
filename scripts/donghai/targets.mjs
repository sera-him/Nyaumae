/** Immutable data-only payloads reduce executable JS, without exemptions or dropping behavior.
 * Write via catalog.mjs; standalone check mode never writes. Each new district can add
 * one author-only source entry. The same builder validates and writes source fingerprints.
 */
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import assert from 'node:assert/strict';import {build} from 'esbuild';import {pathToFileURL} from 'node:url';
const root=path.resolve(import.meta.dirname,'../..'),dh=path.join(root,'public/local-scene/donghai'),source=path.join(root,'src/game/openWorld/localScene/donghai');
const layouts=JSON.parse(fs.readFileSync(path.join(root,'scripts/donghai/static-layouts-v27.json'),'utf8'));
const streetLayout=JSON.parse(fs.readFileSync(path.join(root,'scripts/donghai/static-layouts-v28-street.json'),'utf8'));assert.deepEqual(Object.keys(streetLayout),['street']);assert(!layouts.street);Object.assign(layouts,streetLayout);
const w29Layout=JSON.parse(fs.readFileSync(path.join(root,'scripts/donghai/static-layouts-v29-details.json'),'utf8'));for(const [area,additional]of Object.entries(w29Layout)){assert(layouts[area]&&Array.isArray(additional)&&additional.every(b=>Array.isArray(b)&&b.length===4));layouts[area]={...layouts[area],blocks:[...layouts[area].blocks,...additional]};}
const w30Layout=JSON.parse(fs.readFileSync(path.join(root,'scripts/donghai/static-layouts-v30.json'),'utf8'));assert(!layouts.community);layouts.community=w30Layout.newCommunityBase;for(const [area,additional] of Object.entries(w30Layout.additions)){assert(layouts[area]&&Array.isArray(additional)&&additional.every(b=>Array.isArray(b)&&b.length===4));layouts[area]={...layouts[area],blocks:[...layouts[area].blocks,...additional]};}
const w31Layout=JSON.parse(fs.readFileSync(path.join(root,'scripts/donghai/static-layouts-v31.json'),'utf8'));for(const [area,additional] of Object.entries(w31Layout)){assert(layouts[area]&&Array.isArray(additional)&&additional.every(b=>Array.isArray(b)&&b.length===4));layouts[area]={...layouts[area],blocks:[...layouts[area].blocks,...additional]};}
const w32Layout=JSON.parse(fs.readFileSync(path.join(root,'scripts/donghai/static-layouts-v32.json'),'utf8'));for(const [area,additional] of Object.entries(w32Layout)){assert(layouts[area]&&Array.isArray(additional)&&additional.every(b=>Array.isArray(b)&&b.length===4));layouts[area]={...layouts[area],blocks:[...layouts[area].blocks,...additional]};}
const w33Layout=JSON.parse(fs.readFileSync(path.join(root,'scripts/donghai/static-layouts-v33.json'),'utf8'));for(const [area,change] of Object.entries(w33Layout)){let blocks=layouts[area].blocks;if(change.replace){const eq=x=>JSON.stringify(x)===JSON.stringify(change.replace);assert.equal(blocks.filter(eq).length,1,'W33 exact disused fence span');blocks=blocks.filter(x=>!eq(x));}assert(change.append.every(b=>Array.isArray(b)&&b.length===4));layouts[area]={...layouts[area],blocks:[...blocks,...change.append]};}
const AUTHORS={residence:'residenceTargetAuthoring.ts',market:'marketTargetAuthoring.ts',shops:'shopsTargetAuthoring.ts',shopsb:'shopsbTargetAuthoring.ts',shopsc:'shopscTargetAuthoring.ts',transit:'transitTargetAuthoring.ts',port:'portTargetAuthoring.ts',ferry:'ferryTargetAuthoring.ts',campus:'campusTargetAuthoring.ts',community:'communityTargetAuthoring.ts',street:'streetTargetAuthoring.ts',parking:'parkingTargetAuthoring.ts',bridge:'bridgeTargetAuthoring.ts'};
export async function writeTargetPayloads({check=false}={}){
 const result={},manifest={};
 for(const [place,file] of Object.entries(AUTHORS)){
  // The authoring module contains no renderer/materials. It is evaluated only at build time.
  const bundled=await build({entryPoints:[path.join(source,file)],bundle:true,platform:'node',format:'esm',write:false});
  const mod=await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].contents).toString('base64'));
  const targets=mod.default;assert(Array.isArray(targets)&&targets.length,place);
  const layout=layouts[place];
  const text=JSON.stringify({version:layout?2:1,district:place,targets,...(layout?{layout}:{})})+'\n';
  assert(Buffer.byteLength(text)<=1024*1024,'target payload exceeds validated runtime limit');
  const revision=crypto.createHash('sha256').update(text).digest('hex').slice(0,20);
  const relative=`targets/${place}-${revision}.json`,dest=path.join(dh,relative);
  if(check){assert(fs.existsSync(dest)&&fs.readFileSync(dest,'utf8')===text,`Stale ${place} data. Run node scripts/donghai/catalog.mjs`);}
  else{fs.mkdirSync(path.dirname(dest),{recursive:true});if(fs.existsSync(dest))assert.equal(fs.readFileSync(dest,'utf8'),text,'hash collision or modified immutable payload');else fs.writeFileSync(dest,text,{flag:'wx'});}
  manifest[place]=relative;result[place]={file:relative,targets};
  console.log(`District ${place}: ${targets.length} original physical targets, ${Buffer.byteLength(text)} bytes, ${relative}`);
 }
 const manifestFile=path.join(source,'targetFiles.generated.ts');
 const manifestText='// Generated by scripts/donghai/catalog.mjs. Authoring data is never bundled into the renderer.\nexport const TARGET_PAYLOADS='+JSON.stringify(manifest)+' as const;\n';
 if(check){
  assert(fs.existsSync(manifestFile)&&fs.readFileSync(manifestFile,'utf8')===manifestText,'District target revision stale. Run node scripts/donghai/catalog.mjs');
  const names=JSON.parse(fs.readFileSync(path.join(dh,'names.json'),'utf8'));
  for(const group of Object.values(result))for(const target of group.targets)assert(typeof names[target.id]==='string'&&names[target.id].trim(),`Missing original name ${target.id}. Run node scripts/donghai/catalog.mjs`);
 }else if(!fs.existsSync(manifestFile)||fs.readFileSync(manifestFile,'utf8')!==manifestText){fs.writeFileSync(manifestFile,manifestText);}
 return result;
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url)await writeTargetPayloads({check:process.argv.includes('--check')});
