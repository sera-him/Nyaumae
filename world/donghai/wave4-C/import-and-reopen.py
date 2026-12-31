import bpy,sys,json,hashlib
from pathlib import Path
args=sys.argv[sys.argv.index('--')+1:];mode,source,dest=args
s=Path(source).resolve();d=Path(dest).resolve()
if mode=='import':
 assert not d.exists();bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(s))
 for im in bpy.data.images:
  if im.source=='FILE' and im.has_data and not im.packed_file:im.pack()
 bpy.ops.wm.save_as_mainfile(filepath=str(d),compress=True)
else:
 bpy.ops.wm.open_mainfile(filepath=str(s));meshes=[o for o in bpy.data.objects if o.type=='MESH'];report={'meshCount':len(meshes),'names':sorted(o.name for o in meshes),'vertexCount':sum(len(o.data.vertices) for o in meshes),'packedImages':[{'name':i.name,'dimensions':list(i.size)} for i in bpy.data.images if i.packed_file]}
 assert len(meshes)>=36 and any(i['name']=='W4C_A_annex_atlas' for i in report['packedImages']);assert all(n in report['names'] for n in ['W4C_A_DoorLeft','W4C_A_FridgeLeft','W4C_A_Receipt','W4C_A_BasketLift','W4C_A_OdenSteam'])
 d.write_text(json.dumps(report,indent=2,ensure_ascii=False));print('reopened',len(meshes),report['vertexCount'],report['packedImages'])
