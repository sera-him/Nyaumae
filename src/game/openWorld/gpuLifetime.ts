import * as THREE from 'three';
import type { Quality } from './types';

/** Keep the user's stored preference, but do not compete for GPU memory on a cross-world return. */
export function sessionGraphicsQuality(preferred:Quality,returning:boolean):Quality {return returning?'low':preferred;}
/** Cap the actual framebuffer only in low-quality sessions; high retains the original 2x cap. */
export function graphicsPixelRatio(quality:Quality,width:number,height:number,dpr:number):number {
  const scale=Number.isFinite(dpr)&&dpr>0?dpr:1;
  if(quality==='high')return Math.min(scale,2);
  return Math.min(scale,1,Math.sqrt(360000/Math.max(1,width*height)));
}

/** Called while a WebGL context is lost or a whole scene is hidden, before Three builds its new GPU
 * caches. Release only GPU ownership/listeners, but retain CPU arrays, decoded
 * images, transforms and world state so geometry can be uploaded again.
 * This is not scene destruction: never close ImageBitmap or remove children. */
export function invalidateTreeGpu(root:THREE.Object3D) {
  const geometries=new Set<THREE.BufferGeometry>();
  const materials=new Set<THREE.Material>();
  const textures=new Set<THREE.Texture>();
  const addTexture=(v:unknown)=>{if(v instanceof THREE.Texture)textures.add(v);};
  if(root instanceof THREE.Scene){
    addTexture(root.background);addTexture(root.environment);
  }
  root.traverse(o=>{
    if(o instanceof THREE.Light){
      o.dispose();
      if(o instanceof THREE.DirectionalLight||o instanceof THREE.SpotLight||o instanceof THREE.PointLight){
        o.shadow.map=null;o.shadow.mapPass=null;
      }
    }
    if(o instanceof THREE.InstancedMesh)o.dispose();
    if(o instanceof THREE.SkinnedMesh)o.skeleton.dispose();
    if(o instanceof THREE.Mesh||o instanceof THREE.Points||o instanceof THREE.Line||o instanceof THREE.Sprite){
      geometries.add(o.geometry);
      if(o.customDepthMaterial)materials.add(o.customDepthMaterial);
      for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);
    }
  });
  for(const m of materials){
    for(const v of Object.values(m))addTexture(v);
    if(m instanceof THREE.ShaderMaterial)for(const u of Object.values(m.uniforms)){
      if(Array.isArray(u.value))u.value.forEach(addTexture);else addTexture(u.value);
    }
    m.dispose();
  }
  for(const t of textures)t.dispose();
  for(const g of geometries)g.dispose();
}
