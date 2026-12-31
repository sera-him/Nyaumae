/** Encode the Blender-exported GLB in place. No scene rewriting or vertex quantisation.
 * Each view is decoded with the browser's Three.js decoder and verified byte for byte.
 * Run after exporting any district. The original stays in tmp/donghai/unpacked.
 */
import { readFileSync, writeFileSync, readdirSync, mkdirSync, renameSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
const { MeshoptEncoder }=createRequire(import.meta.url)('meshoptimizer');
const ext='EXT_meshopt_compression', folder=resolve('public/local-scene/donghai');
const backup=resolve('tmp/donghai/unpacked');
mkdirSync(backup,{recursive:true});
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const bytes=n=>{const b=Buffer.alloc(4);b.writeUInt32LE(n);return b;};
const pad=(b,p=0)=>Buffer.concat([b,Buffer.alloc((4-(b.length%4))%4,p)]);
const parse=src=>{
  assert.equal(src.readUInt32LE(0),0x46546c67);assert.equal(src.readUInt32LE(4),2);
  assert.equal(src.readUInt32LE(8),src.length);
  const end=20+src.readUInt32LE(12);
  assert.equal(src.readUInt32LE(end+4),0x004e4942);
  return [JSON.parse(src.toString('utf8',20,end)),src.subarray(end+8)];
};
const output=(meta,bin)=>{
  const json=pad(Buffer.from(JSON.stringify(meta)),32);
  return Buffer.concat([Buffer.from('glTF'),bytes(2),bytes(28+json.length+bin.length),bytes(json.length),
    Buffer.from('JSON'),json,bytes(bin.length),bytes(0x004e4942),bin]);
};
function check(meta,bin,rawMeta,rawBin) {
  assert.deepEqual(meta.nodes,rawMeta.nodes); assert.deepEqual(meta.meshes,rawMeta.meshes);
  assert.deepEqual(meta.accessors,rawMeta.accessors);
  for(const [i,v] of meta.bufferViews.entries()){
    const ref=rawMeta.bufferViews[i], expected=rawBin.subarray(ref.byteOffset||0,(ref.byteOffset||0)+ref.byteLength);
    const enc=v.extensions?.[ext];
    if(enc){
      const decoded=new Uint8Array(v.byteLength);
      MeshoptDecoder.decodeGltfBuffer(decoded,enc.count,enc.byteStride,bin.subarray(enc.byteOffset,enc.byteOffset+enc.byteLength),enc.mode);
      assert.equal(Buffer.compare(decoded,expected),0, 'Roundtrip mismatch in '+i);
    }else assert.equal(Buffer.compare(bin.subarray(v.byteOffset,v.byteOffset+v.byteLength),expected),0);
  }
}
function pack(src){
  const [meta,raw]=parse(src);
  if(meta.extensionsUsed?.includes(ext))return;
  assert.equal(meta.buffers.length,1);
  const data=[],offsets=new Map();
  for(const a of meta.accessors){
    if(a.bufferView!==undefined)offsets.set(a.bufferView,offsets.has(a.bufferView)?null:a);
  }
  let cursor=0,virtual=0;
  for(let i=0;i<meta.bufferViews.length;i++){
    const v=meta.bufferViews[i];
    assert.equal(v.buffer,0);
    const start=v.byteOffset??0;
    let blob=raw.subarray(start,start+v.byteLength);
    assert.equal(blob.length,v.byteLength);
    const a=offsets.get(i);
    v.byteOffset=cursor;
    if(a&&!a.sparse&&!a.byteOffset&&[34962,34963].includes(v.target)&&v.byteLength>=80){
      const stride=v.byteLength/a.count;
      // INDICES preserves the starting vertex of each triangle as well as winding.
      const mode=v.target===34963?'INDICES':'ATTRIBUTES';
      if(Number.isInteger(stride)&&(mode==='INDICES'?[2,4].includes(stride):stride%4===0&&stride<=256)){
        const encoded=MeshoptEncoder.encodeGltfBuffer(blob,a.count,stride,mode);
        if(encoded.byteLength+126<v.byteLength){
          blob=Buffer.from(encoded);
          v.buffer=1;v.byteOffset=virtual;
          virtual+=(v.byteLength+3)&~3;
          v.extensions={...v.extensions,[ext]:{buffer:0,byteOffset:cursor,byteLength:blob.length,byteStride:stride,count:a.count,mode}};
        }
      }
    }
    const block=pad(blob);data.push(block);cursor+=block.length;
  }
  if(!virtual)return;
  meta.buffers=[{byteLength:cursor},{byteLength:virtual,extensions:{[ext]:{fallback:true}}}];
  for(const key of ['extensionsUsed','extensionsRequired'])meta[key]=[...(meta[key]||[]),ext];
  const out=output(meta,Buffer.concat(data));
  check(...parse(out),...parse(src));
  assert(out.length<src.length);
  return out;
}
const files=process.argv.slice(2);
if(!files.length)files.push(...readdirSync(folder).filter(f=>f.endsWith('.glb')));
for(let key of files) {
  if(!key.endsWith('.glb'))key+='.glb';
  assert.match(key,/^[a-z0-9-]+\.glb$/);
  const name=resolve(folder,key),orig=resolve(backup,key);
  const src=readFileSync(name),out=pack(src);
  if(!out){console.log(key,'skipped',src.length);continue;}
  writeFileSync(orig,src);
  const staging=orig+'.packed';
  writeFileSync(staging,out);
  assert(readFileSync(name).equals(src),'Export changed while packing '+key);
  renameSync(staging,name);
  console.log(key,src.length,'=>',out.length,'saved',((1-out.length/src.length)*100).toFixed(1)+'%','lossless OK');
}
