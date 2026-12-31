import {test} from 'node:test';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {collectDistrictRuntime} from '../scripts/district-runtime-index.mjs';
const chunk=(fileName,id,imports=[],css=[])=>({type:'chunk',fileName,modules:{[id]:{}},code:'actual '+fileName,imports,viteMetadata:{importedCss:new Set(css)}});
test('offline index pins actual first-load application ingress plus exact world route transitive module/CSS bytes, never unrelated lazy/secondary entry',()=>{
 const entry=chunk('assets/main-x.js','C:/src/main.tsx',['assets/react-x.js']);entry.isEntry=true;
 const secondary=chunk('assets/other-entry.js','C:/src/secondary.tsx');secondary.isEntry=true;
 const district=chunk('assets/campus-x.js','C:/src/game/openWorld/localScene/donghai/campus.ts',['assets/three-x.js','assets/react-x.js'],['assets/donghai-x.css']);
 const bundle=Object.fromEntries([entry,secondary,district,chunk('assets/react-x.js','vendor'),chunk('assets/three-x.js','three'),chunk('assets/unrelated-x.js','C:/src/pages/other.tsx'),{type:'asset',fileName:'assets/donghai-x.css',source:'.campus{}'}].map(x=>[x.fileName,x]));
 const r=collectDistrictRuntime(bundle);assert.equal(r.resources.length,5);assert(r.resources.some(x=>x.path.includes("main-x"))&&r.resources.some(x=>x.path.includes("react-x")));assert(!r.resources.some(x=>x.path.includes("unrelated")||x.path.includes("other-entry")));for(const x of r.resources){const source=bundle[x.path.slice(1)],bytes=Buffer.from(source.type==='chunk'?source.code:source.source);assert.equal(x.sha256,createHash('sha256').update(bytes).digest('hex'));assert.equal(x.bytes,bytes.length);}
 assert.throws(()=>collectDistrictRuntime({...bundle,'assets/three-x.js':{...bundle['assets/three-x.js'],code:'x'.repeat(1048577)}}),/budget/);
});
