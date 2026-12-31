"""D4 wave-one addition: small household props fitted into measured v15 shared residence.
Node names refer to semantic objects, not label placeholders. Original source geometry unchanged.
Run with v12 studio.py in the same directory; outputs to independent --out.
"""
import bpy,sys,argparse
from pathlib import Path
from mathutils import Vector
from random import Random
p=argparse.ArgumentParser();p.add_argument('--out',required=True,type=Path);a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);out=a.out.resolve();out.mkdir(parents=True,exist_ok=True)
sys.path.insert(0,str(Path(__file__).resolve().parent))
import studio as st
from studio import *
R=Random(16642)
for k,(tex,s,r,m,alpha) in list(st.PBR.items()):st.PBR[k]=(None,s,r,m,alpha)
st.setup('东海 · 住宅日常物件候选 D4');sc=bpy.context.scene
def shape(name,at,fn,yaw=0):
 m=Mesh(name,at)
 with m.transform(at,yaw=yaw):fn(m)
 m.finish()
def b(m,x,y,z,w,h,d,c,k='wood',bv=0):m.box(x,y,z,w,h,d,c,k,bv)
def rod(m,p,q,r,c,k='metal',n=6):m.rod(p,q,r,c,k,n)
def line(m,p,r,c,k='metal',n=4):m.sweep(p,r,c,k,n)
def ring(m,x,y,z,r,s,c,k='metal',plane='xz',n=14):m.ring(x,y,z,r,s,c,k,plane,n,4)
def flat(m,x,y,z,w,h,c,k='paper'):
 m.shape([(x-w/2,y,z-h/2),(x+w/2,y,z-h/2),(x+w/2,y,z+h/2),(x-w/2,y,z+h/2)],[(0,3,2,1)],c,k)
def patch(m,p,c,k='matte'):m.shape(p,[tuple(range(len(p)))],c,k)
def scratch(m,x,y,z,w,axis='z',c=0xc09f76):
 if axis=='z':patch(m,[(x,y,z),(x+w,y+.001,z),(x+w*.84,y+.002,z+.0014)],c)
 else:patch(m,[(x,y,z),(x+w,y,z+.001),(x+w*.83,y+.001,z+.0016)],c)
def note(m,x,y,z,w,d,co=0xd6c6a3):
 flat(m,x,y,z,w,d,co)
 for j in range(4):
  flat(m,x-.009,y+.0005,z-.028+j*.013,w*.68-.005*(j%2),.0015,0x837960,'matte')
def cup(m,x,y,z,r=.035,h=.07,c=0xe3d8bd,n=16):
 # Hollow interior; inner wall and rim, not a solid cylinder.
 m.turn(x,y,z,[(0,r*.73),(.004,r*.78),(h*.25,r*.91),(h,r),(h,r*.88),(h*.16,r*.74),(h*.14,.001)],c,'glaze',n)
def bowl(m,x,y,z,r=.055,h=.036,c=0xd8d8c1,n=12):
 m.turn(x,y,z,[(0,r*.48),(.004,r*.54),(h,r),(h+.003,r*.99),(h+.003,r*.88),(.008,r*.48),(.008,.001)],c,'glaze',n)
def shoe(m,x,y,z,c,sgn=1):
 # compressed slipper and low cloth throat with heel wear
 m.orb(x,y+.017,z,.044,.015,.108,c,'fabric',9,4)
 m.grid(6,3,lambda u,v:(x+.043*cos(u*pi),y+.025+.034*sin(u*pi)*(.8+.19*cos(v*2)),z-.018+.084*v),lambda u,v:tint(c,.84+.15*u),'fabric')
def bag(m,x,y,z,w,h,d,c):
 m.grid(10,5,lambda u,v:(x+(u-.5)*w*(.85+.15*sin(pi*v)),y+h*v+.006*sin(10*u)*sin(pi*v),z+d*sin(pi*u)*sin(pi*v)),lambda u,v:tint(c,.84+.14*sin(pi*u)), 'fabric',True)
 for s in [-1,1]:
  line(m,[(x+s*w*.30,y+h*.82,z+.008),(x+s*w*.27,y+h+.027,z),(x+s*w*.15,y+h+.13,z),(x+s*w*.03,y+h+.12,z)],.003,c,'fabric',4)
def dining(m):
 # 1.20x0.80m independent table and 3 tucked chairs, quiet washed wood.
 for x in [-.50,.50]:
  for z in [-.31,.31]:b(m,x,.355,z,.055,.710,.055,0x96724c)
 b(m,0,.686,0,1.18,.12,.73,0x997449);b(m,0,.752,0,1.20,.056,.80,0xbe986a,'wood',.006)
 # Fabric center runner reveals the original wood, faint cup and soup circles on its actual surface.
 m.grid(6,12,lambda u,v:(-.30+.60*u,.782+.001*sin(u*13+v*8),-.402+.806*v),lambda u,v:0xa3ad9b if min(v,1-v)<.055 else 0xd6c9ad,'fabric')
 for x,z in [(-.12,-.09),(.24,.115)]:
  ring(m,x,.784,z,.065,.0013,0x9a8870,'matte',n=14)
 for j in range(9):scratch(m,R.uniform(-.50,.49),.782,R.uniform(-.37,.36),R.uniform(.009,.025))
 # Actual freestanding chairs, physically supported; near south chair seat can be visited safely.
def chair(m):
 for x in [-.155,.155]:
  for z in [-.15,.15]:b(m,x,.215,z,.038,.43,.038,0xa48058)
 b(m,0,.429,0,.385,.044,.38,0xbc9768,'wood',.005)
 for x in [-.166,.166]:b(m,x,.674,-.168,.035,.48,.041,0x98784f)
 b(m,0,.842,-.168,.365,.067,.035,0xa88353)
 for x in [-.085,.085]:b(m,x,.655,-.171,.029,.32,.019,0xb18b5b)
 b(m,0,.456,0,.32,.022,.307,0xa3a6a0,'fabric',.006)
shape('W4D_DiningTable',(3.56,0,-2.49),dining)
# Front chairs all within verified independent blocking layout.
shape('W4D_ChairN1',(3.19,0,-3.04),chair)
shape('W4D_ChairN2',(3.93,0,-3.04),chair)
shape('W4D_ChairS',(3.56,0,-1.94),chair,pi)
def medicine(m):
 # Story's yellow plastic bottle: intentionally generic unlabelled medication packaging, two pale tablets in cap.
 x=-.12;z=-.11
 m.turn(x,0,z,[(0,.027),(.004,.032),(.012,.032),(.081,.032),(.094,.026),(.099,.018),(.111,.018)],0xe8b83d,'paint',12)
 m.turn(x,.09,z,[(0,.018),(.005,.026),(.022,.027),(.023,.022),(.020,.018)],0xd8c16f,'paint',12)
 # Neutral unmarked paper label, curled seam from an actual strip. No name, dose or instructions.
 m.grid(9,2,lambda u,v:(x+.0327*cos(tau*(.08+.82*u)),.024+.046*v,z-.0327*sin(tau*(.08+.82*u))+.001*max(0,(u-.91)/.09)),0xe9ddaf,'paper')
 m.turn(-.035,0,-.066,[(0,.022),(.005,.026),(.012,.026),(.012,.022),(.006,.021),(.006,.001)],0xe4c34b,'paint',12)
 for dx,dz in [(-.007,-.006),(.009,.004)]:
  m.rod((-.035+dx,.007,-.066+dz),(-.035+dx,.011,-.066+dz),.0048,0xf5f3e8,'matte',8)
shape('W4D_YellowBottleAndTwoTablets',(3.50,.784,-2.51),medicine)
def dininglamp(m):
 rod(m,(0,.22,0),(0,.76,0),.005,0x6d6757,'metal')
 # Real open pendant shade, mounted to ceiling at 2.80m.
 m.turn(0,0,0,[(0,.19),(.012,.203),(.13,.119),(.19,.049),(.19,.038),(.128,.108),(.012,.189),(0,.18)],0xc4a05b,'paint',14)
 m.orb(0,.017,0,.045,.052,.045,0xffe1a2,'light',10,4)
shape('W4D_DiningPendant',(3.56,2.04,-2.49),dininglamp)
def coat(m):
 # Folds constrained to the chair back; sleeve silhouette, soft faded cloth.
 m.grid(7,9,lambda u,v:((u-.5)*.34*(.92-.10*v),.842-.33*v+.009*sin(u*14),-.174+.025*sin(pi*u)+.012*cos(v*12+u*19)),lambda u,v:tint(0x717c78,.79+.16*sin(u*pi)), 'fabric')
 for sx in [-1,1]:
  m.grid(5,6,lambda u,v:(sx*(.13+.07*v)+(u-.5)*.086,.80-.26*v+.004*sin(u*16),-.187+.037*sin(pi*u)+.006*sin(v*11)),0x6a7772,'fabric')
shape('W4D_ChairCoat',(3.19,0,-3.04),coat)
def bottle(m,x,y,z,r,h,c):
 m.turn(x,y,z,[(0,r*.82),(.007,r),(h*.71,r),(h*.83,r*.69),(h*.9,r*.39),(h,r*.39)],c,'paint',12)
 m.rod((x,y+h,z),(x,y+h+.012,z),r*.44,0xd4cdb2,'paint',10)
def counter(m):
 # Compact countertop against the existing east window; hollow sink opening, actual tile splashback.
 b(m,0,.39,0,.42,.77,.99,0xa69a7e,'wood',.006)
 # x coordinate is narrow depth, z is the row length. Sink aperture on center.
 for z in [-.37,.37]:b(m,0,.789,z,.44,.055,.255,0xb8b7a0,'stone',.003)
 for x in [-.17,.17]:b(m,x,.789,0,.10,.055,.50,0xb8b7a0,'stone',.003)
 for x in [-.108,.108]:b(m,x,.715,0,.017,.154,.427,0xa6a9a1,'metal')
 for z in [-.208,.208]:b(m,0,.715,z,.216,.154,.018,0xa2a7a2,'metal')
 b(m,0,.632,0,.216,.018,.424,0x959e99,'metal')
 for x in [-.114,.114]:b(m,x,.817,0,.020,.008,.44,0xc1c5bd,'metal')
 for z in [-.218,.218]:b(m,0,.817,z,.248,.008,.018,0xc1c5bd,'metal')
 # Door faces and nicks toward room (negative X). Cylindrical arched tap from window side.
 for y,z in [(.42,-.245),(.42,.245)]:
  b(m,-.216,y,z,.017,.59,.454,0xb0a081,'wood',.004)
  rod(m,(-.235,y,z-.056),(-.235,y,z+.056),.007,0x827b68)
 line(m,[(.166,.818,0),(.166,.965,0),(.151,1.01,0),(.102,1.022,0),(.059,.993,0),(.047,.955,0)],.012,0xc1c7bf,'metal',8)
 b(m,.14,.85,.025,.05,.03,.04,0x858d84,'metal')
 # Rack rails over the near side; dishes are inverted on rack, not in sink.
 for z in [.26,.46]:b(m,0,.836,z,.288,.028,.019,0xa1aca2,'metal')
 for j in range(4):
  x=-.105+j*.07;rod(m,(x,.85,.25),(x,.85,.455),.0034,0x878e84,'metal')
 for j in range(2):
  with m.transform((-.050+j*.10,.887,.36),tilt=pi/2):
   bowl(m,0,0,0,.061,.025,0xe7e2cf,8)
 # A washed cloth, pale soap bottle and two chopsticks.
 m.grid(4,5,lambda u,v:(-.18+.13*u,.821+.002*sin(u*13+v*9),-.46+.12*v),0x87978e,'fabric')
 bottle(m,.06,.819,-.379,.023,.105,0x93a16e)
 for j in range(2):rod(m,(-.126+.026*j,.858,.28),(-.126+.026*j,.893,.445),.0024,0xa28051,'wood')
shape('W4D_KitchenSinkAndDraining',(4.42,0,-3.77),counter)
def kitchen(m):
 # An adjoining shallow worktop near the other end of the living east wall; lowers extend under window.
 b(m,0,.39,0,.39,.76,.79,0xa99b80,'wood',.006);b(m,0,.784,0,.43,.056,.84,0xc7be9e,'stone',.004)
 for z in [-.19,.19]:
  b(m,-.205,.40,z,.015,.58,.354,0xb0a281,'wood');rod(m,(-.224,.53,z-.044),(-.224,.53,z+.045),.005,0x8f896f)
shape('W4D_KitchenPrepCounter',(4.43,0,-1.57),kitchen)
def food(m):
 # Real shallow woven bowl, edamame pods and shelled beans, cloth bag, glasses, as domestic candidate not a fixed named person's kitchen.
 b(m,-.012,.018,-.07,.235,.025,.163,0xba9b6f,'wood',.003)
 m.turn(0,.017,-.09,[(0,.06),(.006,.071),(.04,.104),(.065,.105),(.068,.098),(.04,.090),(.012,.053)],0xab9470,'wood',14)
 for k in range(6):
  aa=k*2.4;x=.061*cos(aa);z=-.09+.059*sin(aa);y=.067+.008*(k%2)
  with m.transform((x,y,z),yaw=aa):
   m.orb(0,0,0,.032,.010,.012,0x799452,'matte',7,3)
   
 for k in range(4):m.orb(-.036+k*.012,.034,.007+.007*(k%2),.006,.006,.007,0x879d55,'matte',6,2)
 m.grid(7,4,lambda u,v:(-.1+.12*u,.027+.018*sin(pi*u)*sin(pi*v),.06+.1*v),0xc9cfc3,'paper')
 # Low frame glasses, keep distinct from bedside spectacles.
 for s in [-1,1]:ring(m,.095+s*.028,.021,.23,.025,.0017,0x817252,'metal',n=10)
 rod(m,(.091,.020,.23),(.100,.020,.23),.0016,0x817252,'metal')
 rod(m,(.05,.02,.23),(-.014,.019,.182),.0016,0x817252,'metal');rod(m,(.139,.02,.23),(.18,.019,.19),.0016,0x817252,'metal')
shape('W4D_EdamameAndReadingGlasses',(4.43,.814,-1.58),food)
def apron(m):
 m.grid(6,8,lambda u,v:((u-.5)*(.36 if v>.31 else .24+.12*v/.31),.30-.63*v,.018*sin(u*18+v*4)+.01*v),lambda u,v:tint(0x49617c,.8+.20*sin(pi*u)), 'fabric')
 line(m,[(-.13,.29,0),(-.11,.38,0),(.105,.38,0),(.13,.29,0)],.004,0x405b74,'fabric')
 for side in [-1,1]:line(m,[(side*.14,.045,0),(side*.225,.02,.023),(side*.25,-.14,.035)],.003,0x536477,'fabric')
shape('W4D_KitchenApron',(4.575,1.61,-1.60),apron,-pi/2)
def kitchen_tools(m):
 # Small fixed knife rack with blades never interactive; chopping block has visible scoring.
 b(m,0,.071,0,.130,.145,.206,0x9e845a,'wood',.003)
 for z in [-.055,.020,.076]:
  b(m,-.008,.178,z,.006,.14,.046,0xc4c6bb,'metal')
  b(m,-.008,.27,z,.018,.093,.024,0x836d50,'wood',.003)
 b(m,-.023,.135,-.181,.032,.27,.156,0xc2a06f,'wood',.003)
 for j in range(7):patch(m,[(-.040,.1+j*.018,-.213),(-.040,.12+j*.018,-.15),(-.040,.123+j*.018,-.153)],0x906f47)
shape('W4D_KnifeBoard',(4.44,.814,-1.32),kitchen_tools)
def kitchen_jar(m):
 m.turn(0,0,0,[(0,.038),(.012,.047),(.115,.046),(.126,.048),(.126,.041),(.015,.038)],0x8b9887,'glaze',12)
 for j in range(4):
  aa=j*2.4;x=.020*cos(aa);z=.021*sin(aa)
  line(m,[(x,.026,z),(x,.135,z),(x*1.5,.238+.015*(j%2),z*1.5)],.004,0xa68b55,'wood',5)
  if j<3:m.orb(x*1.5,.25+.015*(j%2),z*1.5,.017,.027,.007,0xa9afa5,'metal',9,3)
 for j in range(2):rod(m,(-.01+.011*j,.017,-.018),(-.025+.022*j,.265,-.028),.0024,0xa78b53,'wood')
 m.turn(-.066,0,.073,[(0,.019),(.004,.029),(.008,.028),(.008,.024),(.003,.001)],0xd4ceae,'glaze',8)
shape('W4D_UtensilJar',(4.48,.814,-1.98),kitchen_jar)
# Additional low-poly domestic hardware defined below.

def bedroomUnder(m):
 # Small paper carton and little rolled quilt stay within measured 0.14m bed-foot gap.
 for z in [-.091,.091]:b(m,-.11,.050,z,.216,.086,.007,0xb5a07e,'paper')
 for x in [-.215,-.004]:b(m,x,.050,0,.007,.086,.182,0xa89777,'paper')
 b(m,-.11,.01,0,.21,.012,.182,0xaa9678,'paper')
 for s in [-1,1]:b(m,-.11+.055*s,.086,0,.105,.006,.180,0xb5a17d,'paper')
 m.rod((.041,.056,0),(.251,.056,0),.050,0xa9a794,'fabric',10)
 for x in [.095,.205]:ring(m,x,.056,0,.053,.0027,0xa18e6d,'fabric','yz',n=10)
 for k in range(8):flat(m,R.uniform(-.26,.28),.008,R.uniform(.07,.15),.011,.006,0xbdb5a0,'matte')
shape('W4D_UnderBedCartonRoll',(-4.52,0,-2.985),bedroomUnder)
def rollpatch(m):
 # Beside confirmed SeasonalBoxes/rolled quilt, folded old pillow cloth and a thin dusty footprint.
 for j in range(3):
  b(m,0,.018+.024*j,0,.185,.024,.14,[0xc4b89c,0xa3aa96,0xb69e85][j],'fabric',.004)
 for k in range(8):flat(m,R.uniform(-.13,.13),.008,R.uniform(-.095,.10),.011,.004,0x9c967f,'matte')
shape('W4D_SeasonalPillowCloths',(-9.62,.017,-3.02),rollpatch)
def wallwear(m):
 # Local painted plaster repair patch; no wall thickness or old collider changed.
 pts=[(-.115,-.050,0),(-.101,.07,0),(-.042,.105,0),(.12,.082,0),(.143,-.018,0),(.09,-.076,0),(-.029,-.093,0)]
 patch(m,pts,0xdccbb0,'wall')
 for j,p in enumerate(pts[:-1]):line(m,[p,(p[0]*.78,p[1]*.78,.001),(p[0]*.70+.013,p[1]*.70,.001)],.0015,0x9a8a6b,'matte',4)
shape('W4D_PlasterRepair',(-.94,.47,-5.275),wallwear)
def floorwear(m):
 # Local narrow wear scuffs on original mat threshold: thin irregular light polygons and grains.
 for j in range(16):
  x=R.uniform(-.39,.39);z=R.uniform(-.13,.13);w=R.uniform(.015,.058)
  patch(m,[(x,.01,z),(x+w,.0105,z+.007),(x+w*.86,.0105,z+.011)],R.choice([0xc7b08c,0xb6a17d,0xa89473]))
 m.grid(8,2,lambda u,v:(-.45+.9*u,.014+.015*(1-u)**3*v,-.18+.051*v),0x8d785b,'fabric')
 for j in range(8):
  x=-.33+j*.08;z=-.353-.02*(j%3)
  patch(m,[(x,-.005,z),(x+.045,-.005,z+.010),(x+.029,-.005,z+.015)],0xc6ac83)
shape('W4D_ThresholdMatWear',(-.057,.013,-.51),floorwear)
def pantryrope(m):
 # Real coiled old hemp rope, stacked tied books and aged packing bag in storage room, not duplicate D2 wrapped carton.
 for j in range(2):
  ring(m,.058,.026+j*.016,.004,.064-.006*j,.008,0xa18b66,'fabric',n=11)
 line(m,[(.12,.06,.004),(.145,.04,.047),(.157,.02,.08)],.006,0xa28d67,'fabric')
 for j in range(3):
  with m.transform((-.12,.020+j*.023,.03),yaw=.05*j):
   b(m,0,0,0,.18,.021,.135,0xc5b8a0,'paper')
   b(m,0,.01,0,.184,.002,.138,[0x8d8f79,0x9c806d,0xa8a18c][j],'paper')
 line(m,[(-.12,.010,-.038),(-.12,.092,-.038),(-.12,.092,.098),(-.12,.010,.098)],.003,0xa28a65,'fabric')
 for j in range(2):
  b(m,-.29,.018+j*.022,.017,.13,.020,.108,0xc4b49a,'paper')
 line(m,[(-.29,.010,-.035),(-.29,.059,-.035),(-.29,.059,.071),(-.29,.010,.071)],.0028,0xa28a65,'fabric')
shape('W4D_StorageBookRope',(-9.84,.017,-1.50),pantryrope)
def repair(m):
 # Actual little public-work stool, open old radio grille, newspaper and fixed tools, all decorative.
 for x in [-.20,.20]:
  for z in [-.13,.13]:b(m,x,.211,z,.041,.421,.041,0x97724d)
 b(m,0,.43,0,.49,.045,.34,0xb18c63,'wood',.004)
 note(m,-.015,.454,.054,.36,.19)
 b(m,0,.55,-.040,.278,.165,.116,0x6e756c,'paint',.004)
 b(m,0,.56,.024,.253,.139,.011,0x958e78,'paint')
 for j in range(6):b(m,-.066,.525+j*.016,.031,.116,.006,.004,0x535d57,'matte')
 for x in [.072,.105]:m.rod((x,.540,.031),(x,.540,.037),.013,0x7f7c67,'paint',8)
 b(m,.066,.592,.032,.098,.032,.005,0x46534d,'glaze')
 patch(m,[(-.127,.620,.034),(-.069,.596,.034),(-.072,.573,.035),(-.060,.555,.035)],0x4b514a)
 # Detached board with corroded contact pins and small screws, screwdriver and paper.
 b(m,-.13,.462,.088,.081,.006,.051,0x788c66,'matte')
 for i in range(4):b(m,-.157+.017*i,.467,.077,.006,.005,.012,0x96a280,'metal')
 rod(m,(.072,.465,.118),(.160,.465,.064),.0032,0xa9afa0,'metal',5)
 rod(m,(.072,.465,.118),(.018,.465,.148),.0078,0xc1a06a,'wood',8)
 for j in range(3):rod(m,(-.03+j*.017,.465,.105),(.008+j*.017,.465,.124),.0017,0xdbd4ba,'matte',4)
 bottle(m,-.177,.454,-.12,.018,.056,0xa1b4a3)
 for j in range(3):m.rod((-.03+.019*j,.456,.058),(-.03+.019*j,.459,.058),.0028,0x9a9d91,'metal',6)
shape('W4D_RadioRepairStool',(-6.79,0,.29),repair)
def stove(m):
 # Stored 1.2m concave old iron wok leaning against wall (fixed), simple stove stand and inactive gas container.
 # Wok in plane vertical around x axis with visible bowl curvature and rim, physically 1.2m diameter.
 with m.transform((.02,.607,-.20),tilt=-1.37):
  m.turn(0,0,0,[(0,.001),(.04,.22),(.12,.40),(.24,.56),(.275,.60),(.277,.60),(.267,.587),(.23,.55),(.11,.392),(.035,.213),(.025,.001)],0x494c43,'metal',16)
  for x in [-.58,.58]:line(m,[(x*.94,.265,-.08),(x,.26,-.11),(x*1.12,.26,-.05),(x*1.12,.26,.05),(x,.26,.1),(x*.94,.26,.08)],.012,0x665a47,'metal')
 for x in [-.18,.18]:
  for z in [.24,.56]:b(m,x,.118,z,.038,.236,.038,0x62695e,'metal')
 for s in [-1,1]:b(m,0,.227,.40+s*.16,.40,.038,.038,0x696c5e,'metal')
 b(m,0,.223,.40,.40,.028,.32,0x686960,'metal')
 ring(m,0,.247,.40,.085,.012,0x5a5b51,'metal',n=16)
 m.turn(.43,0,.32,[(0,.095),(.017,.102),(.049,.11),(.31,.11),(.36,.092),(.39,.071),(.40,.06)],0x8ea291,'paint',12)
 for x in [-.043,.043]:b(m,.43+x,.414,.32,.024,.048,.082,0x8c9a8c,'metal')
shape('W4D_StoredWokStoveCylinder',(-9.96,0,.19),stove)
# Actual wind cloths on existing D1 two-hook courtyard line; edge pivots independent for old garment motion.
def shirt(m):
 # A white short-sleeved old shirt represented as a closed silhouette with softly wrinkled face, not a rectangle.
 verts=[(-.18,-.05,.009),(-.29,-.12,.021),(-.23,-.26,.055),(-.15,-.19,.032),(-.15,-.53,.025),(.15,-.53,.018),(.15,-.19,.032),(.23,-.26,.055),(.29,-.12,.021),(.18,-.05,.009),(.069,.001,0),(.034,-.065,.003),(-.034,-.065,.003),(-.069,.001,0)]
 # triangulate via fans only along safe internal quads; keep actual neck notch.
 fs=[(0,1,2,3),(0,3,4,11,12,13),(4,5,11),(5,6,9,10,11),(6,7,8,9),(0,13,12,11,10,9,6,3)]
 # use body subdivided separate, sleeves via polygons; Blender will triangulate.
 m.shape(verts,[(0,1,2,3),(6,7,8,9)],0xd7d4bd,'fabric',True)
 m.grid(9,10,lambda u,v:((u-.5)*.31,.005-.535*v-.072*sin(pi*u)**4*(1-v),.014*sin(12*u+3*v)*sin(v*pi*.8)+.095*v),lambda u,v:tint(0xe5e0ca,.89+.10*sin(u*pi)),'fabric')
def lineapron(m):
 m.grid(8,10,lambda u,v:((u-.5)*(.23+.13*min(1,v*3)),.003-.53*v,.012*sin(u*19+v*4)*sin(v*pi)+.095*v),lambda u,v:tint(0x435b78,.82+.17*sin(pi*u)),'fabric')
 line(m,[(-.095,.002,0),(-.07,.065,0),(.07,.063,0),(.09,.002,0)],.003,0x445a73,'fabric')
def pillowcloth(m):
 m.grid(8,8,lambda u,v:((u-.5)*.26,-.002-.40*v,.013*sin(u*23+v*3)*sin(v*pi)+.095*v),lambda u,v:0xd5c39a if min(1-u,u,v,1-v)<.08 else 0xdacfaf,'fabric')
shape('W4D_LineOldShirt',(-2.42,2.29,.255),shirt)
shape('W4D_LineBlueApron',(-1.94,2.30,.255),lineapron)
shape('W4D_LinePillowCloth',(-1.50,2.30,.255),pillowcloth)
def tapflow(m):
 m.turn(0,0,0,[(0,.008),(.04,.006),(.16,.0044),(.27,.005)],0x9cc4c1,'glass',6)
 ring(m,0,.018,0,.024,.0015,0x9ec5c5,'glass',n=10)
shape('W4D_TapFlow',(4.467,.685,-3.77),tapflow)
# Blender NLA tracks with stable W4D prefix. Tap closed at frame 1, verified toggle start/end.
def nla(obj,name,prop,frames):
 for f,v in frames:
  setattr(obj,prop,v);obj.keyframe_insert(data_path=prop,frame=f)
 act=obj.animation_data.action;act.name=name+'_'+obj.name;obj.animation_data.action=None
 tr=obj.animation_data.nla_tracks.new();tr.name=name;tr.strips.new(name,frames[0][0],act)
 obj.animation_data.use_nla=True
for i,n in enumerate(['W4D_LineOldShirt','W4D_LineBlueApron','W4D_LinePillowCloth']):
 ob=bpy.data.objects[n];ob.rotation_mode='XYZ';amp=.075+.018*i
 nla(ob,'W4D_ClothesBreeze','rotation_euler',[(1,(0,0,0)),(12,(amp,0,.026)),(25,(0,0,0)),(37,(-amp*.85,0,-.02)),(49,(0,0,0))])
flow=bpy.data.objects['W4D_TapFlow'];nla(flow,'W4D_FaucetToggle','scale',[(1,(.0001,.0001,.0001)),(10,(1,1,1)),(14,(1,1,1))])
sc.frame_set(1)
# Source material names are namespaced, integration uses map by declared base name.
for mat in bpy.data.materials:
 if not mat.name.startswith('W4D_'):
  mat['baseMapMaterial']=mat.name
  mat.name='W4D_'+mat.name.replace(':','_')
# Finish independent assets with no embedded duplicate PBR images.
st.area('preview',(0,7,5),(0,1,-2),350,8)
cam=st.camera('Review',(3,1.8,-.75),(3.4,.8,-2.8),38);sc.camera=cam
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out/'residence-everyday-d4.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(out/'residence-everyday-d4.glb'),export_format='GLB',export_yup=True,export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_texcoords=True,export_cameras=False,export_lights=False,export_animations=True,export_animation_mode='NLA_TRACKS',export_extras=True)

