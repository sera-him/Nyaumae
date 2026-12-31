"""Reopen .blend and compare every Qichao source vertex, triangle, color and light record."""
import bpy,json,sys,pathlib,numpy as np
root,dest=map(lambda x:pathlib.Path(x).resolve(),sys.argv[sys.argv.index('--')+1:]);bpy.ops.wm.open_mainfile(filepath=str(dest))
meta=json.loads((root/'geometry.json').read_text());assert bpy.context.scene['source_lit_sha256']==meta['litSha256'];assert bpy.context.scene['scope']==meta['scope']
items={o.get('source_batch_index'):o for o in bpy.data.objects if o.type=='MESH' and 'source_batch_index' in o}
assert len(items)==len(meta['entries'])
vcount=tcount=0
def source(b,k,d,s):
 return np.fromfile(root/b['files'][k]['file'],dtype=d).reshape(s)
for b in meta['entries']:
 o=items[b['index']];m=o.data;n=b['vertices'];t=b['triangles']
 assert len(m.vertices)==n and len(m.polygons)==t and len(m.loops)==t*3 and o.name==b['name'],b['name']
 arr=np.empty((n,3),dtype='f4');m.vertices.foreach_get('co',arr.ravel())
 p=source(b,'position','<f4',(n,3))-np.array(b['pivot'],dtype='f4')
 p=p[:,[0,2,1]]*np.array([1,-1,1],dtype='f4')
 assert np.array_equal(p,arr),('vertices',b['name'])
 inds=np.empty((t,3),dtype='i4');m.loops.foreach_get('vertex_index',inds.ravel())
 assert np.array_equal(inds,source(b,'triangle','<u4',(t,3))),('indices',b['name'])
 paint=source(b,'paint_kind','<f4',(n,4))
 color=np.empty((n,4),dtype='f4');m.color_attributes['qichao_paint'].data.foreach_get('color',color.ravel())
 assert np.array_equal(color[:,:3],paint[:,:3]) and np.all(color[:,3]==1),('paint',b['name'])
 kind=np.empty(n,dtype='f4');m.attributes['qichao_material_kind'].data.foreach_get('value',kind)
 assert np.array_equal(kind,paint[:,3]),('material',b['name'])
 m.color_attributes['qichao_irradiance'].data.foreach_get('color',color.ravel())
 assert np.array_equal(color,source(b,'irradiance','u1',(n,4)).astype('f4')/255),('light',b['name'])
 m.attributes['qichao_source_normal'].data.foreach_get('vector',arr.ravel())
 ns=source(b,'normal','<f4',(n,3))[:,[0,2,1]]*np.array([1,-1,1],dtype='f4')
 assert np.array_equal(ns,arr),('normals',b['name'])
 assert np.allclose(o.location,(b['pivot'][0],-b['pivot'][2],b['pivot'][1]),rtol=0,atol=1e-5)
 assert o['source_mode']==b['mode']
 vcount+=n;tcount+=t
assert vcount==meta['totalVertices'] and tcount==meta['totalTriangles']
assert len(bpy.data.collections['Route reference • do not export as models'].objects)==len(meta['nodes'])+len(meta['walk'])
print('PASS: reopened',len(items),'original batch meshes;',vcount,'exact vertices;',tcount,'exact indices; paint/kind/light/normals/pivots exact; route guides',len(meta['walk']))
