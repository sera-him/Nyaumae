// Rebuild baked vertex light after changing the 3D geometry. Requires a local
// C++17 compiler with OpenMP and Embree 4. Regular content builds need neither.
import {spawnSync} from 'node:child_process'
import {openSync,closeSync,writeSync,statSync,mkdtempSync,renameSync,rmSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {batches,lights} from '../../public/qichao/world.js'
const root=fileURLToPath(new URL('../../',import.meta.url))
const work=mkdtempSync(resolve(root,'.pavilion-light-'))
const tmp=f=>resolve(work,f)
const count=Number(process.argv[2]||64)
if(!Number.isInteger(count)||count<1||count>128)throw Error('Expected 1 to 128 samples')
function run(command,args,stdio='inherit'){
 const r=spawnSync(command,args,{stdio})
 if(r.status!==0)throw r.error||Error(command+' failed, old light data unchanged')
}
try{
 run(process.env.CXX||'g++',[resolve(root,'scripts/qichao/bake.cpp'),'-std=c++17','-fopenmp','-O3','-ffast-math','-l:libembree4.so.4','-o',tmp('bake')])
 const f=openSync(tmp('geo'),'w')
 let size=0
 for(let b of batches){
  const active=!b.mode||b.mode.startsWith('orbit')||b.mode==='spin'
  writeSync(f,new Uint32Array([b.p.length/3,b.i.length/3,+active]))
  for(let a of [b.p,b.n,b.c,b.i])writeSync(f,a)
  size+=b.c.length
 }
 writeSync(f,new Uint32Array([0,0,0,lights.length]))
 writeSync(f,new Float32Array(lights.flat()))
 closeSync(f)
 const input=openSync(tmp('geo'),'r'),out=openSync(tmp('lit.bin'),'w')
 run(tmp('bake'),[String(count)],[input,out,'inherit'])
 closeSync(input);closeSync(out)
 if(statSync(tmp('lit.bin')).size!==size)throw Error('Incomplete illumination')
 renameSync(tmp('lit.bin'),resolve(root,'public/qichao/lit.bin'))
}finally{rmSync(work,{recursive:true,force:true})}
