/** Optional SECOND experiment. Full v14 GLB remains resident/unchanged on disk.
 * Conservative AABB-triangle cell culling. Same Three index buffer; no LOD/deletion,
 * no additional draw calls; extra CPU copy. Call after camera matrices are final
 * and before render or view-ray. Diagnostics needing arbitrary rays must restoreAll().
 * Only bind before first render. Not used by split loader unless separately integrated.
 */
import * as T from 'three';
const BASE='02fd78405524771ce8c7d34a2cdd04bac6bef74e0e929068d1d52ad1b54d4d1b';
const digest=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),v=>v.toString(16).padStart(2,'0')).join('');
export async function loadViewIndex(root,manifest,cellBuffer){
 if(manifest.sourceGLBSHA256!==BASE||manifest.version!==1||await digest(cellBuffer)!==manifest.indexCellsSHA256||cellBuffer.byteLength!==manifest.mappingBytes)throw Error('view index fingerprint mismatch; retain full baseline');
 root.updateMatrixWorld(true);const used=new Set(),items=[],owners=new Map(),indexOwners=new Map(),arrayOwners=new Map();
 root.traverse(o=>{if(o.isMesh){owners.set(o.geometry,(owners.get(o.geometry)??0)+1);const a=o.geometry.index;if(a){indexOwners.set(a,(indexOwners.get(a)??0)+1);const b=a.array.buffer,k=a.array.byteOffset+':'+a.array.byteLength;let o=arrayOwners.get(b);if(!o){o=new Map();arrayOwners.set(b,o);}o.set(k,(o.get(k)??0)+1);}}});
 for(const r of manifest.records){
  const node=root.getObjectByName(r.node);if(!node)throw Error('missing original static node '+r.node);
  const mesh=node.isMesh?(r.primitive===0?node:null):node.children.filter(o=>o.isMesh)[r.primitive];
  if(!mesh||!mesh.isMesh||owners.get(mesh.geometry)!==1||used.has(mesh.geometry)||mesh.material.name!==r.material||mesh.material.transparent)throw Error('unsafe view index primitive '+r.node);
  used.add(mesh.geometry);const a=mesh.geometry.index;
  if(!a||indexOwners.get(a)!==1||arrayOwners.get(a.array.buffer).get(a.array.byteOffset+':'+a.array.byteLength)!==1||a.count!==r.faceCount*3||await digest(new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength))!==r.indicesSHA256)throw Error('original index mismatch '+r.node);
  const cells=new Uint16Array(cellBuffer,r.offsetBytes,r.faceCount);if(cells.some(v=>v>=r.cells.length))throw Error('cell out of range');
  const original=a.array.slice(),sourceFaces=new Uint32Array(r.faceCount),visible=new Uint8Array(r.cells.length);
  const boxes=r.cells.map(b=>new T.Box3(new T.Vector3(...b.slice(0,3)),new T.Vector3(...b.slice(3))).expandByScalar(.028));
  const world=boxes.map(b=>b.clone().applyMatrix4(mesh.matrixWorld));
  items.push({mesh,geometry:mesh.geometry,a,original,sourceFaces,cells,visible,boxes,world,matrix:mesh.matrixWorld.clone(),fullRange:{...mesh.geometry.drawRange},signature:'full',lastMask:null,count:r.faceCount,previousUsage:a.usage});
 }
 const mapped=new Map(items.map(i=>[i.mesh,i]));for(const i of items)i.a.setUsage(T.DynamicDrawUsage);
 const fr=new T.Frustum(),view=new T.Matrix4();let disposed=false;
 const stats={eligibleTriangles:manifest.eligibleTriangles,extraCpuBytes:cellBuffer.byteLength+items.reduce((n,i)=>n+i.original.byteLength+i.sourceFaces.byteLength+i.visible.byteLength,0),updates:0,indexWrites:0,peakFrameBytes:0};
 function restore(i){
  if(i.signature==='full')return false;i.a.array.set(i.original);i.a.clearUpdateRanges();i.a.addUpdateRange(0,i.original.length);i.a.needsUpdate=true;
  i.geometry.setDrawRange(i.fullRange.start,i.fullRange.count);i.signature='full';i.count=i.original.length/3;return true;
 }
 function update(camera,{singlePassNoShadows=false}={}){
  if(disposed)throw Error('disposed view index');
  if(!singlePassNoShadows){restoreAll();return {omittedConservatively:0,indexUploadBytes:0,fullFallback:true};}
  camera.updateMatrixWorld(true);root.updateMatrixWorld(true);fr.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  let written=0,cut=0;
  for(const i of items){
   if(!i.matrix.equals(i.mesh.matrixWorld)){i.matrix.copy(i.mesh.matrixWorld);i.boxes.forEach((b,k)=>i.world[k].copy(b).applyMatrix4(i.matrix));}
   let signature='',kept=0;
   for(let k=0;k<i.visible.length;k++){const v=Number(fr.intersectsBox(i.world[k]));i.visible[k]=v;signature+=v;}
   // Avoid copying tiny savings. Drawing original mesh for marginal visibility
   // preserves culling quality; dropping any visible cell is never allowed.
   if(signature!==i.lastMask){i.lastMask=signature;
    for(let f=0;f<i.cells.length;f++)kept+=i.visible[i.cells[f]];
    if(i.cells.length-kept<512||kept>.87*i.cells.length){if(restore(i))written+=i.original.byteLength;}
    else if(kept===0){i.geometry.setDrawRange(0,0);i.signature=signature;i.count=0;}
    else{
     let w=0;for(let f=0;f<i.cells.length;f++)if(i.visible[i.cells[f]]){const x=f*3;i.a.array[w]=i.original[x];i.a.array[w+1]=i.original[x+1];i.a.array[w+2]=i.original[x+2];i.sourceFaces[w/3]=f;w+=3;}
     i.a.clearUpdateRanges();i.a.addUpdateRange(0,w);i.a.needsUpdate=true;i.geometry.setDrawRange(0,w);i.signature=signature;i.count=w/3;
     written+=w*i.a.array.BYTES_PER_ELEMENT;
    }
   }
   cut+=i.cells.length-i.count;
  }
  stats.updates++;stats.indexWrites+=written;stats.peakFrameBytes=Math.max(stats.peakFrameBytes,written);
  return {omittedConservatively:cut,indexUploadBytes:written};
 }
 function restoreAll(){for(const i of items){restore(i);i.lastMask=null;}}
 return {stats,update,restoreAll,sourceFace(mesh,face){const i=mapped.get(mesh);return i&&i.signature!=='full'?i.sourceFaces[face]:face;},dispose(){if(!disposed){restoreAll();for(const i of items)i.a.setUsage(i.previousUsage);disposed=true;items.length=0;mapped.clear();}}};
}
