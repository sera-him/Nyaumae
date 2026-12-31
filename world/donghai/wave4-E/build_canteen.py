"""Original campus canteen candidate; one GLB with individually named physical source targets.
blender -b -t 2 -P build_canteen.py -- verified_e1/source/build.py output/assets textures
"""
import bpy,sys,math,random
from pathlib import Path
from math import pi,sin,cos
from mathutils import Vector,Quaternion
args=sys.argv[sys.argv.index('--')+1:];dep=Path(args[0]);src=dep.read_text();OUT=Path(args[1]);ART=Path(args[2])
exec(src[src.index('import bpy'):src.index("for id,fn in [('0062',desk)")].replace("OUT=Path(sys.argv[sys.argv.index('--')+1]).resolve()","OUT=Path(sys.argv[sys.argv.index('--')+2]).resolve()"))
OUT=Path(args[1]).resolve();ART=Path(args[2]).resolve();reset()
for n,c,r,m in [('wall','E5DCC8',.86,0),('lower','76978E',.79,0),('tile','D2CEBB',.81,0),('tile2','BCB8A7',.83,0),('roof','846950',.72,0),('ss','A7B2B1',.29,.70),('ssdark','778988',.46,.64),('sslight','C8D2CF',.23,.64),('glass','B9D5D1',.19,0),('frost','CEDBD6',.58,0),('gauze','D4CDB4',.81,0),('cloth','7D9A89',.94,0),('rice','E8DFC6',.93,0),('greens','537753',.78,0),('vegetable','B68B52',.74,0),('soup','BD965E',.35,0),('pepper','A7553A',.67,0),('pickles','9B875B',.71,0),('vinegar','785743',.52,0),('scratches','B3BEBC',.64,.48),('watermark','A7B3AA',.36,.32),('bin','5D8374',.69,0),('paperblue','A2C1B8',.88,0),('skin','C6A184',.83,0),('hair','4B413B',.86,0),('apron','76958A',.89,0),('shirt','D9D9C8',.85,0),('cap','E1DDD2',.92,0),(' trousers','56665D',.86,0)]:
 mats[n]=mat(n,c,r,m)
for n,a in [('glass',.24),('frost',.59),('gauze',.42)]:
 g=mats[n].node_tree.nodes.get('Principled BSDF');g.inputs['Alpha'].default_value=a;mats[n].surface_render_method='DITHERED'
rng=random.Random(4744)
root=empty('E4Canteen');root['canon']='candidate';root['source']='wg2b-0012'
def group(name,id):
 a=empty(name,(0,0,0),root);a['sourceId']='wg2b-'+id;a['canon']='candidate';return a
def simple(p,x,y,z,w,d,h,c):
 p.poly([[(x-w/2,y-d/2,z+k),(x+w/2,y-d/2,z+k),(x+w/2,y+d/2,z+k),(x-w/2,y+d/2,z+k)] for k in [-h/2,h/2]],c)
def rod(p,a,b,r,c='ssdark',n=8):p.rod(a,b,r,c,n)
def loop(p,x,y,z,rx,ry,r,c,n=24):
 p.path([(x+rx*cos(i*2*pi/n),y+ry*sin(i*2*pi/n),z) for i in range(n+1)],r,c,6)
def print_plane(parent,name,tex,verts):
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],[(0,1,2,3)]);mesh.update();uv=mesh.uv_layers.new();uvs=[(0,0),(1,0),(1,1),(0,1)]
 for li in mesh.polygons[0].loop_indices:uv.data[li].uv=uvs[mesh.loops[li].vertex_index]
 ob=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(ob);ob.parent=parent
 m=bpy.data.materials.get('Print_'+tex)
 if not m:
  m=bpy.data.materials.new('Print_'+tex);m.use_nodes=True;n=m.node_tree.nodes.new('ShaderNodeTexImage');n.image=bpy.data.images.load(str(ART/(tex+'.png')),check_existing=True);n.image.pack();q=m.node_tree.nodes.get('Principled BSDF');q.inputs['Roughness'].default_value=.87;m.node_tree.links.new(n.outputs['Color'],q.inputs['Base Color'])
 mesh.materials.append(m);return ob
def face(r,name,tex,x,y,z,w,h):
 return print_plane(r,name,tex,[(x-w/2,y,z-h/2),(x+w/2,y,z-h/2),(x+w/2,y,z+h/2),(x-w/2,y,z+h/2)])
def reverse_face(r,name,tex,x,y,z,w,h):
 return print_plane(r,name,tex,[(x+w/2,y,z-h/2),(x-w/2,y,z-h/2),(x-w/2,y,z+h/2),(x+w/2,y,z+h/2)])
def side(r,name,tex,x,y,z,w,h,out=True):
 if out:return print_plane(r,name,tex,[(x,y+w/2,z-h/2),(x,y-w/2,z-h/2),(x,y-w/2,z+h/2),(x,y+w/2,z+h/2)])
 return print_plane(r,name,tex,[(x,y-w/2,z-h/2),(x,y+w/2,z-h/2),(x,y+w/2,z+h/2),(x,y-w/2,z+h/2)])
def top(r,name,tex,x,y,z,w,d):
 return print_plane(r,name,tex,[(x-w/2,y-d/2,z),(x+w/2,y-d/2,z),(x+w/2,y+d/2,z),(x-w/2,y+d/2,z)])
def sphere(p,x,y,z,rx,ry,rz,c,n=12,k=6):
 p.poly([[(x+rx*sin(t)*cos(2*pi*i/n),y+ry*sin(t)*sin(2*pi*i/n),z-rz*cos(t)) for i in range(n)] for t in [.08]+[pi*j/k for j in range(1,k)]+[pi-.08]],c)
def scratches(p,x,y,z,w,d,n=10):
 for i in range(n):
  a=x+(rng.random()-.5)*w*.82;b=y+(rng.random()-.5)*d*.78;dd=.014+rng.random()*.046
  simple(p,a,b,z,dd,.0011,.0009,'scratches' if i%3 else 'watermark')
def food(p,x,y,z,w,d,c):
 for i in range(18):
  a=x+(rng.random()-.5)*w*.78;b=y+(rng.random()-.5)*d*.75
  sphere(p,a,b,z+.006,rng.uniform(.016,.032),rng.uniform(.013,.027),rng.uniform(.007,.016),c,8,4)
def tray(p,x,y,z,w=.43,d=.30,c='sslight'):
 # Genuine recessed four-sided stainless gastronorm pan with rolled lip.
 p.poly([[(x+u*w*a/2,y+v*d*a/2,z+h) for u,v in [(-1,-1),(1,-1),(1,1),(-1,1)]] for h,a in [(0,.85),(.009,.89),(.043,1),(.052,1),(.051,.91),(.014,.80)]],c)
 # top rim thin rectangular ring, not opaque cover; content sits in inset
 for sx in [-1,1]:p.box(x+sx*(w/2-.009),y,z+.055,.018,d,.017,c,.003)
 for sy in [-1,1]:p.box(x,y+sy*(d/2-.009),z+.055,w,.018,.017,c,.003)
def dish(p,x,y,z,r=.09,c='cream',h=.025):
 p.turn(x,y,[(z,r*.48),(z+.005,r*.58),(z+h*.60,r*.96),(z+h,r),(z+h+.003,r*.98),(z+h-.004,r*.86),(z+.007,r*.48)],c,18)
def bowl(p,x,y,z,r=.075,c='cream'):
 p.turn(x,y,[(z,r*.50),(z+.008,r*.58),(z+.036,r*.90),(z+.059,r),(z+.063,r*.96),(z+.052,r*.88),(z+.015,r*.50)],c,18)
def uprightPlate(p,x,y,z,r=.078,c='cream'):
 p.poly([[(x+dx,y+r0*cos(i*pi/12),z+r0*sin(i*pi/12)) for i in range(24)] for dx,r0 in [(-.010,r*.84),(-.005,r),(0,r),(.008,r*.83),(.010,r*.56)]],c)
def spoon(p,x,y,z,dx=.10,dy=.01,c='sslight'):
 rod(p,(x,y,z),(x+dx,y+dy,z),.004,c,7)
 sphere(p,x+dx,y+dy,z,.024,.014,.005,c,12,4)
def frame(p,x,y,z,w,d,h,c='ssdark'):
 for xx in [x-w/2+.03,x+w/2-.03]:
  for yy in [y-d/2+.03,y+d/2-.03]:p.box(xx,yy,z+h/2,.038,.038,h,c,.004)
def panelcloth(parent,name,origin,w,h,mt,fold=.025):
 r=empty(name,origin,parent);m=bpy.data.meshes.new(name+'_mesh');verts=[];faces=[];nx,ny=24,11
 for j in range(ny+1):
  for i in range(nx+1):
   u=i/nx;v=j/ny
   verts.append((u*w,fold*sin(u*2*pi*6)*(.70+.30*v),-v*h+.014*sin(u*2*pi*2)*v))
 for j in range(ny):
  for i in range(nx):
   a=j*(nx+1)+i;faces.append((a,a+1,a+nx+2,a+nx+1))
 m.from_pydata(verts,[],faces);m.update();m.materials.append(mats[mt]);o=bpy.data.objects.new(name+'_Fabric',m);bpy.context.collection.objects.link(o);o.parent=r;return r
def architecture():
 p=Part('CanteenFloor',root)
 p.box(0,0,-.04,8.28,3.90,.115,'tile',.014)
 for i in range(18):
  for j in range(9):simple(p,-3.91+i*.459,-1.72+j*.431,.021,.451,.424,.013,'tile' if (i+3*j)%7 else 'tile2')
 p.box(-4.16,-.98,.015,.22,1.45,.031,'ss',.004);p.box(-3.73,-.98,.035,.46,1.18,.012,'deep')
 for j in range(16):simple(p,-3.94+j*.026,-.98,.044,.008,1.13,.003,'lower')
 p.build()
 p=Part('CanteenWalls',root);b=p.box
 # West entrance west wall x=-4.10, z local +0.98 => Blender Y=-.98.
 for y,d in [(.82,2.22),(-1.81,.27)]:
  b(-4.10,y,1.32,.16,d,2.64,'wall');b(-4.10,y,.45,.171,d+.012,.90,'lower')
 b(-4.10,-.98,2.46,.16,1.40,.36,'wall')
 b(4.10,0,.49,.16,3.90,.98,'wall');b(4.10,0,2.42,.16,3.90,.40,'wall')
 for y in [-1.80,0,1.80]:b(4.10,y,1.57,.16,.27,1.18,'wall')
 b(0,-1.95,.46,8.24,.16,.92,'wall');b(0,-1.95,2.42,8.24,.16,.40,'wall')
 for x in [-3.99,-2.00,0,2.00,3.99]:b(x,-1.95,1.57,.26,.16,1.26,'wall')
 b(0,1.95,.47,8.24,.16,.94,'wall');b(0,1.95,2.42,8.24,.16,.40,'wall')
 for x in [-3.99,-1.90,.0,1.90,3.99]:b(x,1.95,1.59,.27,.16,1.30,'wall')
 p.build()
 p=Part('CanteenGlazingAndRoof',root)
 for y in [-1.95,1.95]:
  for x in [-3,-1,1,3]:
   b=p.box;b(x,y,1.58,1.73,.012,1.12,'glass',0)
   for dx in [-.865,.0,.865]:b(x+dx,y,1.58,.043,.115,1.20,'oak_edge')
   for z in [1.02,2.14,1.58]:b(x,y,z,1.78,.115,.038,'oak')
 for y in [-.895,.895]:
  p.box(4.10,y,1.56,.012,1.56,1.13,'glass',0)
  for dy in [-.78,0,.78]:p.box(4.1,y+dy,1.56,.115,.046,1.21,'oak_edge')
  for z in [1.0,1.56,2.12]:p.box(4.10,y,z,.115,1.61,.041,'oak')
 p.box(0,0,2.68,8.47,4.14,.15,'roof')
 for i in range(25):p.box(-4.16+i*.344,0,2.77,.315,4.29,.055,'roof',.004)
 for x in [-2.7,-.9,.9,2.7]:
  p.box(x,0,2.55,.95,.14,.065,'ssdark');p.box(x,0,2.51,.88,.105,.024,'cream')
 p.box(-4.202,-.98,2.43,.042,1.34,.23,'teal',.006)
 side(root,'CanteenEntranceSign','entrance',-4.225,-.98,2.43,1.25,.205,True)
 p.build()
 # One actual sliding glazed door; track extends back along west wall, never opens through a person.
 p=Part('EntranceRail',root);p.box(-4.14,-.28,2.19,.12,2.78,.083,'ssdark')
 for y in [-1.68,-.28]:p.box(-4.14,y,1.08,.16,.052,2.16,'oak_edge')
 p.build();r=empty('E4DoorSlide',(-4.142,-.98,.025),root);p=Part('E4DoorLeaf',r)
 p.box(0,0,1.06,.065,1.36,2.10,'glass',0)
 for yy in [-.66,.66]:p.box(0,yy,1.06,.082,.056,2.13,'oak_edge')
 for zz in [.05,1.02,2.09]:p.box(0,0,zz,.083,1.36,.045,'oak_edge')
 p.box(-.012,0,.35,.073,1.22,.55,'lower')
 for s in [-1,1]:p.path([(s*.052,.44,.86),(s*.09,.44,.86),(s*.09,.44,1.10),(s*.052,.44,1.10)],.011,'sslight',8)
 p.build()
def windows():
 r=group('ID0012_Service','0012');p=Part('FoodWindowCounter',r)
 # two real apertures; stainless counter top at 0.76m, below glazing/frame.
 for x in [-2.77,-.96]:
  p.box(x,.85,.39,1.76,.47,.723,'ssdark',.012)
  p.box(x,.85,.75,1.79,.52,.046,'sslight',.006)
  for dx in [-.80,.80]:p.box(x+dx,.86,1.54,.075,.10,1.63,'ssdark',.005)
  p.box(x,.85,2.11,1.76,.10,.088,'ssdark');scratches(p,x,.80,.777,1.58,.42,24)
 # warm overhead light-box restaurant menu and true printed candidate content
 p.box(-1.86,.775,2.15,3.12,.115,.53,'ssdark');p.box(-1.86,.707,2.15,3.01,.019,.465,'cream')
 face(r,'MenuActualPrint','menu',-1.86,.692,2.15,2.98,.451);p.build()
 # 0260 distinct half-frosted panel to right of service window, otherwise usable opening.
 r=group('ID0260_FrostedGlass','0260');p=Part('FrostedServicePane',r)
 p.box(-.50,.80,1.10,.50,.017,.57,'frost',0)
 p.box(-.50,.80,1.66,.50,.014,.55,'glass',0)
 for x in [-.76,-.24]:p.box(x,.80,1.38,.026,.045,1.14,'ssdark')
 p.box(-.50,.80,.814,.54,.050,.047,'sslight')
 for j in range(8):
  x=-.72+j*.054;p.rod((x,.786,1.03),(x+.018,.786,1.065),.0011,'watermark',4)
 p.build()
 # 1107 true hanging numbered flip clip, two printed sides.
 r=group('ID1107_WindowNumberClip','1107');p=Part('BrassNumberClip',r)
 p.rod((-1.92,.73,1.88),(-1.92,.73,2.06),.010,'ssdark');p.box(-1.92,.709,1.985,.083,.045,.035,'brass')
 p.build();h=empty('NumberClipPivot',(-1.92,.70,1.89),r);p=Part('NumberLeaf',h);p.box(0,0,-.085,.25,.029,.17,'jade',.006)
 face(h,'NumberFront','window_a',0,-.016,-.085,.234,.151);reverse_face(h,'NumberBack','window_back',0,.016,-.085,.234,.151);p.build()
 # 1207 sheer half curtain and distinct 1608 heavier cloth; real mesh folds and track.
 for id,name,x,mt,w in [('1207','GauzeCurtain',-3.60,'gauze',.60),('1608','CanvasCurtain',-.94,'cloth',.68)]:
  r=group('ID'+id+'_'+name,id);p=Part(name+'Rail',r);rod(p,(x,.82,1.98),(x+w+.11,.82,1.98),.011,'ssdark',9)
  for i in range(4):p.turn(x+.045+w*i/5,.82,[(1.95,.009),(1.985,.009)],'brass',8)
  p.build();panelcloth(r,name+'Pivot',(x,.805,1.955),w,.70,mt,.021 if mt=='gauze' else .034)
def heat_and_food():
 r=group('ID1658_WarmingUnit','1658');p=Part('WarmSteelBody',r)
 p.box(-2.13,1.22,.38,2.64,.40,.70,'ssdark',.009);p.box(-2.13,1.22,.765,2.68,.45,.042,'sslight')
 for x in [-3.15,-2.55,-1.95,-1.35]:p.box(x,1.002,.40,.49,.018,.48,'ss',.005);p.box(x,1.0,.62,.12,.019,.022,'ssdark')
 for k in range(4):p.box(-3.23+k*.69,1.001,.69,.038,.011,.02,'red' if k==0 else 'deep')
 p.build()
 r=group('ID0460_HotFoodPans','0460');p=Part('FoodPans',r)
 for i,(x,c) in enumerate([(-3.18,'greens'),(-2.72,'rice'),(-2.26,'vegetable'),(-1.80,'greens'),(-1.34,'pepper')]):
  tray(p,x,1.125,.786,.41,.29);food(p,x,1.125,.843,.33,.21,c);spoon(p,x+.12,1.015,.869,-.10,.13)
 p.build()
 r=group('ID1257_DustCover','1257')
 p=Part('CoveredPrepPan',r);tray(p,-.95,1.22,.79,.47,.34);p.build()
 m=bpy.data.meshes.new('CoverFoldMesh');vs=[];fs=[];nx,ny=16,10
 for j in range(ny+1):
  for i in range(nx+1):
   u=i/nx;v=j/ny;vs.append((-.95+(u-.5)*.53,1.22+(v-.5)*.39,.855+.038*sin(pi*u)*sin(pi*v)+.010*sin(u*6*pi+v*2)))
 for j in range(ny):
  for i in range(nx):
   k=j*(nx+1)+i;fs.append((k,k+1,k+nx+2,k+nx+1))
 m.from_pydata([(x+.95,y-1.405,z-.855) for x,y,z in vs],[],fs);m.update();m.materials.append(mats['linen']);o=bpy.data.objects.new('DustClothActual',m);bpy.context.collection.objects.link(o);h=empty('DustCoverPivot',(-.95,1.405,.855),r);o.parent=h
def dining():
 r=group('ID0160_DiningTables','0160');p=Part('DiningTablesAndSeats',r)
 for x,w in [(1.52,1.56),(3.30,1.04)]:
  y=-.95;frame(p,x,y,0,w,.66,.71,'ssdark');p.box(x,y,.748,w,.66,.050,'oak',.009)
  for yy in [-1.435,-.465]:
   frame(p,x,yy,0,w-.04,.34,.416,'teal');p.box(x,yy,.444,w-.04,.34,.054,'oak_edge',.008)
  for a in [-.28,.28]:
   for yy in [-1.04,-.88]:loop(p,x+a,yy,.776,.086,.068,.002,'watermark',20)
  for a in [-.34,.34]:
   if abs(a)<w/2-.1:dish(p,x+a,y+.07,.777,.083,'cream')
  bowl(p,x,y-.10,.777,.066,'cream');scratches(p,x,y,.777,w,.61,12)
 p.build()
def queue():
 r=group('ID0210_QueueLane','0210');p=Part('FixedSnakeQueueRail',r)
 for x in [-3.44,-2.54,-1.65,-.73]:
  p.turn(x,-.65,[(.018,.096),(.039,.096),(.043,.05),(.78,.027),(.80,.047)],'ssdark',12)
 rod(p,(-3.44,-.65,.76),(-.73,-.65,.76),.024,'sslight');rod(p,(-3.44,-.65,.39),(-.73,-.65,.39),.016,'ssdark')
 # physically inlaid lines and turn markings
 for y in [-1.06,-.17]:
  for i in range(6):simple(p,-3.39+i*.48,y,.037,.38,.033,.004,'cream')
 for j in range(4):simple(p,-.49,-.15-j*.22,.037,.033,.17,.004,'cream')
 p.build()
 r=group('ID0410_RetractablePost','0410');p=Part('RetractableBeltsAndPosts',r)
 for x in [-.98,-.14]:
  p.turn(x,-1.40,[(.016,.115),(.032,.115),(.039,.061),(.80,.035),(.845,.052),(.88,.052)],'ssdark',16);p.box(x,-1.40,.846,.042,.075,.018,'deep')
 p.box(-.56,-1.40,.824,.79,.011,.046,'teal',.003);p.build();r.location=(-2.0,-.22,0)
def condiment():
 r=group('ID1508_SelfServeStand','1508');p=Part('SelfServeRailAndBottles',r)
 frame(p,-.83,-1.66,0,1.30,.43,.70,'ssdark');p.box(-.83,-1.66,.74,1.32,.44,.042,'sslight')
 for i,(x,col) in enumerate([(-1.31,'vinegar'),(-1.12,'pepper'),(-.93,'soup')]):
  p.turn(x,-1.70,[(.765,.041),(.779,.047),(.879,.049),(.907,.025),(.943,.024)],'glass',20)
  p.turn(x,-1.70,[(.78,.037),(.854,.035)],col,16);p.turn(x,-1.70,[(.943,.025),(.965,.025)],'deep',16)
  spoon(p,x,-1.70,.947,.05,-.03)
 scratches(p,-.83,-1.66,.764,1.24,.38,20);p.build()
 r=group('ID0310_CondimentDishes','0310');p=Part('PickleChiliDishes',r)
 for x,c in [(-1.35,'pickles'),(-1.12,'pepper')]:
  dish(p,x,-1.48,.765,.065,'cream',.022);food(p,x,-1.48,.784,.085,.08,c);spoon(p,x-.025,-1.475,.804,.0,.08)
 p.build()
 r=group('ID1157_VinegarCrock','1157');p=Part('EarthenVinegarPot',r)
 p.turn(-.72,-1.56,[(.764,.043),(.782,.060),(.846,.065),(.896,.032),(.916,.022),(.941,.033)],'vinegar',24)
 p.path([(-.695,-1.56,.86),(-.66,-1.56,.875),(-.64,-1.56,.926)],.014,'vinegar',10)
 p.path([(-.765,-1.56,.87),(-.80,-1.56,.90),(-.81,-1.56,.86),(-.775,-1.56,.80)],.010,'vinegar',10)
 p.turn(-.54,-1.56,[(.765,.039),(.78,.047),(.852,.043),(.861,.048)],'pepper',20);p.turn(-.54,-1.56,[(.86,.048),(.876,.045)],'cream',16);p.build()
 r=group('ID1708_ChopstickTubes','1708');p=Part('ChopstickTubes',r)
 for x in [-.42,-.23]:
  p.turn(x,-1.70,[(.764,.042),(.78,.052),(.916,.051),(.924,.055),(.928,.050),(.912,.044),(.78,.04)],'sslight',24)
  for i in range(9):
   a=i*2*pi/9;xx=x+.027*cos(a);yy=-1.70+.027*sin(a)
   p.rod((xx,yy,.79),(xx+.008*sin(i),yy+.005*cos(i),1.03+.018*sin(i)),.004,'oak_edge',6)
 p.build()
 r=group('ID0510_SoupStation','0510');p=Part('SoupThermalBucket',r)
 frame(p,.11,-1.67,0,.55,.43,.70,'ssdark');p.box(.11,-1.67,.74,.57,.45,.042,'sslight')
 p.turn(.11,-1.67,[(.764,.151),(.777,.175),(.819,.183),(1.043,.181),(1.059,.187),(1.067,.177),(1.057,.166),(.786,.151)],'ss',28)
 p.turn(.11,-1.67,[(1.025,.163),(1.030,.163)],'soup',28)
 for x in [-.073,.293]:p.path([(x,-1.72,.97),(x,-1.79,.97),(x,-1.79,.88),(x,-1.72,.88)],.012,'ssdark')
 p.rod((.13,-1.65,.99),(.27,-1.73,1.21),.006,'sslight',8);bowl(p,.13,-1.65,.998,.035,'sslight')
 p.box(.11,-1.483,.91,.17,.012,.083,'cream');face(r,'SoupPrintedLabel','soup',.11,-1.49,.91,.154,.072);p.build()
def returnzone():
 # 1558 separate accessible counter front; sink and machine behind are 0107.
 r=group('ID1558_ReturnCounter','1558');p=Part('GuestReturnBench',r);frame(p,2.13,.855,0,2.76,.48,.735,'ssdark');p.box(2.13,.855,.768,2.82,.52,.041,'sslight');p.box(2.13,.855,.39,2.65,.45,.035,'ss')
 for x in [1.00,1.34,2.85,3.16]:
  for i in range(3):dish(p,x,.78,.79+i*.012,.094,'cream',.021)
 for i in range(3):bowl(p,2.48,.80,.791+i*.020,.071,'cream')
 scratches(p,2.13,.84,.791,2.65,.43,36)
 p.box(2.13,.576,1.67,1.03,.046,.24,'teal',.004);face(r,'ReturnPrintedSign','return',2.13,.549,1.67,.97,.21);p.build();pr=empty('ReturnPracticePlate',(2.20,.648,.803),r);p=Part('PracticePlateMesh',pr);dish(p,0,0,0,.097,'paperblue',.024);p.build()
 r=group('ID0360_DripRack','0360');p=Part('ReturnCounterDripRack',r)
 p.box(1.64,.85,.804,.51,.32,.030,'ssdark')
 for k in range(9):
  x=1.42+.057*k;p.path([(x,.718,.826),(x,.746,.949),(x,.956,.949),(x,.987,.826)],.008,'sslight',8)
 for k in range(6):
  # plates upright on rack real profiles
  x=1.44+k*.068
  uprightPlate(p,x,.85,.924,.105,'cream')
 scratches(p,1.64,.84,.816,.47,.26,8);p.build()
 r=group('ID0107_WashCorner','0107');p=Part('WashSinkAndMachine',r);frame(p,3.05,1.49,0,1.69,.54,.73,'ssdark')
 # actual rectangular basin rim with inset bottom, pipes and taps.
 p.box(3.05,1.49,.739,1.73,.57,.032,'ss')
 for x in [2.35,2.94]:
  p.box(x,1.48,.65,.49,.32,.066,'ssdark')
  for s in [-1,1]:p.box(x+s*.25,1.48,.746,.045,.46,.044,'sslight');p.box(x,1.48+s*.215,.746,.50,.050,.044,'sslight')
  p.path([(x,1.71,.766),(x,1.71,1.057),(x,1.60,1.088),(x,1.51,1.03)],.013,'sslight',8)
  for k in range(5):bowl(p,x+.12*cos(k),1.49+.10*sin(k),.698,.018,'cream')
 p.box(3.56,1.45,.395,.62,.54,.78,'ssdark');p.box(3.56,1.162,.487,.55,.027,.46,'ss',.009)
 p.box(3.56,1.144,.72,.48,.014,.094,'deep')
 for i in range(4):p.box(3.40+i*.08,1.134,.728,.029,.009,.024,'cream')
 p.build()
 r=group('ID1057_PrepDishRack','1057');p=Part('WallDishDrier',r)
 # Distinct prep-side stacked dish rack, not front counter rack.
 for x in [2.36,2.99]:
  for y in [1.68,1.90]:p.box(x,y,.61,.032,.032,1.22,'ssdark')
 for z in [.30,.72,1.12]:
  p.box(2.675,1.79,z,.68,.26,.024,'ss')
  for k in range(5):
   xx=2.43+k*.106;uprightPlate(p,xx,1.79,z+.083,.073,'cream')
 p.box(2.675,1.79,.244,.68,.28,.035,'ssdark');p.build()
 r=group('ID1407_PanDrier','1407');p=Part('VerticalPanDrier',r)
 for x in [3.30,3.86]:
  for y in [1.65,1.88]:p.box(x,y,.95,.028,.028,1.58,'ssdark')
 for z in [.52,.94,1.37]:
  p.box(3.58,1.77,z,.59,.28,.023,'ss')
  for i in range(4):
   x=3.37+i*.132;p.path([(x,1.68,z+.033),(x,1.68,z+.21),(x,1.86,z+.21),(x,1.86,z+.033)],.013,'sslight',6)
 p.box(3.58,1.77,.45,.60,.29,.035,'ssdark');p.build()
 r=group('ID1357_WallStorage','1357');p=Part('PrepWallShelves',r)
 for x in [.68,1.83]:p.box(x,1.83,1.218,.047,.028,1.18,'ssdark')
 for h in [.72,1.12,1.51]:
  p.box(1.26,1.75,h,1.19,.32,.036,'ss')
  for i in range(4):
   x=.79+i*.28
   if i%2:bowl(p,x,1.72,h+.023,.087,'cream');bowl(p,x,1.72,h+.05,.081,'jade')
   else:p.turn(x,1.72,[(h+.021,.06),(h+.031,.067),(h+.19,.064),(h+.20,.067)],'paperblue' if h>1 else 'vinegar',16)
 p.box(1.26,1.75,.64,1.20,.34,.04,'ssdark');p.build()
 r=group('ID1758_SortedBins','1758');p=Part('ResidualBins',r)
 for idx,(y,c) in enumerate([( .35,'bin'),(-.02,'deep')]):
  x=3.78;p.turn(x,y,[(.023,.128),(.042,.142),(.50,.166),(.519,.174),(.525,.168),(.505,.157),(.045,.132)],c,24)
  p.poly([[(x+r*cos(i*2*pi/24),y+.095+r*sin(i*2*pi/24)*.87,.57+dz+r*sin(i*2*pi/24)*.48) for i in range(24)] for dz,r in [(-.011,.175),(.005,.178),(.012,.169)]],'ssdark')
  p.path([(x-.047,y,.55),(x-.047,y,.578),(x+.047,y,.578),(x+.047,y,.55)],.007,'iron',8)
  p.box(x,y-.172,.32,.145,.012,.085,'cream');face(r,'BinPrint'+str(idx),'bin'+str(idx+1),x,y-.179,.32,.134,.075)
 p.build()
def suggestion():
 r=group('ID0811_SuggestionBox','0811');p=Part('WallSuggestionHousing',r)
 # Mounted west wall, interior visible +X, real slit in top rather than printed rectangle.
 x,y,z=-4.008,.02,1.18
 p.box(x-.066,y,z,.034,.40,.34,'teal')
 for yy in [y-.19,y+.19]:p.box(x,yy,z,.15,.023,.34,'teal')
 p.box(x,y,z-.16,.16,.40,.03,'teal');p.box(x+.073,y,z,.026,.378,.315,'jade')
 # Separate upper lips leave a 13mm insertion slot along Y.
 for dx in [-.048,.048]:p.box(x+dx,y,z+.173,.074,.40,.029,'teal')
 p.box(x+.089,y+.133,z-.09,.017,.057,.041,'brass')
 side(r,'SuggestionPrintedCard','suggest',x+.09,y,z+.025,.28,.19,False);p.build()
 s=empty('SuggestionSlip',(-3.993,.02,1.49),r);m=Part('PhysicalSuggestionSlip',s);m.box(0,0,0,.011,.113,.132,'paperblue',.001)
 side(s,'NoteSamplePrint','note',.007,0,0,.105,.12,False);m.build()
def worker():
 r=empty('CanteenWorker',(-2.75,1.37,0),root);r['source']='wg2b-0378';r['canon']='anonymous candidate'
 p=Part('WorkerBody',r)
 # Stylized anonymous adult worker, apron over shirt and cap.
 for x in [-.095,.095]:
  p.path([(x,0,.76),(x,.006,.41),(x,-.013,.114)],.071,' trousers',12);p.box(x,-.035,.07,.141,.229,.112,'deep',.029);p.box(x,-.04,.019,.144,.234,.030,'iron',.004)
 p.box(0,0,.965,.382,.228,.445,'shirt',.035)
 p.box(0,-.117,.925,.305,.028,.493,'apron',.015);p.box(0,-.137,.855,.215,.013,.12,'jade',.003)
 for x in [-.12,.12]:p.rod((x,-.117,1.14),(x*.72,-.134,.99),.009,'apron',7)
 sphere(p,0,0,1.193,.06,.058,.075,'skin',14,7)
 h=empty('WorkerHead',(0,0,1.34),r);p.build();p=Part('WorkerHeadMesh',h)
 sphere(p,0,-.004,0,.127,.116,.162,'skin',16,8);sphere(p,0,.032,.063,.132,.112,.105,'hair',16,7)
 p.turn(0,.019,[(.106,.13),(.126,.143),(.186,.12),(.199,.03)],'cap',18)
 for x in [-.043,.043]:sphere(p,x,-.109,.025,.009,.006,.012,'deep',9,5)
 sphere(p,0,-.124,-.010,.011,.009,.018,'skin',9,5);p.rod((-.018,-.110,-.047),(.018,-.110,-.047),.002,'hair',5)
 p.build()
 # Right and left shoulder chains, dimensions match procedural IK.
 for s,name in [(1,'ServeR'),(-1,'ServeL')]:
  a=empty(name+'Shoulder',(s*.19,-.008,1.12),r);m=Part(name+'Upper',a);rod(m,(0,0,-.014),(0,0,-.318),.05,'shirt',12);m.build()
  b=empty(name+'Elbow',(0,0,-.335),a);m=Part(name+'Fore',b);rod(m,(0,0,0),(0,0,-.236),.037,'shirt',10);rod(m,(0,0,-.222),(0,0,-.303),.03,'skin',10);sphere(m,0,0,-.327,.036,.031,.050,'skin',10,6);m.build()
 tool=empty('ServingScoop',(.20,-.33,.91),r);p=Part('ServingSpoonMesh',tool)
 rod(p,(0,0,0),(0,-.154,-.046),.009,'sslight',9);bowl(p,0,-.184,-.067,.039,'sslight');p.build()
 portion=empty('ScoopPortion',(0,-.184,-.019),tool);p=Part('PortionOnScoop',portion);sphere(p,0,0,0,.026,.030,.012,'rice',10,4);p.build()
 t=empty('ServingSampleTray',(.31,-.42,.778),r);p=Part('SampleTrayMesh',t);p.box(0,0,.008,.275,.195,.018,'ssdark',.012)
 for x in [-.120,.120]:p.box(x,0,.022,.018,.185,.028,'sslight')
 for y in [-.082,.082]:p.box(0,y,.022,.266,.017,.028,'sslight')
 p.box(.022,0,.031,.018,.169,.022,'sslight');p.build()
 pr=empty('TrayRicePortion',(-.057,0,.035),t);p=Part('ServedRice',pr);sphere(p,0,0,0,.042,.049,.019,'rice',14,6);p.build()
architecture();windows();heat_and_food();dining();queue();condiment();returnzone();suggestion();worker();
# Editable genuine Blender animation tracks; one name per distinct component.
def obj(n):return bpy.data.objects[n]
def track(o,clip,frames):
    for f,props in frames:
        for k,v in props.items():
            setattr(o,k,v);o.keyframe_insert(data_path=k,frame=f)
    ad=o.animation_data;act=ad.action;slot=getattr(ad,'action_slot',None);act.name=clip+'_'+o.name
    ad.action=None;t=ad.nla_tracks.new();t.name=clip
    st=t.strips.new(clip,frames[0][0],act);st.name=clip
    if slot and hasattr(st,'action_slot'):st.action_slot=slot
    st.blend_type='REPLACE'
def simpleclip(n,clip,key,a,b,frames=25):
    mid=tuple((x+y)*.5 for x,y in zip(a,b));track(obj(n),clip,[(1,{key:a}),(1+(frames-1)//2,{key:mid}),(frames,{key:b})])
ob=obj('E4DoorSlide');a=tuple(ob.location);simpleclip(ob.name,'W4E_DoorSlide','location',a,(a[0],a[1]+1.39,a[2]),31)
simpleclip('NumberClipPivot','W4E_NumberFlip','rotation_euler',(0,0,0),(0,0,pi),23)
simpleclip('GauzeCurtainPivot','W4E_GauzeDraw','scale',(1,1,1),(.27,1,1),27)
simpleclip('CanvasCurtainPivot','W4E_ClothDraw','scale',(1,1,1),(.23,1,1),27)
simpleclip('DustCoverPivot','W4E_DustLift','rotation_euler',(0,0,0),(-1.14,0,0),25)
ob=obj('SuggestionSlip');a=tuple(ob.location);simpleclip(ob.name,'W4E_NoteInsert','location',a,(a[0],a[1],a[2]-.25),31)
ob=obj('ReturnPracticePlate');a=tuple(ob.location);b=(2.85,.78,.843);track(ob,'W4E_ReturnPlate',[(1,{'location':a}),(13,{'location':((a[0]+b[0])*.5,(a[1]+b[1])*.5,.99)}),(29,{'location':b})])
# Worker pulse: IK authored and sampled in glTF Y-up local coordinates, converted to editable Blender axis.
C=Quaternion((1,0,0),-pi/2);qconv=lambda q:C.inverted()@q@C
bvec=lambda v:(v[0],-v[2],v[1])
def ease(x):x=max(0,min(1,x));return x*x*(3-2*x)
def interp(a,b,t):return Vector(a).lerp(Vector(b),ease(t))
def ik(g,target,sign):
    org=Vector((sign*.19,1.12,.008));u=Vector(target)-org;d=max(.025,min(.668,u.length));u.normalize();cl=org+u*d
    side=Vector((sign*.85,-.42,0));side=(side-u*u.dot(side)).normalized()
    mid=org+u*(d/2)+side*math.sqrt(max(0,.335*.335-d*d*.25))
    q1=Vector((0,-1,0)).rotation_difference((mid-org).normalized())
    q2=Vector((0,-1,0)).rotation_difference(q1.inverted()@(cl-mid).normalized())
    return qconv(q1),qconv(q2),cl
names=['ServeRShoulder','ServeRElbow','ServeLShoulder','ServeLElbow','ServingScoop','ScoopPortion','ServingSampleTray','TrayRicePortion','WorkerHead']
keys={n:[] for n in names};sender=obj('ServingSampleTray');start=tuple(sender.location)
for f in list(range(1,190,3))+[190]:
    t=(f-1)/24;right=Vector((.19,.83,.14));left=Vector((-.18,.81,.18));pitch=0;slide=0;food=False;served=False;head=0
    if t<.8:right=interp((.19,.83,.14),(.03,.91,.061),t/.8)
    elif t<1.55:
        k=(t-.8)/.75;right=Vector((.03+.022*sin(k*pi),.91+.015*sin(k*pi),.061+.016*sin(k*2*pi)));food=t>1.07
    elif t<2.55:
        right=interp((.03,.91,.061),(.253,.89,.236),t-1.55);right.y+=.10*sin(pi*ease(t-1.55));food=True
    elif t<3.25:
        right=Vector((.253,.89,.236));pitch=.50*sin(pi*ease((t-2.55)/.70));food=t<2.94;served=t>=2.94
    elif t<4.10:
        right=interp((.253,.89,.236),(.19,.84,.14),(t-3.25)/.85);left=interp((-.18,.81,.18),(.16,.85,.33),(t-3.25)/.85);head=.16*sin(pi*ease((t-3.25)/.85));served=True
    elif t<5.15:
        slide=.17*ease((t-4.10)/1.05);left=Vector((.16,.85,.33+slide));served=True
    elif t<6.30:slide=.17;left=Vector((.16,.85,.50));served=True
    elif t<7.45:
        slide=.17*(1-ease((t-6.30)/1.15));left=Vector((.16,.85,.33+slide));served=t<7.28
    elif t<7.85:left=interp((.16,.85,.33),(-.18,.81,.18),(t-7.45)/.4)
    rq,rf,grip=ik(None,right,1);lq,lf,_=ik(None,left,-1)
    for n,q in [('ServeRShoulder',rq),('ServeRElbow',rf),('ServeLShoulder',lq),('ServeLElbow',lf)]:
        obj(n).rotation_mode='QUATERNION';keys[n].append((f,{'rotation_quaternion':tuple(q)}))
    keys['ServingScoop'].append((f,{'location':bvec(grip),'rotation_euler':(pitch,0,0)}))
    keys['ScoopPortion'].append((f,{'scale':((1.,)*3 if food else (.001,)*3)}))
    keys['ServingSampleTray'].append((f,{'location':(start[0],start[1]-slide,start[2])}))
    keys['TrayRicePortion'].append((f,{'scale':((1.,)*3 if served else (.001,)*3)}))
    keys['WorkerHead'].append((f,{'rotation_euler':(head,0,0)}))
for n in names:track(obj(n),'W4E_WorkerServeCycle',keys[n])
# Unique namespaces across all areas, including embedded materials for any assembler.
for o in list(bpy.data.objects):o.name='W4E_'+o.name
for m in list(bpy.data.meshes):m.name='W4E_'+m.name
for m in list(bpy.data.materials):m.name='W4E_'+m.name
scene=bpy.context.scene;scene.frame_end=190;scene.frame_set(1);dest=OUT/'E4-0012-canteen'
bpy.ops.wm.save_as_mainfile(filepath=str(dest)+'.blend',compress=True)
bpy.ops.export_scene.gltf(filepath=str(dest)+'.glb',export_format='GLB',export_extras=True,export_yup=True,export_animation_mode='NLA_TRACKS')

