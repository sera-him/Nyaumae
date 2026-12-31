"""Modelling primitives for Donghai's old market.

Artists work in metres, Y up, looking down -Z. Each named part becomes one
editable Blender mesh, except materials sharing a part stay in separate
slots. Every stroke, chipped edge and hem survives the GLB export.
"""
from contextlib import contextmanager
from functools import lru_cache
from math import sin, cos, pi, tau, sqrt
from pathlib import Path
from random import Random
from collections import defaultdict
import numpy as np
import bpy
from mathutils import Matrix, Vector, Euler

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public/local-scene/donghai/market.glb'
BLEND = ROOT / 'world/donghai/market.blend'
ATLAS = ROOT / 'tmp/donghai/market_atlas.jpg'
PREVIEW = ROOT / 'docs/donghai'
# Coastal paint, oxidised iron, burnt umber and the four fabric dyes.
ink, deep, blue, lake, jade = 0x1d3140,0x254459,0x417593,0x5ba8a1,0x23756e
warm, white, sand, clay, coral = 0xf9e7c2,0xfff9e5,0xe2b37c,0xbb6041,0xcd4e3e
tea, brown, cherry, straw, amber = 0xbd8557,0x6a4533,0x803f34,0xf1cb88,0xf9ae40
slate, metal, rust, zinc, black = 0x54626d,0x85929a,0x8c4a30,0xc8d0c6,0x151f2b
olive,leaf,moss,celery=0x718249,0x397654,0x4e6640,0x9eb958
rng=Random(91855)
uniform, choice=rng.uniform,rng.choice
V=Vector
X,Y,Z=Vector((1,0,0)),Vector((0,1,0)),Vector((0,0,1))
identity=Matrix.Identity(4)
frame=identity.copy()
stack=[]
active='Market'
batches={}
origin={}
style='Paint'
mats={}
collection='Street'
collections={}
groups={}
parents={}
points={}
PI=pi

def setup():
    global scene,atlas
    if not ATLAS.exists():
        raise FileNotFoundError('Run python scripts/donghai/market_atlas.py first')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.name='东海市 · 老街集市'
    scene.unit_settings.system='METRIC'
    scene.unit_settings.scale_length=1
    scene.render.engine='CYCLES'
    scene.cycles.samples=8
    scene.cycles.use_denoising=True
    scene.cycles.max_bounces=4
    scene.cycles.diffuse_bounces=2
    scene.render.resolution_x=1280
    scene.render.resolution_y=816
    scene.render.resolution_percentage=100
    scene.render.threads_mode='FIXED'
    scene.render.threads=2
    scene.view_settings.view_transform='AgX'
    scene.world=bpy.data.worlds.new('Sea air')
    scene.world.use_nodes=True
    scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.49,.64,.79,1)
    scene.world.node_tree.nodes.get('Background').inputs[1].default_value=.85
    atlas=bpy.data.images.load(str(ATLAS))
    atlas.pack()
    # Linear roughness, metallic. Lights are switched in-game by material owner.
    for name,rough,m in [('Paint',.72,.03),('Enamel',.36,.20),('Brass',.52,.48),
                         ('Cobble',.84,0),('Road',.91,.03),('Water',.18,.18),
                         ('Lamp',.37,.05),('Shop',.45,0),('Windows',.4,.12),
                         ('Bulb',.42,.09),('Tube',.32,.16),('FaultyTube',.35,.14),
                         ('Skin',.68,0),('Fabric',.88,0),('Rain',.22,.09),
                         ('Damp',.44,0),('Green',.7,0),('Glazing',.28,.025),('Mirror',.16,.31),('Fluorescent',.35,.18)]:
        mat=bpy.data.materials.new('Market_'+name)
        mat.use_nodes=True
        mat.use_backface_culling=False
        t=mat.node_tree
        p=t.nodes.get('Principled BSDF')
        p.inputs['Roughness'].default_value=rough
        p.inputs['Metallic'].default_value=m
        if name=='Glazing':p.inputs['Alpha'].default_value=.18
        vc=t.nodes.new('ShaderNodeVertexColor')
        vc.layer_name='Tint'
        vc.location=(-720,-165)
        tex=t.nodes.new('ShaderNodeTexImage')
        tex.image=atlas
        tex.location=(-720,195)
        mix=t.nodes.new('ShaderNodeMixRGB')
        mix.blend_type='MULTIPLY'
        mix.inputs[0].default_value=1.
        mix.location=(-350,115)
        t.links.new(tex.outputs['Color'],mix.inputs[1])
        t.links.new(vc.outputs['Color'],mix.inputs[2])
        t.links.new(mix.outputs[0],p.inputs['Base Color'])
        mats[name]=mat
    for folder in [OUT.parent, BLEND.parent, PREVIEW]:
        folder.mkdir(exist_ok=True,parents=True)


def at(x=0,y=0,z=0):
    return frame @ Vector((x,y,z))


@contextmanager
def local(x=0,y=0,z=0, yaw=0, roll=0, pitch=0, scale=1):
    """Translate, turn around up, then tilt around the local Z or X axis."""
    global frame
    f=frame
    frame=f @ Matrix.Translation((x,y,z))
    if yaw: frame=frame @ Matrix.Rotation(yaw,4,'Y')
    if roll: frame=frame @ Matrix.Rotation(roll,4,'Z')
    if pitch: frame=frame @ Matrix.Rotation(pitch,4,'X')
    if scale!=1:
        sx,sy,sz=(scale,scale,scale) if isinstance(scale,(int,float)) else scale
        frame=frame @ Matrix.Diagonal((sx,sy,sz,1))
    try:yield
    finally:frame=f


@contextmanager
def part(name, pivot=None, mat='Paint', group=None, parent=None):
    global active,style,collection
    prev=(active,style,collection)
    active=name
    style=mat
    if group: collection=group
    if pivot is not None:
        pivot=at(*pivot)
        if name in origin and (origin[name]-pivot).length>1e-4:
            raise ValueError(f'Moving part {name} has two pivots')
        origin[name]=pivot
    if parent:parents[name]=parent
    try:yield
    finally:active,style,collection=prev


@contextmanager
def finish(mat):
    global style
    prev=style
    style=mat
    try:yield
    finally:style=prev


def loc(p):return (p[0],-p[2],p[1])


@lru_cache(maxsize=8192)
def rgb(c):
    return ((c>>16)&255,(c>>8)&255,c&255,255)


def shade(c,t):
    r,g,b,_=rgb(c)
    return int(min(255,max(r*t,0)))<<16 | int(min(255,max(g*t,0)))<<8 | int(min(255,max(b*t,0)))


def blend(a,b,t):
    r,g,u,_=rgb(a)
    v,w,k,_=rgb(b)
    return int(r+(v-r)*t)<<16 | int(g+(w-g)*t)<<8 | int(u+(k-u)*t)


class Batch:
    def __init__(self,folder):
        self.folder=folder
        self.v=[]
        self.colors=[]
        self.uv=[]
        self.f=[]
        self.smooth=[]
        self.slots=[]
        self.indices=[]

    def build(self,name):
        o=origin.get(name,Vector((0,0,0)))
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata([loc(v-o) for v in self.v], [], self.f)
        for slot in self.slots:mesh.materials.append(mats[slot])
        mesh.polygons.foreach_set('material_index',np.asarray(self.indices,dtype=np.int32))
        mesh.polygons.foreach_set('use_smooth',np.asarray(self.smooth,dtype=bool))
        indices=np.empty(len(mesh.loops),np.int32)
        mesh.loops.foreach_get('vertex_index',indices)
        uv=mesh.uv_layers.new(name='Artwork')
        uv.data.foreach_set('uv',np.asarray(self.uv,dtype='f')[indices].flatten())
        colors=mesh.color_attributes.new(name='Tint',type='BYTE_COLOR',domain='POINT')
        colors.data.foreach_set('color_srgb',(np.asarray(self.colors,dtype='f')/255).flatten())
        mesh.color_attributes.active_color=colors
        mesh.update()
        obj=bpy.data.objects.new(name,mesh)
        if self.folder not in collections:
            folder=bpy.data.collections.new(self.folder)
            scene.collection.children.link(folder)
            collections[self.folder]=folder
        collections[self.folder].objects.link(obj)
        obj.location=loc(o)
        return obj


def geom(verts,faces,c,tex=0,uv=None,smooth=False):
    if active not in batches:batches[active]=Batch(collection)
    q=batches[active]
    if style not in q.slots:q.slots.append(style)
    idx=q.slots.index(style)
    off=len(q.v)
    q.v.extend(frame @ Vector(v) for v in verts)
    if isinstance(c,int):q.colors.extend([rgb(c)]*len(verts))
    else:q.colors.extend(rgb(k) for k in c)
    if uv is None or not tex:q.uv.extend([(1/16,1-1/16)]*len(verts))
    else:
        u0=(tex%8*256+7)/2048
        v0=1-(tex//8*256+249)/2048
        q.uv.extend((u0+u*242/2048,v0+v*242/2048) for u,v in uv)
    for face in faces:
        q.f.append(tuple(off+k for k in face))
        q.indices.append(idx)
        q.smooth.append(smooth)


def quad(a,b,c,d,color,tex=0,uv=None):
    geom((a,b,c,d),[(0,1,2,3)],color,tex,uv or [(0,0),(1,0),(1,1),(0,1)])


def label(x,y,z,w,h,tex,color=0xffffff):
    l,r,t,b=x-w/2,x+w/2,y+h/2,y-h/2
    quad((l,b,z),(r,b,z),(r,t,z),(l,t,z),color,tex)


def slab(x,y,z,w,d,c,tex=0):
    l,r,b,f=x-w/2,x+w/2,z-d/2,z+d/2
    quad((l,y,f),(r,y,f),(r,y,b),(l,y,b),c,tex)


def block(x,y,z,w,h,d,c,tex=0,*,ao=.92):
    """Crisp structural joinery, with a gentle bounce tint at the foot."""
    a,b=x-w/2,x+w/2
    f,g=y-h/2,y+h/2
    l,r=z-d/2,z+d/2
    dark=shade(c,ao)
    v=[(a,f,r),(b,f,r),(b,f,l),(a,f,l),(a,g,r),(b,g,r),(b,g,l),(a,g,l)]
    faces=[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7),(0,3,2,1)]
    if tex:
        geom([v[k] for face in faces for k in face],[(j,j+1,j+2,j+3) for j in range(0,24,4)],
             [dark if k<4 else c for face in faces for k in face],tex,[(0,0),(1,0),(1,1),(0,1)]*6)
    else:geom(v,faces,[dark]*4+[c]*4)


def bridge(rings,n,closed=True):
    return [(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(rings-1) for j in range(n if closed else n-1)]


def bevel(x,y,z,w,h,d,c,r=.012,tex=0):
    """Bevel the top and bottom of a chamfered extrusion."""
    r=max(.0001,min(r,w*.44,d*.44,h*.44))
    a,b,y0,y1=w/2,d/2,y-h/2,y+h/2
    rings=[(y0,r*.65,shade(c,.81)),(y0+r,0,shade(c,.92)),(y1-r,0,c),(y1,r*.65,shade(c,1.06))]
    verts=[];cols=[];uv=[]
    for yy,u,shade_ in rings:
        for xx,zz in [(a-r,b-u),(a-u,b-r),(a-u,-b+r),(a-r,-b+u),
                      (-a+r,-b+u),(-a+u,-b+r),(-a+u,b-r),(-a+r,b-u)]:
            verts.append((x+xx,yy,z+zz))
            cols.append(shade_)
            uv.append((xx/w+.5,(yy-y0)/h))
    geom(verts,bridge(4,8)+[tuple(range(7,-1,-1)),tuple(range(24,32))],cols,tex,uv)


def plane(rows,cols,fn,c,tex=0,smooth=True,flip=False):
    vertices=[];colours=[];uv=[]
    for i in range(rows+1):
        for j in range(cols+1):
            u,v=j/cols,i/rows
            vertices.append(fn(u,v))
            colours.append(c(u,v) if callable(c) else c)
            uv.append((u,v))
    faces=bridge(rows+1,cols+1,False)
    if flip:faces=[f[::-1] for f in faces]
    geom(vertices,faces,colours,tex,uv,smooth)


def profile(x,y,z,levels,c,n=12,tex=0,smooth=True,cap=True,phase=0):
    """Joined horizontal rings. Each row is y, radius-x, radius-z, dx, dz, tint."""
    v=[];cols=[];uv=[]
    k=n+1 if tex else n
    for i,row in enumerate(levels):
        height,r=row[:2]
        span=row[2] if len(row)>2 else r
        offx=row[3] if len(row)>3 else 0
        offz=row[4] if len(row)>4 else 0
        col=row[5] if len(row)>5 else c
        for j in range(k):
            u=j/n
            a=u*tau+phase
            v.append((x+offx+r*sin(a),y+height,z+offz+span*cos(a)))
            cols.append(col)
            uv.append((u,i/(len(levels)-1)))
    f=bridge(len(levels),k,not tex)
    offset=(len(levels)-1)*k
    geom(v,f,cols,tex,uv,smooth)
    if cap:
        for h,flip in [(0,True),(offset,False)]:
            face=tuple(range(n))
            geom(v[h:h+n],[face[::-1] if flip else face],cols[h],tex,
                 [(.5+.49*sin(tau*i/n+phase),.5+.49*cos(tau*i/n+phase)) for i in range(n)])


def lathe(x,y,z,levels,c,n=12,tex=0,smooth=True,cap=True):
    profile(x,y,z,levels,c,n,tex,smooth,cap)


def wheel(x,y,z,r,d,c,n=12,tex=0):
    with local(x,y,z,pitch=pi/2):
        lathe(0,0,0,[(-d/2,r),(d/2,r)],c,n,tex)


def ball(x,y,z,rx,ry,rz,c,n=8,steps=5):
    levels=[]
    for k in range(1,steps+1):
        a=pi*(k/(steps+1)-.5) if steps<4 else pi*.887*((k-1)/(steps-1)-.5)
        levels.append((ry*sin(a)/(cos(pi/(steps+1)) if steps<4 else .984),rx*cos(a),rz*cos(a),0,0,shade(c,.93+.07*sin(a))))
    profile(x,y,z,levels,c,n)


def cord(points,r,c,n=6,loop=False,cap=True,smooth=True):
    """Parallel-transport a strand. No overlapping cylinder ends at bends."""
    pts=[Vector(p) for p in points]
    if len(pts)<2:return
    v=[];cols=[]
    v2=None
    for i,p in enumerate(pts):
        before=pts[i-1 if i or loop else 0]
        after=pts[(i+1)%len(pts)] if i<len(pts)-1 or loop else p
        tangent=((p-before).normalized()+(after-p).normalized()).normalized()
        if v2 is None or abs(tangent.dot(v2))>.94:
            v2=Z if abs(tangent.z)<.9 else X
        u=tangent.cross(v2).normalized()
        v2=u.cross(tangent)
        radius=r[i] if isinstance(r,(list,tuple)) else r
        for j in range(n):
            a=tau*j/n
            v.append(p+(u*sin(a)+v2*cos(a))*radius)
            cols.append(c[i] if isinstance(c,(list,tuple)) else c)
    f=bridge(len(pts),n)
    if loop:
        q=(len(pts)-1)*n
        f.extend((q+j,q+(j+1)%n,(j+1)%n,j) for j in range(n))
    geom(v,f,cols,0,None,smooth)
    if cap and not loop:
        geom(v[:n],[tuple(range(n-1,-1,-1))],cols[0])
        geom(v[-n:],[tuple(range(n))],cols[-1])


def rod(a,b,r,c,n=6):
    cord([a,b],r,c,n)


def hoop(x,y,z,r,tube,c,n=16,axis='y',sides=5):
    a,b=(X,Z) if axis=='y' else (X,Y) if axis=='z' else (Y,Z)
    cord([Vector((x,y,z))+a*(r*sin(tau*k/n))+b*(r*cos(tau*k/n)) for k in range(n)],tube,c,sides,True)


def knot(x,y,z,rad,c):
    for i in range(3):hoop(x,y+i*rad*.49,z,rad,rad*.24,c,7,sides=3)


def flecks(x,y,z,w,h,c,count,size=.014):
    for _ in range(count):
        a,b=x+uniform(-w/2,w/2),y+uniform(-h/2,h/2)
        r=uniform(size*.35,size)
        geom([(a-r,b,z),(a-r*.27,b-r*.6,z),(a+r,b+r*.3,z),(a,b+r*.37,z)],
             [(0,1,2,3)],shade(c,uniform(.7,1.2)))


def finish_geometry():
    objects={}
    for name,batch in batches.items():
        objects[name]=batch.build(name)
    for child,parent in parents.items():
        obj=objects[child]
        node=objects[parent]
        obj.parent=node
        obj.location=loc(origin.get(child,Vector((0,0,0)))-origin.get(parent,Vector((0,0,0))))
    batches.clear()
    bpy.context.view_layer.update()
    return objects


def export():
    bpy.ops.export_scene.gltf(filepath=str(OUT),export_format='GLB',export_yup=True,
                              export_texcoords=True,export_normals=True,
                              export_vertex_color='ACTIVE',export_all_vertex_colors=False,
                              export_image_format='AUTO',export_animations=False,export_cameras=False,export_lights=False)
    tris=sum(sum(len(p.vertices)-2 for p in obj.data.polygons) for obj in scene.objects if obj.type=='MESH')
    meshes=sum(len(o.data.materials) for o in scene.objects if o.type=='MESH')
    print('Old market:',len(scene.objects),'objects',meshes,'draws',tris,'triangles',OUT.stat().st_size,'bytes',flush=True)


def light(name,position,target,kind,watts,radius,color):
    l=bpy.data.lights.new(name,kind)
    l.energy=watts
    if kind=='AREA':l.shape='DISK';l.size=radius
    if kind=='SUN':l.angle=radius
    if kind=='POINT':l.shadow_soft_size=radius
    l.color=color
    source=bpy.data.objects.new(name,l)
    scene.collection.objects.link(source)
    source.location=loc(position)
    source.rotation_euler=(Vector(loc(target))-source.location).to_track_quat('-Z','Y').to_euler()
    return source


def camera(name,position,target,lens):
    camera=bpy.data.cameras.new(name)
    camera.lens=lens
    camera.clip_start=.025
    camera.clip_end=180
    obj=bpy.data.objects.new(name,camera)
    scene.collection.objects.link(obj)
    obj.location=loc(position)
    obj.rotation_euler=(Vector(loc(target))-obj.location).to_track_quat('-Z','Y').to_euler()
    return obj


def night_studio(enabled):
    """Use the same luminaire colours as the real-time controller for late views."""
    scene.world.node_tree.nodes.get('Background').inputs[1].default_value=.092 if enabled else .85
    bpy.data.lights['Late afternoon'].energy=.11 if enabled else 3.3
    bpy.data.lights['Sky bounce'].energy=87 if enabled else 480
    for node in ['Vendor','Buyer']:
        bpy.data.objects[node].hide_render=enabled
        for child in bpy.data.objects[node].children_recursive:child.hide_render=enabled
    for name,tint,energy in [('Tube',(1,.105,.023,1),3),('FaultyTube',(1,.74,.35,1),2.2),
                             ('Bulb',(1,.54,.13,1),4.2),('Shop',(1,.63,.26,1),1.6),
                             ('Lamp',(1,.58,.17,1),2.2),('Windows',(1,.46,.13,1),.14)]:
        p=mats[name].node_tree.nodes.get('Principled BSDF')
        p.inputs['Emission Color'].default_value=tint
        p.inputs['Emission Strength'].default_value=energy if enabled else 0
    for name,pos,watts,spectrum in [('Quay lamp',(-1.952,3.48,8.27),170,(1,.61,.26)),
                                   ('Noodle cart',(1.35,1.89,2.52),57,(1,.55,.23)),
                                   ('Bender',(3.38,2.79,4.35),36,(1,.17,.05))]:
        if not bpy.data.objects.get(name):light(name,pos,(0,0,0),'POINT',0,.35,spectrum)
        bpy.data.lights[name].energy=watts if enabled else 0

def studio(views,render=(),size=1152,samples=6,save=True):
    light('Late afternoon',(4,13,13),(0,0,0),'SUN',3.3,.15,(1,.81,.59))
    light('Sky bounce',(-4,6,-5),(0,0,0),'AREA',480,8,(.57,.78,1))
    for s in (-1,1):light('Ceiling '+str(s),(s*6.18,2.91,6.64),(0,0,0),'POINT',67,.27,(1,.86,.67))
    ceiling=mats['Fluorescent'].node_tree.nodes.get('Principled BSDF')
    ceiling.inputs['Emission Color'].default_value=(1,.9,.69,1)
    ceiling.inputs['Emission Strength'].default_value=1.55
    cameras={name:camera(name,*params) for name,params in views.items()}
    scene.camera=next(iter(cameras.values()))
    bpy.context.preferences.filepaths.save_version=0
    if save:
        bpy.ops.wm.save_as_mainfile(filepath=str(BLEND),compress=True)
    scene.cycles.samples=samples
    scene.render.resolution_x=size
    scene.render.resolution_y=round(size*.64)
    for name in render:
        night_studio(name in ("night","evening"))
        scene.camera=cameras[name]
        scene.render.filepath=str(PREVIEW/f'market-{name}.png')
        bpy.ops.render.render(write_still=True)

