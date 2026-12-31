// New full-loaded W4D details reference actual base PBR image handles, not copies.
export function shareW4DMaps(root){
 const maps=new Map(),added=[];
 root.traverse(o=>{if(!o.isMesh)return;for(const m of Array.isArray(o.material)?o.material:[o.material]){
  if(m.name.startsWith('W4D_')){if(o.geometry.attributes.uv)added.push(m)}
  else if(m.map&&!maps.has(m.name))maps.set(m.name,m.map);
 }});
 let n=0;for(const m of new Set(added)){const t=maps.get(m.name.slice(4));if(!m.map&&t){m.map=t;m.needsUpdate=true;n++}}
 return n;
}

