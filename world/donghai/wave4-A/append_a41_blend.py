import os,sys,hashlib,bpy
from pathlib import Path
src,out=map(lambda x:Path(x).resolve(),sys.argv[sys.argv.index('--')+1:]);assert not out.exists()
assert hashlib.sha256(src.read_bytes()).hexdigest()=='b191ed0ca4425ef885296b195a92c6b92514686b635e63b71703ac30cd176a8f'
if bpy.app.version[:2]<(4,5) and os.environ.get('PORT_A_DISPOSABLE_43_QA')!='1':raise RuntimeError('Never downgrade actual production source')
old=set(bpy.data.objects.keys());assert 'PortA_StoneBench_1144_1344'in old and 'PortA2_EmptyStack_0733'in old
mats={m.name:m for m in bpy.data.materials}
with bpy.data.libraries.load(str(src))as (fr,to):
 names=[n for n in fr.objects if n.startswith('PortA4_')];assert len(names)==18 and not old.intersection(names);to.objects=names
for ob in to.objects:
 assert ob.type=='MESH' and len(ob.data.polygons)>0;bpy.context.scene.collection.objects.link(ob)
 for s in ob.material_slots:
  mat=s.material
  if mat:
   original=mats.get(mat.name.rsplit('.',1)[0],mats.get(mat.name));assert original is not None;s.material=original
assert all(bpy.data.objects.get(n)for n in old)
bpy.context.preferences.filepaths.save_version=0;bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True)
print('Append preserved',len(old),'old +',len(names),'new mesh objects')
