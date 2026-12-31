import os,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from port_mesh import *
from port_a4_shore import build
dest=Path(os.environ['PORT_A_OUT']).resolve();scene=init('东海港 · 岸线工作点 A4.1');materials();build();bpy.context.view_layer.update()
bpy.ops.export_scene.gltf(filepath=str(dest/'port-a41-shore.glb'),export_format='GLB',export_yup=True,export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_animations=False,export_image_format='AUTO',export_texcoords=True,export_extras=True)
bpy.ops.wm.save_as_mainfile(filepath=str(dest/'port-a41-shore.blend'),compress=True)
print('A41',len(bpy.data.meshes),sum(len(m.polygons) for m in bpy.data.meshes))