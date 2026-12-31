"""Workshop for the Donghai fishing quays. Blender 4.5 LTS, units in metres.

The public drawing API uses glTF's right-handed X / height / Z. No helper
objects, cameras, or world geometry are ever exported with a district.
"""
import bpy
import math
import random
import sys
import numpy as np
from contextlib import contextmanager
from functools import lru_cache
from math import sin, cos, pi, sqrt, exp, atan2, tau
from mathutils import Matrix, Vector as V
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / 'world/donghai'
OUT = ROOT / 'public/local-scene/donghai'
PREVIEW = ROOT / 'docs/donghai'
TMP = ROOT / 'tmp/donghai'
for folder in (SRC, OUT, PREVIEW, TMP):
    folder.mkdir(parents=True, exist_ok=True)
rng = random.Random(185)
u = rng.uniform
pick = rng.choice
X, Y, Z = V((1, 0, 0)), V((0, 1, 0)), V((0, 0, 1))

# Enamel, lead, tar, faded sea greens, hinoki and madder.
ink, navy, blue, sea, surf = 0x162b37, 0x274756, 0x366888, 0x147a7c, 0x6ac1b3
jade, mint, kelp, weed, moss = 0x126761, 0x90c9b7, 0x424e37, 0x7b813b, 0x879760
coral, ochre, gold, chalk, linen = 0xdc5139, 0xe89043, 0xf6ba51, 0xffedd2, 0xe7dcc2
salt, ash, shell, sand, muddy = 0xf2ecda, 0x8d9ea1, 0xcebbac, 0xc7ad86, 0x776055
rust, darkrust, iron, worn, tin = 0x954729, 0x663729, 0x344048, 0x68777a, 0xb3c0b8
wood, bark, oak, pine, rope = 0xb47748, 0x724531, 0xd19559, 0xe1ae71, 0xe1bc84
tar, rubber, glass, orange, red = 0x16222c, 0x2c3339, 0x96d3cd, 0xe86b35, 0xac392e

P, W, G, S, F, L, E, H, B = range(9) # paint, wood, ground, steel, cloth, lens, glow, wet, bare
MATS = []

def gl(p):
    return V((p[0], -p[2], p[1]))

@lru_cache(maxsize=20000)
def linear(hexcolor):
    return tuple(((hexcolor >> i & 255) / 255.)**2.2 for i in (16, 8, 0)) + (1.,)

def blend(c1, c2, amount):
    amount = max(0., min(1., amount))
    return sum(int((c1 >> i & 255) * (1 - amount) + (c2 >> i & 255) * amount) << i for i in (16, 8, 0))

def tint(c, light):
    return sum(max(0, min(255, int((c >> i & 255) * light))) << i for i in (16, 8, 0))

def fade(c, width=.08):
    return tint(c, u(1-width,1+width))

def init(title):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    scene = bpy.context.scene
    scene.name = title
    scene.unit_settings.system = 'METRIC'
    scene.render.engine = 'CYCLES'
    scene.render.threads_mode = 'FIXED'
    scene.render.threads = 2
    scene.cycles.samples = 9
    scene.cycles.max_bounces = 4
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 2
    scene.cycles.use_denoising = True
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.world = bpy.data.worlds.new('Blue coastal air')
    scene.world.use_nodes = True
    scene.world.node_tree.nodes['Background'].inputs['Color'].default_value = (.36,.59,.84,1)
    scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value = .85
    return scene

def tile(k, name, resolution=256):
    """Analytic, seamless monochrome albedo, real UVs, packed in both files."""
    g = np.random.default_rng(891+k)
    n = resolution
    v, h = np.indices((n,n),dtype=np.float32) / n
    def f(w,d=None):
        d = d or w
        a = g.normal(size=(d,w))
        i,j = (h*w).astype(int), (v*d).astype(int)
        m,l = h*w-i, v*d-j
        m,l = m*m*(3-2*m), l*l*(3-2*l)
        return ((a[j,i]*(1-m)+a[j,(i+1)%w]*m)*(1-l)
               +(a[(j+1)%d,i]*(1-m)+a[(j+1)%d,(i+1)%w]*m)*l)
    fine = f(n) * .035
    if k == W:
        bends = f(4,12) * .035 + f(3,4) * .13
        grain = np.sin(tau*(v*25 + bends + np.sin(h*tau)*.34))
        a = .84 + .055*f(3,70) + .07*f(4,20) - .16*np.maximum(grain,0)**6 + fine
    elif k == G:
        a = .84 + f(6)*.045 + f(16)*.04 + f(42)*.044 + f(105)*.051 + fine
        a -= .19*(f(126)>1.1)
    elif k == P:
        a = .87 + .035*f(8) + .046*f(62,8) + fine - .23*((f(24)+f(80)*.55)>1.56)
    else:
        a = .85 + .052*np.sin(tau*h*54)*np.sin(tau*v*64) + fine + .034*f(12)
    pixels = np.ones((n,n,4), dtype=np.float32)
    pixels[:,:,:3] = np.clip(a,.24,1)[:,:,None]
    image = bpy.data.images.new(name, width=n, height=n, alpha=False)
    image.pixels.foreach_set(pixels.ravel())
    image.pack()
    return image

def materials():
    MATS.clear()
    table = [
        ('Chipped enamel',.56,.08), ('Oiled fir',.69,.01),
        ('Salt worn cement',.92,0), ('Patinated steel',.39,.53),
        ('Sailcloth',.87,0), ('Fogged glass',.18,.13),
        ('Fresnel lantern',.26,.08), ('Tide',.22,.14), ('Uncoated surfaces',.73,0)]
    for i,(name,rough,metal) in enumerate(table):
        mat = bpy.data.materials.new('Quay • '+name)
        mat.use_nodes = True
        tree = mat.node_tree
        bs = tree.nodes['Principled BSDF']
        bs.inputs['Metallic'].default_value=metal
        bs.inputs['Roughness'].default_value=rough
        vc=tree.nodes.new('ShaderNodeVertexColor')
        vc.layer_name='Tint'
        vc.location=(-735,195)
        out=vc.outputs[0]
        if i in (P,W,G,F):
            tex=tree.nodes.new('ShaderNodeTexImage')
            tex.image=tile(i,name)
            tex.location=(-795,-8)
            mix=tree.nodes.new('ShaderNodeMixRGB')
            mix.blend_type='MULTIPLY'
            mix.inputs[0].default_value=1.
            mix.location=(-241,150)
            tree.links.new(out,mix.inputs[1])
            tree.links.new(tex.outputs['Color'],mix.inputs[2])
            out=mix.outputs[0]
        if i==L:
            bs.inputs['Alpha'].default_value=.42
            mat.surface_render_method='BLENDED'
        if i==E:
            bs.inputs['Emission Color'].default_value=(1,.47,.14,1)
            bs.inputs['Emission Strength'].default_value=.46
        tree.links.new(out,bs.inputs['Base Color'])
        MATS.append(mat)

class Surface:
    """One editable mesh per set of moving parts, separate material batches."""
    def __init__(self):
        self.verts=[]
        self.colors=[]
        self.faces=[]
        self.idx=[]
        self.smooth=[]
        self.tf=Matrix.Identity(4)
    def vert(self,p,c):
        self.verts.append(tuple(gl(self.tf @ V(p))))
        self.colors.append(linear(c))
        return len(self.verts)-1
    def face(self,idx,m,sm=False):
        self.faces.append(idx)
        self.idx.append(m)
        self.smooth.append(sm)

    def finish(self,name,origin=(0,0,0),parent=None):
        if not self.verts:
            return None
        geo=bpy.data.meshes.new(name)
        geo.from_pydata(self.verts,[],self.faces,shade_flat=False)
        geo.update()
        used=sorted(set(self.idx))
        for idx in used: geo.materials.append(MATS[idx])
        geo.polygons.foreach_set('material_index',np.asarray([used.index(m) for m in self.idx],dtype=np.int32))
        geo.polygons.foreach_set('use_smooth',np.asarray(self.smooth,dtype=np.bool_))
        col=geo.color_attributes.new(name='Tint',type='BYTE_COLOR',domain='POINT')
        col.data.foreach_set('color',np.asarray(self.colors,dtype=np.float32).ravel())
        geo.color_attributes.active_color=col
        if any(k in used for k in (P,W,G,F)):
            # Project each face onto its dominant plane to keep scale constant
            # across separate objects and front / top / side faces.
            raw=np.asarray(self.verts,dtype=np.float32)
            raw=raw[:,[0,2,1]]
            raw[:,2]*=-1.
            norms=np.empty(len(self.faces)*3,dtype=np.float32)
            geo.polygons.foreach_get('normal',norms)
            major=np.abs(norms.reshape(-1,3)[:,[0,2,1]]).argmax(axis=1)
            count=np.fromiter((len(f) for f in self.faces),dtype=np.int32)
            axis=np.repeat(major,count)
            indices=np.empty(len(geo.loops),dtype=np.int32)
            geo.loops.foreach_get('vertex_index',indices)
            uvmat=np.repeat(np.asarray(self.idx),count)
            j,k=raw[indices, np.where(axis==0,2,0)],raw[indices,np.where(axis==1,2,1)]
            uv=np.stack((j,k),axis=1)
            uv*=np.choose(uvmat,[1.4,.82,.62,1.,3.25,1.,1.,1.,1.])[:,None]
            data=geo.uv_layers.new(name='QuayUV')
            data.uv.foreach_set('vector',uv.ravel())
        obj=bpy.data.objects.new(name,geo)
        bpy.context.scene.collection.objects.link(obj)
        obj.parent=parent
        obj.location=gl(origin)
        return obj

s = Surface()

def begin():
    s.__init__()

def finish(name,origin=(0,0,0),parent=None):
    obj=s.finish(name,origin,parent)
    begin()
    return obj

def group(name,origin=(0,0,0),parent=None):
    obj=bpy.data.objects.new(name,None)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent=parent
    obj.location=gl(origin)
    return obj

def xf(p=(0,0,0),yaw=0.,pitch=0.,roll=0.):
    r=Matrix.Translation(p)
    if yaw: r @= Matrix.Rotation(yaw,4,'Y')
    if pitch: r @= Matrix.Rotation(pitch,4,'X')
    if roll: r @= Matrix.Rotation(roll,4,'Z')
    return r

@contextmanager
def at(p=(0,0,0),yaw=0.,pitch=0.,roll=0.):
    prev=s.tf
    s.tf=prev @ xf(p,yaw,pitch,roll)
    try:
        yield
    finally:
        s.tf=prev

def poly(points,c,m=B,sm=False):
    cols=[c]*len(points) if isinstance(c,int) else c
    s.face([s.vert(p,k) for p,k in zip(points,cols)],m,sm)

def bands(rows,m,close=False,sm=False,flip=False):
    for a,b in zip(rows,rows[1:]):
        for i in range(0 if close else 1,len(a)):
            f=[a[i-1],a[i],b[i],b[i-1]]
            s.face(f[::-1] if flip else f,m,sm)

def box(x,y,z,w,h,d,c,m=B,b=0.):
    """Chamfered wooden or metal stock, with edge light and contact falloff."""
    w,h,d=w*.5,h*.5,d*.5
    b=min(w*.49,h*.86,d*.49,b)
    rows=[]
    for dy,a,light in ([(-h,0.,.79),(h,0.,1.)] if b<=.0001 else
                        [(-h,0.,.77),(h-b,0.,1.),(h,b*.72,1.125)]):
        i,j=w-a,d-a
        e=b-a
        pts=([(-i,-j),(-i,j),(i,j),(i,-j)] if not b else
            [(-i,-j+e),(-i,j-e),(-i+e,j),(i-e,j),(i,j-e),(i,-j+e),(i-e,-j),(-i+e,-j)])
        col=tint(c,light)
        rows.append([s.vert((x+px,y+dy,z+pz),col) for px,pz in pts])
    s.face(rows[0][::-1],m)
    s.face(rows[-1],m)
    bands(rows,m,True)

def lathe(x,y,z,profile,c,m=B,n=14,cap=True,sm=True):
    """Turned profile of (height, radius [, tint]), counterclockwise about Y."""
    rows=[]
    for row in profile:
        h,r=row[:2]
        k=row[2] if len(row)>2 else c
        rows.append([s.vert((x+cos(i*tau/n)*r,y+h,z-sin(i*tau/n)*r),k) for i in range(n)])
    bands(rows,m,True,sm)
    if cap:
        s.face(rows[0][::-1],m)
        s.face(rows[-1],m)

def pole(x,z,y,h,r,c,n=10,r2=None,m=B):
    lathe(x,y,z,[(0,r,tint(c,.78)),(h,r if r2 is None else r2,c)],c,m,n,sm=False)

def tube(points,r,c,n=6,m=B,cap=True,sm=True):
    """Transport the normal along the spline, including loops and bends."""
    p=[V(v) for v in points]
    if len(p)<2: return
    tangent=(p[1]-p[0]).normalized()
    nr=tangent.orthogonal().normalized()
    rows=[]
    for j,point in enumerate(p):
        t=(p[min(j+1,len(p)-1)]-p[max(j-1,0)]).normalized()
        if t.length<1e-8: t=tangent
        nr=(tangent.rotation_difference(t) @ nr).normalized()
        bi=t.cross(nr).normalized()
        tangent=t
        radius=r[j] if isinstance(r,(tuple,list)) else r
        col=c[j] if isinstance(c,(tuple,list)) else c
        rows.append([s.vert(point+(nr*cos(tau*i/n)+bi*sin(tau*i/n))*radius,col) for i in range(n)])
    bands(rows,m,True,sm)
    if cap:
        s.face(rows[0][::-1],m)
        s.face(rows[-1],m)

def rod(a,b,r,c,n=7,m=B):
    tube([a,b],r,c,n,m,True,False)

def line(a,b,r,c,sag=.12,n=10,m=B):
    a,b=V(a),V(b)
    tube([a.lerp(b,i/n)-Y*(4*sag*(i/n)*(1-i/n)) for i in range(n+1)],r,c,5,m)

def ring(x,y,z,r,t,c,axis='y',n=18,q=5,m=B,stretch=1.):
    def sample(a):
        i,j=r*cos(a),r*sin(a)*stretch
        if axis=='z':return x+i,y+j,z
        if axis=='x':return x,y+j,z+i
        return x+i,y,z+j
    tube([sample(tau*i/n) for i in range(n+1)],t,c,q,m,False)

def orb(x,y,z,rx,ry,rz,c,n=9,k=5,m=B,jitter=0.):
    rows=[]
    for j in range(1,k):
        theta=pi*j/k
        col=tint(c,.92+.1*cos(theta))
        row=[]
        for i in range(n):
            a=tau*i/n
            t=(u(1-jitter,1+jitter) if jitter else 1.)*sin(theta)
            row.append(s.vert((x+rx*t*cos(a),y-ry*cos(theta),z-rz*t*sin(a)),col))
        rows.append(row)
    bands(rows,m,True,not jitter)
    bottom=s.vert((x,y-ry,z),tint(c,.78))
    top=s.vert((x,y+ry,z),tint(c,1.06))
    for i in range(n):
        s.face([rows[0][i],rows[0][i-1],bottom],m,not jitter)
        s.face([rows[-1][i-1],rows[-1][i],top],m,not jitter)

def spot(x,y,z,w,d,c,m=B,axis='y',n=7,rough=.28):
    """Uneven stain, exposed patch or flake. Normal points along axis."""
    points=[]
    for j in range(n):
        a=tau*j/n
        l=u(1-rough,1+rough)
        i,k=cos(a)*l*w/2,sin(a)*l*d/2
        points.append((x+i,y,z-k) if axis=='y' else (x+i,y+k,z) if axis=='z' else (x,y+k,z-i))
    poly(points,c,m)

def coil(x,y,z,r,t,c,turns=3,stack=.8,n=17):
    def p(a):
        d=r+t*.19*sin(a*1.16)
        return (x+cos(a)*d,y+t+(a/tau)*t*stack*2,z+sin(a)*d)
    tube([p(i*tau/n) for i in range(n*turns+1)],t,c,5)
    end=p(tau*turns)
    tube([end,(x+r,y+t*turns,z+.64*r),(x+r*.42,y+t,z+1.37*r),
          (x-.32*r,y+t,z+1.55*r),(x-.89*r,y+t,z+1.31*r)],t,c,5)

def chain(a,b,count,r,t,c,sag=.09):
    a,b=V(a),V(b)
    def sample(u):return a.lerp(b,u)-Y*(4*sag*u*(1-u))
    for i in range(count):
        start=sample(i/count)
        end=sample((i+1)/count)
        center=(start+end)/2
        along=(end-start).normalized()
        across=along.cross(Z if abs(along.z)<.9 else X).normalized()
        if i%2: across=along.cross(across)
        h=(end-start).length*.65
        pts=[center+along*(h*cos(j*tau/10))+across*(r*sin(j*tau/10)) for j in range(11)]
        tube(pts,t,fade(c,.17),4,S,False)


def stencil(text,x,y,z,h,c):
    """Weathered hand-stencilled numerals for non-canonical freight seals."""
    segs=[(0,1,.55,1),(.55,1,.55,.5),(.55,.5,.55,0),(0,0,.55,0),
          (0,0,0,.5),(0,.5,0,1),(0,.5,.55,.5)]
    chars={'0':'012345','1':'12','2':'01643','3':'01623','4':'5612','5':'05623',
           '6':'056423','7':'012','8':'0123456','9':'012356','-':'6'}
    for j,k in enumerate(text):
        left=x+(j-(len(text)-1)*.5)*.81*h-.275*h
        for st in chars.get(k,''):
            x1,y1,x2,y2=segs[int(st)]
            x1,x2=sorted((x1,x2))
            y1,y2=sorted((y1,y2))
            if x1==x2: x1-=.051;x2+=.051
            else: x1+=.032;x2-=.032
            if y1==y2: y1-=.049;y2+=.049
            else: y1+=.034;y2-=.034
            poly([(left+i*h,y+(r-.5)*h,z) for i,r in [(x1,y1),(x2,y1),(x2,y2),(x1,y2)]],fade(c,.15))

def woven(point,nx,ny,t,c,holes=(),edge=True):
    """Continuous individual diamond runs. The grid follows the loaded surface."""
    for direction in (-1,1):
        for intercept in range(-nx,ny+nx+1,2):
            run=[]
            for i in range(nx+1):
                j=direction*i+intercept
                if 0<=j<=ny and (i,j) not in holes:
                    run.append(point(i/nx,j/ny))
                elif run:
                    tube(run,t,fade(c,.11),4,cap=False)
                    run=[]
            if run: tube(run,t,fade(c,.1),4,cap=False)
    if edge:
        for k in (0,1):
            tube([point(k,j/ny) for j in range(ny+1)],t*1.87,fade(c),5)
            tube([point(i/nx,k) for i in range(nx+1)],t*1.87,fade(c),5)

def cloth(point,nx,ny,c,mat=F,flip=False):
    rows=[[s.vert(point(i/nx,j/ny),fade(c,.048)) for i in range(nx+1)] for j in range(ny+1)]
    bands(rows,mat,False,True,flip)

def flecks(x,y,z,w,h,n,c=rust,axis='z',size=.025):
    for _ in range(n):
        offx,offy=u(-.5,.5)*w,u(-.5,.5)*h
        p=(x+offx,y+offy,z) if axis=='z' else ((x+offx,y,z+offy) if axis=='y' else (x,y+offy,z+offx))
        spot(*p,size*u(.3,1.7),size*u(.26,1.24),fade(c,.18),B,axis,5,.45)

def export(basename):
    bpy.context.view_layer.update()
    dst=OUT/(basename+'.glb')
    bpy.ops.export_scene.gltf(filepath=str(dst),export_format='GLB',export_yup=True,
            export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_animations=False,
            export_image_format='AUTO',export_texcoords=True,export_extras=True)
    print('Geometry',len(bpy.data.meshes),sum(len(m.loop_triangles) for m in bpy.data.meshes),
          'triangles; raw glb:',round(dst.stat().st_size/1024/1024,2),'MB',flush=True)

def studio(scene, direction=(7,11,5)):
    sun=bpy.data.lights.new('Evening sun','SUN')
    sun.energy=3.45
    sun.color=(1.,.815,.596)
    sun.angle=.105
    ob=bpy.data.objects.new('Evening sun',sun)
    scene.collection.objects.link(ob)
    ob.location=gl(direction)
    ob.rotation_euler=(-ob.location).to_track_quat('-Z','Y').to_euler()
    for x,y,z,power,size,col in [(-7,12,-9,920,10,(.68,.86,1)),(4,7,7,510,9,(1,.85,.64))]:
        data=bpy.data.lights.new('Reflected sky','AREA')
        data.energy,data.size,data.color=power,size,col
        obj=bpy.data.objects.new('Reflected sky',data)
        scene.collection.objects.link(obj)
        obj.location=gl((x,y,z))
        obj.rotation_euler=(-obj.location).to_track_quat('-Z','Y').to_euler()

def view(scene,label,eye,target,lens=42,width=1080,height=720,ortho=None):
    camera=bpy.data.cameras.new(label)
    camera.lens=lens
    camera.clip_start=.009
    if ortho:
        camera.type='ORTHO'
        camera.ortho_scale=ortho
    obj=bpy.data.objects.new(label,camera)
    scene.collection.objects.link(obj)
    obj.location=gl(eye)
    obj.rotation_euler=(gl(target)-obj.location).to_track_quat('-Z','Y').to_euler()
    obj['resolution']=[width,height]
    scene.camera=obj
    return obj

def save(scene,basename,shots):
    cameras={k:view(scene,k,*v) for k,v in shots.items()}
    scene.camera=next(iter(cameras.values()))
    scene.render.resolution_x,scene.render.resolution_y=scene.camera['resolution']
    src=SRC/(basename+'.blend')
    bpy.ops.wm.save_as_mainfile(filepath=str(src),compress=True)
    if '--render' not in sys.argv: return
    requested=sys.argv[sys.argv.index('--render')+1:]
    for label,camera in cameras.items():
        if requested and label not in requested: continue
        scene.camera=camera
        scene.render.resolution_x,scene.render.resolution_y=camera['resolution']
        if '--draft' in sys.argv:
            scene.render.resolution_percentage=67
            scene.cycles.samples=4
        outdir=TMP if '--draft' in sys.argv else PREVIEW
        scene.render.filepath=str(outdir/(basename+'-'+label+'.png'))
        bpy.ops.render.render(write_still=True)

