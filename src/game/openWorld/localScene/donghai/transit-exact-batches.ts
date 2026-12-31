/** Reversible experiment, preserve source nodes and exact untransformed attributes.
 * Only already co-located static opaque primitive geometries with exactly equal
 * matrixWorld, material instance, vertex/index schema, and shadow flags.
 */
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const groups=[
 ['ShelterTrusses','BenchJoinery','AdCase','ScheduleCase','NewsUnder'],
 ['BusMast','DirectionConsole'],
 ['CoachHull','CoachGlazing','SeatsAndCab','CoachTrim']
] as const;
type Batch={mesh:T.Mesh;members:{mesh:T.Mesh;layers:number;faceStart:number;faceEnd:number;vertexStart:number}[]};
export function mountOpaqueBatches(root:T.Group){
 root.updateMatrixWorld(true);
 const batches:Batch[]=[];const registered=new Set<T.Mesh>();
 const ident=new T.Matrix4();
 const allowed=(m:T.Mesh)=>{
  // Exact local coordinates are retained. Never bake a transform, merge translucent
  // material, change an animated node, or merge a group with multiple materials.
  if(Array.isArray(m.material)||m.material.transparent||!m.geometry.index||!m.geometry.attributes.position||m.geometry.morphAttributes.position||m.geometry.groups.length||m.renderOrder!==0||!m.visible||m.userData.dynamic)return false;
  if(!m.matrixWorld.equals(ident)||!m.matrix.equals(ident))return false;
  if(m.layers.mask!==1)return false;
  return true;
 };
 for(const names of groups)for(const name of names)if(!root.getObjectByName(name))throw Error('missing static source '+name);
 const rollback=()=>{for(const b of batches){b.mesh.removeFromParent();b.mesh.geometry.dispose();for(const m of b.members)m.mesh.layers.mask=m.layers;}batches.length=0;};
 try{
 for(let g=0;g<groups.length;g++){
  const sets=new Map<string,T.Mesh[]>();
  for(const name of groups[g]){
   const o=root.getObjectByName(name);if(!o)throw Error('missing static source '+name);
   o.traverse(n=>{
    if(!(n instanceof T.Mesh)||!allowed(n))return;
    const geom=n.geometry;
    // Vertex formats, normals, UV and colors must already exactly agree, no coercion.
    const schema=(Object.entries(geom.attributes) as [string,T.BufferAttribute|T.InterleavedBufferAttribute][]).sort(([a],[b])=>a.localeCompare(b)).map(([k,a])=>[k,a.itemSize,a.normalized,a.array.constructor.name]).join('|');
    const key=[n.material.uuid,schema,n.castShadow,n.receiveShadow,n.customDepthMaterial?.uuid,n.frustumCulled].join(':');
    const row=sets.get(key)??[];row.push(n);sets.set(key,row);
   });
  }
  for(const set of sets.values()){
   if(set.length<2)continue;
   if(set.some(n=>registered.has(n)))throw Error('duplicate static primitive');
   const geo=mergeGeometries(set.map(n=>n.geometry),false);if(!geo)continue;
   geo.computeBoundingBox();geo.computeBoundingSphere();
   const first=set[0],o=new T.Mesh(geo,first.material);
   o.name='B3Batched_'+g+'_'+batches.length;o.castShadow=first.castShadow;o.receiveShadow=first.receiveShadow;o.customDepthMaterial=first.customDepthMaterial;o.frustumCulled=first.frustumCulled;
   // Raycast remaps merged face indices to the original static object. Original
   // geometry stays in source graph and is skipped only by normal layer-0 draw.
   let offset=0,vOffset=0;const members=set.map(n=>{const count=n.geometry.index!.count/3,mem={mesh:n,layers:n.layers.mask,faceStart:offset,faceEnd:offset+count,vertexStart:vOffset};offset+=count;vOffset+=n.geometry.attributes.position.count;return mem;});
   const hit=o.raycast.bind(o);o.raycast=(ray,intersects)=>{const out:T.Intersection[]=[];hit(ray,out);for(const h of out){const face=h.faceIndex;const p=face==null?undefined:members.find(m=>face>=m.faceStart&&face<m.faceEnd);if(p){h.object=p.mesh;h.faceIndex=face!-p.faceStart;if(h.face){h.face={...h.face,a:h.face.a-p.vertexStart,b:h.face.b-p.vertexStart,c:h.face.c-p.vertexStart};}}intersects.push(h);}};
   for(const n of set)registered.add(n);
   batches.push({mesh:o,members});
  }
 }
 for(const b of batches){for(const m of b.members)m.mesh.layers.set(31);root.add(b.mesh);}
 }catch(error){rollback();throw error;}
 return {
  count:batches.length,sourcePrimitiveCount:registered.size,drawReduction:batches.reduce((n,b)=>n+b.members.length-1,0),
  provenance:batches.map(b=>({batch:b.mesh.name,material:(b.mesh.material as T.Material).name,faces:b.members.map(p=>({source:p.mesh.name,faceStart:p.faceStart,faceEnd:p.faceEnd,vertexStart:p.vertexStart}))})),
  dispose:rollback
 };
}
