// Reuse the v12 room's packed, already-downloaded paper, wood, cloth, metal and paint textures.
// Imported overlay primitives keep their own vertex pigments, normals and roughness. No duplicate images or live-source mutation.
export function shareResidentialMaps(root){
 const originals=new Map(),extras=[];
 root.traverse(o=>{if(!o.isMesh)return;const m=Array.isArray(o.material)?o.material:[o.material];
 let added=false;for(let p=o;p;p=p.parent)if(p.name.startsWith('D_')){added=true;break}
 for(const mat of m){if(added){if(o.geometry.attributes.uv)extras.push(mat)}else if(mat.map&&!originals.has(mat.name))originals.set(mat.name,mat.map)}
 });
 let count=0;for(const m of new Set(extras)){const map=originals.get(m.name);if(map&&!m.map){m.map=map;m.needsUpdate=true;count++}}return count;
}
// Independent physical rockers. delta is time-based, no frame-rate assumptions and no shared v12 material mutation.
export function createResidentialSwitches(root,makeLight){
 const lookup=(n)=>{const o=root.getObjectByName(n);if(!o)throw Error("Missing D geometry: "+n);return o};
 const cfg=[['wg2a-0349','D_HallRocker','x',[-.06,2.255,-1.04]],['wg2a-0449','D_BedRocker','z',[-3.887,2.255,-2.53]]];
 const sw=new Map(cfg.map(([id,name,axis,p])=>{const node=lookup(name),lamp=makeLight(p),base=node.rotation[axis];return [id,{node,axis,lamp,base,on:false}]}));
 return {act(id){const s=sw.get(id);if(!s)return;s.on=!s.on;return s.on?'按下旧开关，天花灯亮了。':'按回旧开关，天花灯熄了。'},
 label(id){const s=sw.get(id);return s?(s.on?'关灯':'开灯'):undefined},
 update(dt){const a=1-Math.exp(-18*Math.max(0,dt)); for(const s of sw.values()){s.node.rotation[s.axis]+=(s.base+(s.on?.14:-.12)-s.node.rotation[s.axis])*a;s.lamp.intensity+=((s.on?3.0:0)-s.lamp.intensity)*a;}},
 dispose(){for(const s of sw.values()){s.lamp.removeFromParent();s.lamp.dispose?.()}}};
}
