"""Small Blender mesh workshop. Coordinates in metres, right-handed, Y up.
Geometry stays split by the actual assembly/pivot, with shared physical finishes.
"""
from pathlib import Path
from functools import lru_cache
from contextlib import contextmanager
from math import sin, cos, pi, tau, atan2, sqrt
from random import Random
import json
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
TEMP = ROOT/'tmp/donghai'
TEMP.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.name = '东海市 · 幸福小区候车亭'
scene.unit_settings.system = 'METRIC'
scene.render.engine = 'CYCLES'
scene.render.threads_mode = 'FIXED'
scene.render.threads = 1
scene.cycles.samples = 6
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 4
scene.cycles.transparent_max_bounces = 12
scene.cycles.diffuse_bounces = 2
scene.cycles.glossy_bounces = 2
scene.cycles.sample_clamp_indirect = 2.5
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format='PNG'
scene.render.resolution_x,scene.render.resolution_y=1440,900
bpy.context.preferences.filepaths.save_version = 0
rng = Random(7315)
INK, OIL, RUBBER, BLUE, DUST = 0x183544, 0x23313A, 0x222A32, 0x305373, 0x889999
WHITE, CREAM, CLOUD, FOG, SILVER = 0xFFFFFF,0xF6E9C8,0xD9E3DF,0xA5B8B5,0xACB7AF
TEAL, MINT, TURQ, LIME = 0x167978,0x86C7B7,0x32968B,0xB2D299
RED, AMBER, YELLOW, LEMON = 0xDF543D,0xEE8038,0xF4BA4E,0xFFE2A3
CEDAR, PINE, BRASS, RUST, RAG = 0xAE693D,0xDA995D,0xC38F51,0x8D4F37,0xC9B08D
RNG = rng.uniform
@lru_cache(maxsize=None)
def linear(c):
    def f(v):
        v=v/255
        return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
    return tuple(f((c>>i)&255) for i in (16,8,0))+(1.,)
def shade(c,factor):
    return sum(min(255,max(0,round(((c>>i)&255)*factor)))<<i for i in (0,8,16))
def blend(a,b,t):
    return sum(round(((a>>i)&255)*(1-t)+((b>>i)&255)*t)<<i for i in (0,8,16))
def vec(p):
    return Vector((p[0],-p[2],p[1]))
def rot(x,y,z,n):
    if n=='front':return x,y,z
    if n=='back':return -x,y,-z
    if n=='top':return x,z,-y
    if n=='down':return x,-z,y
    if n=='left':return -z,y,x
    if n=='right':return z,y,-x
    raise ValueError(n)
def add(p,a):
    return p[0]+a[0],p[1]+a[1],p[2]+a[2]
def shifted(p,x=0,y=0,z=0,n='front'):
    return add(p,rot(x,y,z,n))
tex=bpy.data.images.load(str(TEMP/'transit-atlas.jpg'))
tex.name='Donghai · painted enamel, tickets & ash'
tex.pack()
areas=json.loads((TEMP/'transit-uv.json').read_text(encoding='utf8'))
def uv(a,u,v):  # (u,v)=(0,0) is the printed page's lower left corner.
    x,y,w,h=areas[a]
    return ((x+1+(w-2)*u)/2048, 1-(y+1+(h-2)*(1-v))/3072)
mats={}
def mat(key,title,rough=.68,metal=.03,atlas=False,alpha=1.,emission=0.):
    m=bpy.data.materials.new(title)
    m.use_nodes=True
    m.use_backface_culling=alpha>=1.
    n=m.node_tree.nodes; wire=m.node_tree.links.new
    bs=n.get('Principled BSDF')
    color=n.new('ShaderNodeVertexColor')
    color.layer_name='Tint'
    color.location=(-690,20)
    base=color.outputs['Color']
    if atlas:
        img=n.new('ShaderNodeTexImage')
        img.image=tex
        img.location=(-710,350)
        node=n.new('ShaderNodeMixRGB')
        node.blend_type='MULTIPLY'
        node.inputs[0].default_value=1
        node.location=(-330,300)
        wire(img.outputs[0],node.inputs[1])
        wire(base,node.inputs[2])
        base=node.outputs[0]
    wire(base,bs.inputs['Base Color'])
    bs.inputs['Roughness'].default_value=rough
    bs.inputs['Metallic'].default_value=metal
    if alpha<1.:
        bs.inputs['Alpha'].default_value=alpha
        m.surface_render_method='BLENDED'
        m.use_transparency_overlap=False
    if emission:
        wire(base,bs.inputs['Emission Color'])
        bs.inputs['Emission Strength'].default_value=emission
    mats[key]=m
mat('m','Transit_Enamel',.56,.14)
mat('trim','Transit_BrushedZinc',.34,.57)
mat('matte','Transit_Stone',.87,0)
mat('glass','Transit_Glass',.15,.14,False,.235)
mat('haze','Transit_Condensation',.62,.08,False,.38)
mat('shadow','Transit_Occlusion',.95,.0,False,.38)
mat('pc','Transit_Polycarbonate',.42,.07,False,.55)
mat('print','Transit_Print',.57,.035,True)
mat('foil','Transit_Laminate',.23,.065,True)
mat('lamp','Transit_Opal',.45,.12)
mat('glow','Transit_Amber',.26,.15)
mat('night','Transit_Lightbox',.40,.12,True)
mat('poster','Transit_Poster',.44,.06,True)
mat('dial','Transit_Dials',.40,.06,True)
mat('road','Transit_Paving',.87,.0,True)
mat('wood','Transit_HoneyAsh',.51,.02,True)
mat('worn','Transit_SeatPolish',.25,.04,True)
mat('wet','Transit_Puddle',.11,.36,False,.7)
mat('screenL','Transit_LastBlind',.36,.03,True)
mat('screenF','Transit_Forecast',.36,.03,True)
mat('screenA','Transit_InteriorLED',.32,.0,True)
mat('screenT','Transit_Tabular',.32,.0,True)
mat('screenC','Transit_Validator',.46,.08,True)
mat('pavingPolish','Transit_PavingPolish',.43,.02,True)
groups={}
parts=[]
piece=None
@contextmanager
def part(group,name,pivot=(0,0,0),tags=()):
    global piece
    prev=piece
    piece=Geo(name,pivot)
    try:
        yield piece
    finally:
        if piece.f:
            if group not in groups:
                col=bpy.data.collections.new(group)
                scene.collection.children.link(col)
                groups[group]=col
            o=piece.finish()
            groups[group].objects.link(o)
            if tags: o['designs']=' '.join(tags)
            parts.append(o)
        piece=prev
class Geo:
    def __init__(self,name,pivot):
        self.name=name
        self.pivot=pivot
        self.v=[];self.f=[];self.meta=[];self.materials=[]
    def vert(self,p):
        i=len(self.v)
        px,py,pz=self.pivot
        self.v.append((p[0]-px,pz-p[2],p[1]-py))
        return i
    def face(self,indices,c,ma='m',uvs=None,smooth=False):
        if ma not in self.materials:self.materials.append(ma)
        self.f.append(tuple(indices))
        self.meta.append((c,self.materials.index(ma),uvs,smooth))
    def finish(self):
        mesh=bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.v,[],self.f)
        mesh.update()
        for k in self.materials:mesh.materials.append(mats[k])
        colors=mesh.color_attributes.new(name='Tint',type='BYTE_COLOR',domain='CORNER')
        texcoords=mesh.uv_layers.new(name='Paint') if any(r[2] for r in self.meta) else None
        # Blender may reallocate the CustomData layer when UVs are created.
        colors=mesh.color_attributes['Tint']
        raw=[]; uvs=[]
        for poly,(c,slot,coords,smooth) in zip(mesh.polygons,self.meta):
            poly.material_index=slot;poly.use_smooth=smooth
            if isinstance(c,int):raw.extend(linear(c)*poly.loop_total)
            else:
                for col in c:raw.extend(linear(col))
            if texcoords:
                if coords:
                    for u,v in coords:uvs.extend((u,v))
                else:uvs.extend((.0,.0)*poly.loop_total)
        colors.data.foreach_set('color',raw)
        mesh.color_attributes.active_color=colors
        if texcoords:texcoords.data.foreach_set('uv',uvs)
        ob=bpy.data.objects.new(self.name,mesh)
        ob.location=vec(self.pivot)
        return ob

def face(pts,c,ma='m',tex=None,reverse=False):
    if reverse:
        pts=pts[::-1]
        if tex:tex=tex[::-1]
    piece.face([piece.vert(p) for p in pts],c,ma,tex)
def quad(p,q,r,s,c,ma='m'):
    face([p,q,r,s],c,ma)
def rounded(w,h,r,n=2):
    # Four arcs in counter-clockwise order viewed from outside.
    r=max(0,min(r,min(w,h)/2-.00001))
    if r<=.00001:return [(-w/2,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2,h/2)]
    out=[]
    for k,(sx,sy) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))):
        for j in range(n+1):
            a=(k+j/n)*pi/2
            out.append((sx*(w/2-r)+r*cos(a),sy*(h/2-r)+r*sin(a)))
    return out
def prism(p,outline,d,c,ma='m',n='front',side=None,cap=None):
    rings=[]
    for z in (-d*.5,d*.5):rings.append([piece.vert(shifted(p,x,y,z,n)) for x,y in outline])
    a,b=rings
    piece.face(a[::-1],c,ma)
    piece.face(b,c if cap is None else cap,ma)
    for i in range(len(a)):piece.face((a[i-1],a[i],b[i],b[i-1]),side if side is not None else c,ma)
def panel(p,w,h,d,c,rr=.02,ma='m',n='front',seg=2,side=None,cap=None):
    prism(p,rounded(w,h,rr,seg),d,c,ma,n,side,cap)
def box(x,y,z,w,h,d,c,ma='m'):
    prism((x,y,z),rounded(w,h,0),d,c,ma)
def frame(p,w,h,t,d,c,ma='m',n='front',rr=.035,seg=2):
    # A single continuous extruded lip, open at the centre.
    outer=rounded(w,h,rr,seg)
    inner=rounded(w-2*t,h-2*t,max(.0001,rr-t),seg)
    if len(outer)!=len(inner):
        outer=rounded(w,h,0);inner=rounded(w-2*t,h-2*t,0)
    layers=[]
    for outline,z in ((outer,-d/2),(outer,d/2),(inner,d/2),(inner,-d/2)):
        layers.append([piece.vert(shifted(p,x,y,z,n)) for x,y in outline])
    for k,b in enumerate(layers):
        a=layers[k-1]
        for i in range(len(a)):piece.face((a[i-1],a[i],b[i],b[i-1]),c,ma)
def sheet(p,w,h,art,c=WHITE,n='front',ma='print',cols=1,rows=1,bend=None,crop=(0,0,1,1),reverse=False):
    grid=[]
    l,b,r,t=crop
    for j in range(rows+1):
        row=[]
        for i in range(cols+1):
            u,v=i/cols,j/rows
            ax,ay,az=bend(u,v) if bend else (0,0,0)
            q=piece.vert(shifted(p,(u-.5)*w+ax,(v-.5)*h+ay,az,n))
            row.append((q,uv(art,l+(r-l)*u,b+(t-b)*v)))
        grid.append(row)
    for j in range(rows):
        for i in range(cols):
            pts=[grid[j][i],grid[j][i+1],grid[j+1][i+1],grid[j+1][i]]
            if reverse:pts.reverse()
            col=c if isinstance(c,int) else [c(s/cols,u/rows) for s,u in ((i,j),(i+1,j),(i+1,j+1),(i,j+1))]
            piece.face([q[0] for q in pts],col,ma,[q[1] for q in pts],bool(bend))
def patch(p,w,h,c,n='front',ma='m',rr=0,seg=3):
    face([shifted(p,x,y,0,n) for x,y in rounded(w,h,rr,seg)],c,ma)
def disk(p,rx,ry,c,n='front',ma='m',num=14):
    face([shifted(p,rx*cos(i*tau/num),ry*sin(i*tau/num),0,n) for i in range(num)],c,ma)
def pipe(pts,r,c,ma='m',steps=7,loop=False,cap=True,smooth=True):
    points=[Vector(q) for q in pts]
    axis=(points[1]-points[0]).normalized()
    side=axis.orthogonal().normalized()
    previous=None
    for i,x in enumerate(points):
        prev=points[i-1] if i>0 or loop else x
        nxt=points[(i+1)%len(points)] if i<len(points)-1 or loop else x
        axis=((nxt-x).normalized()+(x-prev).normalized()).normalized()
        side=(side-axis*axis.dot(side)).normalized()
        if side.length<.00001:side=axis.orthogonal().normalized()
        up=axis.cross(side)
        rad=r if isinstance(r,(float,int)) else r[i]
        now=[piece.vert(x+rad*(side*cos(k*tau/steps)+up*sin(k*tau/steps))) for k in range(steps)]
        if previous is None:
            first=now
            if cap and not loop:piece.face(now[::-1],c,ma)
        else:
            for j in range(steps):piece.face((previous[j-1],previous[j],now[j],now[j-1]),c,ma,smooth=smooth)
        previous=now
    if loop:
        for j in range(steps):piece.face((previous[j-1],previous[j],first[j],first[j-1]),c,ma,smooth=smooth)
    elif cap:piece.face(previous,c,ma)
def rod(a,b,r,c,ma='m',steps=8,r2=None):
    pipe((a,b),r if r2 is None else [r,r2],c,ma,steps)
def post(x,z,y,h,r,c,ma='m',steps=10,r2=None):
    rod((x,y,z),(x,y+h,z),r,c,ma,steps,r2)
def ring(p,rad,r,c,n='front',ma='m',num=16,steps=5):
    pipe([shifted(p,rad*cos(i*tau/num),rad*sin(i*tau/num),0,n) for i in range(num)],r,c,ma,steps,True)
def profile(p,profile,c,n='front',ma='m',num=24,smooth=True):
    """Lathe an axial section, e.g. rubber tyre shoulder into a recessed rim."""
    prev=None
    for rad,z in profile:
        row=[piece.vert(shifted(p,rad*cos(a*tau/num),rad*sin(a*tau/num),z,n)) for a in range(num)]
        if prev is not None:
            for i in range(num):piece.face((prev[i-1],prev[i],row[i],row[i-1]),c,ma,smooth=smooth)
        prev=row
def bolt(p,r=.011,n='front',c=SILVER,slot=False):
    rod(shifted(p,z=-.002,n=n),shifted(p,z=r*.4,n=n),r,c,'trim',6)
    if slot:patch(shifted(p,z=r*.4+.0005,n=n),r*1.25,r*.27,OIL,n)
def peel(p,w,h,n='front',count=10,colors=(RUST,BRASS,FOG)):
    for _ in range(count):
        x,y=RNG(-w/2,w/2),RNG(-h/2,h/2)
        a=min(w*.22,RNG(.002,.018))
        b=min(h*.15,RNG(.001,.006))
        face([shifted(p,x+dx,y+dy,0,n) for dx,dy in ((-a,-b),(a,-b*.5),(a*.45,b),(-a*.9,b*.35))],rng.choice(colors))
