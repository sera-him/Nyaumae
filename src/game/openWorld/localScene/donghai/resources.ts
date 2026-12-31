import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type{RegionMember}from './regionPack';import{REGION_PACK_BYTES}from './resourceRevisions.generated';

/** Cache encoded bytes only. Each visit owns the objects it modifies and disposes. */
const BUDGET=28*1024*1024;
export class StreetAssets {
  private readonly raw=new Map<string,ArrayBuffer>();
  private readonly loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  private size=0;
  private stopped=false;
  async preparePack(url:string,member:RegionMember,signal:AbortSignal){
    this.raw.clear();this.size=0;const {readRegionMember}=await import('./regionPack');signal.throwIfAborted();
    try{return await readRegionMember(await fetch(url,{signal,redirect:'error'}),member,REGION_PACK_BYTES,signal)}
    catch(error){if(signal.aborted||!navigator.onLine||typeof DecompressionStream!=='function')throw error;return readRegionMember(await fetch(url,{signal,redirect:'error',cache:'reload'}),member,REGION_PACK_BYTES,signal)}

  }
  async prepareDirectMember(url:string,member:RegionMember,signal:AbortSignal){
    this.raw.clear();this.size=0;const {readRegionDirect}=await import('./regionPack');signal.throwIfAborted();
    return readRegionDirect(await fetch(url,{signal,redirect:'error'}),member,signal)
  }
  async load(url:string,signal:AbortSignal,prepared?:{bytes:ArrayBuffer;member:RegionMember}) {
    signal.throwIfAborted();
    if(this.stopped)throw new DOMException('District closed','AbortError');
    const cacheKey=prepared?url+'#'+prepared.member.rawSHA256:url;
    let bytes=this.raw.get(cacheKey);
    if(prepared){if(bytes)this.size-=bytes.byteLength;this.raw.delete(cacheKey);bytes=prepared.bytes;this.size+=bytes.byteLength;}
    else if(bytes)this.raw.delete(cacheKey);
    else{
      const response=await fetch(url,{signal});
      if(!response.ok)throw new Error('Scene '+response.status+' '+url);
      bytes=await response.arrayBuffer();
      signal.throwIfAborted();
      if(this.stopped)throw new DOMException('District closed','AbortError');
      if(new DataView(bytes).getUint32(0,true)!==0x46546c67)throw new Error('Invalid GLB at '+url);
      this.size+=bytes.byteLength-(this.raw.get(cacheKey)?.byteLength??0);
    }
    signal.throwIfAborted();
    this.raw.set(cacheKey,bytes);
    while(this.size>BUDGET&&this.raw.size) {
      const first=this.raw.keys().next().value!;
      this.size-=this.raw.get(first)!.byteLength;
      this.raw.delete(first);
    }
    let scene:THREE.Group;
    try {const gltf=await this.loader.parseAsync(bytes,url.slice(0,url.lastIndexOf('/')+1));scene=gltf.scene;scene.animations=gltf.animations;}
    catch(error) {
      if(this.raw.get(cacheKey)===bytes){this.raw.delete(cacheKey);this.size-=bytes.byteLength;}
      throw error;
    }
    if(this.stopped||signal.aborted) {
      releaseTree(scene);
      throw new DOMException('District closed','AbortError');
    }
    return scene;
  }
  info(){return {cached:this.raw.size,bytes:this.size};}
  dispose(){this.stopped=true;this.raw.clear();this.size=0;}
}

export function releaseTree(root:THREE.Object3D) {
  const materials=new Set<THREE.Material>(), textures=new Set<THREE.Texture>();
  const geometry=new Set<THREE.BufferGeometry>();
  root.traverse(o=>{
    if(o instanceof THREE.Light)o.dispose();
    if(o instanceof THREE.InstancedMesh)o.dispose();
    if(o instanceof THREE.SkinnedMesh)o.skeleton.dispose();
    if(o instanceof THREE.Mesh||o instanceof THREE.Points||o instanceof THREE.Line||o instanceof THREE.Sprite) {
      if(!(o instanceof THREE.Sprite))geometry.add(o.geometry);
      if(o.customDepthMaterial)materials.add(o.customDepthMaterial);
      for(const m of (Array.isArray(o.material)?o.material:[o.material]))materials.add(m);
    }
  });
  for(const m of materials) {
    for(const value of Object.values(m))if(value instanceof THREE.Texture)textures.add(value);
    if(m instanceof THREE.ShaderMaterial)for(const u of Object.values(m.uniforms))if(u.value instanceof THREE.Texture)textures.add(u.value);
    m.dispose();
  }
  for(const t of textures){
    if(typeof ImageBitmap!=='undefined'&&t.image instanceof ImageBitmap)t.image.close();
    t.dispose();
  }
  for(const g of geometry)g.dispose();
  root.removeFromParent();
  root.clear();
}

/** Optional near/far model pairs and tiny fittings are culled separately. */
export function prepareBlock(root:THREE.Group) {
  const small:Array<[THREE.Object3D,THREE.Vector3,number]>=[];
  const pairs:Array<[THREE.Object3D,THREE.Object3D,THREE.Vector3,number]>=[];
  const breeze={value:new THREE.Vector2()};
  const canopies=new Set<THREE.Material>();
  const ball=new THREE.Sphere();
  // The default shadow pass shares a depth material across every scene on a
  // renderer. Its sampler uniform can retain a bitmap after a district closes.
  // Keep the sampler inside the lifetime of the block that owns the texture.
  const depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});
  root.updateMatrixWorld(true);
  let triangles=0,draws=0;
  root.traverse(o=>{
    if(/^LODcut_/.test(o.name)&&!o.userData.dynamic){
      const center=new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
      small.push([o,center,Number(o.userData.distance)||12]);
    }
    if(o.name.startsWith('LodNear_')){
      const far=root.getObjectByName(o.name.replace('LodNear_','LodFar_'));
      if(far) {
        const center=new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
        pairs.push([o,far,center,Number(o.userData.distance)||16]);
        far.visible=false;
      }
    }
    if(!(o instanceof THREE.Mesh))return;
    const g=o.geometry;
    if(!g.boundingSphere)g.computeBoundingSphere();
    ball.copy(g.boundingSphere!).applyMatrix4(o.matrixWorld);
    const mats: THREE.Material[]=Array.isArray(o.material)?o.material:[o.material];
    const transparent=mats.some(m=>m.transparent||m.opacity<.65);
    o.castShadow=!transparent && ball.radius>.052;
    o.receiveShadow=!transparent;
    if(o.castShadow&&!o.customDepthMaterial)o.customDepthMaterial=depth;
    for(const m of mats){
      if(m instanceof THREE.MeshStandardMaterial && m.map) m.map.anisotropy=4;
      if(m.transparent&&m.opacity<.49)m.depthWrite=false;
      if(/crown/i.test(m.name)&&!canopies.has(m)){
        canopies.add(m);
        m.onBeforeCompile=shader=>{
          shader.uniforms.dhBreeze=breeze;
          shader.vertexShader='uniform vec2 dhBreeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
            #include <begin_vertex>
            vec3 wp=(modelMatrix*vec4(position,1.)).xyz;
            float strength=smoothstep(2.,7.,wp.y)*dhBreeze.y;
            float sway=sin(dot(wp.xz,vec2(.57,.34))+dhBreeze.x*1.64);
            transformed.xz+=vec2(.096,.041)*sway*strength;
            transformed.y+=.019*strength*sin(dot(wp,vec3(2.9,4.,.7))+dhBreeze.x*3.46);
          `);
        };
      }
    }
    // Never override controller visibility on animated nodes.
    if(o.visible&&!o.userData.dynamic&&ball.radius<.38 && !o.name && o.parent?.name.startsWith('Static'))small.push([o,ball.center.clone(),Math.max(6,ball.radius*48)]);
    triangles+=(g.index?.count??g.attributes.position.count)/3;
    draws+=mats.length;
  });
  return {
    triangles,draws,lodPairs:pairs.length,details:small.length,
    cull(eye:THREE.Vector3,low:boolean,time=0,wind=0){
      breeze.value.set(time,wind);
      for(const [near,far,p,d] of pairs){
        const distance=d*(low?.61:1)*(near.visible?1.06:.94);
        near.visible=p.distanceToSquared(eye)<distance*distance;
        far.visible=!near.visible;
      }
      for(const [mesh,p,d] of small)mesh.visible=p.distanceToSquared(eye)<d*d*(low?.48:1);
    },
  };
}
