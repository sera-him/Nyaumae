"""Headless Blender 4.x import of one disjoint family of the original native Qichao mesh buffers.
No manual geometry substitutions. Runtime JS is authoritative; Blender file is edit/reference geometry.
Usage: blender -b --factory-startup --python import-family.py -- <export dir> <new .blend>
"""
import bpy,numpy as np, json, sys, pathlib, hashlib, math
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:]
root,dest=map(pathlib.Path,args)
root=root.resolve();dest=dest.resolve()
assert not dest.exists(), 'Refusing to overwrite existing Blender source'
meta=json.loads((root/'geometry.json').read_text())
# Factory startup has only the default camera/light/cube. Clear these in this new scene.
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
scene.unit_settings.length_unit='METERS'
scene['source_revision']=meta['source']
scene['source_coordinate_system']=meta['coordinate']
scene['scope']=meta['scope']
scene['geometry_count']=len(meta['entries'])
scene['edit_warning']='Mesh edit reference, original runtime procedural JavaScript stays authoritative. Do not replace lit.bin following geometry changes, rebake source. WebGL custom shading/animations are not rendered by this Blender approximation.'
scene['source_lit_sha256']=meta['litSha256']
scene['source_triangles']=meta['totalTriangles']
def collection(label,parent=None):
 c=bpy.data.collections.new(label);(parent or scene.collection).children.link(c);return c
all_models=collection(meta['group']+' • exact recovered geometry')
cols={}
def cat(n):
 key=n.split(' / ',1)[0] if ' / ' in n else 'Original authored assemblies'
 if key not in cols:cols[key]=collection(key,all_models)
 return cols[key]

# Source shader uses paint RGB as a nonlinear pigment, with a per-vertex material kind.
# Keep immutable numerical paint and irradiance attributes, plus an approximate viewport material.
mat=bpy.data.materials.new('Qichao original pigment • approximate Blender preview');mat.use_nodes=True
nodes=mat.node_tree.nodes
links=mat.node_tree.links
bs=nodes.get('Principled BSDF')
vc=nodes.new('ShaderNodeVertexColor');vc.layer_name='qichao_paint';vc.label='Recovered paint RGB (original shader input)'
gm=nodes.new('ShaderNodeGamma');gm.inputs['Gamma'].default_value=2;gm.label='Approximate nonlinear pigment'
links.new(vc.outputs['Color'],gm.inputs['Color']);links.new(gm.outputs['Color'],bs.inputs['Base Color'])
bs.inputs['Roughness'].default_value=.74
mat.diffuse_color=(.55,.58,.59,1)
def data(b,key,dtype,shape):
 f=b['files'][key];p=root/f['file'];raw=p.read_bytes()
 assert len(raw)==f['bytes'] and hashlib.sha256(raw).hexdigest()==f['sha256'],p
 return np.frombuffer(raw,dtype=dtype).reshape(shape).copy()
def coord(a):return a[:,[0,2,1]]*np.array([1,-1,1],dtype='f4')
def coord1(a):return (float(a[0]),-float(a[2]),float(a[1]))
for b in meta['entries']:
 n,m=b['vertices'],b['triangles']
 verts=data(b,'position','<f4',(n,3))
 norm=data(b,'normal','<f4',(n,3))
 pigment=data(b,'paint_kind','<f4',(n,4))
 tris=data(b,'triangle','<u4',(m,3))
 lit=data(b,'irradiance','u1',(n,4)).astype('f4')/255
 assert np.all(np.isfinite(verts)) and np.max(tris)<n and np.all(np.isfinite(norm)),b['name']
 pos=coord(verts-np.array(b['pivot'],dtype='f4'))
 mesh=bpy.data.meshes.new(b['name'])
 mesh.vertices.add(n);mesh.vertices.foreach_set('co',np.ascontiguousarray(pos).ravel())
 mesh.loops.add(m*3);mesh.loops.foreach_set('vertex_index',tris.astype('i4').ravel())
 mesh.polygons.add(m);mesh.polygons.foreach_set('loop_start',np.arange(0,m*3,3,dtype='i4'));mesh.polygons.foreach_set('loop_total',np.full(m,3,dtype='i4'))
 mesh.update(calc_edges=True,calc_edges_loose=True)
 # Normals retained as independent point attribute; generated triangles use custom normals when non-zero.
 norms=coord(norm)
 a=mesh.attributes.new(name='qichao_source_normal',type='FLOAT_VECTOR',domain='POINT')
 a.data.foreach_set('vector',np.ascontiguousarray(norms).ravel())
 lengths=np.linalg.norm(norms,axis=1)
 nz=lengths>1.e-8
 norms[nz]/=lengths[nz,None]
 mesh.normals_split_custom_set_from_vertices(norms.tolist())
 mesh.polygons.foreach_set('use_smooth',np.ones(m,dtype=np.bool_))
 a=mesh.color_attributes.new(name='qichao_paint',type='FLOAT_COLOR',domain='POINT')
 raw=pigment.copy();raw[:,3]=1
 a.data.foreach_set('color',raw.ravel())
 a=mesh.attributes.new(name='qichao_material_kind',type='FLOAT',domain='POINT')
 a.data.foreach_set('value',np.ascontiguousarray(pigment[:,3]))
 a=mesh.color_attributes.new(name='qichao_irradiance',type='FLOAT_COLOR',domain='POINT')
 a.data.foreach_set('color',lit.ravel())
 mesh.materials.append(mat)
 obj=bpy.data.objects.new(b['name'],mesh);cat(b['name']).objects.link(obj)
 obj.location=coord1(b['pivot'])
 obj['source_batch_index']=b['index'];obj['source_mode']=b['mode'];obj['source_pivot_yup']=b['pivot'];obj['source_vertices']=n;obj['source_triangles']=m
 print('mesh',b['index'],b['name'],n,m,flush=True)
# Exact existing route control points in nonrendering guide collection (not extra game geometry).
guides=collection('Route reference • do not export as models')
guides.hide_render=True
for key,(x,z) in meta['nodes'].items():
 o=bpy.data.objects.new(key,None);o.empty_display_type='PLAIN_AXES';o.empty_display_size=.8;o.location=(x,-z,.08);guides.objects.link(o)
for route in meta['walk']:
 c=bpy.data.curves.new(route['a']+' → '+route['b'],'CURVE');c.dimensions='3D'
 s=c.splines.new('POLY');s.points.add(len(route['points'])-1)
 for p,(x,z) in zip(s.points,route['points']):p.co=(x,-z,.08,1)
 o=bpy.data.objects.new(c.name,c);guides.objects.link(o);o.hide_render=True
guides.hide_viewport=True
# Source plaque geometry is procedural Canvas in WebGL; metadata retained as nonrendering anchors.
sg=collection('Source plaque anchors • reference only');sg.hide_render=True;sg.hide_viewport=True
for l in meta['labels']:
 o=bpy.data.objects.new(l['title'],None);o.empty_display_type='PLAIN_AXES';o.empty_display_size=.35;o.location=coord1(l['p']);o['title']=l['title'];o['small']=l.get('small','');o['source_yaw']=l['a'];o['width']=l['width'];o['height']=l['height'];sg.objects.link(o)
# Useful opening orthographic vantage, without duplicating any model.
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':
   sp=area.spaces.active;sp.clip_end=3500;sp.clip_start=.05
   lo,hi=meta['bounds'];center=[(a+b)*.5 for a,b in zip(lo,hi)];sp.region_3d.view_location=Vector(coord1(center));sp.region_3d.view_distance=max(20.,max(b-a for a,b in zip(lo,hi))*1.3)
   sp.region_3d.view_rotation=Vector((0.57,-1.05,1.4)).to_track_quat('Z','Y')
   sp.shading.color_type='VERTEX'
scene.world=bpy.data.worlds.new('Preview neutral sky');scene.world.use_nodes=True
dest.parent.mkdir(parents=True,exist_ok=True)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(dest),compress=True)
print('SAVED',dest,'meshes',len(meta['entries']), 'vertices',meta['totalVertices'],'triangles',meta['totalTriangles'],flush=True)
