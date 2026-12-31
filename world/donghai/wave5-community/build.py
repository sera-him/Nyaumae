# Deterministic independently editable original-source geometry. Coordinates below are game X,Y(up),Z.
import bpy, math, random, json, os, sys
from mathutils import Vector
from pathlib import Path
from math import sin,cos,pi,sqrt
ROOT=Path(__file__).resolve().parent; OUT=ROOT/'output'
random.seed(23023)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
for d in list(bpy.data.materials): bpy.data.materials.remove(d)
def rgb(c):
    if isinstance(c,str): c=tuple(int(c.lstrip('#')[i:i+2],16)/255 for i in (0,2,4))
    return tuple(((v+.055)/1.055)**2.4 if v>.04045 else v/12.92 for v in c)+(1,)
def mix(c, k): return tuple(max(0,min(1,int(c.lstrip('#')[i:i+2],16)/255*k)) for i in (0,2,4))
def vc_material():
    m=bpy.data.materials.new('W23C_WornPaintStoneWood'); m.use_nodes=True
    n=m.node_tree.nodes; b=n.get('Principled BSDF'); b.inputs['Roughness'].default_value=.86; v=n.new('ShaderNodeVertexColor');v.layer_name='W23Color';m.node_tree.links.new(v.outputs['Color'],b.inputs['Base Color']);return m
MAT=vc_material()
def B(p):return (p[0],-p[2],p[1])
def rot(p,a): x,y,z=p;return (x*cos(a)+z*sin(a),y,-x*sin(a)+z*cos(a))
def add(a,b):return tuple(x+y for x,y in zip(a,b))
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def mul(a,s):return tuple(x*s for x in a)
def vnorm(a):
    l=sqrt(sum(x*x for x in a));return mul(a,1/max(1e-9,l))
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
class Geo:
    def __init__(self,id,label): self.id=id;self.name='W23C_'+id.replace('-','_')+'_'+label;self.v=[];self.f=[];self.c=[];self.sm=[]
    def mesh(self,vs,fs,col,smooth=False):
        off=len(self.v); self.v.extend(vs);self.f.extend(tuple(off+i for i in f) for f in fs);self.c.extend([col]*len(fs));self.sm.extend([smooth]*len(fs))
    def box(self,p,d,c,yaw=0,bevel=0):
        x,y,z=[v/2 for v in d];b=min(bevel,x*.8,y*.8,z*.8)
        if b<=0:
            vs=[(-x,-y,-z),(x,-y,-z),(x,-y,z),(-x,-y,z),(-x,y,-z),(x,y,-z),(x,y,z),(-x,y,z)]
            fs=[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)]
        else:
            # 8-sided worn footprint and small chamfer at top and bottom.
            def ring(a,h):
                xx=x-a;zz=z-a;bb=min(b,xx*.5,zz*.5)
                return [(-xx+bb,h,-zz),(xx-bb,h,-zz),(xx,h,-zz+bb),(xx,h,zz-bb),(xx-bb,h,zz),(-xx+bb,h,zz),(-xx,h,zz-bb),(-xx,h,-zz+bb)]
            vs=ring(b,-y)+ring(0,-y+b)+ring(0,y-b)+ring(b,y)
            fs=[tuple(range(8)),tuple(reversed(range(24,32)))]
            for k in range(3):
                for i in range(8):j=(i+1)%8;fs.append((k*8+i,(k+1)*8+i,(k+1)*8+j,k*8+j))
        self.mesh([add(p,rot(v,yaw)) for v in vs],fs,c)
    def tube(self,a,b,r,c,n=8,r2=None):
        r2=r if r2 is None else r2;d=vnorm(sub(b,a)); u=vnorm(cross(d,(0,1,0) if abs(d[1])<.9 else (1,0,0)));v=cross(d,u)
        vs=[add(p,add(mul(u,rad*cos(2*pi*i/n)),mul(v,rad*sin(2*pi*i/n)))) for p,rad in [(a,r),(b,r2)] for i in range(n)]
        fs=[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
        self.mesh(vs,fs,c,True)
    def line(self,pts,r,c,n=7):
        # Each joint is shared by one ring, keeps tubing compact.
        vs=[];N=len(pts)
        for i,p in enumerate(pts):
            d=vnorm(sub(pts[min(i+1,N-1)],pts[max(0,i-1)]));u=vnorm(cross(d,(0,1,0) if abs(d[1])<.92 else (1,0,0)));v=cross(d,u)
            vs.extend(add(p,add(mul(u,r*cos(2*pi*j/n)),mul(v,r*sin(2*pi*j/n)))) for j in range(n))
        fs=[tuple(reversed(range(n))),tuple(range((N-1)*n,N*n))]
        for i in range(N-1):
            for j in range(n):k=(j+1)%n;fs.append((i*n+j,i*n+k,(i+1)*n+k,(i+1)*n+j))
        self.mesh(vs,fs,c,True)
    def wheel(self,p,R,r,c,axis=(0,0,1),n=20,m=5):
        a=vnorm(axis);u=vnorm(cross(a,(0,1,0)));v=cross(a,u);vs=[]
        for i in range(n):
            w=add(mul(u,cos(2*pi*i/n)),mul(v,sin(2*pi*i/n)))
            for j in range(m):
                vs.append(add(p,add(mul(w,R+r*cos(2*pi*j/m)),mul(a,r*sin(2*pi*j/m)))))
        fs=[]
        for i in range(n):
            for j in range(m):k=(i+1)%n;l=(j+1)%m;fs.append((i*m+j,k*m+j,k*m+l,i*m+l))
        self.mesh(vs,fs,c,True)
    def leaf(self,p,d,c,a=0,tip=.06):
        x,y,z=p;l,w=d;self.mesh([(x,y,z),add(p,rot((-w/2,tip,l*.62),a)),add(p,rot((0,tip*.7,l),a)),add(p,rot((w/2,tip,l*.62),a))],[(0,1,2,3)],c)
    def fan(self,p,R,h,c,n=7):
        vs=[(p[0],p[1]+h,p[2])]+[(p[0]+R*cos(i*2*pi/n),p[1],p[2]+R*sin(i*2*pi/n))for i in range(n)]
        self.mesh(vs,[(0,1+i,1+(i+1)%n)for i in range(n)]+[tuple(reversed(range(1,n+1)))],c)
    def blob(self,p,rx,ry,rz,c,n=10):
        # Low-poly three rings plus poles.
        vs=[(p[0],p[1]-ry,p[2])];fs=[]
        for t in (-pi/4,0,pi/4):
            vs.extend((p[0]+rx*cos(t)*cos(i*2*pi/n),p[1]+ry*sin(t),p[2]+rz*cos(t)*sin(i*2*pi/n))for i in range(n))
        vs.append((p[0],p[1]+ry,p[2]))
        for i in range(n):j=(i+1)%n;fs.append((0,1+i,1+j))
        for k in range(2):
            for i in range(n):j=(i+1)%n;fs.append((1+k*n+i,1+(k+1)*n+i,1+(k+1)*n+j,1+k*n+j))
        for i in range(n):j=(i+1)%n;fs.append((1+2*n+i,len(vs)-1,1+2*n+j))
        self.mesh(vs,fs,c,True)
    def finalize(self):
        mesh=bpy.data.meshes.new(self.name+'_Mesh');mesh.from_pydata([B(p) for p in self.v],[],self.f);mesh.update();mesh.validate()
        obj=bpy.data.objects.new(self.name,mesh);bpy.context.collection.objects.link(obj);obj.data.materials.append(MAT)
        a=mesh.color_attributes.new(name='W23Color',type='BYTE_COLOR',domain='CORNER')
        for poly,col,sm in zip(mesh.polygons,self.c,self.sm):
            poly.use_smooth=sm
            for l in poly.loop_indices:a.data[l].color=rgb(col)
        # Recalculate outward normals on solid components; leaf material is double-sided.
        bpy.context.view_layer.objects.active=obj;obj.select_set(True);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT');obj.select_set(False)
        obj['original_id']=self.id;obj['candidate_not_canon']=True
        return obj
def G(id,label): g=Geo(id,label);GEOS.append(g);return g
GEOS=[]; D={}; BLOCKS=[]; ALIASES=[]; NOTES={}
def target(id,at,stand,eye=None,reach=None,seat=None,action=None):
    t={'id':id,'at':list(at),'stand':list(stand)}
    if eye:t['eye']=list(eye)
    if reach:t['reach']=reach
    if seat:t['seat']=list(seat)
    if action:t['action']=action
    D[id]=t
def block(x,z,w,d,*yaw): BLOCKS.append([x,z,w,d,*yaw])
def grass(g,x,z,y,count,w,d,col='#77784a',h=.14):
    for i in range(count):
        px=x+random.uniform(-w/2,w/2);pz=z+random.uniform(-d/2,d/2);a=random.random()*2*pi
        g.leaf((px,y,pz),(random.uniform(.04,.15),random.uniform(.017,.041)),mix(col,random.uniform(.83,1.2)),a,random.uniform(h*.5,h))
def leaves(g,x,z,y,count,w,d):
    for _ in range(count):g.leaf((x+random.uniform(-w/2,w/2),y,z+random.uniform(-d/2,d/2)),(random.uniform(.055,.105),random.uniform(.035,.065)),random.choice(['#9b7951','#6d5336','#ad8a57','#7b714e']),random.random()*2*pi,.005)
def soil(g,x,z,y,w,d):
    # uneven triangulated soil surface, visible pebbles and a separate damp darker patch.
    nx,nz=9,6
    v=[(x-w/2+i*w/nx,y+random.uniform(-.009,.009),z-d/2+j*d/nz)for j in range(nz+1)for i in range(nx+1)]
    for j in range(nz):
        for i in range(nx):
            a=j*(nx+1)+i;b=a+1;c=b+nx+1;dd=c-1
            g.mesh([v[a],v[b],v[c],v[dd]],[(0,1,2,3)],mix('#665744',random.uniform(.82,1.13)))
    leaves(g,x,z,y+.016,22,w*.85,d*.85)
    for _ in range(5):g.blob((x+random.uniform(-w*.44,w*.44),y+.008,z+random.uniform(-d*.42,d*.42)),.025,.016,.032,'#92836b',5)
    g.box((x+w*.15,y+.011,z-d*.16),(w*.35,.008,d*.3),'#4d4538',bevel=0)
def border(g,x,z,w,d,y=.24,stone='#969085',height=.32,thick=.31):
    # staggered actual stone blocks, wide enough for the source seat.
    for side in (-1,1):
        n=max(2,round(w/.5))
        for i in range(n):g.box((x-w/2+(i+.5)*w/n,y,z+side*d/2),(w/n-.012,height,thick),mix(stone,random.uniform(.85,1.08)),bevel=.018 if i%2==0 else 0)
        n=max(2,round(d/.48))
        for i in range(n):g.box((x+side*w/2,y,z-d/2+(i+.5)*d/n),(thick,height,d/n-.012),mix(stone,random.uniform(.85,1.12)),bevel=.018 if i%2==0 else 0)
def bike(g,origin,yaw=0,old=False,scale=1):
    frame='#865439' if old else '#697c79';rim='#77746d' if old else '#aba8a0';rub='#35312c' if old else '#303438';seat='#5d4e42' if old else '#393832'
    T=lambda p:add(origin,rot(mul(p,scale),yaw));R=.31*scale
    # x-axis is along bicycle; z sideways. Flat dark tires and thinner aluminium rims.
    rear=(-.57,.34,0);front=(.58,.34,0)
    for p in (rear,front):
        g.wheel(T(p),R,.035*scale,rub,rot((0,0,1),yaw),16,4);g.wheel(T(p),R-.035*scale,.009*scale,rim,rot((0,0,1),yaw),16,3)
        for k in range(6):
            a=k*pi/3;q=(p[0]+(.265)*sin(a),p[1]+.265*cos(a),p[2])
            g.tube(T(p),T(q),.0035*scale,rim,3)
        g.tube(T(add(p,(0,0,-.065))),T(add(p,(0,0,.065))),.022*scale,rim,7)
    BB=(-.03,.42,0);ST=(-.23,.83,0);HT=(.42,.87,0)
    for a,b in [(rear,ST),(rear,BB),(BB,ST),(ST,HT),(BB,HT),(HT,front)]:g.tube(T(a),T(b),.025*scale,frame,6)
    g.tube(T(ST),T((-.27,.95,0)),.015*scale,rim,6);g.box(T((-.28,.965,0)),(.20*scale,.055*scale,.105*scale),seat,yaw,bevel=.015*scale)
    g.tube(T(HT),T((.47,1.01,0)),.018*scale,rim,7);g.line([T((.44,1.0,-.20)),T((.47,1.05,-.08)),T((.47,1.05,.08)),T((.46,.99,.21))],.018*scale,frame,6)
    for s in (-1,1):g.box(T((.46,1.0,s*.20)),(.055*scale,.043*scale,.11*scale),rub,yaw,bevel=.008*scale)
    g.wheel(T(BB),.095*scale,.011*scale,rim,rot((0,0,1),yaw),12,5)
    for s in (-1,1):
        a=T((BB[0],BB[1],s*.065));b=T((BB[0]+s*.105,BB[1],s*.11));g.tube(a,b,.014*scale,rim,6);g.box(b,(.095*scale,.022*scale,.075*scale),rub,yaw,bevel=.006*scale)
    # actual open wire basket with floor and four thin rails; lock loop.
    for y in (.77,.98):
        pts=[(.47,y,-.13),(.78,y,-.13),(.78,y,.13),(.47,y,.13),(.47,y,-.13)];g.line([T(p)for p in pts],.009*scale,rim,5)
    for x in (.49,.59,.69,.77):
        for z in (-.13,.13):g.tube(T((x,.77,z)),T((x,.98,z)),.005*scale,rim,4)
    for z in (-.12,0,.12):g.tube(T((.49,.77,z)),T((.77,.77,z)),.006*scale,rim,4)
    g.wheel(T((-.39,.72,.08)),.075*scale,.009*scale,'#313638',rot((0,0,1),yaw),12,4)
    if old:
        g.box(T((.58,.816,.045)),(.19*scale,.10*scale,.12*scale),'#7a7058',yaw,bevel=.012*scale)
        g.box(T((-.27,.995,.01)),(.10*scale,.008*scale,.018*scale),'#b7a085',yaw)
# 0159 actual iron fence and vines, never blocks existing routes; continuous collision.
g=G('wg2a-0159','iron_fence_vines')
x=-12.55;z0=-1.2;z1=8.25
for j in range(7):
    z=z0+j*(z1-z0)/6;g.box((x,.115,z),(.28,.20,.30),'#92887a',bevel=.018);g.box((x,1.00,z),(.085,1.82,.085),'#404c43',bevel=.009)
for z in [z0+i*.21 for i in range(46) if z0+i*.21<z1]:
    lean=.018*sin(z*7);g.tube((x,.22,z),(x+lean,1.71,z+.02*sin(z*3)),.019,'#455748',5)
    g.fan((x+lean,1.71,z+.02*sin(z*3)),.04,.09,'#4d4e40',4)
    if random.random()<.45:g.tube((x+.02,.29,z),(x+.02,.50,z),.017,'#80513b',5)
for y in (.32,1.38):
    g.box((x,y,(z0+z1)/2),(.048,.045,z1-z0),'#465346')
for j in range(6):
    z=z0+.7+j*1.43;pts=[(x+.07,.18+i*.20,z+.21*sin(i*.7+j))for i in range(8)];g.line(pts,.01,'#726749',5)
    for i,p in enumerate(pts):
        for s in (-1,1):g.leaf(add(p,(.013,0,s*.045)),(.12,.073),random.choice(['#586f3e','#74814a','#345634']),s*.72,.095)
block(x,(z0+z1)/2,.22,z1-z0+.20);target(g.id,(x+.020,1.38,.22),(-11.55,.22),(-11.9,1.44,.22))
# 0212 moss strip distinct from sparse grass, wall foot.
g=G('wg2a-0212','shade_moss')
for i in range(30):
    z=-.7+i*.052;x=-12.39+random.uniform(-.035,.035);rx=random.uniform(.06,.125);rz=random.uniform(.05,.105);yc=.024+random.uniform(.0,.008)
    vs=[(x,yc+.008,z)]+[(x+rx*random.uniform(.70,1.12)*cos(k*pi/3),yc,z+rz*random.uniform(.75,1.16)*sin(k*pi/3))for k in range(6)]
    g.mesh(vs,[(0,1+k,1+(k+1)%6)for k in range(6)],random.choice(['#495e3a','#354836','#637344','#6e754a']))
grass(g,-12.33,.05,.039,17,.12,1.2,'#6d8050',.08);leaves(g,-12.23,.05,.022,4,.16,1.15)
target(g.id,(-12.34,.041,.07),(-11.25,.08),(-11.85,.66,.12))
# 0263 separate masonry repair pile.
g=G('wg2a-0263','salvaged_brick_pile')
brick_places=[
 (-12.10,.069,1.88,-.09),(-11.83,.069,1.88,.06),(-12.10,.069,2.04,.03),(-11.83,.069,2.04,-.06),(-12.10,.069,2.20,.11),(-11.83,.069,2.20,-.12),
 (-12.06,.177,1.96,.08),(-11.82,.177,1.96,-.03),(-12.06,.177,2.13,-.08),(-11.82,.177,2.13,.07),(-11.96,.285,2.05,.12)]
for k,(x,y,z,angle) in enumerate(brick_places):
    g.box((x,y,z),(.225,.106,.115),random.choice(['#997660','#a78068','#847568','#b3a68c']),angle,.008 if k%3==0 else 0)
for p in [(-11.53,.065,2.20),(-11.72,.065,2.45)]:g.box(p,(.21,.095,.16),'#a29b89',.19,.012)
leaves(g,-11.8,2.08,.026,7,.70,.70);block(-11.83,2.11,.85,.85)
target(g.id,(-11.85,.28,2.14),(-10.66,2.12),(-11.03,.86,2.12))
# 0313 outside fence grass, clear path round ends.
g=G('wg2a-0313','wall_outer_weed_strip')
for i in range(9):grass(g,-13.28,2.60+i*.28,.025,13,.26,.23,'#777b47',.27)
leaves(g,-13.28,3.7,.029,8,.26,2.5);target(g.id,(-13.28,.18,3.7),(-13.85,3.7),(-13.58,.68,3.7))
# 0106 U racks and two actual transport bicycles; not rideable.
g=G('wg2a-0106','private_bike_rack')
cx=-8.55;cz=2.60
for i in range(4):
    z=cz-1.2+i*.80;g.box((cx,.055,z),(1.05,.085,.21),'#969486',bevel=.012)
    pts=[(cx-.36,.10,z),(cx-.36,.57,z),(cx-.28,.73,z),(cx+.28,.73,z),(cx+.36,.57,z),(cx+.36,.10,z)]
    g.line(pts,.031,'#777e7d',8)
    g.tube((cx-.365,.12,z),(cx-.365,.20,z),.025,'#895943',6)
bike(g,(-8.75,.02,cz-.79),0,False,.91);bike(g,(-8.4,.02,cz+.79),pi,False,.86)
block(cx,cz,2.05,3.15);target(g.id,(cx+.06,.73,cz+.40),(-7.03,cz+.40),(-7.55,1.23,cz+.40))
# 0362 old standalone bicycle, along fence direction (separate host).
g=G('wg2a-0362','abandoned_bicycle');bike(g,(-11.83,.021,4.55),pi/2,True,.89)
g.box((-11.82,.024,4.52),(.22,.012,.70),'#8d6952',.17);block(-11.83,4.55,.60,1.60)
target(g.id,(-11.83,.85,4.72),(-10.76,4.55),(-11.12,1.16,4.66))
# 0412 small used child tricycle, mechanically distinct from adult bicycles.
g=G('wg2a-0412','abandoned_child_trike')
O=(-11.75,.025,6.28);T=lambda p:add(O,rot(p,.18))
for p,r in [((.34,.23,0),.20),((-.32,.16,-.235),.13),((-.32,.16,.235),.13)]:
    g.wheel(T(p),r,.029,'#55463c',rot((0,0,1),.18),14,4);g.wheel(T(p),r*.73,.014,'#a59a82',rot((0,0,1),.18),12,3)
    for a in range(5):g.tube(T(p),T((p[0]+r*.63*cos(a*2*pi/5),p[1]+r*.63*sin(a*2*pi/5),p[2])),.007,'#8a7768',5)
for a,b in [((-.32,.18,-.235),(-.32,.18,.235)),((-.32,.19,0),(.12,.38,0)),((.12,.38,0),(.30,.58,0)),((.30,.58,0),(.34,.23,0)),((-.15,.29,0),(-.19,.44,0))]:g.tube(T(a),T(b),.023,'#8c6247',7)
g.box(T((-.19,.46,0)),(.23,.055,.22),'#926e5c',.18,.02)
g.line([T((.30,.55,-.20)),T((.30,.60,-.07)),T((.30,.60,.07)),T((.30,.55,.20))],.018,'#9d7253',6)
g.box(T((.28,.51,.14)),(.11,.13,.08),'#77715c',.18,.014)
for s in (-1,1):g.box(T((.34,.23,s*.085)),(.09,.025,.055),'#5f5a53',.18)
block(-11.75,6.28,.92,.78);target(g.id,(-11.56,.57,6.29),(-10.62,6.28),(-11.04,.96,6.30))
# 0462 real broken cane chair (never usable as seat).
g=G('wg2a-0462','broken_rattan_chair');O=(-11.63,.022,7.61);a=-.18;T=lambda p:add(O,rot(p,a))
for i,(x,z) in enumerate([(-.24,-.22),(.24,-.22),(-.24,.22),(.24,.22)]):
    g.tube(T((x+.045*sin(i),.015,z)),T((x,.43,z)),.028,'#766347',7)
for side in (-1,1):
    g.line([T((side*.24,.40,.24)),T((side*.25,.51,.19)),T((side*.25,.62,-.06)),T((side*.24,.48,-.21))],.027,'#8c795a',7)
    g.line([T((side*.24,.43,-.22)),T((side*.27,.75,-.29)),T((side*.24,.91,-.29))],.028,'#807258',7)
g.line([T((-.24,.91,-.29)),T((0,.95,-.28)),T((.24,.91,-.29))],.022,'#9a8467',7)
for k in range(10):
    x=-.21+k*.046
    if k not in (2,6):g.tube(T((x,.424,-.2)),T((x,.423,.20)),.007,'#968460',5)
    if k not in (1,5,8):g.tube(T((x,.49,-.245)),T((x,.88,-.29)),.008,'#9e8a66',5)
for k in range(8):
    z=-.19+k*.054
    g.tube(T((-.22,.43,z)),T((.22 if k not in [3,4] else .03,.43,z)),.008,'#af9871',5)
    y=.53+k*.045;g.tube(T((-.23,y,-.27)),T((.23,y,-.27)),.006,'#9f8764',5)
g.box(T((.02,.424,.07)),(.18,.018,.15),'#88816c',a)
block(-11.63,7.61,.68,.66);target(g.id,(-11.60,.68,7.35),(-10.70,7.75),(-11.13,1.02,7.74))
# 0507 long sit-cap actual flowerbed, 0904 distinct soil interior, two real physical surfaces.
g=G('wg2a-0507','worn_sittable_flowerbed_edge')
border(g,-4.95,2.9,2.45,1.67,.225,'#a39b8c',.39,.32)
# small chipping scars and green seam tufts, no second anchor for same stone edges.
for i in range(9):
    x=-6.1+i*.27;g.box((x,.422,3.76),(.075,.006,.10),'#b3ad9f')
grass(g,-4.95,3.53,.42,10,2.0,.12,'#72794e',.055)
block(-4.95,2.9,2.79,2.0);target(g.id,(-4.95,.42,3.74),(-4.95,4.45),(-4.95,.95,4.28),seat=(-4.95,.42,3.835))
# soil inside same actual bed (not alias: actual independent physical material surface).
g=G('wg2a-0904','compacted_flowerbed_soil');soil(g,-4.95,2.9,.335,2.13,1.35)
grass(g,-5.65,2.63,.35,24,.55,.63,'#65714a',.21)
for p in [(-5.66,.61,2.48),(-5.35,.62,2.69),(-4.15,.62,2.57)]:g.blob(p,.33,.32,.29,'#697849',9)
target(g.id,(-4.64,.348,3.43),(-4.35,4.57),(-4.42,1.10,4.18))
# 0654 actual walkable array of square paving, distinct from 0854 curbstones.
g=G('wg2a-0654','worn_square_walkway')
for j in range(12):
    for i in range(3):
        x=-2.92+i*.435;z=1.05+j*.435
        g.box((x,.027+(.008 if (i,j) in [(1,3),(2,7)] else 0),z),(.418,.028,.418),mix('#9f9a8c',random.uniform(.90,1.08)))
grass(g,-2.70,3.45,.041,15,.02,3.6,'#8b8c5a',.036)
leaves(g,-2.47,3.70,.045,14,1.1,4.7)
target(g.id,(-2.49,.044,4.53),(-2.49,5.43),(-2.49,.80,5.0))
# 0854 actual separately constructed curb line along path, low walk-over profile.
g=G('wg2a-0854','worn_path_kerbstones')
for side in (-1,1):
    for j in range(12):
        z=1.05+j*.435;x=-2.485+side*.70
        g.box((x,.075,z),(.13,.13,.423),mix('#9a9587',random.uniform(.80,1.13)),bevel=.012 if j%3==0 else 0)
grass(g,-3.2,4.4,.14,10,.04,2.70,'#797f50',.06)
target(g.id,(-3.185,.14,5.15),(-2.68,5.83),(-2.80,.83,5.45))
# 0954 separately bounded yellow-green dry grass patch, not conflated with bed.
g=G('wg2a-0954','separate_dry_grass_patch');soil(g,-6.38,6.92,.033,1.45,1.25)
grass(g,-6.38,6.92,.055,90,1.35,1.1,'#a6a35e',.18);leaves(g,-6.38,6.92,.061,17,1.2,1.0)
for j in range(3):
    for side in (-1,1):g.box((-6.87+j*.48,.096,6.92+side*.69),(.465,.16,.15),'#aaa395',bevel=.012)
block(-6.38,6.92,1.65,1.55);target(g.id,(-6.20,.13,7.25),(-6.05,8.05),(-6.10,.83,7.78))
# 1104 actual tree pit soil and woody trunk, small leaves.
g=G('wg2a-1104','tree_pit_with_weathered_soil')
soil(g,-7.48,-.47,.07,1.45,1.36)
for s in (-1,1):
    for i in range(3):
        g.box((-7.96+i*.48,.10,-.47+s*.73),(.46,.17,.14),'#a59d8d',bevel=.013)
        g.box((-7.48+s*.73,.10,-.95+i*.48),(.14,.17,.46),'#a09a89',bevel=.013)
g.tube((-7.48,.065,-.47),(-7.51,2.05,-.50),.11,'#6d5c46',10,.073)
for i,s in enumerate((-1,1,-1,1)):
    g.tube((-7.51,1.45+i*.16,-.50),(-7.51+s*(.38+i*.06),2.45+i*.10,-.50+(.35 if i%2 else -.30)),.048,'#6e5e45',7,.024)
for p in [(-7.78,2.48,-.69),(-7.14,2.57,-.63),(-7.38,2.80,-.40),(-7.60,2.62,-.15),(-7.9,2.54,-.22)]:g.blob(p,.62,.40,.56,random.choice(['#74854a','#657447','#819052']),9)
grass(g,-7.48,-.47,.085,23,1.2,1.14,'#69794b',.10);block(-7.48,-.47,1.62,1.62)
target(g.id,(-7.06,.080,-.12),(-6.27,-.10),(-6.63,.73,-.04))
# 1604 genuinely different short cylindrical stone garden planter and old pot.
g=G('wg2a-1604','stone_pedestal_planter')
C=(-4.52,0,7.50)
for i in range(8):
    a=i*2*pi/8;g.box((C[0]+.45*cos(a),.16,C[2]+.45*sin(a)),(.34,.28,.29),mix('#aca397',random.uniform(.85,1.10)),-a,.024)
g.tube((C[0],.035,C[2]),(C[0],.24,C[2]),.40,'#7b6e5b',12)
grass(g,C[0],C[2],.255,26,.66,.66,'#7e804e',.14);leaves(g,C[0],C[2],.259,10,.62,.62)
g.tube((C[0]+.08,.26,C[2]-.04),(C[0]+.08,.44,C[2]-.04),.105,'#a57b60',10,.145)
g.tube((C[0]+.08,.43,C[2]-.04),(C[0]+.08,.45,C[2]-.04),.13,'#5d523d',10)
grass(g,C[0]+.08,C[2]-.04,.455,9,.18,.18,'#687c4a',.18)
g.box((C[0]-.65,.065,C[2]+.34),(.215,.095,.11),'#9d7760',.44,.012)
block(C[0],C[2],1.23,1.25);target(g.id,(C[0]+.08,.50,C[2]-.04),(-4.15,8.65),(-4.33,1.07,8.16))
# 1654 physically separate low stone pedestal/seat, inspect only.
g=G('wg2a-1654','separate_old_stone_stool');C=(-3.06,0,8.85)
g.tube((C[0],.018,C[2]),(C[0],.105,C[2]),.29,'#8a8477',10,.27)
g.tube((C[0],.101,C[2]),(C[0],.31,C[2]),.20,'#9f988a',10,.18)
g.tube((C[0],.30,C[2]),(C[0],.42,C[2]),.275,'#adaba0',12,.26)
leaves(g,C[0],C[2],.432,7,.40,.40);g.box((C[0]+.36,.06,C[2]+.08),(.19,.095,.11),'#9c8068',.2,.009)
block(C[0],C[2],.62,.62);target(g.id,(C[0],.423,C[2]+.08),(-2.17,9.13),(-2.62,.97,9.02))
# Signs. Existing exterior wall at z=-2.93; actual notice faces spaced away from old corridor.
# All material texture content is packaged and separate from geometry. Text is candidate only, no real phone or price.
def texmat():
    m=bpy.data.materials.new('W23C_NoticeAtlas');m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Roughness'].default_value=.92
    node=m.node_tree.nodes.new('ShaderNodeTexImage');node.image=bpy.data.images.load(str(OUT/'notices.png'));node.image.pack();m.node_tree.links.new(node.outputs['Color'],b.inputs['Base Color']);return m
TEX=texmat()
def sign_quad(id,name,center,width,height,cell,face='z'):
    x,y,z=center;w=width/2;h=height/2
    if face=='z': vs=[(x-w,y-h,z),(x+w,y-h,z),(x+w,y+h,z),(x-w,y+h,z)]
    else: vs=[(x,y-h,z+w),(x,y-h,z-w),(x,y+h,z-w),(x,y+h,z+w)]
    n='W23C_'+id.replace('-','_')+'_'+name;me=bpy.data.meshes.new(n+'_Mesh');me.from_pydata([B(p)for p in vs],[],[(0,1,2,3)]);me.update();o=bpy.data.objects.new(n,me);bpy.context.collection.objects.link(o);o.data.materials.append(TEX)
    u0,v0,u1,v1=cell;uv=me.uv_layers.new(name='UVMap');coords=[(u0,1-v1),(u1,1-v1),(u1,1-v0),(u0,1-v0)]
    for i in range(4):uv.data[i].uv=coords[i]
    o['original_id']=id;o['candidate_not_canon']=True
# rental housing sheet layered with worn old edges/backing; read at natural entrance.
g=G('wg2b-0067','rental_notice_paper_layers')
x=-2.65;y=1.52;z=-2.921
g.box((x,y,z),(.52,.68,.012),'#a18c72')
g.box((x+.13,y+.27,z+.010),(.25,.14,.012),'#d0c6a4',.0)
sign_quad(g.id,'actual_rental_print',(x,y,z+.021),.46,.63,(.005,.005,.495,.995))
g.box((x+.20,y+.27,z+.027),(.115,.13,.012),'#c8bda1')
target(g.id,(x,y,z+.022),(x,-1.82),(x,1.54,-2.34))
# 0269 small clean public safety graphic distinct from rental.
g=G('wg2b-0269','safety_poster_pins');x=2.45;y=1.56;z=-2.92
g.box((x,y,z),(.45,.56,.011),'#d9d5bd')
sign_quad(g.id,'actual_safety_print',(x,y,z+.014),.43,.54,(.505,.005,.995,.495))
for s in (-1,1):g.blob((x+s*.19,y+.24,z+.017),.012,.012,.007,'#8e8f7d',6)
target(g.id,(x,y,z+.015),(x,-1.82),(x,1.57,-2.34))
# 0468 standalone kiosk service board, outside apartment but independent physical fixture.
g=G('wg2b-0468','community_service_board')
x=3.72;z=-.64
for s in (-1,1):
    g.box((x+s*.59,.11,z),(.22,.20,.25),'#9b9284',bevel=.012)
    g.box((x+s*.59,.94,z),(.075,1.72,.075),'#5d6c60',bevel=.006)
g.box((x,1.45,z),(1.26,.82,.13),'#6b796c',bevel=.018);g.box((x,1.455,z+.075),(1.14,.68,.025),'#b9a98d')
sign_quad(g.id,'actual_service_print',(x,1.455,z+.091),1.11,.65,(.505,.505,.995,.995))
for i in range(5):
    g.blob((x-.47+i*.23,1.72,z+.096),.012,.012,.008,'#685a4d',5)
block(x,z,1.43,.32);target(g.id,(x,1.455,z+.092),(x,.54),(x,1.46,-.07))
# 0108 physically independent exterior torn paste residue, on actual west shed wall.
g=G('wg2a-0108','shed_torn_ad_layers')
x=5.979;y=1.40;z=2.20
for i in range(13):
    zz=z+random.uniform(-.30,.30);yy=y+random.uniform(-.35,.32);g.box((x-random.uniform(.003,.015),yy,zz),(.012,random.uniform(.07,.19),random.uniform(.07,.17)),random.choice(['#b7ac90','#c8c1a8','#aaa28c','#d3c7ac']))
# irregular four-corner fragments and actual torn edge fins, not a second full poster.
for i in range(7):
    zz=z+random.uniform(-.24,.24);yy=y+random.uniform(-.26,.24)
    g.mesh([(x-.014,yy,zz),(x-.014,yy+.075,zz-.03),(x-.025,yy+.065,zz+.08),(x-.014,yy-.03,zz+.09)],[(0,1,2,3)],'#e0d3b5')
target(g.id,(x-.019,y,z),(4.83,z),(5.42,y+.03,z))
# Source-disposition duplicates attached only through primary physical group, no inflated anchors.
ALIASES=[
 {'sourceId':'wg2a-0754','primaryId':'wg2a-0654','reason':'同一实际步道砖缝、沙草与旧砖，不添加第二块同类地面；显式部分细节'},
 {'sourceId':'wg2a-1004','primaryId':'wg2a-0507','reason':'同一实际花坛磨损石沿，独立土面另有0904；不另外计同沿'},
 {'sourceId':'wg2a-1254','primaryId':'wg2a-0507','reason':'同一真实围石的片体磨圆/掉碴来源，避免重复锚点，部分细节'}]
for g in GEOS:g.finalize()
# Preserve material and physical pieces editable in one independently named mesh per source, with atlas paper separated.
for o in bpy.context.scene.objects:o.select_set(True)
bpy.context.scene.world.color=(.32,.32,.32)
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'W23C-community-additions.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(OUT/'W23C-community-additions.glb'),export_format='GLB',use_selection=False,export_materials='EXPORT',export_animations=False,export_cameras=False,export_lights=False)
(OUT/'targets-proposal.json').write_text(json.dumps({'targets':list(D.values()),'blocks':BLOCKS,'aliases':ALIASES,'seatHeading':{'wg2a-0507':pi},'note':'W23C independent candidate. Source interactions only. Seat action uses existing Focus.seat with fixed south-facing heading; no new scripted NPC or address.'},ensure_ascii=False,indent=2))
print('CANDIDATE',len(D),'targets,',len(BLOCKS),'collision blocks,',len(ALIASES),'same-source dispositions')
