// Recycle original residence texture handles for D2 physical extras. No repeated embedded images.
export function shareStorageMaps(root){
 const originals=new Map(),extras=[];
 root.traverse(obj=>{if(!obj.isMesh)return;let tag='';
 for(let p=obj;p;p=p.parent){if(p.name.startsWith('D2_')){tag='d2';break}if(p.name.startsWith('D_')){tag='d1';break}}
 for(const mat of Array.isArray(obj.material)?obj.material:[obj.material]){
 if(tag==='d2'&&obj.geometry.attributes.uv)extras.push(mat);
 else if(!tag&&mat.map&&!originals.has(mat.name))originals.set(mat.name,mat.map);
 }});
 let count=0;for(const mat of new Set(extras)){const map=originals.get(mat.name);if(map&&!mat.map){mat.map=map;mat.needsUpdate=true;count++}}return count;
}
export function storageSheltered(x,z){return (x>-10.52&&x<-6.34&&z>-3.88&&z<-.66)||(x>5.69&&x<7.08&&z> -1.74&&z<-.52)||(x>7.31&&x<10.45&&z>-2.10&&z<-.65)||(x>-1.26&&x<1.13&&z>.14&&z<1.63)}

