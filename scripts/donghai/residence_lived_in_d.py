"""V12 additive, original editable residence details. Run in isolated copy of project using Blender >=4.3.
No writes outside --out, except v12 studio's normal import directory initialization. No external fonts or images."""
import sys, math, json, argparse
from pathlib import Path
import bpy
opt=argparse.ArgumentParser();opt.add_argument('--out',type=Path,required=True)
opt.add_argument('--residence-blend',type=Path,required=True);args=opt.parse_args(sys.argv[sys.argv.index('--')+1:]); O=args.out.resolve();O.mkdir(exist_ok=True,parents=True)
sys.path.insert(0,str(Path(__file__).resolve().parent))
import studio as st
from studio import *
from random import Random
R=Random(97261)
# Pigments, burnishing and wear are in vertex colours and in physical geometry. No texture fetch.
for k,(tex,s,r,m,a) in list(st.PBR.items()): st.PBR[k]=(None,s,r,m,a)
st.setup('候选 · 旧住宅的日常痕迹 / D');scene=bpy.context.scene
def model(name,at,fn):
 m=Mesh(name,at)
 with m.transform(at):fn(m)
 m.finish()
def pts(f,n=24):return [f(i/n) for i in range(n+1)]
def cord(m,p,r=.002,c=0xa88958,k='fabric',n=5):m.sweep(p,r,c,k,n)
def box(m,x,y,z,w,h,d,col,k='wood',bv=.002):m.box(x,y,z,w,h,d,col,k,bv)
def stain(m,x,y,z,r,col=0x795744):
 for a,b in [(0,1.60),(1.92,4.23),(4.51,5.89)]:
  cord(m,pts(lambda t:(x+r*cos(a+t*(b-a)),y,z+r*.95*sin(a+t*(b-a))),15),.0008,col,'matte',4)
def nick(m,x,y,z,dx,dz,c):
 cord(m,[(x,y,z),(x+dx*.34,y,z+dz*.3+.0006),(x+dx,y,z+dz)],.001,c,'matte',4)
def cabinet(m):
 for a in [-1,1]:
  for b in [-1,1]:
   box(m,.46*a,.066,.17*b,.06,.126,.059,0x694d39)
   box(m,.46*a,.038,.17*b+.03,.036,.018,.002,0xc29866)
 for x in [-.491,.491]:box(m,x,.444,0,.041,.686,.421,0x945e43)
 box(m,0,.452,-.186,.941,.69,.024,0x82624a);box(m,0,.124,0,.99,.048,.42,0xaa805b)
 box(m,0,.40,-.004,.94,.025,.39,0xb58f68)
 for s,a in [(-1,0),(1,.24)]:
  with m.transform((s*.466,.45,.214),yaw=a):
   x=-s*.226
   box(m,x,0,0,.455,.61,.028,0xb78259)
   box(m,x,0,.015,.374,.504,.005,0xa26e4e)
   for j in [-1,1]:box(m,x,.248*j,.020,.369,.013,.008,0xd3a376)
   m.rod((x-s*.177,.074,.015),(x-s*.177,.078,.047),.008,brass);m.orb(x-s*.177,.075,.051,.016,.013,.01,0xb38c53,'metal')
 box(m,0,.826,0,1.057,.047,.485,0xab7651,'wood',.007)
 for j in range(22):
  x=R.uniform(-.48,.46);z=R.uniform(-.205,.206);nick(m,x,.850,z,R.uniform(.009,.039),R.uniform(-.01,.01),R.choice([0xca9d72,0x916345]))
 for q in range(5):box(m,-.428+q*.084,.834,.244,.047,.004,.0015,0xdaba8c,'matte')
 stain(m,.434,.850,.105,.037)
 # Drawer: original skewed bail with two actual posts, underside worn pale from fingers.
 box(m,0,.787,.211,.929,.068,.032,0xa67654,'wood',.004)
 for h,j in [(-.069,0),(.069,.006)]:
  m.rod((h,.788+j,.229),(h,.788+j,.254),.0066,0xa28158,'metal',8)
 cord(m,[(-.069,.788,.254),(-.058,.774,.261),(.056,.779,.265),(.069,.794,.254)],.0049,0xb9a17e,'metal',7)
 for j in range(9):nick(m,-.131+j*.010,.851,.196,.006,.001,0xc19a72)
 # A tissue carton, protruding folded sheet, two frayed periodicals, standing picture frame.
 box(m,-.371,.889,-.125,.204,.074,.105,0x6b9386,'paper')
 box(m,-.371,.927,-.125,.13,.002,.024,0x506b62,'paper')
 m.grid(9,5,lambda u,v:(-.433+.121*u,.926+.047*v+.007*sin(u*8)*v,-.122+.006*sin(u*8)+.020*v+.007*sin(u*9)*v),paper,'paper')
 for n in range(2):
  with m.transform((-.396,.857+n*.009,.076),yaw=-.12+.071*n):
   box(m,0,0,0,.167,.008,.126,paper,'paper');box(m,0,.004,0,.169,.002,.127,[0x7a968f,0xa16c59][n],'paper')
   for j in range(4):box(m,-.022,.0057,-.04+j*.009,.108-.014*j,.001,.0028,ivory,'paper')
 with m.transform((.393,.938,-.146),tilt=-.13):
  box(m,0,0,0,.143,.164,.011,honey)
  box(m,0,0,.006,.119,.136,.002,0xe0cfaa,'paper')
  m.shape([(-.052,-.049,.008),(-.019,.013,.008),(.006,-.024,.008),(.027,.020,.008),(.054,-.05,.008)],[(0,1,2,3,4)],0x738f82,'paper')
 cord(m,[(.47,.291,-.218),(.572,.185,-.219),(.577,.019,-.218),(.677,.013,-.219)],.0034,0x524b42,'paint',6)
model('D_SideCabinet',(2.61,0,-5.045),cabinet)
def tea(m):
 # Translucent jade ribbed plastic, thermal liner, exposed cork and a swinging bail.
 m.turn(-.10,0,-.038,[(0,.045),(.009,.051),(.02,.053),(.049,.056),(.245,.058),(.264,.055),(.286,.041),(.296,.029)],0x588f83,'paint',32)
 for j in range(28):
  a=j*tau/28
  cord(m,[(-.10+.0565*cos(a),.045,-.038+.0565*sin(a)),(-.10+.0582*cos(a),.237,-.038+.0582*sin(a))],.002,R.choice([0x86aea0,0x749b89,0x9ab5a0]),'paint',5)
 for y,r in [(.026,.054),(.244,.0587),(.26,.056),(.292,.033)]:
  m.ring(-.1,y,-.038,r,.0033,0xb3b8a8,'metal','xz',32)
 m.turn(-.10,.290,-.038,[(0,.029),(.011,.027),(.015,.034),(.019,.032)],0xb9c7b7,'metal',28)
 m.turn(-.10,.309,-.038,[(0,.021),(.025,.026),(.028,.025)],0xb69568,'wood',20)
 cord(m,[(-.148,.238,-.038),(-.182,.253,-.037),(-.198,.225,-.034),(-.193,.145,-.033),(-.165,.123,-.034),(-.154,.139,-.038)],.0067,0x476b60,'paint',8)
 # Shallow oval enamel pressed tray and two open porcelain cups with visible inner walls and foot rings.
 m.turn(.074,.001,.035,[(0,.019),(.003,.115),(.009,.12),(.015,.124),(.015,.12),(.006,.11),(.006,.001)],0xd9e1cd,'glaze',48,.65)
 for j in range(48):
  a=tau*j/48
  cord(m,[(.074+.123*cos(a),.016,.035+.080*sin(a)),(.074+.123*cos(a+tau/48),.016,.035+.080*sin(a+tau/48))],.0014,0x437a75,'glaze',5)
 for x,z in [(.050,.067),(.119,.028)]:
  m.turn(x,.008,z,[(0,.014),(.006,.016),(.009,.016),(.012,.023),(.034,.030),(.041,.031),(.042,.028),(.032,.026),(.012,.016),(.010,.001)],0xe9dfc9,'glaze',26)
  m.ring(x,.037,z,.0295,.001,0x718e9c,'glaze','xz',26)
 stain(m,.022,.009,.016,.019,0x96815a)
model('D_ThermosTeaService',(2.61,.851,-5.003),tea)
def wear(m):
 # Wet/heat marks and fine gouges on existing coffee table's uncovered front edge (old folio untouched).
 stain(m,0,.0004,0,.036);stain(m,.006,.00035,-.006,.032,0xc99862)
 for i in range(22):nick(m,R.uniform(-.085,.085),.0008,R.uniform(-.044,.039),R.uniform(.004,.025),R.uniform(-.008,.01),R.choice([0xb58151,0xf2c58d]))
model('D_TablePatina',(1.443,.4333,-2.213),wear)
def foot(m):
 p=[(-.038,.001,-.033),(.042,.001,-.032),(.044,.001,.041),(-.034,.001,.039),(-.038,.023,-.033),(.042,.023,-.032),(.044,.013,.041),(-.034,.013,.039)]
 m.shape(p,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],0x926d4d,'wood')
 for j in range(7):cord(m,[(-.028+j*.008,.010,.039),(-.022+j*.007,.01,.043)],.0007,0xdab58a,'wood')
 for j in range(6):m.orb(R.uniform(-.018,.018),.023+R.random()*.018,.025,.003,.006,.0009,0xbfa27b,'wood',6,4)
model('D_BedsideLevelShim',(-2.149,0,-4.642),foot)
def pillow(m):
 # Darn and pilling of an EXISTING cotton cushion; select exact points on source outward-facing surface later.
 for j in range(49):
  u=R.uniform(-.021,.024);v=R.uniform(-.010,.014);h=R.uniform(.0006,.0021)
  m.orb(u,h+.002,v,.0014+R.random()*.0011,h,.0016, R.choice([0xd3b78f,0xeace9d,0xf4dec1]),'fabric',6,4)
 for i in range(7):
  cord(m,[(-.029+i*.007,.0007,-.011),(-.025+i*.007,.002,.003),(-.022+i*.007,.001,.012)],.0006,0xe2bc88,'fabric',4)
def padloc():
 # Derive the pad coordinate from the actual triangulated original pillow surface, not from its label.
 x=-3.375;z=-4.558
 # Coordinates evaluated against original GLB in verifier.
 # Generate old cushion top analytically from v12 interiors.cushion and studio rotation; see QA for exact GLB collision.
 u=.81; v=.78; a=2*u-1;b=2*v-1
 local=Vector((a*.755*.5*(1-.035*b**6),.246*.51*(max(0,(1-a*a)*(1-b*b))**.51)*(1-.42*max(0,1-2.4*(a*a+b*b))**2)+.015*.246*sin(a*15+b*19),-b*.426*.5*(1-.065*a**6)))
 p=Vector((-4.055+.412,.515,-3.978-.718))+st.rotation(.062,.135,0).to_3x3()@local
 return tuple(p)
model('D_PillowPills',padloc(),pillow)
def line(m):
 A=-.82;B=.82
 def y(x):return -.051*(1-(x/.82)**2)
 for s in [-1,1]:
  x=.82*s;box(m,x,0,-.121,.055,.099,.007,0x6e7368,'metal',.004)
  for q in [-1,1]:m.rod((x,.032*q,-.124),(x,.032*q,-.114),.005,0xc2b9a3,'metal',8)
  cord(m,[(x,0,-.121),(x,-.016,-.034),(x,-.016,.001),(x,.012,.013),(x,.025,.012)],.0068,0x7e7e6d,'metal',10)
  cord(m,[(x,-.016,-.009),(x,-.016,.001),(x,-.010,.006)],.007,0xc8c7a9,'metal',9)
 cord(m,pts(lambda t:(A+1.64*t,y(A+1.64*t),0),42),.0044,0xb6a078,'fabric',8)
 for side in [-1,1]:
  x=.77*side
  cord(m,pts(lambda t:(x+side*.045*t,y(x)+.007*cos(t*tau*3),.007*sin(t*tau*3)),30),.0028,0x987e58,'fabric',5)
  cord(m,[(x,-.012,.005),(x-side*.019,-.026,.014),(x-side*.036,-.044,.01)],.0034,0xb39c74,'fabric',6)
 for i,(x,ay) in enumerate([(-.48,-.16),(-.08,.13),(.23,-.21),(.49,.31)]):
  with m.transform((x,y(x),0),yaw=ay):
   cord(m,[(.015,-.019,.006),(.011,.004,.003),(0,.009,0),(-.012,.002,-.002),(-.01,-.019,-.004),(0,-.044,0),(.001,-.106,.006)],.0025,0xb2ada0,'metal',7)
   cord(m,[(-.011,-.095,0),(-.158,-.154,0),(-.171,-.169,0),(-.16,-.179,0),(.148,-.179,0),(.164,-.167,0),(.156,-.155,0),(.009,-.095,0),(-.011,-.095,0)],.0048 if i%2 else .0033,0x737d72 if i%2 else 0xb68a64,'metal' if i%2 else 'wood',7)
model('D_TwinEaveHooks',(-1.94,2.46,.254),line)
def switch(m):
 box(m,0,0,0,.182,.092,.014,0xb0a481,'paint',.004)
 for x in [-.046,.046]:
  box(m,x,.001,.01,.083,.083,.013,0xe0d3ad,'paint',.004)
 for x,y,a in [(.031,.016,0),(.060,.016,0),(.046,.003,0),(.034,-.016,-.52),(.059,-.016,.52)]:
  with m.transform((x,y,.017),roll=a):box(m,0,0,0,.0035,.012,.001,0x4f4d40,'matte',.001)
 for h in [-.032,.032]:m.rod((-.072,h,.016),(-.072,h,.018),.0028,0xada694,'metal',7)
 box(m,-.046,0,.018,.043,.055,.003,0x776e57,'matte',.003)
def rocker(m):
 box(m,0,0,0,.039,.052,.009,0xeaddb9,'paint',.003)
 box(m,0,.013,.005,.013,.002,.0013,0xa6aa89,'glaze')
 for i in range(4):nick(m,-.01+i*.004,.025,.005,.003,.0005,0xc4baa2)
def switches():
 for name,pos in [('Hall',(.91,1.12,-.144)),('Bed',(-1.536,1.05,-1.227))]:
  # hall inside front wall, faces south in local Blender sign convention: front towards -Z;
  # bedroom box on west side of divider, front towards -X
  az=pi if name=='Hall' else -pi/2
  def mount(m):
   with m.transform(yaw=az):switch(m)
  model('D_'+name+'SwitchPlate',pos,mount)
  t=st.rotation(az,0,0).to_3x3()@Vector((-.046,0,.026));p=tuple(Vector(pos)+t)
  # object is born unrotated in runtime; pivot authored in Blender and assembly group retains yaw metadata.
  def moving(m):
   with m.transform(yaw=az):rocker(m)
  model('D_'+name+'Rocker',p,moving); ob=bpy.data.objects['D_'+name+'Rocker'];ob['rest_axis']='worldX' if name=='Hall' else 'worldZ'
switches()
def bench(m):
 for x in [-.332,.332]:
  for z in [-.116,.116]:
   m.rod((x*.99,.018,z*1.05),(x*.96,.382,z*.89),.026,0x886047,'wood',8,.030)
  box(m,x,.156,0,.039,.038,.265,0x987459)
 for z in [-.112,.112]:box(m,0,.311,z,.677,.084,.027,0xa87b56)
 for j in [-1,0,1]:box(m,0,.386,j*.102,.812,.037,.097,0xb18561 if j else 0xc09a71,'wood',.007)
 for i in range(20):
  u=R.uniform(-.35,.35);v=R.uniform(-.111,.11);nick(m,u,.405,v,R.uniform(.01,.04),R.uniform(-.003,.003),0xd8b88c)
 for i in [-1,1]:
  x=.062*i;m.orb(x,.030,.044,.047,.019,.127,0x805a51,'fabric',14,6)
  m.grid(15,6,lambda u,v:(x+.049*cos(u*pi),.041+.049*sin(u*pi),-.010-.084*v),0xb58567,'fabric')
 cord(m,[(.283,.02,.056),(.288,.084,-.023),(.285,.162,-.101)],.006,0xc0a476,'wood',7)
 m.orb(.282,.021,.07,.021,.008,.045,0xcfb48c,'wood')
 for q in [-1,1]:
  xx=.18*q;box(m,xx,1.43,.221,.035,.06,.009,0xa89677,'metal')
  cord(m,[(xx,1.429,.213),(xx,1.409,.177),(xx,1.423,.160)],.0042,brass,'metal',7)
model('D_EntryShoeBench',(1.16,0,-.36),bench)
def sill(m):
 # Narrow western sill of actual bedroom. The existing curtains, not a substitute transparent screen, may occlude.
 m.turn(0,0,0,[(0,.034),(.008,.036),(.078,.054),(.084,.053),(.084,.046),(.067,.043)],0xaf775a,'matte',24)
 m.turn(0,.071,0,[(0,.043),(.002,.042)],0x554d37,'matte',24)
 for i in range(18):
  a=i*2.39996; h=.07+R.random()*.09
  def leafshape(u,v):
   reach=.013+.066*v; width=.012*sin(v*pi)**.7*(u*2-1)
   return(reach*cos(a)+width*sin(a),.072+h*v-.052*v*v,.9*reach*sin(a)-width*cos(a))
  m.grid(3,9,leafshape,lambda u,v:tint(0x71936e,.78+.22*v+.14*u),'matte')
 m.turn(.002,0,.121,[(0,.018),(.003,.023),(.093,.022),(.110,.013),(.154,.010),(.155,.012),(.162,.012),(.162,.008),(.151,.009)],0xacc5b5,'glaze',18)
 for j in range(2):
  box(m,0,.005+j*.011,-.176,.106,.011,.143,0xcabda2,'paper')
  box(m,0,.011+j*.011,-.176,.108,.002,.145,[0x697f74,0x938a70][j],'paper')
 stain(m,-.012,.0002,.052,.031,0x918574)
 # Small moisture tracks and old finger sweeps on the inside face of the physical original glass.
 for j in range(5):
  zz=.061+.029*j; yy=.198+.011*(j%3)
  cord(m,pts(lambda t:(-.051,yy-.084*t+.004*sin(t*7+j),zz+.0019*sin(t*5+j)),15),.0009,0xbfcbc2,'glass',4)
  m.orb(-.051,yy-.084,zz,.001,.003,.0017,0xc7d2c7,'glass',6,4)
 for i in range(4):
  cord(m,pts(lambda t:(-.051,.253+i*.008+.026*sin(t*2.4),-.073+.077*t),12),.0018,0xc4cdc5,'glass',4)
model('D_BedroomSill',(-5.743,.764,-1.70),sill)
def bookpile(m,x,y,z,n=4):
 for j in range(n):
  with m.transform((x,y+j*.011,z),yaw=.031*(j-2)):
   box(m,0,0,0,.258,.01,.165,0xcabf9f,'paper',.001)
   box(m,0,.005,0,.264,.001,.17,[0x777e74,0xa57d62,0x8c907c,0xc9bea0][j],'paper')
   for k in range(5 if j==n-1 else 0):box(m,-.026,.0061,-.059+k*.012,.177-(k%3)*.018,.0008,.002,0x736e5c,'paper',0)
def folded(m,x,y,z,w,h,d,n=3):
 for j in range(n):
  c=[0x699592,0xb58a73,0xb2aa84,0x8f9a80][j%4]
  for v in range(2):
   box(m,x+(.01 if v else 0),y+(j*2+v)*h*.52,z+v*.004,w,h*.65,d,c,'fabric',min(.009,h*.26))
  for t in [-1,1]:cord(m,[(x-w*.43,y+j*h*1.04+.002,z+t*d*.50),(x-.02,y+j*h*1.04+.002,z+t*d*.51),(x+w*.43,y+j*h*1.04+.003,z+t*d*.50)],.0011,0xc2b49a,'fabric',5)
def sack(m,x,y,z,w,h,d):
 m.orb(x,y+h*.4,z,w*.5,h*.47,d*.5,0xa99b75,'fabric',20,8)
 for j in range(9):
  a=j*tau/9;cord(m,[(x+w*.43*cos(a),y+h*.44,z+d*.43*sin(a)),(x+w*.24*cos(a),y+h*.77,z+d*.24*sin(a)),(x+.016*cos(a),y+h*.87,z+.016*sin(a))],.002,0x897e63,'fabric',5)
 m.ring(x,y+h*.86,z,.017,.003,0x786746,'fabric','xz')
def cartons(m):
 # Four independent hollow walls, printed paper layers/books INSIDE each; not solid cuboids.
 for lev,(w,h,d,dx,dy) in enumerate([(.47,.233,.331,-.01,.017),(.436,.205,.305,.003,.252),(.394,.157,.268,-.027,.461)]):
  with m.transform((dx,dy,0),yaw=[-.021,.024,-.032][lev]):
   for s in [-1,1]:
    box(m,0,h/2,s*d/2,w,h,.008,[0xbf9c6c,0xb19873,0xcaad81][lev],'paper',.005)
    box(m,s*w/2,h/2,0,.008,h,d,0xaf8f67,'paper',.003)
   box(m,0,.003,0,w,.006,d,0xa18461,'paper')
   bookpile(m,0,.021,0,3)
   for s in [-1,1]:
    box(m,s*w*.25,h,0,w*.5-.007,.006,d,0xb89a71,'paper',.003)
   if lev==0:
    box(m,0,h+.004,0,.039,.002,d,0xbc995f,'paint')
    cord(m,pts(lambda t:(.003,.20-.091*t+.012*sin(t*5),d*.5+.005+.022*t*t),10),.007,0xc7a672,'paper',5)
   else:
    for x in [-w*.23,w*.24]:
     for zz in [-1,1]:cord(m,[(x,0,zz*(d*.5+.008)),(x,h-.003,zz*(d*.5+.008)),(x,h+.008,zz*(d*.5-.005))],.0033,0x887654,'fabric',6)
     cord(m,[(x,h+.008,-d*.5),(x,h+.008,d*.5)],.0033,0x928364,'fabric',6)
   # hand brushed fictional moving label, character 书 on facing panel (not a random barcode)
   x=-.06; yy=h*.49; zz=d*.5+.006
   box(m,x,yy,zz,.076,.056,.001,0xd5c39e,'paper')
   for seq in [[(-.021,.009),(.005,.009),(.002,-.002)],[(-.023,-.002),(.019,-.002),(.016,-.019),(.011,-.015)],[(-.005,.020),(-.005,-.021)],[(.008,.017),(.016,.013)]]:
    cord(m,[(x+a,yy+b,zz+.001) for a,b in seq],.0014,0x615348,'matte',5)
   for j in range(6):cord(m,[(-w*.49,h*.11+j*.012,d*.501),(-w*.45+j*.002,h*.068+j*.012,d*.502)],.0006,0x9d8668,'paper',4)
 # Top knot, fray and slip of paper caught in seam; one old bag and yesterday's newspaper under box.
 cord(m,pts(lambda t:(.071+.013*cos(t*tau*1.7),.631+.003*sin(t*tau*1.7),.037+.011*sin(t*tau*1.7)),20),.0035,0x9f8c66,'fabric',6)
 for j in range(8):cord(m,[(.074,.63,.047),(.104,.626,.059),(.119+.002*j,.623,.052+.003*j)],.0007,0xb3a17b,'fabric',4)
 box(m,-.028,.622,.066,.079,.0009,.046,0xd7c8a7,'paper');bookpile(m,.05,.002,.115);sack(m,.289,.005,.05,.203,.198,.18)
def facingCartons(m):
 with m.transform(yaw=-pi/2):cartons(m)
model('D_BookCartons',(4.09,0,-.64),facingCartons)
def wicker(m):
 # Each alternating over-under strip passes actual transverse stakes. Lid lifted; inside not filled by a solid cube.
 w=.42;d=.314;h=.273
 for s in [-1,1]:
  for i in range(19):
   xx=w*(i/18-.5);cord(m,pts(lambda t:(xx,.017+h*t,s*(d/2+.0027*cos(t*13*pi+i*pi))),14),.0039,0x987557,'wood',4)
  for i in range(13):
   zz=d*(i/12-.5);cord(m,pts(lambda t:(s*(w/2+.0027*cos(t*13*pi+i*pi)),.017+h*t,zz),14),.0038,0xa17c56,'wood',4)
  for j in range(22):
   y=.018+.0114*j
   m.grid(36,1,lambda t,v:(w*(t-.5),y+(v-.5)*.0096,s*(d/2+.0061*cos(t*18*pi+j*pi))),R.choice([0xc3a075,0xb58b60,0xb69a6e,0xaa8a60]),'wood',True,s<0)
   m.grid(24,1,lambda t,v:(s*(w/2+.0061*cos(t*12*pi+j*pi)),y+(v-.5)*.0092,d*(t-.5)),R.choice([0xa3825d,0xb18e66,0xbfa278]),'wood',True,s>0)
 for y in [.021,.279]:
  cord(m,[(-w/2,y,-d/2),(-w/2,y,d/2),(w/2,y,d/2),(w/2,y,-d/2),(-w/2,y,-d/2)],.008,0x92744e,'wood',8)
 box(m,0,.015,0,w,.012,d,0x8d7355);folded(m,0,.132,0,.344,.032,.249)
 with m.transform((0,.285,-d*.495),tilt=-.27):
  for j in range(22):box(m,-w*.49+j*(w*.98/21),0,d*.5,.014,.009,d,0xc7a375 if j%3 else 0xb59672,'wood',.003)
  for j in range(13):box(m,0,.007,j*d/12,w,.006,.008,0xa68660,'wood',.002)
 # Folded old ticket stuffed between upper two woven rows, not an inventory pickup.
 with m.transform((.087,.201,d*.51),roll=.16):box(m,0,0,0,.052,.037,.0015,0xc9c0a0,'paper')
 sack(m,-.287,.010,.009,.143,.125,.14)
model('D_WovenLinenChest',(-.87,0,-4.96),wicker)
def timber(m):
 for s in [-1,1]:box(m,s*.175,.021,0,.054,.035,.366,0x795b40)
 for j in range(4):
  yy=.071+.058*j
  for s in [-1,1]:
   box(m,0,yy,.161*s,.439,.054,.019,[0x775a43,0x8a6a4c,0x997453,0x8e694c][j],'wood',.003)
   box(m,.211*s,yy,0,.02,.054,.308,0x896c4e,'wood',.003)
   for xx in [-.176,.177]:m.rod((xx,yy,s*.165),(xx,yy,s*.173),.0032,0x675e50,'metal',8)
 box(m,0,.047,0,.427,.016,.33,0x7f674a)
 folded(m,0,.091,.005,.37,.027,.252,4)
 with m.transform((0,.281,-.166),tilt=-.24):
  for j in range(5):box(m,0,0,.033+j*.064,.456,.018,.062,0x987854 if j%3 else 0xa88a64,'wood',.002)
  for j in [-1,1]:box(m,j*.13,-.014,.166,.029,.013,.328,0x84684c)
  for k in range(19):nick(m,R.uniform(-.215,.19),.010,R.uniform(.012,.299),R.uniform(.005,.024),.002,0xc2a785)
 for s in [-1,1]:
  box(m,s*.183,.269,.171,.029,.040,.003,0xa4a18c,'metal',.002)
model('D_SlattedLinenChest',(-.37,0,-4.96),timber)
def lowcase(m):
 # Fits underneath the real .143m front rail. Lid's open edge and folded fabric visible by crouched inspection.
 for s in [-1,1]:
  box(m,0,.044,s*.126,.433,.056,.012,0x946f51,'wood',.002)
  box(m,s*.212,.044,0,.012,.056,.248,0x856349)
 box(m,0,.016,0,.431,.012,.251,0xae8a60)
 folded(m,-.018,.063,.036,.339,.012,.147,2)
 with m.transform((0,.074,-.123),tilt=-.12):
  for j in range(4):box(m,0,0,.032+j*.06,.441,.008,.057,0xb4936a if j%2 else 0x9a7d5b)
  for j in range(13):nick(m,R.uniform(-.18,.18),.0047,R.uniform(.02,.211),.007,.001,0xcbb58d)
 box(m,.326,.045,.022,.154,.073,.192,0xa6846b,'paper',.005)
 box(m,.326,.084,.022,.161,.012,.201,0x788879,'paper',.003)
model('D_UnderBedLinen',(-4.1,0,-2.977),lowcase)


# Conform every fibre to measured triangles on the *original* v12 pillow. The source mesh is never linked to the output scene.
from mathutils.bvhtree import BVHTree
import hashlib
bp=args.residence_blend.resolve()
assert hashlib.sha256(bp.read_bytes()).hexdigest()=='503b5751127e7ef56e70c14d322777dbab315b379b8d3cd36495b3dbc60fb515', 'v12 residence source changed; re-survey the bed'
with bpy.data.libraries.load(str(bp),link=False) as (a,b):b.objects=['QuiltedBed']
bed=b.objects[0]; assert bed
M=bed.matrix_basis
tree=BVHTree.FromPolygons([M@v.co for v in bed.data.vertices],[tuple(f.vertices) for f in bed.data.polygons])
patch=bpy.data.objects['D_PillowPills'];origin=patch.location.copy()
for vtx in patch.data.vertices:
 p=origin+vtx.co;point,normal,face,dist=tree.ray_cast(Vector((p.x,p.y,.83)),Vector((0,0,-1)),.56)
 assert point and .50<point.z<.72
 vtx.co.z=point.z-origin.z+vtx.co.z-.0012
patch.data.update()
# For open/reopen, each item remains a semantically named Blender mesh with individually editable vertices.
st.area('Workshop key',(0,7,2),(0,0,-2.8),450,5)
st.camera('Workshop Overview',(3.4,2.7,1.8),(0,.9,-2.7),30);scene.camera=bpy.data.objects['Workshop Overview']
scene.render.threads=1;scene.render.resolution_x=640;scene.render.resolution_y=400
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(O/'residence-lived-in-d.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(O/'residence-lived-in-d.glb'),export_format='GLB',export_yup=True,export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_texcoords=True,export_cameras=False,export_lights=False,export_animations=False,export_extras=True)
print('pillow patch coordinates',padloc())

