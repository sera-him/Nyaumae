"""Small metre-based Blender workshop for the Donghai neighbourhood.

Model geometry stays editable by element in the .blend, without requiring plug-ins.
Axes in the design scripts match Three.js. Surface noise is in physical units.
"""
import bpy
import sys
from pathlib import Path
from math import sin,cos,pi,atan2,hypot,sqrt,radians
from mathutils import Vector,Matrix
from contextlib import contextmanager
from random import Random
from functools import lru_cache
from collections import defaultdict

ROOT = Path(__file__).resolve().parents[2]
WORK = ROOT / 'tmp/donghai'
TILES = WORK / 'textures'
MODEL = ROOT / 'public/local-scene/donghai'
SOURCE = ROOT / 'world/donghai'
PROOF = ROOT / 'docs/donghai'
for folder in [WORK,MODEL,SOURCE,PROOF]: folder.mkdir(parents=True, exist_ok=True)

rng = Random(2751)
U = rng.uniform
choose = rng.choice
tau = 2*pi
clay=0xb45d43
red=0xb94a34
ivory=0xffefc8
jade=0x347574
leaf=0x549174
brass=0xd3a05c
walnut=0x865237
honey=0xd7995d
wheat=0xf0c48a
paper=0xfff6df
ink=0x233a47
iron=0x3a525c
silver=0xadbfba
rust=0x9b4d30
slate=0x475967
stone=0xc1b7a3
blue=0x406b8b
navy=0x203b52
sky=0x96cbd3
white=0xfbf7ed
black=0x152834
# surface -> texture, horizontal repeat length, roughness, metal, opacity
PBR={
 'wood':('camphor',.79,.56,0,1),
 'wall':('stucco',2.14,.87,0,1),
 'stone':('granite',.89,.79,0,1),
 'polish':('granite',.89,.36,.03,1),
 'paint':('enamel',.74,.52,.08,1),
 'fabric':('linen',.48,.91,0,1),
 'paper':('mulberry',.35,.84,0,1),
 'metal':('iron',.41,.38,.62,1),
 'bark':('bark',.92,.97,0,1),
 'glaze':(None,1,.24,.07,1),
 'glass':(None,1,.18,.12,.19),
 'print':('paperwork',1,.72,0,1),
 'light':(None,1,.31,.04,1),
 'matte':(None,1,.83,0,1),
}

@lru_cache(None)
def srgb(h):
    def lin(a):
        c=a/255
        return c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4
    return tuple(lin((h>>i)&255) for i in [16,8,0])+(1.,)

def tint(h,f):
    return sum(min(255,round(((h>>i)&255)*f))<<i for i in (16,8,0))
def vec(p):
    return Vector((p[0],-p[2],p[1]))

@lru_cache(None)
def material(code):
    name=code.split(':')[0]
    tile,scale,rough,metal,alpha=PBR[name]
    mat=bpy.data.materials.new(code)
    mat.use_nodes=True
    mat.use_backface_culling=False
    tree=mat.node_tree
    bs=tree.nodes.get('Principled BSDF')
    bs.inputs['Roughness'].default_value=rough
    bs.inputs['Metallic'].default_value=metal
    bs.inputs['Alpha'].default_value=alpha
    if alpha<1:
        mat.surface_render_method='BLENDED'
        mat.use_transparency_overlap=False
    if name=='light':
        bs.inputs['Emission Color'].default_value=(1,.62,.29,1)
        bs.inputs['Emission Strength'].default_value=1.2
    vc=tree.nodes.new('ShaderNodeVertexColor')
    vc.layer_name='Pigment'
    vc.location=(-590,100)
    source=vc.outputs['Color']
    if tile:
        tex=tree.nodes.new('ShaderNodeTexImage')
        tex.location=(-650,420)
        file=TILES/(tile+('.png' if tile=='paperwork' else '.jpg'))
        if not file.exists():
            raise FileNotFoundError('Run python scripts/donghai/surfaces.py first. '+str(file))
        tex.image=bpy.data.images.load(str(file),check_existing=True)
        if not tex.image.packed_file:tex.image.pack()
        mix=tree.nodes.new('ShaderNodeMixRGB')
        mix.blend_type='MULTIPLY'
        mix.inputs[0].default_value=1
        mix.location=(-210,340)
        tree.links.new(tex.outputs['Color'],mix.inputs[1])
        tree.links.new(source,mix.inputs[2])
        source=mix.outputs[0]
        if tile!='paperwork':
            bump=tree.nodes.new('ShaderNodeBump')
            bump.inputs['Strength'].default_value=.21
            bump.inputs['Distance'].default_value=.006 if name in ('wall','stone','bark') else .0008
            bump.location=(-200,-220)
            tree.links.new(tex.outputs['Color'],bump.inputs['Height'])
            tree.links.new(bump.outputs['Normal'],bs.inputs['Normal'])
    tree.links.new(source,bs.inputs['Base Color'])
    return mat

def setup(title):
    global scene
    bpy.ops.wm.read_factory_settings(use_empty=True)
    material.cache_clear()
    scene=bpy.context.scene
    scene.name=title
    scene.render.engine='CYCLES'
    scene.render.threads_mode='FIXED'
    scene.render.threads=2
    scene.cycles.max_bounces=4
    scene.cycles.diffuse_bounces=2
    scene.cycles.transparent_max_bounces=8
    scene.cycles.use_denoising=True
    scene.cycles.samples=8
    scene.render.resolution_percentage=100
    scene.render.resolution_x,scene.render.resolution_y=1280,800
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    scene.world=bpy.data.worlds.new('Haze')
    scene.world.use_nodes=True
    back=scene.world.node_tree.nodes.get('Background')
    back.inputs['Color'].default_value=(.55,.73,1,1)
    back.inputs['Strength'].default_value=.62
    scene.unit_settings.system='METRIC'
    bpy.context.preferences.filepaths.save_version=0
    return scene

def link(obj,parent=None):
    scene.collection.objects.link(obj)
    if parent: obj.parent=parent
    return obj

def node(name,origin=(0,0,0),parent=None):
    o=link(bpy.data.objects.new(name,None),parent)
    o.empty_display_type='PLAIN_AXES'
    o.empty_display_size=.18
    o.location=vec(origin)
    return o

def rotation(yaw=0,tilt=0,roll=0):
    return Matrix.Rotation(yaw,4,'Y') @ Matrix.Rotation(tilt,4,'X') @ Matrix.Rotation(roll,4,'Z')

class Mesh:
    """A modelling batch. UVs are planar per face unless a printed rectangle is supplied."""
    def __init__(self,name,origin=(0,0,0),parent=None):
        self.name=name
        self.origin=Vector(origin)
        self.parent=parent
        self.M=Matrix.Identity(4)
        self.verts=[]
        self.faces=[]
        self.tones=[]
        self.groups=[]
        self.overrides={}
        self.smooth=set()
        self.mats={}
    @contextmanager
    def transform(self,at=(0,0,0),yaw=0,tilt=0,roll=0):
        old=self.M
        self.M=old @ Matrix.Translation(at) @ rotation(yaw,tilt,roll)
        try: yield self
        finally: self.M=old
    def shape(self,pts,faces,c,kind='paint',smooth=False,uv=None):
        start=len(self.verts)
        if isinstance(c,int): self.tones.extend([srgb(c)]*len(pts))
        else: self.tones.extend(srgb(k) for k in c)
        verts=[self.M @ Vector(p) - self.origin for p in pts]
        self.verts.extend(verts)
        mat=self.mats.setdefault(kind,len(self.mats))
        for f in faces:
            idx=len(self.faces)
            if smooth: self.smooth.add(idx)
            if uv: self.overrides[idx]=[uv[i] for i in f]
            self.faces.append(tuple(start+i for i in f))
            self.groups.append(mat)
    def box(self,x,y,z,w,h,d,c,kind='paint',bevel=0):
        # A chamfered cuboid uses three unique edge points at each corner.
        s=[w*.5,h*.5,d*.5]
        b=min(*s,bevel)*.97
        signs=[(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),
               (-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]
        sides=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(7,6,2,3),(4,7,3,0),(1,2,6,5)]
        if b<=0:
            pts=[(x+a*s[0],y+e*s[1],z+f*s[2]) for a,e,f in signs]
            return self.shape(pts,sides,c,kind)
        pts=[];fs=[];edges={}
        for i,p in enumerate(signs):
            for j in range(3):
                pts.append(tuple(o+p[k]*(s[k]-(0 if j==k else b)) for k,o in enumerate([x,y,z])))
            tri=[i*3,i*3+1,i*3+2]
            fs.append(tri if p[0]*p[1]*p[2]>0 else tri[::-1])
        for n,side in enumerate(sides):
            axis=2-n//2
            fs.append([i*3+axis for i in side])
            for i,j in zip(side,side[1:]+side[:1]):
                if (j,i) in edges:
                    other=edges[(j,i)]
                    fs.append([j*3+axis,i*3+axis,i*3+other,j*3+other])
                else:edges[(i,j)]=axis
        self.shape(pts,fs,c,kind)
    def grid(self,nu,nv,position,c,kind='paint',smooth=True,flip=False,uv=None):
        pts=[];fs=[];cols=[];coords=[]
        for j in range(nv+1):
            for i in range(nu+1):
                a,b=i/nu,j/nv
                pts.append(position(a,b))
                cols.append(c(a,b) if callable(c) else c)
                if uv: coords.append(uv(a,b))
                if i and j:
                    k=j*(nu+1)+i
                    face=(k-nu-2,k-nu-1,k,k-1)
                    fs.append(face[::-1] if flip else face)
        self.shape(pts,fs,cols,kind,smooth,coords)
    def stamp(self,x,y,z,w,h,rect,c=0xffffff,bend=0,turn=False):
        a,b,r,t=rect
        def xy(u,v):
            return (x+w*(u-.5),y+h*(v-.5),z+bend*((u-.5)*2)**4)
        self.grid(8 if bend else 1,1,xy,c,'print',False,turn,
                  lambda u,v:((a+2+(r-4)*u)/1536,1-(b+2+(t-4)*(1-v))/1536))
    def sweep(self,path,r,c,kind='metal',n=8,caps=True,smooth=True,loop=False):
        # Parallel transport avoids seams at vertical turns in ropes, straps and springs.
        path=[Vector(p) for p in path]
        m=len(path)
        rs=[r]*m if not isinstance(r,(list,tuple)) else r
        cols=[];pts=[];fs=[]
        e=None
        for j,p in enumerate(path):
            a=path[(j+1)%m] if loop or j+1<m else p
            b=path[j-1] if loop or j>0 else p
            axis=(a-b).normalized()
            if e is None:e=axis.orthogonal().normalized()
            f=axis.cross(e).normalized()
            if f.length<.001:
                e=axis.orthogonal().normalized()
                f=axis.cross(e).normalized()
            e=f.cross(axis).normalized()
            for i in range(n):
                pts.append(p+rs[j]*(e*cos(tau*i/n)+f*sin(tau*i/n)))
                cols.append(c[j] if isinstance(c,(list,tuple)) else c)
                if j or loop:
                    u=(j-1)%m*n;v=j*n
                    k=(i+1)%n
                    fs.append((u+i,u+k,v+k,v+i))
        self.shape(pts,fs,cols,kind,smooth)
        if caps and not loop:
            for j in [0,m-1]:
                self.shape(pts[n*j:n*j+n],[list(range(n))[::1 if j else -1]],cols[n*j],kind)
    def rod(self,a,b,r,c,kind='metal',n=10,r2=None):
        self.sweep([a,b],r if r2 is None else [r,r2],c,kind,n)
    def ring(self,x,y,z,r,s,c,kind='metal',plane='xy',n=22,m=6):
        pts=[]
        for i in range(n):
            a,b=r*cos(i*tau/n),r*sin(i*tau/n)
            pts.append((x+a,y,z+b) if plane=='xz' else (x,y+a,z+b) if plane=='yz' else (x+a,y+b,z))
        self.sweep(pts,s,c,kind,m,False,True,True)
    def turn(self,x,y,z,profile,c,kind='paint',n=24,aspect=1):
        # Revolve a profile, bottom to top (height, radius). Returning profiles give hollow vessels.
        pts=[];faces=[];cols=[]
        for j,(h,r) in enumerate(profile):
            for i in range(n):
                a=i*tau/n
                pts.append((x+r*cos(a),y+h,z-r*sin(a)*aspect))
                cols.append(c[j] if type(c)==list else c)
                if j:
                    p=(j-1)*n;q=j*n;k=(i+1)%n
                    faces.append((p+i,p+k,q+k,q+i))
        self.shape(pts,faces,cols,kind,True)
    def orb(self,x,y,z,rx,ry,rz,c,kind='glaze',n=12,m=7):
        self.turn(x,y,z,[(ry*sin(t),rx*max(.001,cos(t))) for t in [pi*(k/m-.5) for k in range(m+1)]],c,kind,n,rz/rx)
    def finish(self):
        if not self.verts:raise ValueError('Empty '+self.name)
        geo=bpy.data.meshes.new(self.name)
        geo.from_pydata([vec(v) for v in self.verts],[],self.faces)
        geo.update()
        active=geo.color_attributes.new(name='Pigment',type='BYTE_COLOR',domain='POINT')
        active.data.foreach_set('color',[a for col in self.tones for a in col])
        geo.color_attributes.active_color=active
        geo.color_attributes.render_color_index=0
        uv=geo.uv_layers.new(name='Meters')
        scales=[]
        for kind in self.mats:
            geo.materials.append(material(kind))
            scales.append(1/PBR[kind.split(':')[0]][1])
        tex=[]
        for i,f in enumerate(geo.polygons):
            f.material_index=self.groups[i]
            if i in self.smooth:f.use_smooth=True
            if i in self.overrides:
                for pair in self.overrides[i]:tex.extend(pair)
                continue
            normal=f.normal
            axis=max((0,1,2),key=lambda k:abs(normal[k]))
            scale=scales[self.groups[i]]
            # Dominant-axis projection in the original local coordinate system.
            for index in self.faces[i]:
                x,y,z=self.verts[index]
                a,b=((z,y),(x,y),(x,-z))[axis]
                tex.extend((a*scale,b*scale))
        uv.data.foreach_set('uv',tex)
        obj=link(bpy.data.objects.new(self.name,geo),self.parent)
        obj.location=vec(self.origin)
        return obj

def area(name,at,aim,power,width,color=(1,.83,.62),kind='AREA'):
    data=bpy.data.lights.new(name,kind)
    data.energy=power
    if kind=='AREA':data.shape='DISK';data.size=width
    if kind=='SUN':data.angle=width
    data.color=color
    ob=link(bpy.data.objects.new(name,data))
    ob.location=vec(at)
    ob.rotation_euler=(vec(aim)-ob.location).to_track_quat('-Z','Y').to_euler()
    return ob

def camera(name,at,aim,lens=36):
    c=bpy.data.cameras.new(name)
    c.lens=lens
    c.clip_start=.016
    ob=link(bpy.data.objects.new(name,c))
    ob.location=vec(at)
    ob.rotation_euler=(vec(aim)-ob.location).to_track_quat('-Z','Y').to_euler()
    return ob

def save(name,views,light_setup=None):
    bpy.context.view_layer.update()
    # Keep a clean scene graph in GLB. The camera rig and lights stay editable in Blender.
    out=MODEL/(name+'.glb')
    bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,
        export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_texcoords=True,
        export_animations=False,export_extras=True,export_image_format='AUTO',use_renderable=False)
    area('Late sun',(-7,11,7),(0,0,0),3.1,.088,(1,.81,.59),'SUN')
    area('Cloud bounce',(2,10,-1),(0,0,0),600,9,(.7,.86,1))
    if light_setup:light_setup()
    cams={slug:camera(slug,*view) for slug,view in views.items()}
    scene.camera=next(iter(cams.values()))
    for screen in bpy.data.screens:
        for a in screen.areas:
            if a.type=='VIEW_3D':
                a.spaces.active.region_3d.view_perspective='CAMERA'
                a.spaces.active.overlay.show_overlays=False
    bpy.ops.wm.save_as_mainfile(filepath=str(SOURCE/(name+'.blend')),compress=True)
    print('SAVED',out,out.stat().st_size,flush=True)
    if '--draft' in sys.argv:
        scene.render.resolution_percentage=60
        scene.cycles.samples=3
    if '--render' in sys.argv:
        for slug,cam in cams.items():
            if '--view' in sys.argv and slug not in sys.argv[sys.argv.index('--view')+1].split(','):continue
            scene.camera=cam
            path=(WORK if '--draft' in sys.argv else PROOF)/(name+'-'+slug+'.png')
            scene.render.filepath=str(path)
            bpy.ops.render.render(write_still=True)
            print('RENDERED',path,flush=True)
