// Preserve the recovered source's exact Huilan triangle buffers; no procedural redesign.
// Usage: node export-huilan.mjs <recovered root> <new staging directory>
import {pathToFileURL} from 'node:url'
import path from 'node:path'
import fs from 'node:fs'
import crypto from 'node:crypto'
const [repo,dest]=process.argv.slice(2).map(a=>path.resolve(a))
if(!repo||!dest)throw Error('Usage: export-huilan.mjs <root> <dir>')
if(fs.existsSync(path.join(dest,'huilan-geometry.json')))throw Error('Refusing to overwrite existing export.')
fs.mkdirSync(dest,{recursive:true})
const url=f=>pathToFileURL(path.join(repo,'public/qichao',f))
const {batches,labels}=await import(url('world.js'))
const {nodes,walk}=await import(url('bay-plan.js'))
const lit=fs.readFileSync(path.join(repo,'public/qichao/lit.bin'))
const entries=[];let offset=0
const filesOf=(a)=>[['position',a.p],['normal',a.n],['paint_kind',a.c],['triangle',a.i],['irradiance',lit.subarray(offset,offset+a.c.length)]]
for(let [index,b]of batches.entries()){
 if(b.name.startsWith('Huilan /')){
  let files={}
  for(let [tag,arr]of filesOf(b)){
   const file=String(index).padStart(3,'0')+'.'+tag+'.bin'
   const bytes=Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength)
   fs.writeFileSync(path.join(dest,file),bytes,{flag:'wx'})
   files[tag]={file,bytes:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex')}
  }
  entries.push({index,name:b.name,pivot:b.pivot,mode:b.mode,vertices:b.p.length/3,triangles:b.i.length/3,files})
 }
 offset+=b.c.length
}
if(offset!==lit.length)throw Error('Source geometry/light vertex order mismatch.')
const metadata={source:'Nyaumae-Qichao.patch (1/2 + 2/2), Qichao-Changes.zip / From-430546d.patch',coordinate:'right-handed X east, Y up, +Z south (metres)',vertexPaint:'original float RGB and source shader material-kind number',bakedLight:'exact per-vertex RGBA normalized by 255 in Blender',nodes,walk,labels:labels.filter(l=>l.p[0]<-155||Math.abs(l.p[2])>134),entries,totalVertices:entries.reduce((n,b)=>n+b.vertices,0),totalTriangles:entries.reduce((n,b)=>n+b.triangles,0),litByteLength:lit.length,litSha256:crypto.createHash('sha256').update(lit).digest('hex')}
fs.writeFileSync(path.join(dest,'huilan-geometry.json'),JSON.stringify(metadata,null,2),{flag:'wx'})
console.log(entries.length,'batches',metadata.totalVertices,'vertices',metadata.totalTriangles,'triangles')
