"""Donghai harbor. Blender 4.5+, run from app root with --background --python or the bpy wheel."""
from pathlib import Path
import bpy
import bmesh
from math import sin, cos, pi
from mathutils import Vector, Matrix

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public/local-scene/harbor.glb'
BLEND = ROOT / 'world/东海市港口.blend'
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.name = '东海市 · 候选港口'
scene.render.engine = 'CYCLES'
scene.cycles.samples = 8
scene.render.resolution_x, scene.render.resolution_y = 1360, 950
scene.render.resolution_percentage = 100
scene.view_settings.view_transform = 'AgX'
scene.world = bpy.data.worlds.new('Dusk')
scene.world.color = (0.055,0.092,0.16)
def color(h):
    return tuple(((h >> i & 255)/255)**2.2 for i in [16,8,0]) + (1,)
ink=0x183042; navy=0x254A60; jade=0x148584; mint=0x57C5B6; cream=0xF8EBCF
coral=0xEF5C40; yellow=0xFFBE51; ash=0x93A9B3; sea=0x376C87; rust=0x97462D
wood=0xBD7546; oak=0xDE9C60; rope=0xEBC089; sand=0xC69F6B; glass=0x77CADA
mat=bpy.data.materials.new('Harbor · painted steel, cedar and hemp')
mat.use_nodes=True
tree=mat.node_tree
vc=tree.nodes.new('ShaderNodeVertexColor')
vc.layer_name='Tint'
bs=tree.nodes.get('Principled BSDF')
tree.links.new(vc.outputs['Color'],bs.inputs['Base Color'])
bs.inputs['Roughness'].default_value=.68
def vec(x,y,z): return Vector((x,-z,y))
# x across, y height, z facing the visitor. Convert once to Blender's Z up.
def start():
    global bm,tint
    bm=bmesh.new()
    tint=bm.verts.layers.float_color.new('Tint')
def finish(name,origin=(0,0,0)):
    mesh=bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    mesh.color_attributes.active_color=mesh.color_attributes['Tint']
    mesh.materials.append(mat)
    obj=bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(obj)
    obj.parent=parent
    obj.location=vec(*origin)
    return obj
def geom(verts, tint_hex, transform):
    for v in verts:
        v.co=transform @ v.co
        v[tint]=color(tint_hex)
def box(x,y,z,w,h,d,c,tilt=0):
    m=Matrix.Translation(vec(x,y,z)) @ Matrix.Rotation(tilt,4,'Y') @ Matrix.Diagonal((w,d,h,1))
    geom(bmesh.ops.create_cube(bm,size=1)['verts'],c,m)
def rod(p,q,r,c,n=10,r2=None):
    a,b=vec(*p),vec(*q)
    v=b-a
    m=Matrix.Translation((b+a)*.5) @ v.to_track_quat('Z','Y').to_matrix().to_4x4()
    geom(bmesh.ops.create_cone(bm,cap_ends=True,cap_tris=False,segments=n,radius1=r,radius2=r if r2 is None else r2,depth=v.length)['verts'],c,m)
def post(x,z,y,h,r,c,n=12,r2=None):rod((x,y,z),(x,y+h,z),r,c,n,r2)
def orb(x,y,z,w,h,d,c):
    geom(bmesh.ops.create_uvsphere(bm,u_segments=10,v_segments=6,radius=1)['verts'],c,
         Matrix.Translation(vec(x,y,z)) @ Matrix.Diagonal((w,d,h,1)))
def path(points,r,c,n=6):
    for a,b in zip(points,points[1:]):rod(a,b,r,c,n)
def ring(x,y,z,r,t,c,vertical=False,striped=False):
    # Continuous low-poly torus with optional reflective bands.
    grid=[]
    for i in range(32):
        u=i*pi/16
        row=[]
        for j in range(8):
            v=j*pi/4
            a=(r+t*cos(v))*cos(u); b=(r+t*cos(v))*sin(u); k=t*sin(v)
            p=vec(x+a,y+b,z+k) if vertical else vec(x+a,y+k,z-b)
            vert=bm.verts.new(p)
            vert[tint]=color(cream if striped and i%8 in (0,1,7) else c)
            row.append(vert)
        grid.append(row)
    for i in range(32):
        for j in range(8):
            bm.faces.new([grid[i-1][j-1],grid[i][j-1],grid[i][j],grid[i-1][j]])
def plank(x,y,z,w,h,d,i):
    box(x,y,z,w,h,d,[oak,wood,0xCB8956,0xDA9055][i%4])
def roof(w,d,h):
    for s in (-1,1):
        box(s*w*.25,h,0,w*.52,.12,d,jade,s*.19)
        box(s*w*.50,h-.10,0,.09,.15,d+.06,ink)
        for j in range(8):
            box(s*w*.25,h+.067,(j-3.5)*d/8,w*.52,.035,.04,mint,s*.19)
    box(0,h+w*.05,0,.13,.12,d+.1,navy)
def seat(i):
    for s in (-1,1):
        for z in (-.29,.29):box(s*.91,.29,z,.095,.58,.11,ink)
        box(s*.91,.52,0,.14,.13,.85,jade)
        if i!=537:
            box(s*.91,.92,-.335,.08,.74,.08,navy)
            box(s*.91,.80,.04,.10,.08,.82,navy)
            box(s*.91,.69,.32,.07,.26,.08,navy)
    for j in range(5):plank(0,.617,(j-2)*.152,2.23,.09,.14,i+j)
    if i!=537:
        for j in range(3):
            plank(0,.84+j*.17,-.29,2.2,.14,.08,i+j)
            for s in (-1,1):rod((s*.91,.84+j*.17,-.26),(s*.91,.84+j*.17,-.236),.022,cream,6)
    if i in (285,2284):
        for x in (-1.35,1.35):
            box(x,1.48,-.48,.105,2.96,.13,navy)
            box(x,.17,-.48,.24,.34,.24,ash)
            rod((x,2.15,-.48),(x,2.84,.64),.052,jade)
        roof(3.25,2.25,3.06)
        box(0,2.68,-.43,2.58,.19,.08,coral if i==285 else yellow)
def station(i):
    main=cream if i==39 else (sea if i==88 else coral)
    box(0,1.24,0,2.56,2.48,2.05,main)
    box(0,.13,0,2.84,.26,2.31,ink)
    for s in (-1,1):
        for z in (-1,1):box(s*1.26,1.29,z,.095,2.56,.11,navy)
        for j in range(7):box(s*1.29,1.23,(j-3)*.27,.04,2.05,.042,ash if i!=237 else rust)
    if i==39:
        roof(3.08,2.6,2.68)
        for a in (-.78,0,.78):
            box(a,1.65,1.04,.78,1.02,.1,ink)
            box(a,1.65,1.10,.68,.90,.04,glass)
            box(a,1.49,1.13,.71,.042,.025,cream)
        box(0,1.08,1.18,2.65,.12,.42,jade)
        for s in (-1,1):
            box(s*1.32,1.63,0,.11,1,1.7,navy)
            box(s*1.385,1.63,0,.04,.84,1.54,glass)
        post(-.98,-.7,2.7,1,.028,ink,6)
        for j in range(3):box(-.98,3.37+j*.12,-.7,.52-j*.09,.025,.026,ash)
    else:
        box(0,2.5,0,2.8,.12,2.22,navy)
        for s in (-1,1):
            box(s*.575,1.32,1.06,1.11,2.14,.065,ink)
            box(s*.575,1.32,1.11,1.01,2.02,.06,main if i==237 else cream)
            for j in range(2):
                x=s*(.24+.64*j)
                post(x,1.19,.34,1.94,.034,ash,8)
                for h in (.48,1.1,2.1):box(x,h,1.21,.15,.07,.08,navy)
            box(s*.39,1.02,1.28,.34,.06,.06,yellow)
        box(.56,1.76,1.17,.28,.25,.04,cream if i==237 else sea)
def barrier():
    for s in (-1,1):
        x=1.65*s
        box(x,.1,0,.61,.2,.55,ink)
        box(x,.61,0,.42,.89,.38,yellow)
        for j in range(3):box(x,.37+j*.23,0,.43,.095,.39,navy)
    box(-1.65,1.19,-.05,.58,.44,.48,navy)
    rod((-1.65,1.15,.18),(-1.65,1.15,.31),.17,cream,14)
    post(-1.65,-.1,1.42,.14,.105,coral)
    box(1.65,1.035,0,.42,.06,.45,ink)
    finish('Pedestals')
    start()
    box(1.66,0,.03,3.32,.19,.13,cream)
    for j in range(6):
        box(.37+.525*j,0,.03,.21,.186,.143,coral)
    box(.07,-.01,.026,.39,.3,.18,ink)
    finish('Boom',(-1.65,1.15,.20))
    start()

def lamps(i):
    if i==139:
        for s in (-1,1):
            post(s*2,0,0,3.56,.078,navy)
            post(s*2,0,0,.29,.185,ink)
            post(s*2,0,3.48,.14,.11,yellow)
        p=[(j*.25,3.02+.46*(j/8)**2,0) for j in range(-8,9)]
        path(p,.023,ink)
        bulbs=p[::2]
        for x,y,z in bulbs:post(x,z,y-.14,.14,.055,navy)
    else:
        post(0,0,0,.23,.64,ink,16)
        post(0,0,.23,1.98,.48,coral,16,.23)
        for h in (.62,1.43):post(0,0,h,.29,.49-.125*(h-.23),cream,16,.455-.125*(h-.23))
        post(0,0,2.21,.15,.56,navy,16)
        for j in range(8):
            x=.46*sin(j*pi/4); z=.46*cos(j*pi/4)
            post(x,z,2.34,.53,.023,ink,6)
        ring(0,2.87,0,.46,.03,navy)
        post(0,0,2.98,.26,.49,coral,16,.10)
        post(0,0,3.24,.28,.042,ink,6)
    finish('Fixture_'+str(i))
    start()
    if i==139:
        for x,y,z in bulbs:orb(x,y-.247,z,.098,.142,.098,cream)
    else:
        post(0,0,2.36,.62,.31,cream,16)
    finish('Light_'+str(i))

def wharf(i):
    for s in (-1,1):
        box(s*.45,.34,0,.15,.29,4.22,ink)
        for k in (-1.88,0,1.88):
            post(s*.64,k,0,1.22,.08,wood)
            post(s*.64,k,1.19,.09,.096,cream)
        path([(s*.64,1.15-.12*abs(sin(k*pi/8)),1.88*k/8) for k in range(-8,9)],.032,rope)
    for j in range(17):
        z=(j-8)*.247
        if i==31:box(0,.49,z,1.29,.14,.24,ash if j%3 else 0xB7BEC1)
        else:plank(0,.49,z,1.29,.14,.24,j)
        for s in (-1,1):post(s*.46,z,.56,.011,.024,ink,6)
def kit(i):
    if i==86:
        post(0,0,0,1.96,.07,navy)
        post(0,0,0,.1,.37,ink)
        ring(0,1.23,.22,.53,.136,coral,True,True)
        ring(0,1.23,.22,.72,.022,rope,True)
        for s in (-1,1):box(s*.70,1.23,.22,.14,.065,.068,cream)
    if i==33:
        post(0,0,0,.1,.53,ink)
        post(0,0,.1,.86,.23,navy)
        post(0,0,.89,.14,.39,yellow)
        for j in range(5):ring(0,.16+j*.126,0,.31,.065,rope)
        for j in range(3):ring(.54,.062+j*.091,.46,.38,.049,oak)
    if i==34:
        post(0,0,0,1.7,.036,navy)
        post(0,0,0,.11,.45,ink)
        box(0,1.44,0,1.18,.1,.11,ink)
        for s in (-1,1):
            box(.212*s,1.1,0,.36,.9,.24,coral)
            box(.26*s,1.15,.136,.084,.77,.035,cream)
        box(0,.95,.13,.8,.09,.062,yellow)
        orb(0,1.81,0,.39,.3,.36,yellow)
        post(0,.04,1.73,.06,.45,yellow)
    if i==35:
        for s in (-1,1):
            x=.6*s
            for layer in range(1 if s==1 else 2):
                y=.44*layer
                box(x,y+.2,0,1.08,.37,.86,cream)
                box(x,y+.385,0,1.12,.09,.9,sea)
                box(x,y+.426,0,1,.024,.79,glass)
                for j in range(3):
                    z=(j-1)*.25
                    orb(x,y+.47,z,.36,.105,.11,ash if j%2 else 0x529B9C)
                    orb(x+.23,y+.53,z,.037,.037,.037,ink)
                    rod((x-.48,y+.47,z),(x-.29,y+.47,z),.125,navy,4,.031)
    if i==36:
        for s in (-1,1):post(s*.94,0,0,1.56,.072,wood)
        for j in range(12):
            x=-.88+.16*j
            h=1.18+.22*x*x
            rod((x,.1,.01),(x,h,0),.013,jade,5)
            if j%2==0:orb(x,h,0,.094,.091,.096,coral if j%4 else yellow)
        for k in range(8):
            path([(j*.19,.12+k*(1.08+.22*(j*.19)**2)/7,0) for j in range(-5,6)],.014,mint,5)
        for j in range(3):ring(0,.09+j*.11,.25,.49,.063,jade)
    if i>=1200:
        for j in range(5):plank(0,.09,(j-2)*.219,1.65,.16,.20,j)
        for k in range(3):
            orb(.34*(k-1),.32+.205*k,0,.47,.235,.39,sand if k!=1 else rope)
            post(.34*(k-1),0,.49+.205*k,.13,.084,wood,9,.125)
            ring(.34*(k-1),.54+.205*k,0,.102,.021,ink)
        for x in (-.42,.3):box(x,.55,0,.065,.9,.95,0x987143)

# The quay is attached to the gate, so it shares the same streaming lifetime.
def promenade():
    import random
    rng=random.Random(32)
    start()
    # Local x origin is the midpoint of the berths.
    for i in range(12):
        for j in range(8):
            box(-15.125+i*2.75,-.081,1.375-j*2.75,2.726,.15,2.728,rng.choice((0x53697A,0x50687B,0x4F6475,0x4E647A)))
    for j in range(10):
        z=2-j*2.1
        for s in (-1,1):box(-2.75+s*2,.003,z,.082,.014,1.48,cream)
    # Lane markings and striped curbs.
    for x in (-11,0,11):
        for j in range(3):
            z=-j*5.5
            box(x-.97,.008,z,.062,.015,4.3,yellow)
            box(x-.75,.008,z+2.15,.5,.015,.06,yellow)
            box(x-.75,.008,z-2.15,.5,.015,.06,yellow)
    for i in range(44):
        box(-16.125+.75*i,.063,-19.13,.75,.16,.32,ink if i%2 else yellow)
    for z in (.65,-3.1,-8.5):
        box(-2.75,.013,z,.17,.022,.65,cream)
        for s in (-1,1):rod((-2.75,.018,z-.57),(-2.75+s*.33,.018,z-.15),.058,cream,5)
    # Plank walkways and low rope rails flanking the working yard.
    for side in (-1,1):
        for j in range(44):plank(side*15.91,.027,2.5-j*.499,1.17,.09,.482,j)
        for j in range(9):
            post(side*16.32,2.4-j*2.65,.04,.93,.109,wood,8)
            post(side*16.32,2.4-j*2.65,.91,.14,.114,cream,8)
        path([(side*16.32,.88-.2*abs(sin(pi*k/6)),2.4-2.65*k/6) for k in range(49)],.034,rope)
    # Turquoise basin. Wavelets have fixed placements so re-exporting stays deterministic.
    for i in range(7):
        box(0,-.125,-20.02-i*1.36,32.97,.24,1.361,[0x186680,0x176E8B,0x147991,0x197E96,0x207C93,0x15748F,0x236983][i])
    for k in range(102):
        box(rng.uniform(-15.9,15.9),.012,rng.uniform(-28.62,-19.54),rng.uniform(.26,1.24),.015,rng.uniform(.027,.111),rng.choice([0x76DCD8,0x388FA6,0x4FA9BD]))
    for x in (-15, -10,-5,0,5,10,15):
        post(x,-19.52,0,.95,.17,ink,10)
        post(x,-19.52,.85,.16,.175,yellow,10)
    path([(-15+.5*i,.8-.27*abs(sin(i*pi/10)),-19.52) for i in range(61)],.044,rope)
    finish('Quayside',(2.75,0,0))
def craft(small=False):
    # A flared, plank-built fishing boat (wg2a-0032) and tender (wg2a-0132).
    start()
    length=3.54 if small else 7.5
    b=.76 if small else 1.32
    s=.62 if small else 1
    profile=[(-.49,.63,.13),(-.40,.89,.03),(-.18,1,0),(.14,1,0),(.35,.80,.06),(.465,.36,.21),(.5,.015,.38)]
    stations=[]
    for x,span,lift in profile:
        stations.append((x*length,span*b,lift*s))
    for side in [-1,1]:
        for idx,((x0,w0,h0),(x1,w1,h1)) in enumerate(zip(stations,stations[1:])):
            for k,c in enumerate([ink,jade if small else sea,cream,coral if small else jade]):
                rod((x0,h0+(.15+k*.215)*s,side*w0*(.765+k*.076)),
                    (x1,h1+(.15+k*.215)*s,side*w1*(.765+k*.076)),s*.164,c,8)
            rod((x0,h0+.98*s,side*w0),(x1,h1+.98*s,side*w1),.08*s,oak,8)
    for i in range(25):
        x=length*(-.48+i*.039)
        for (x0,w0,h0),(x1,w1,h1) in zip(stations,stations[1:]):
            if x0<=x<x1:
                w=w0+(w1-w0)*(x-x0)/(x1-x0)
                plank(x,.44*s,0,length*.04,.2*s,1.84*w,i)
    box(-.49*length,.52*s,0,.12,.82*s,b*1.30,sea)
    for sign in [-1,1]:
        for x in (-.22*length,.16*length):
            ring(x,.53*s,sign*(b+.1),.245*s,.074*s,ink,True)
            rod((x,.96*s,sign*b),(x,.78*s,sign*(b+.1)),.027,rope)
    if small:
        for x in (-.73,.36):box(x,.56,0,.23,.072,1.33,oak)
        rod((-1.27,.7,.3),(.96,.7,-.32),.042,wood)
        ring(-.24,.42,0,.26,.048,rope)
    else:
        box(-1.32,1.17,0,1.65,1.31,1.98,cream)
        box(-1.32,2.04,0,1.86,.19,2.28,jade)
        for z in (-1,1):
            for x in (-1.73,-.95):
                box(x,1.5,z,.69,.57,.065,ink)
                box(x,1.52,z*1.04,.59,.45,.032,glass)
            ring(-1.3,1.02,z*1.065,.255,.068,coral,True,True)
        for x in (-2.17,-.47):
            box(x,1.53,0,.07,.56,1.73,navy)
            for z in (-.43,.43):box(x+.045,1.53,z,.055,.43,.73,glass)
        post(-1.4,0,2.1,1.86,.056,navy)
        box(-1.4,3.37,0,1.68,.08,.08,cream)
        box(-1,3.73,0,.77,.38,.055,coral)
        for x in (-3.37,3.57):rod((x,1.08,0),(-1.4,3.4,0),.022,rope)
        box(-3.84,.91,0,.55,.55,.66,ink)
        box(-3.91,.47,0,.19,.77,.29,navy)
        for j in range(4):ring(1.86,.55+.151*j,0,.66,.087,jade)
        for x in (.13,.86):
            box(x,.82,.32,.64,.63,.84,coral if x<.6 else sea)
            box(x,1.13,.32,.68,.08,.86,cream)
    finish('Tender' if small else 'FishingBoat', (7.96,.05,-22.6) if small else (.6,.05,-23.4))

order=[39,86,90,139,285,2583,88,237,35,34,537,2138,1236,1286,87,36,731,2284,390,33,31,133,1232,1282]
for ix,i in enumerate(order):
    parent=bpy.data.objects.new('Port_%04d'%i,None)
    scene.collection.objects.link(parent)
    parent.location=vec((ix%6-2.5)*5.5,0,10.5-(ix//6)*5.5)
    if i==90:
        promenade()
        craft()
        craft(True)
    start()
    if i in [39,88,237]: station(i)
    elif i in [31,87,133]: wharf(i)
    elif i in [285,537,731,2138,2284,2583]: seat(i)
    elif i==90: barrier()
    elif i in [139,390]:
        lamps(i)
        continue
    else: kit(i)
    if len(bm.verts):finish('Detail_%04d'%i)
    else:bm.free()
bpy.context.view_layer.update()
bpy.ops.export_scene.gltf(filepath=str(OUT),export_format='GLB',export_yup=True,
                          export_vertex_color='ACTIVE',export_all_vertex_colors=True,
                          export_texcoords=False,export_animations=False)
# Studio floor, lights and camera are native scene helpers, excluded from the game.
parent = None
start()
box(0,-.18,0,130,.32,130,0x21384C)
finish('Studio')
for x,y,power,size,shade in [(4,-9,6800,14,(1,.84,.67)),(-10,6,4600,12,(.43,.85,1))]:
    data=bpy.data.lights.new('Softbox','AREA')
    data.energy=power
    data.size=size
    data.color=shade
    obj=bpy.data.objects.new('Softbox',data)
    scene.collection.objects.link(obj)
    obj.location=(x,y,17)
    obj.rotation_euler=(-obj.location).to_track_quat('-Z','Y').to_euler()
cam=bpy.data.cameras.new('Catalog')
cam.type='ORTHO'
cam.ortho_scale=46
scene.camera=bpy.data.objects.new('Catalog',cam)
scene.collection.objects.link(scene.camera)
scene.camera.location=(10,-38,32)
scene.camera.rotation_euler=(Vector((0,0,1))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(BLEND),compress=True)
print('Harbor models',len(order),OUT.stat().st_size,flush=True)
if '--render' in __import__('sys').argv:
    scene.render.threads_mode='FIXED'
    scene.render.threads=3
    scene.render.filepath=str(ROOT/'docs/东海市港口-模型预览.png')
    bpy.ops.render.render(write_still=True)
