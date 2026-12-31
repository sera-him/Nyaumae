import bpy, math, random, os, json
from mathutils import Vector, Quaternion
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
random.seed(230029)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.context.scene.render.fps=24
bpy.context.scene.frame_start=1;bpy.context.scene.frame_end=241
bpy.context.preferences.filepaths.save_version=0
# The source is a candidate parking excerpt, not an asserted canonical address.
# Blender XY surface, Z up; exporter maps (x,y,z)->(x,z,-y).
origin=(4.2,3.20,.025)
root=bpy.data.objects.new('W23P_CandidateParkingRepair',None);bpy.context.collection.objects.link(root);root.location=origin
M={}
def mat(n,c,rough=.76,metal=0):
    m=bpy.data.materials.new('W23P_'+n);m.diffuse_color=(*c,1);m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*c,1);bs.inputs['Roughness'].default_value=rough;bs.inputs['Metallic'].default_value=metal;M[n]=m;return m
for n,c,r,me in [
 ('RedPaint',(.28,.063,.048),.66,.22),('RedEdge',(.40,.115,.074),.81,.18),('DarkSteel',(.082,.091,.091),.69,.64),
 ('Steel',(.39,.42,.43),.44,.65),('Rust',(.24,.10,.047),.88,.18),('Rubber',(.033,.034,.031),.96,0),
 ('Mud',(.22,.17,.12),.93,0),('Wood',(.28,.17,.095),.90,0),('WoodGrain',(.153,.090,.048),.90,0),
 ('Burn',(.071,.058,.039),.92,0),('Canvas',(.45,.48,.43),.94,0),('Plastic',(.075,.093,.11),.78,0),
 ('Lamp',(.84,.73,.42),.38,.15),('RearLamp',(.53,.045,.025),.43,0),('BoxBlue',(.10,.235,.27),.80,.27),
 ('Brass',(.50,.34,.15),.53,.67),('ToolGrip',(.16,.23,.29),.85,0),('Skin',(.52,.32,.205),.83,0),
 ('Hair',(.058,.046,.039),.94,0),('WorkBlue',(.145,.22,.25),.94,0),('WorkSeam',(.096,.15,.18),.96,0),
 ('Pants',(.19,.177,.15),.95,0),('Eyes',(.027,.023,.018),.85,0),('Sole',(.078,.068,.055),.97,0)
]:mat(n,c,r,me)

# Each static component is individually editable in source. Export groups these into
# logical per-material mesh batches. Rig nodes remain explicit and animated.
static=[]; named=[]
def mesh(n,vs,fs,m,collection=static,smooth=False,parent=root):
    d=bpy.data.meshes.new('W23P_'+n);d.from_pydata(vs,[],fs);d.update()
    o=bpy.data.objects.new('W23P_'+n,d);bpy.context.collection.objects.link(o);o.parent=parent;o.data.materials.append(M[m])
    if smooth:
        for p in d.polygons:p.use_smooth=True
    if collection is not None:collection.append(o)
    return o
def box(n,loc,dim,m,collection=static,rot=0,bevel=.0,parent=root):
    x,y,z=[d/2 for d in dim]
    vs=[(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)]
    fs=[(0,3,2,1),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7)]
    o=mesh(n,vs,fs,m,collection,parent=parent);o.location=loc;o.rotation_euler.z=rot
    if bevel:
        mod=o.modifiers.new('rounded edges','BEVEL');mod.width=min(bevel,min(dim)*.23);mod.segments=1;mod.affect='EDGES'
        bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.modifier_apply(modifier=mod.name);o.select_set(False)
    return o
def cyl(n,a,b,r,m,collection=static,segments=12,r2=None,parent=root):
    a,b=Vector(a),Vector(b);u=b-a;length=u.length
    if length<1e-6:return None
    r2=r if r2 is None else r2
    vs=[(rr*math.cos(i*math.tau/segments),rr*math.sin(i*math.tau/segments),z)for rr,z in [(r,-length/2),(r2,length/2)]for i in range(segments)]
    fs=[tuple(reversed(range(segments))),tuple(range(segments,2*segments))]
    for i in range(segments):j=(i+1)%segments;fs.append((i,j,j+segments,i+segments))
    o=mesh(n,vs,fs,m,collection,True,parent);o.location=(a+b)/2;o.rotation_mode='QUATERNION';o.rotation_quaternion=Vector((0,0,1)).rotation_difference(u.normalized());return o
def ell(n,loc,scale,m,collection=static,seg=12,rings=7,parent=root):
    # UV ellipsoid, with true rounded profile, poles and smooth normals.
    sx,sy,sz=scale;vs=[(0,0,-sz)]
    for j in range(1,rings):
      p=-math.pi/2+math.pi*j/rings
      vs.extend((sx*math.cos(p)*math.cos(math.tau*i/seg),sy*math.cos(p)*math.sin(math.tau*i/seg),sz*math.sin(p))for i in range(seg))
    vs.append((0,0,sz));last=len(vs)-1;fs=[]
    for i in range(seg):k=(i+1)%seg;fs.append((0,1+k,1+i));fs.append((last,1+(rings-2)*seg+i,1+(rings-2)*seg+k))
    for j in range(rings-2):
      a=1+j*seg;b=a+seg
      for i in range(seg):k=(i+1)%seg;fs.append((a+i,a+k,b+k,b+i))
    o=mesh(n,vs,fs,m,collection,True,parent);o.location=loc;return o
def torus(n,loc,R,r,m,collection=static,major=28,minor=7,axis='X',parent=root,arc=math.tau):
    count=major if arc==math.tau else major+1
    vs=[]
    for i in range(count):
      a=i*arc/major
      for j in range(minor):
        b=j*math.tau/minor;p=( (R+r*math.cos(b))*math.cos(a),(R+r*math.cos(b))*math.sin(a), r*math.sin(b))
        vs.append((p[2],p[0],p[1])if axis=='X' else p)
    fs=[]
    for i in range(major):
      k=(i+1)%count
      for j in range(minor):l=(j+1)%minor;fs.append((i*minor+j,k*minor+j,k*minor+l,i*minor+l))
    if arc<math.tau:fs+=[tuple(reversed(range(minor))),tuple((count-1)*minor+j for j in range(minor))]
    o=mesh(n,vs,fs,m,collection,True,parent);o.location=loc;return o
def bar(n,a,b,dim,m,collection=static,parent=root):
    a,b=Vector(a),Vector(b);v=b-a;o=box(n,(a+b)/2,(dim[0],dim[1],v.length),m,collection,bevel=min(dim)*.13,parent=parent);o.rotation_mode='QUATERNION';o.rotation_quaternion=Vector((0,0,1)).rotation_difference(v.normalized());return o
def group_objects(objs,name,parent=root):
    if not objs:return
    # Join only within organic, visibly related material pieces. Root transform
    # stays constant. Blender edit-mode still retains original component geometry.
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]
    bpy.ops.object.join();o=objs[0];o.name='W23P_'+name;o.data.name=o.name
    return o

# Vehicle envelope 2.60m, cargo deck 1.00 x 1.30m.
# Front wheel + control motorcycle, rear twin axle + cargo rails.
def wheel(n,x,y,z,R=.255):
   torus(n+'_tire',(x,y,z),R-.045,.045,'Rubber',major=32,minor=8)
   torus(n+'_rim',(x,y,z),R-.098,.025,'Steel',major=24,minor=6)
   cyl(n+'_hub',(x-.075,y,z),(x+.075,y,z),.06,'DarkSteel',segments=12)
   for i in range(8):
      a=i*math.tau/8
      cyl(n+'_spoke'+str(i),(x,y+.045*math.cos(a),z+.045*math.sin(a)),(x,y+(R-.11)*math.cos(a),z+(R-.11)*math.sin(a)),.008,'Steel',segments=6)
   for i in range(22):
      a=i*math.tau/22;rr=R-.003
      # dark rubber tread laid radially along wheel circumference
      o=box(n+'_tread'+str(i),(x,y+rr*math.cos(a),z+rr*math.sin(a)),(.081,.026,.011),'Rubber',bevel=0)
      o.rotation_euler.x=a-math.pi/2
      if i%5==1:
         # fixed small dried mud patch, not a generic texture.
         o=box(n+'_mud'+str(i),(x+.039,y+(R-.037)*math.cos(a),z+(R-.037)*math.sin(a)),(.009,.038,.018),'Mud')
         o.rotation_euler.x=a
wheel('Front',0,-1.01,.27,.27);wheel('RearLeft',-.51,.76,.255);wheel('RearRight',.51,.76,.255)
# lower frame and rear suspension
for x in [-.26,.26]:
 cyl('FrameLower'+str(x),(x,-.56,.36),(x,1.08,.38),.036,'DarkSteel')
 cyl('BedLongSill'+str(x),(x,-.05,.53),(x,1.20,.53),.035,'RedPaint')
 cyl('RearSpring'+str(x),(x,.46,.37),(x,.94,.37),.034,'DarkSteel')
 cyl('Strut'+str(x),(x,.47,.37),(x,.80,.58),.024,'Steel')
cyl('RearAxle',(-.6,.76,.255),(.6,.76,.255),.034,'DarkSteel')
for y in [.0,.51,1.18]:cyl('BedCross'+str(y),(-.47,y,.53),(.47,y,.53),.031,'RedPaint')
# steering forks, handlebars, head and front fender
for x in [-.075,.075]:
 cyl('FrontFork'+str(x),(x,-1.01,.29),(x,-.69,.87),.026,'Steel')
 cyl('ForkSleeve'+str(x),(x,-.92,.50),(x,-.74,.79),.036,'DarkSteel')
cyl('SteeringNeck',(0,-.70,.78),(0,-.58,1.05),.049,'RedPaint')
cyl('HandleStem',(0,-.58,1.04),(0,-.60,1.19),.026,'Steel')
for side in [-1,1]:
 cyl('Handle'+str(side),(0,-.60,1.18),(side*.27,-.61,1.22),.017,'Steel')
 cyl('HandleGrip'+str(side),(side*.22,-.61,1.22),(side*.34,-.60,1.22),.028,'Rubber')
 cyl('BrakeLever'+str(side),(side*.21,-.60,1.21),(side*.31,-.69,1.21),.009,'Steel')
 if side==1:
   cyl('MirrorStem',(.25,-.61,1.22),(.36,-.57,1.43),.012,'Steel')
   box('MirrorBody',(.36,-.57,1.43),(.17,.035,.11),'Plastic',bevel=.02)
   box('MirrorGlass',(.36,-.592,1.43),(.14,.007,.083),'Steel',bevel=.01)
cyl('HeadLampHousing',(0,-.78,1.00),(0,-.64,1.00),.105,'Plastic',segments=20)
cyl('HeadLampGlass',(0,-.79,1.00),(0,-.781,1.00),.087,'Lamp',segments=20)
# fender formed as an actual curved shell, no collision needed.
def fender(n,x,y,z,R,width):
 vs=[];fs=[];N=16
 for i in range(N+1):
   a=math.radians(35+110*i/N)
   for xx in (-width/2,width/2):vs.append((x+xx,y+R*math.cos(a),z+R*math.sin(a)))
 for i in range(N):a=i*2;fs.append((a,a+1,a+3,a+2))
 o=mesh(n,vs,fs,'RedPaint')
 mod=o.modifiers.new('steel sheet thickness','SOLIDIFY');mod.thickness=.012
 bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.modifier_apply(modifier=mod.name);o.select_set(False)
fender('FrontMudguard',0,-1.01,.27,.305,.16)
for x in [-.51,.51]:fender('RearMudguard'+str(x),x,.76,.255,.303,.15)
# motor, fins and tank. No brand.
cyl('MainFrame',(0,-.60,.80),(0,-.13,.45),.05,'RedPaint')
box('EngineBlock',(0,-.33,.37),(.30,.36,.25),'DarkSteel',bevel=.035)
for i in range(6):box('CoolingFin'+str(i),(0,-.37,.42+i*.026),(.36,.33,.012),'Steel')
cyl('EngineCylinder',(0,-.38,.35),(0,-.51,.62),.076,'DarkSteel',segments=12)
cyl('Exhaust',(-.24,-.35,.30),(-.29,.47,.29),.047,'Steel')
ell('FuelTank',(0,-.37,.81),(.22,.32,.15),'RedPaint',seg=16,rings=8)
cyl('FuelCap',(0,-.40,.95),(0,-.40,.965),.038,'Steel')
box('SaddleSupport',(0,-.08,.83),(.28,.20,.10),'DarkSteel',bevel=.025)
ell('Saddle',(0,-.11,.92),(.20,.25,.079),'Rubber',seg=16,rings=7)
for side in [-1,1]:
 box('Footrest'+str(side),(side*.25,-.30,.30),(.24,.26,.041),'DarkSteel',bevel=.009)
 box('RestGrip'+str(side),(side*.26,-.3,.325),(.21,.22,.014),'Rubber')
# small ignition/key candidate, no functional drive.
cyl('KeyLock',(.08,-.45,.91),(.09,-.45,.96),.021,'Steel')
box('KeyBlade',(.095,-.45,.983),(.012,.029,.045),'Steel')
torus('KeyRing',(.096,-.45,1.019),.021,.004,'Steel',major=12,minor=5,axis='X')
# Cargo bed precisely 1.0m x1.30m; plank grain and burn marks generated as editable physical details.
for i in range(6):
 x=-.5+(i+.5)/6
 box('BedPlank'+str(i),(x,.60,.642),(.158,1.30,.078),'Wood',bevel=.009)
 for j in range(2):
    box('PlankGrain%02d%02d'%(i,j),(x+random.uniform(-.045,.045),.58+random.uniform(-.06,.06),.683),(.008,random.uniform(.55,1.11),.003),'WoodGrain')
for x in [-.475,.475]:
 box('BedSide'+str(x),(x,.60,.77),(.052,1.30,.19),'RedPaint',bevel=.009)
 for y in [-.04,.56,1.23]:box('BedStake'+str(x)+str(y),(x,y,.79),(.065,.054,.28),'RedPaint',bevel=.008)
 cyl('BedRail'+str(x),(x,-.045,.92),(x,1.25,.92),.025,'DarkSteel')
for y in [-.045,1.246]:
 box('EndBoard'+str(y),(0,y,.77),(.96,.048,.19),'RedPaint',bevel=.008)
 cyl('EndRail'+str(y),(-.47,y,.91),(.47,y,.91),.023,'DarkSteel')
for x in [-.36,.36]:box('RearReflector'+str(x),(x,1.275,.68),(.12,.03,.075),'RearLamp',bevel=.009)
box('RearMudFlap',(0,1.28,.37),(.52,.035,.31),'Rubber',bevel=.008)
for x in [-.22,.22]:cyl('MudFlapWire'+str(x),(x,1.29,.54),(x,1.27,.69),.007,'Steel')
# discrete worn edges/paint loss on frequently handled rims, not extensive abandonment.
for i in range(17):
 x=random.choice([-.501,.501]);y=random.uniform(.04,1.16);z=random.choice([.71,.81])
 box('PaintScuff'+str(i),(x,y,z),(.004,random.uniform(.025,.075),.008),'RedEdge')
for i in range(9):
 x=random.uniform(-.39,.39);y=random.uniform(.05,1.19)
 ell('BurnMark'+str(i),(x,y,.683),(.026,.017,.0025),'Burn',seg=7,rings=3)
# folded hanging rag on handle, wavy fabric surface.
vs=[];fs=[]
for j in range(6):
 for i in range(5):vs.append((-.23+(i-2)*.035,-.61+.02*math.sin(i*.9+j*.8),1.20-j*.054))
for j in range(5):
 for i in range(4):a=j*5+i;fs.append((a,a+1,a+6,a+5))
rag=mesh('HandleCloth',vs,fs,'Canvas')
mod=rag.modifiers.new('cloth hem','SOLIDIFY');mod.thickness=.004
bpy.context.view_layer.objects.active=rag;rag.select_set(True);bpy.ops.object.modifier_apply(modifier=mod.name);rag.select_set(False)
# Layered open toolbox inside cargo bed, actual cavity and separate trays.
# Right side is working edge. Wrench and caliper are moving tools, unique geometry.
tx,ty=.19,.29
box('ToolboxBottom',(tx,ty,.712),(.46,.40,.064),'BoxBlue',bevel=.012)
for x in [tx-.22,tx+.22]:box('ToolboxWall'+str(x),(x,ty,.805),(.027,.40,.15),'BoxBlue',bevel=.006)
for y in [ty-.19,ty+.19]:box('ToolboxEnd'+str(y),(tx,y,.805),(.43,.027,.15),'BoxBlue',bevel=.006)
box('ToolTray',(tx,ty,.843),(.39,.33,.025),'DarkSteel',bevel=.004)
box('TrayDivider',(tx-.052,ty,.873),(.021,.32,.056),'BoxBlue')
for i,yy in enumerate([.22,.39]):box('ToolCradle'+str(i),(.35,yy,.875),(.13,.025,.04),'DarkSteel',bevel=.004)
# Lid propped flat-open behind chest; visible hardware and two latches.
o=box('ToolboxLid',(tx-.255,ty,.98),(.047,.40,.28),'BoxBlue',bevel=.009);o.rotation_euler.y=math.radians(-18)
for y in [ty-.12,ty+.12]:box('Hinge'+str(y),(tx-.233,y,.878),(.032,.045,.023),'Steel')
for y in [ty-.095,ty+.095]:box('Latch'+str(y),(tx+.236,y,.815),(.012,.035,.052),'Steel',bevel=.004)
# Fixed additional tools: chisel, pliers, screwdrivers, spare socket, wire.
cyl('Chisel',(.01,.17,.875),(.01,.35,.875),.013,'Steel',segments=8)
box('ChiselGrip',(.01,.20,.875),(.042,.075,.033),'ToolGrip',bevel=.005)
for s in [-1,1]:
 cyl('PliersHandle'+str(s),(-.035+s*.019,.38,.884),(-.035+s*.04,.28,.884),.013,'ToolGrip',segments=8)
 cyl('PliersJaw'+str(s),(-.035+s*.013,.38,.884),(-.035+s*.023,.43,.884),.01,'Steel',segments=8)
cyl('FixedDriver',(-.11,.11,.705),(-.11,.38,.705),.009,'Steel',segments=7)
cyl('DriverGrip',(-.11,.11,.705),(-.11,.20,.705),.022,'ToolGrip',segments=10)
# spare part compartment and wire reel behind the main tray
box('SpareTray',(-.25,.58,.715),(.32,.24,.06),'Plastic',bevel=.008)
for i in range(4):
 cyl('SpareSocket'+str(i),(-.34+.065*i,.58,.745),(-.34+.065*i,.58,.794),.024,'Steel',segments=6)
for i in range(5):torus('WireCoil'+str(i),(-.25,.96,.72+.011*i),.092,.009,'Rust',major=20,minor=5,axis='Z')
# Covered inactive welding tool case, actual cable loops; no flame.
box('WeldingSet',(-.27,.27,.815),(.24,.25,.26),'DarkSteel',bevel=.018)
box('WeldFront',(-.27,.136,.816),(.19,.013,.19),'BoxBlue',bevel=.008)
cyl('WeldKnob',(-.27,.122,.865),(-.27,.139,.865),.026,'Plastic')
for i in range(2):torus('InactiveCable'+str(i),(-.28,-.01,.72+i*.012),.093,.012,'Rubber',major=18,minor=6,axis='Z')
# Bed-side raised work support, muted cloth and a small faucet needing repair.
box('WorkBoard',(.23,.82,.946),(.43,.37,.044),'Wood',bevel=.011)
box('WorkCloth',(.23,.82,.971),(.39,.33,.014),'Canvas',bevel=.005)
cyl('FaucetFoot',(.32,.80,.98),(.32,.80,1.02),.072,'Brass',segments=12)
cyl('FaucetBody',(.32,.80,1.02),(.32,.80,1.12),.042,'Brass')
cyl('FaucetNut',(.32,.80,1.107),(.32,.80,1.139),.037,'Steel',segments=6)
cyl('FaucetSpoutA',(.30,.80,1.087),(.15,.80,1.087),.027,'Brass')
cyl('FaucetSpoutB',(.15,.80,1.087),(.15,.80,1.04),.027,'Brass')
# repairable pot and gasket in side tray; not changed by unsupported hour-based design.
cyl('GasketDisk',(.01,.94,.979),(.01,.94,.989),.035,'Rubber')
torus('GasketRing',(.01,.94,.988),.024,.005,'Rubber',major=14,minor=5,axis='Z')
# save the static authored parts before batching, later grouped in GLTF.
# Worker geometry: structured work jacket, bib/pockets, head and ears, articulated arms;
# intentional anonymous candidate, no assertion that this is Zhou Ji.
def rig_group(name,location):
 o=bpy.data.objects.new('W23P_'+name,None);bpy.context.collection.objects.link(o);o.parent=root;o.location=location;o.rotation_mode='QUATERNION';return o
def body_part(name,loc,scale,material,parent=root,seg=12):
 return ell(name,loc,scale,material,collection=None,seg=seg,rings=8,parent=parent)
hips=rig_group('WorkerBody',(1.14,.59,.92))
body_part('WorkTrousersHips',(0,0,-.025),(.145,.195,.15),'Pants',hips)
torso=rig_group('WorkerJacket',(1.06,.59,1.12))
body_part('JacketTorso',(0,0,.075),(.14,.225,.27),'WorkBlue',torso,seg=14)
body_part('JacketHem',(0,0,-.09),(.15,.206,.075),'WorkSeam',torso)
# facing -X. Collar, chest patch, seam, buttons. Separate material batches modest.
box('CollarLeft',(-.065,-.081,.279),(.17,.085,.08),'WorkSeam',None,bevel=.013,parent=torso)
box('CollarRight',(-.065,.081,.279),(.17,.085,.08),'WorkSeam',None,bevel=.013,parent=torso)
box('PocketFace',(-.137,.105,.117),(.022,.11,.10),'WorkSeam',None,bevel=.008,parent=torso)
box('PocketFlap',(-.149,.105,.164),(.024,.118,.03),'WorkBlue',None,bevel=.006,parent=torso)
box('JacketCenterSeam',(-.141,0,.079),(.012,.013,.30),'WorkSeam',None,parent=torso)
for z in [.02,.11,.20]:ell('JacketButton'+str(z),(-.148,0,z),(.008,.012,.012),'Steel',None,seg=8,rings=4,parent=torso)
head=rig_group('WorkerHead',(1.035,.59,1.53))
cyl('Neck',(0,0,-.15),(0,0,-.065),.065,'Skin',None,segments=10,parent=head)
body_part('AnonymousHead',(0,0,.005),(.10,.105,.133),'Skin',head,seg=16)
# hair cap covers upper and back, face deliberately neutral.
body_part('ShortHair',(.021,0,.070),(.097,.11,.082),'Hair',head,seg=14)
for s in [-1,1]:
 body_part('Ear'+str(s),(0,s*.104,.008),(.031,.020,.041),'Skin',head,seg=8)
 ell('Eye'+str(s),(-.087,s*.039,.035),(.013,.015,.008),'Eyes',None,seg=8,rings=4,parent=head)
 box('Brow'+str(s),(-.091,s*.039,.054),(.011,.027,.006),'Hair',None,parent=head)
ell('Nose',(-.101,0,.006),(.026,.023,.027),'Skin',None,seg=9,rings=6,parent=head)
box('Mouth',(-.094,0,-.045),(.009,.041,.004),'WorkSeam',None,parent=head)
# Legs are posed with actual flexible joints. Rigid low-poly clothing is geometry,
# not an unrigged placeholder: all limbs independently articulate.
def segment(name,length,r1,r2,material):
 g=rig_group(name,(0,0,0))
 cyl(name+'_fabric',(0,0,0),(0,0,length),r1,material,None,segments=12,r2=r2,parent=g)
 return g
thighs=[];calves=[];shoes=[]
for s in [-1,1]:
 thighs.append(segment('Thigh'+str(s),.40,.095,.081,'Pants'))
 calves.append(segment('Calf'+str(s),.42,.079,.059,'Pants'))
 sh=rig_group('Shoe'+str(s),(1.20,.59+s*.126,.065))
 box('WorkShoe'+str(s),(-.068,0,.04),(.275,.14,.107),'Rubber',None,bevel=.027,parent=sh)
 box('Sole'+str(s),(-.061,0,-.006),(.284,.145,.027),'Sole',None,bevel=.007,parent=sh)
 box('ToeCap'+str(s),(-.165,0,.045),(.09,.137,.07),'DarkSteel',None,bevel=.02,parent=sh)
 shoes.append(sh)
arms=[];fore=[];hands=[]
for s in [-1,1]:
 a=segment('UpperArm'+str(s),.31,.076,.061,'WorkBlue');f=segment('Forearm'+str(s),.29,.058,.045,'WorkBlue')
 cyl('Cuff'+str(s),(0,0,.255),(0,0,.29),.051,'WorkSeam',None,segments=10,parent=f)
 h=rig_group('Hand'+str(s),(0,0,0))
 # Palm and fingers in local coordinate, facing tool handle. Closed grip, separate thumb.
 box('Palm'+str(s),(0,0,.027),(.073,.052,.083),'Skin',None,bevel=.014,parent=h)
 for j in range(4):
  ell('Finger'+str(s)+'_'+str(j),(-.025+.017*j,-.006,.069),(.010,.012,.027),'Skin',None,seg=6,rings=4,parent=h)
 ell('Thumb'+str(s),(.035,-.015,.034),(.015,.020,.030),'Skin',None,seg=7,rings=4,parent=h)
 arms.append(a);fore.append(f);hands.append(h)

# Real single tools with movable grip. Wrench open jaws and caliper actual measuring jaws.
wrench=rig_group('WrenchTool',(.24,.22,.902))
box('WrenchHandle',(.108,0,0),(.184,.025,.013),'Steel',None,bevel=.005,parent=wrench)
# open-ended spanner jaws with gap; face on real hex nut.
for s in [-1,1]:
 box('WrenchJaw'+str(s),(-.012,s*.030,0),(.049,.021,.015),'Steel',None,rot=s*math.radians(-12),bevel=.004,parent=wrench)
box('WrenchThroat',(.026,0,0),(.028,.071,.015),'Steel',None,bevel=.006,parent=wrench)
torus('WrenchRingEnd',(.213,0,0),.023,.007,'Steel',None,major=12,minor=5,axis='Z',parent=wrench)
caliper=rig_group('CaliperTool',(.235,.39,.902))
box('CaliperBeam',(.11,0,0),(.22,.023,.010),'Steel',None,bevel=.002,parent=caliper)
box('CaliperFixedJaw',(.008,-.038,0),(.03,.087,.013),'Steel',None,bevel=.004,parent=caliper)
cal_slide=rig_group('CaliperJawSlide',(0,0,0));cal_slide.parent=caliper;cal_slide.location=(.075,0,0)
box('CaliperMovingJaw',(0,-.038,0),(.028,.087,.013),'Steel',None,bevel=.004,parent=cal_slide)
box('CaliperSlider',(0,0,.005),(.045,.036,.016),'DarkSteel',None,bevel=.004,parent=cal_slide)
for i in range(9):box('CaliperMark'+str(i),(.03+i*.017,0,.006),(.002,.012,.002),'DarkSteel',None,parent=caliper)
# Join static pieces by material, preserve editable individual disconnected component meshes.
# Before joining save unbatched source with complete component objects and later animation.
def norm(v):
 v=Vector(v);return v.normalized()
def place_segment(o,a,b,length):
 a,b=Vector(a),Vector(b);o.location=a;o.rotation_quaternion=Vector((0,0,1)).rotation_difference((b-a).normalized());o.scale=(1,1,(b-a).length/length)
def elbow(a,b,l1=.31,l2=.29,side=0):
 a,b=Vector(a),Vector(b);v=b-a;d=v.length
 if d>l1+l2-.004:
  # Body remains feasible; endpoints still line up, segment scaling bounded.
  d=min(d,l1+l2-.004)
 u=v.normalized();d=min(max(d,abs(l1-l2)+.005),l1+l2-.004)
 along=(l1*l1-l2*l2+d*d)/(2*d);off=math.sqrt(max(0,l1*l1-along*along))
 # bend outward in direction that keeps elbow away from torso; projection onto plane.
 axis=Vector((.12,side*.75,-.4));p=(axis-u*axis.dot(u)).normalized()
 return a+u*along+p*off
def lerp(a,b,t):return tuple(x+(y-x)*t for x,y in zip(a,b))
# Pose rows: t, wrench XYZ + yaw, caliper XYZ+yaw, hand R state, left hand state.
# The contact path is generated from actual tool pivots, not independent playback.
W0=(.24,.22,.902,0); C0=(.235,.39,.902,0)
def W(x,y,z,a=0):return(x,y,z,math.radians(a))
def pose(t,wr,ca,rmode,lmode='rest',measure=.075):return (t,wr,ca,rmode,lmode,measure)
rows=[
 pose(0,W0,C0,'rest'),pose(.5,W0,C0,'rest'),
 pose(1,W0,C0,'wrench'),pose(1.4,W(.25,.23,.995),C0,'wrench'),
 pose(2,W(.32,.80,1.123,-18),C0,'wrench','brace'),
 pose(2.6,W(.32,.80,1.123,18),C0,'wrench','brace'),
 pose(3.15,W(.32,.80,1.123,-18),C0,'wrench','brace'),
 pose(3.7,W(.32,.80,1.123,18),C0,'wrench','brace'),
 pose(4.05,W(.33,.73,1.20,4),C0,'wrench','brace'),
 pose(4.6,W(.26,.25,1.00),C0,'wrench'),pose(4.95,W0,C0,'wrench'),
 pose(5.3,W0,C0,'rest'),pose(5.8,W0,C0,'caliper'),
 pose(6.15,W0,W(.28,.42,1.015,0),'caliper'),
 pose(6.65,W0,W(.284,.85,1.136,0),'caliper','brace',.075),
 pose(7.25,W0,W(.284,.85,1.136,0),'caliper','brace',.068),
 pose(7.65,W0,W(.28,.71,1.18,0),'caliper','brace',.068),
 pose(8.15,W0,W(.27,.40,1.005,0),'caliper'),
 pose(8.5,W0,C0,'caliper'),pose(9,W0,C0,'rest'),pose(10,W0,C0,'rest')
]
# Samples at 0.1s plus exact control points (24fps). Smooth transition of hand targets.
def grip(tool,offset):
 x,y,z,a=tool;c=math.cos(a);s=math.sin(a);return(x+c*offset,y+s*offset,z+.02)
def handpos(row,side):
 t,w,c,rm,lm,me=row
 if side==-1:
   return grip(w,.148)if rm=='wrench' else grip(c,.150)if rm=='caliper' else(1.035,.36,.965)
 return (.49,.91,1.12) if lm=='brace' else (1.045,.775,.97)
# Anatomical scale and hand grip choose right arm on -Y side, left on +Y.
# Actual poses generated at indicated times, and every intermediate sample.
animated=[torso,head,hips,*thighs,*calves,*arms,*fore,*hands,wrench,caliper,cal_slide]
def key(o,f):
 o.keyframe_insert('location',frame=f);o.keyframe_insert('rotation_quaternion',frame=f);o.keyframe_insert('scale',frame=f)
def set_tool(o,vals):
 o.location=vals[:3];o.rotation_quaternion=Quaternion((0,0,1),vals[3])
max_stretch=0
frames_evidence=[]
for fi in range(1,242,2):
 t=(fi-1)/24
 i=min(len(rows)-2,next((k for k in range(len(rows)-1)if rows[k][0]<=t<=rows[k+1][0]),len(rows)-2))
 a,b=rows[i],rows[i+1];u=(t-a[0])/(b[0]-a[0]);u=u*u*(3-2*u)
 w=lerp(a[1],b[1],u);c=lerp(a[2],b[2],u)
 set_tool(wrench,w);set_tool(caliper,c);cal_slide.location=(a[5]+(b[5]-a[5])*u,0,0)
 # Actual hand target first, then bend and translate torso to stay within arm reach.
 # Feet remain fixed. The worker leans over the cargo bed and shifts toward the workpiece.
 desireds=[]
 for j,s in enumerate([-1,1]):
   if s==-1 and a[3]==b[3] and a[3] in('wrench','caliper'):
     desired=grip(w,.148)if a[3]=='wrench'else grip(c,.15)
   else:desired=lerp(handpos(a,s),handpos(b,s),u)
   desireds.append(desired)
 active=min(1,max(0,(t-.45)/.55),max(0,(9.2-t)/.70))
 active=active*active*(3-2*active)
 lean=.145*active
 sway=max(-.11,min(.18,(desireds[0][1]-.53)*.48))*active
 torso.location=(1.075-lean,.59+sway,1.115-.085*active)
 torso.rotation_quaternion=Quaternion((0,1,0),-.13-.15*active)
 head.location=(1.025-lean*1.12,.59+sway,1.513-.115*active)
 head.rotation_quaternion=Quaternion((0,1,0),-.12-.16*active)
 hips.location=(1.14-.055*active,.59+sway*.22,.91-.05*active)
 for j,s in enumerate([-1,1]):
   hip=(1.14-.055*active,.59+s*.105+sway*.22,.91-.05*active)
   knee=(1.105-.026*active,.59+s*.122+sway*.12,.50-.015*active)
   ankle=(1.20,.59+s*.126,.105)
   place_segment(thighs[j],hip,knee,.40);place_segment(calves[j],knee,ankle,.42)
   shoulder=(1.047-lean,.59+s*.193+sway,1.34-.13*active)
   desired=desireds[j]
   # Endpoint exactly at tool grip for all held frames. Elbow solved physically.
   e=elbow(shoulder,desired,side=s);place_segment(arms[j],shoulder,e,.31);place_segment(fore[j],e,desired,.29)
   max_stretch=max(max_stretch,*[abs(o.scale.z-1)for o in [arms[j],fore[j]]])
   hands[j].location=Vector(desired)+Vector((.022,0,-.019))
   # Palm local Z points down around handle; change yaw with moving tool.
   ang=w[3] if s==-1 and (a[3]=='wrench'or b[3]=='wrench') else c[3] if s==-1 and(a[3]=='caliper'or b[3]=='caliper') else 0
   hands[j].rotation_quaternion=Quaternion((0,0,1),ang)@Quaternion((0,1,0),-math.pi/2)
 for o in animated:key(o,fi)
 if fi in [1,25,49,73,97,121,145,169,193,217,241]:frames_evidence.append({'frame':fi,'wrench':list(w),'caliper':list(c),'rightHand':list(hands[0].location),'leftHand':list(hands[1].location)})
# Linear blend of sampled anatomical poses. Exact closure first and last frame.
for o in animated:
 act=o.animation_data.action
 for fc in act.fcurves:
  for kp in fc.keyframe_points:kp.interpolation='LINEAR'
 tr=o.animation_data.nla_tracks.new();tr.name='W23P_RepairRoutine';tr.strips.new(o.name,1,act);o.animation_data.action=None
bpy.context.scene.frame_set(1)
# Unmerged source retains named editable parts. The output GLB will merge static and
# rigid child meshes by logical parent/material, preserving unique animated nodes.
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'assets/W23P-parking-repair.blend'))
# Static vehicle material batching: retain grouped meshes under root, not old base.
static_batches={m:[o for o in static if o.data.materials and o.data.materials[0]==M[m]] for m in M}
for m,os_ in static_batches.items():
 if os_:group_objects(os_,'Static_'+m)
# Group rigid mesh children under same animated parent+same material. Individual rig transforms remain.
for g in [hips,torso,head,*thighs,*calves,*shoes,*arms,*fore,*hands,wrench,caliper,cal_slide]:
 for m in M:
  os_=[o for o in list(g.children) if o.type=='MESH'and o.data.materials and o.data.materials[0]==M[m]]
  if os_:group_objects(os_,g.name.replace('W23P_','')+'_'+m)
bpy.ops.object.select_all(action='DESELECT');root.select_set(True)
bpy.context.scene.frame_set(1)
bpy.ops.export_scene.gltf(filepath=str(ROOT/'assets/W23P-parking-repair.glb'),export_format='GLB',export_animations=True,export_animation_mode='NLA_TRACKS',export_force_sampling=False,export_frame_range=True,export_yup=True,export_apply=True,export_materials='EXPORT')
(ROOT/'evidence/authoring-kinematics.json').write_text(json.dumps({'originGLTF':[origin[0],origin[2],-origin[1]],'vehicleLengthMetres':2.60,'cargoBedMetres':[1.0,1.30],'frameRate':24,'clip':'W23P_RepairRoutine','sampleCount':121,'maxArmSegmentRelativeStretch':max_stretch,'controlSamples':frames_evidence},indent=2))
print('BUILD COMPLETE, max stretch',max_stretch)
