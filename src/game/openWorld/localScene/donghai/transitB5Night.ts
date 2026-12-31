import {Mesh,MeshStandardMaterial} from 'three';
import type {Group} from 'three';
/** Only the added phosphorescent strip changes; original mast lamp remains untouched. */
export function mountTransitB5Night(root:Group){
 const edge=root.getObjectByName('W5B_PhosphorEdge');if(!edge)throw Error('missing B5 station edge');
 let material:MeshStandardMaterial|undefined;edge.traverse(o=>{if(o instanceof Mesh){for(const m of Array.isArray(o.material)?o.material:[o.material])if(m instanceof MeshStandardMaterial&&m.name==='Transit_W5B_Phosphor')material=m}});
 const facets=Array.from({length:8},(_,i)=>{const node=root.getObjectByName('W5B_UmbrellaPanel'+i);if(!node)throw Error('missing canopy facet');return node});
 if(!material)throw Error('missing B5 phosphorescent material');const m=material,em=m.emissive.clone(),i=m.emissiveIntensity;
 return {sheltered(x:number,z:number){return Math.hypot(x-8.22,z+3.03)<.94&&facets.every(n=>Math.abs(n.quaternion.w)>.998)},update(night:number){m.emissive.setHex(0xA5D78A);m.emissiveIntensity=.018+Math.max(0,Math.min(1,night))*.48},dispose(){m.emissive.copy(em);m.emissiveIntensity=i}};
}
