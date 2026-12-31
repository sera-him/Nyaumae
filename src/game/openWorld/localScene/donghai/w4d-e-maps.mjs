// Borrow base-residence map handles; no independent texture ownership or release.
// The existing W4D first-wave fixture remains untouched.
export function shareW4DEntryMaps(root) {
 const original=new Map(), pending=new Set();
 root.traverse(o=>{
  if(!o.isMesh)return;
  for(const m of Array.isArray(o.material)?o.material:[o.material]){
   if(m.name.startsWith('W4D_E_')){if(o.geometry.attributes.uv) pending.add(m);}
   else if(!m.name.startsWith('W4D_')&&m.map&&!original.has(m.name))original.set(m.name,m.map);
  }
 });
 let shared=0;
 for(const m of pending){
  const source=m.name.slice('W4D_E_'.length);
  if(source==='mirror')continue;
  const t=original.get(source);
  if(!m.map&&t){m.map=t;m.needsUpdate=true;shared++;}
 }
 return shared;
}

