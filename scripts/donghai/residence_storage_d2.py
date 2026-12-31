"""D2 candidate utility storeroom and residential perimeter additions; metre Y-up.
Requires original v12 studio.py in same folder. Generates only D2 independent .blend/.glb."""
import bpy,sys,json,argparse
from pathlib import Path
from random import Random
p=argparse.ArgumentParser();p.add_argument('--out',required=True,type=Path);a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);out=a.out.resolve();out.mkdir(parents=True,exist_ok=True)
sys.path.insert(0,str(Path(__file__).resolve().parent))
import studio as st
from studio import *
R=Random(193542)
for k,(tex,s,r,m,alpha) in list(st.PBR.items()):st.PBR[k]=(None,s,r,m,alpha)
st.setup('东海候选 · 院落储物间 / D2');sc=bpy.context.scene
CENTER=(-8.43,0,-2.31)
def model(name,at,fn,yaw=0):
 m=Mesh("D2_"+name,at)
 with m.transform(at,yaw=yaw):fn(m)
 m.finish()
def annex(name,dx,dz,fn,y=0,yaw=0):model(name,(CENTER[0]+dx,y,CENTER[2]+dz),fn,yaw)
def b(m,x,y,z,w,h,d,c,k='wood',r=.004):m.box(x,y,z,w,h,d,c,k,0 if min(w,h,d)<.035 else r)
def stroke(m,p,r=.002,c=0x8a7254,k='fabric',n=4):m.sweep(p,r,c,k,n)
def curved(m,f,n=12,r=.002,c=0x957b5a,k='fabric'):stroke(m,[f(i/n) for i in range(n+1)],r,c,k,4)
def nick(m,x,y,z,dx,dy,dz,c=0xc6a47f):
 stroke(m,[(x,y,z),(x+dx*.45,y+dy*.38,z+dz*.49),(x+dx,y+dy,z+dz)],.0008,c,'matte')
def text(m,s,x,y,z,size=.032,c=0x6d5b49):
 # Deliberately legible label glyphs in geometry, not pseudo-Chinese texture.
 gly={
 '衣':[[(-.07,.5),(.02,.35)],[(-.45,.22),(.45,.22)],[(.04,.21),(-.44,-.08)], [(-.12,.02),(-.12,-.46),(.10,-.27)],[(.34,.09),(.04,-.10),(.44,-.43)]],
 '被':[[(-.34,.49),(-.27,.36)],[(-.48,.25),(-.18,.25),(-.43,-.03)],[(-.30,.09),(-.30,-.48)],[(-.18,.06),(-.08,-.08)],[(.14,.49),(.14,.00)],[(.12,.27),(.49,.27),(.40,.10)],[(.02,.02),(.39,.02),(.24,-.23),(.02,-.48)],[(.05,-.04),(.46,-.47)]],
 '旧':[[(-.34,.42),(-.34,-.37)],[(.0,.45),(.0,-.45),(.40,-.45),(.40,.45),(.0,.45)],[(.0,.0),(.40,.0)]],
 '物':[[(-.40,.43),(-.47,.05),(-.20,.20),(-.20,-.47)],[(-.47,-.10),(-.06,.05)],[(.07,.46),(-.08,.10)],[(.01,.24),(.46,.24),(.43,-.45),(.26,-.45)],[(.16,.18),(.08,-.19),(-.12,-.36)],[(.36,.18),(.25,-.21),(.05,-.45)]],
 '书':[[(-.31,.21),(.09,.21),(.06,.06)],[(-.41,-.02),(.36,-.02),(.33,-.37),(.19,-.24)],[(-.08,.49),(-.08,-.49)],[(.29,.38),(.40,.29)]],
 '盒':[[(-.41,.20),(0,.47),(.42,.20)],[(-.16,.18),(.16,.18)],[(-.28,.08),(.28,.08),(.28,-.14),(-.28,-.14),(-.28,.08)],[(-.37,-.25),(.37,-.25),(.36,-.44),(-.36,-.44),(-.37,-.25)],[(-.12,-.25),(-.12,-.44)],[(.13,-.25),(.13,-.44)]],
 '鞋':[[(-.44,.26),(-.03,.26)],[(-.36,.43),(-.36,.11),(-.13,.11),(-.13,.43)],[(-.40,.0),(-.08,.0),(-.08,-.16),(-.40,-.16),(-.40,.0)],[(-.24,.11),(-.24,-.48)],[(-.46,-.30),(-.02,-.30)],[(.08,.25),(.43,.25)],[(.24,.46),(.24,-.44)],[(.02,.07),(.46,.07)],[(.06,-.15),(.43,-.15)],[(.01,-.41),(.48,-.41)]],
 '充':[[(-.05,.46),(.04,.34)],[(-.44,.25),(.45,.25)],[(.03,.24),(-.21,.07),(.22,.07),(.13,.17)], [(-.15,.04),(-.18,-.18),(-.42,-.43)],[(.13,.04),(.13,-.33),(.22,-.42),(.43,-.41),(.46,-.24)]],'电':[[(-.28,.32),(.29,.32),(.29,-.13),(-.28,-.13),(-.28,.32)],[(-.27,.09),(.28,.09)],[(0,.46),(0,-.37),(.08,-.44),(.38,-.44),(.48,-.29)]], '1':[[(0,.43),(0,-.38)]],'2':[[(-.3,.29),(-.05,.44),(.28,.27),(.18,.02),(-.30,-.38),(.30,-.38)]],'3':[[(-.3,.43),(.28,.43),(.01,.08),(.26,.0),(.31,-.28),(.10,-.41),(-.26,-.36)]], '6':[[ (.25,.41),(-.07,.33),(-.29,.04),(-.25,-.30),(.05,-.42),(.28,-.26),(.23,.02),(-.20,.03)]],
 }
 for j,ch in enumerate(s):
  for seg in gly.get(ch,[]):
   stroke(m,[(x+(u+j*1.21-(len(s)-1)*.61)*size,y+v*size,z) for u,v in seg],size*.033,c,'matte',4)
def label(m,x,y,z,s,w=.097,h=.046,c=0xe2cfaa):
 b(m,x,y,z,w,h,.001,c,'paper',.001);text(m,s,x,y,z+.001,.028 if len(s)>1 else .030)
def cloth(m,x,y,z,w,h,d,n=3):
 for j in range(n):
  cc=R.choice([0x9a9c87,0x9f7e6c,0x72928b,0xb8ad90])
  for k in [0,1]:b(m,x+k*.005,y+(2*j+k)*h*.51,z+.004*k,w,h*.60,d,cc,'fabric',min(h*.24,.009))
  stroke(m,[(x-w*.46,y+j*h+.002,z+d*.50),(x+.012,y+j*h+.004,z+d*.503),(x+w*.46,y+j*h+.002,z+d*.50)],.0012,0xc4b89a)
def bag(m,x,y,z,w,h,d):
 m.orb(x,y+.36*h,z,.51*w,.38*h,.51*d,0xa39878,'fabric',16,6)
 for i in range(6):
  angle=i*tau/6;stroke(m,[(x+.45*w*cos(angle),y+h*.43,z+.41*d*sin(angle)),(x+.22*w*cos(angle),y+.67*h,z+.22*d*sin(angle)),(x+.014*cos(angle),y+.82*h,z+.013*sin(angle))],.0019,0x9a8568)
 m.ring(x,y+h*.81,z,.015,.003,0x827358,'fabric','xz',12,4)
def paper_stack(m,x,y,z):
 for j in range(3):
  with m.transform((x,y+.008*j,z),yaw=.086*(j-1)):
   b(m,0,0,0,.22,.007,.145,[0xc7bea2,0x879b95,0xa98a72][j],'paper',.001)
   if j==2:
    for k in range(5):b(m,-.027,.004,-.044+k*.013,.135-k*.004,.0006,.002,0x6f6e5e,'paper',0)
def cardboard(m,x,y,z,w,h,d,labelword='旧物',kind='rope',cc=0xb79a6e):
 with m.transform((x,y,z),yaw=0):
  for s in [-1,1]:
   b(m,0,h/2,.5*d*s,w,h,.009,cc,'paper',.005);b(m,s*.5*w,h/2,0,.009,h,d,tint(cc,.93),'paper',.004)
  b(m,0,.004,0,w,.008,d,cc,'paper')
  if kind=='open':
   cloth(m,0,.035,0,w*.81,h*.14,d*.77,3)
   for s in [-1,1]:
    with m.transform((s*w*.493,h,-.001),roll=s*.30):b(m,s*w*.225,0,0,w*.45,.007,d,cc,'paper')
  else:
   for s in [-1,1]:b(m,.25*s*w,h,0,.493*w,.008,d,cc,'paper')
  label(m,-w*.16,h*.53,d*.501+.003,labelword)
  for j in range(6):nick(m,-w*.492,h*(.10+j*.07),d*.501,w*.064,-h*.062,0,0xa68762)
  if kind in ('rope','wrap','strip'):
   for xx in [-w*.24,.25*w]:
    stroke(m,[(xx,.003,-d*.508),(xx,h+.004,-d*.508),(xx,h+.010,d*.508),(xx,.002,d*.508)],.0032,0x8c7a57)
   with m.transform((w*.24,h+.009,d*.47)):
    curved(m,lambda u:(.012*cos(u*3*pi),.009+.004*sin(u*5*pi),.013*sin(u*3*pi)),18,.0033,0x9b825e)
    for j in range(4):stroke(m,[(.008,.008,.016),(.027+j*.002,.006,.042+j*.003)],.0007,0xb19c73)
  if kind=='wrap':
   # A fabric sling runs beneath lower side and drapes across carton, with wrinkled flap.
   m.grid(8,10,lambda u,v:(w*(-.43+.86*u),h+.006-.15*max(0,(v-.55)/.45)+.003*sin(u*24+v*14),-d*.52+d*1.04*min(1,v/.55)+.005*sin(u*19)),lambda u,v:tint(0x94927e,.90+.09*cos(u*38)),'fabric',True)
  if kind=='strip':
   for zz in [-d*.3,d*.24]:
    m.grid(9,2,lambda u,v:(w*(-.48+.96*u),h+.017+.003*sin(15*u),zz+.037*(v-.5)),0xaa9d82,'fabric')
   m.grid(6,12,lambda u,v:(.019+.037*(u-.5),h*(1-v)+.013,d*.515+.003*sin(u*15+v*8)),0x9e937a,'fabric')
def room(m):
 # Narrow separate utility room, candidate only. Existing open access and visible old courtyard preserved.
 b(m,0,.002,0,4.3,.023,3.27,0xa9a08b,'stone',.005)
 for x,z,w,d in [(0,-1.66,4.43,.17),(-2.16,0,.165,3.47),(2.16,0,.165,3.47),(-1.51,1.66,1.30,.17),(1.51,1.66,1.30,.17)]:
  b(m,x,.978,z,w,1.953,d,0xcfc2a9,'wall',.012)
  b(m,x,.182,z,w+.009,.316,d+.009,0x87958a,'wall',.006)
  b(m,x,.047,z,w+.016,.078,d+.016,0x9f9b83,'stone',.005)
 b(m,0,2.19,-1.66,4.43,.48,.17,0xc7bea2,'wall')
 for ss in [-1,1]:m.grid(10,1,lambda u,v:(ss*2.16,1.95+v*(.52-.24*u),-1.66+3.32*u),0xc6bba2,'wall',False,ss<0)
 b(m,0,2.08,1.66,4.40,.27,.18,0xd3c6ad,'wall')
 b(m,-2.16,2.086,0,.167,.27,3.44,0xc0b398,'wall');b(m,2.16,2.086,0,.167,.27,3.44,0xc0b398,'wall')
 for x in [-.87,.87]:b(m,x,1.05,1.672,.084,2.10,.23,0x617e75,'paint',.009)
 for i in range(22):
  x= -2.23+i*.208
  m.grid(2,15,lambda u,v:(x+.21*u,2.475-.25*v+.028*sin(pi*u),-1.83+3.67*v),lambda u,v:tint(0x657a75,.87+.13*sin(pi*u)),'paint')
 for z in [-1.62,.2,1.53]:b(m,0,2.213+.065*(1.53-z),z,4.35,.11,.08,0x8d9781,'metal')
 # Door jamb, drainage gutter and rusty downpipe, background ventilation slats.
 for j in range(7):b(m,-1.53,1.78-j*.037,1.756,.48,.023,.038,0x6d796d,'metal')
 stroke(m,[(-2.17,2.223,1.85),(-2.24,2.223,1.85),(-2.24,.33,1.84),(-2.24,.12,1.92)],.039,0x939c8a,'metal',8)
 for j in range(16):
  x=R.uniform(-1.99,1.98);z=R.uniform(-1.51,1.5)
  m.orb(x,.015,z,R.uniform(.01,.05),.001,R.uniform(.01,.03),0x8f8c78,'matte',6,3)
annex('StorageRoom',0,0,room)
def autumn(m):
 # Three separately labelled clothes / quilt boxes, existing narrative shipping-box habit not a character-specific claim.
 for x,y,w,h,d,s,kind in [(-.12,0,.49,.33,.35,'被','rope'),(-.14,.34,.43,.24,.31,'衣','rope'),(-.12,.59,.36,.18,.28,'衣','strip')]:
  cardboard(m,x,y,0,w,h,d,s,kind)
 # Folded bag and rolled old cover visible beside box.
 with m.transform((.32,0,.03),tilt=0):
  m.rod((-.13,.115,0),(.13,.115,0),.112,0x8d9c91,'fabric',18)
  for x in [-.135,.135]: 
   for j in range(3):m.ring(x,.115,0,.033+j*.034,.003,0xc4baa0,'fabric','yz',16,4)
  for q in [-.077,.087]:m.ring(q,.115,0,.114,.005,0xa08c69,'fabric','yz',18,5)
 bag(m,.30,.012,.30,.21,.19,.17)
annex('SeasonalBoxes',-1.51,-.91,autumn, .017)
def storagepair(m):
 # Two parallel old wrapped bundles. Main A paper boxes with cloth parcel and magazines,
 # main B blanket wrapped in thick folded cloth, old bag near wall. Several historical variants share these physical objects.
 for x in [-.25,.27]:
  for j in range(2):
   kind='wrap' if x<0 and j else 'strip' if j else 'rope'
   cardboard(m,x,.25*j,-.018,.44-.035*j,.244,.315-.028*j,'旧物' if j else '衣',kind,0xad9570 if x<0 else 0xc1a47e)
  bag(m,x,.507,.003,.30,.14,.24)
 for x in [-.25,.27]:
  paper_stack(m,x,.018,.245)
 # Rope around a real wool parcel, with loose folded cloth edges and protruding old label.
 for x in [-.25,.27]:
  y=.59; z=.11
  stroke(m,[(x-.09,y-.045,z),(x-.10,y+.008,z),(x+.09,y+.024,z),(x+.10,y-.045,z)],.0034,0x908062)
  m.grid(7,3,lambda u,v:(x-.10+.20*u,y-.027-v*.051,z+.006+.023*v+.009*sin(u*14)),0x9a9580,'fabric')
 label(m,.264,.522,.145,'衣',.074,.038)
annex('WrappedPairs',-.55,-1.17,storagepair,.017)
def wetcrate(m):
 # Distinct water-softened box rests on a compressible sack; another crate rests on paper carton, not on the ground.
 bag(m,-.19,0,0,.41,.15,.34)
 cardboard(m,-.19,.117,0,.44,.25,.31,'物','rope',0xb19b77)
 cardboard(m,.29,0,0,.43,.22,.32,'旧物','rope',0xbfa67f)
 for i in range(4):
  with m.transform((.29,.235+.047*i,0)):
   for s in [-1,1]:
    b(m,0,0,s*.152,.42,.044,.016,0x866b4f,'wood',.002);b(m,s*.206,0,0,.016,.044,.29,0x8d7153,'wood',.002)
 cloth(m,.29,.21,0,.34,.037,.23,3)
 # Cracked slab and white edge; bag appears inside actual crate.
 nick(m,.175,.374,.161,.109,-.017,0,0x574a39);nick(m,.282,.357,.161,.027,-.018,0,0x574a39)
 bag(m,.31,.236,-.045,.18,.12,.17)
 for j in range(4):b(m,.084+.05*j,.393,.16,.024,.004,.002,0xc7a87b,'matte')
annex('DampCrateStack',.57,-1.14,wetcrate,.017)
def timber(m):
 # Locked chest and detached slatted lid beside it. Hinged hasp, eye, rust traces and contents modeled.
 for x in [-.25,.25]:
  for i in range(4):
   for s in [-1,1]:
    b(m,x,.040+i*.065,s*.168,.45,.061,.018,0x997854 if i%2 else 0x876d51,'wood')
    b(m,x+s*.216,.040+i*.065,0,.019,.061,.325,0x8a6e51,'wood')
    for j in [-1,1]:m.rod((x+j*.183,.040+i*.065,s*.170),(x+j*.183,.040+i*.065,s*.175),.0032,0x796b57,'metal',6)
  b(m,x,.010,0,.44,.02,.329,0x7e684d)
  cloth(m,x,.061,0,.39,.038,.27,4)
  if x<0:
   with m.transform((x,.275,-.165),tilt=-.25):
    for j in range(5):b(m,0,0,.033+j*.064,.45,.017,.060,0x967957,'wood')
  else:
   with m.transform((x,.304,-.104),yaw=.08,tilt=.06):
    for j in range(5):b(m,0,0,.033+j*.050,.45,.016,.043,0xa18360,'wood',.003)
    for s in [-1,1]:b(m,s*.155,-.012,.13,.031,.014,.257,0x8a7357)
    with m.transform((-.06,.007,.085),roll=-.05):b(m,0,0,0,.082,.001,.036,0xc9bd9f,'paper')
 # Actual old hasp hanging open, with fixed eye and pinned hinge plate.
 b(m,-.25,.243,.182,.059,.055,.007,0x8a7862,'metal',.003);m.ring(-.25,.218,.192,.013,.0034,0xb5ae8a,'metal','yz',12,5)
 with m.transform((-.25,.274,.183),tilt=.17):
  b(m,0,.031,.009,.028,.061,.005,0xa1886a,'metal',.002);b(m,0,.007,.012,.017,.021,.007,0x746957,'metal')
 for x in [-.272,-.229]:m.rod((x,.249,.187),(x,.249,.193),.003,0x625342,'metal',6)
 bag(m,.29,.012,.29,.25,.14,.16)
annex('WorkshopChests',-1.66,.06,timber,.017,yaw=pi/2)
def openbox(m):
 for q in [-1,1]:b(m,q*.15,.025,0,.07,.043,.43,0x876e50)
 cardboard(m,0,.052,0,.45,.29,.356,'旧物','open',0xb3916a)
 for j in range(3):b(m,-.07,.12+j*.032,.03,.118,.028,.102,[0x82918a,0x99806c,0xb7aa8d][j],'wood')
 # Two actual cloth-covered rigid boxes, with older cloth lid and paper jammed in seam.
 for j in range(2):
  y=.021+j*.21;x=.56
  for s in [-1,1]:
   b(m,x,.094+y,s*.15,.397,.184,.013,0x97978a,'fabric',.006);b(m,x+s*.196,.094+y,0,.014,.185,.3,0x8a8b7e,'fabric')
  b(m,x,.017+y,0,.39,.027,.302,0x8c8d80,'fabric')
  b(m,x,.19+y,0,.41,.028,.32,0xa0a294,'fabric',.008)
  for x1 in [-.17,.17]:b(m,x+x1,.094+y,.156,.019,.174,.005,0xbaae9a,'fabric')
  b(m,x,.156+y,.163,.076,.017,.006,0x7e8076,'fabric')
 m.grid(11,4,lambda u,v:(.37+.38*u,.447+.003*sin(30*u+v*5)-.092*v**3,-.128+.313*v),0xa69d89,'fabric')
 b(m,.59,.375,.164,.048,.031,.0017,0xd2c9ad,'paper')
annex('OpenAndClothBoxes',1.54,1.01,openbox,.017,yaw=pi)
def shelf(m):
 # Wardrobe top box, shoe-box stacks with size labels, toys in open crate. Separate actual shelves.
 for s in [-1,1]:b(m,.32*s,.76,0,.035,1.52,.51,0x9d805f)
 b(m,0,.76,-.245,.64,1.52,.024,0x947659);b(m,0,1.53,0,.70,.041,.55,0xb18f68)
 for y in [.055,.39,.73,1.08]:b(m,0,y,0,.65,.030,.516,0xab8b67)
 # Two real lower wardrobe doors, one slightly open; upper shoe shelves remain exposed.
 for x,angle in [(-.155,.03),(.155,-.21)]:
  with m.transform((x,.198,.266),yaw=angle):
   b(m,0,0,0,.302,.285,.028,0x987b5b,'wood');b(m,0,0,.016,.246,.23,.012,0xa68a69,'wood')
   m.orb(.098,0,.028,.015,.012,.007,0xb29d73,'metal',10,5)
 # Wardrobe structure below, doors on side with corroded hinge; top old cardboard box, fabric visible.
 cardboard(m,0,1.554,0,.47,.23,.41,'衣','open')
 stroke(m,[(-.31,1.545,-.19),(-.24,1.79,-.19),(.21,1.80,-.19),(.31,1.545,-.19)],.0036,0x877454)
 for i in range(4):
  h=.072;y=.75+i*.077;w=.33;d=.233
  b(m,-.096,y+h*.5,.04,w,h,d,[0xb3a392,0xa7957b,0x7f8a80,0x998b78][i],'paper')
  b(m,-.096,y+h,.04,w+.009,.014,d+.011,0xb1a48e,'paper')
  label(m,-.11,y+.039,.163,['36','36','32','32'][i],.067,.028)
 for x in [-.13,.013]:
  m.orb(x,1.12,.045,.065,.026,.117,0x81796e,'fabric',14,5);m.orb(x,1.146,.065,.057,.043,.072,0x858178,'fabric',12,6)
  m.rod((x,1.16,.077),(x,1.161,.098),.015,0x686e67,'fabric',6)
 # Open box: miniature wooden truck, painted blocks and cloth ball, fixed as background props.
 for s in [-1,1]:
  b(m,0,.473,s*.179,.43,.125,.017,0x866f52);b(m,s*.21,.473,0,.019,.125,.35,0x927658)
 b(m,0,.417,0,.43,.024,.35,0x927658)
 b(m,-.10,.49,.035,.16,.038,.087,0x708b7b,'wood');b(m,-.145,.526,.025,.07,.042,.075,0xc08e62,'wood')
 for x in [-.14,-.05]:
  for s in [-1,1]:m.rod((x,.471,.035+.043*s),(x,.471,.035+.055*s),.024,0x645e50,'wood',12)
 for i in range(4):
  with m.transform((.073+i*.023,.477,-.035+(i%2)*.035),yaw=.13*i):b(m,0,0,0,.035,.038,.031,0x9e8e6e if i%2 else 0x987561,'wood')
 m.orb(.12,.477,.10,.049,.054,.049,0xb48f87,'fabric',14,7)
annex('StorageWardrobe',1.77,-.38,shelf,.017,yaw=-pi/2)
# New cabinet and canopy in existing residence continuous courtyard. Rest of source placed below.

def signframe(m):
 # freestanding steel-and-glass board is placed within actual courtyard west wall; glass over real (not image-only) documents.
 for x in [-.69,.69]:
  b(m,x,.08,0,.24,.16,.30,0xa3a192,'stone',.011);b(m,x,.89,0,.072,1.68,.08,0x687b70,'metal')
 b(m,0,1.50,0,1.52,.93,.075,0x8e997e,'paint',.009)
 for x in [-.75,.75]:b(m,x,1.5,.061,.047,.96,.042,0x6d7d72,'metal')
 for y in [1.045,1.955]:b(m,0,y,.062,1.53,.044,.047,0x728377,'metal')
 for j in range(9):
  x=R.uniform(-.72,.71);y=R.choice([1.046,1.955])+R.uniform(-.016,.016)
  b(m,x,y,.087,.024,.004,.002,0xb18b62,'matte',0)
 for i in range(6):
  x=-.53+(i%3)*.49;y=1.69-(i//3)*.36
  with m.transform((x,y,.044),roll=.034*(i-2)):
   m.grid(5,3,lambda u,v:(.30*(u-.5),.268*(v-.5),.002+.014*(u*v)**5),0xd8cbaa if i%2 else 0xc1b99b,'paper')
   for j in range(5):b(m,0,.07-j*.029,.004,.20-j*.014,.004,.001,0x746f5e,'paper',0)
   m.rod((0,.126,.004),(0,.126,.010),.0033,0x77756b,'metal',6)
 b(m,0,1.5,.084,1.434,.865,.004,0xd6dfc5,'glass',0)
 # Slightly curled paper on OUTSIDE old glass, rust and dirty marks.
 for x,y in [(-.50,1.118),(.65,1.841)]:
  m.grid(5,3,lambda u,v:(x+.11*(u-.5),y+.063*(v-.5),.089+.016*u*v*v),0xcabb9d,'paper')
 for j in range(13):
  x=R.uniform(-.70,.69);z=.088;y=1.13+R.uniform(0,.085)
  nick(m,x,y,z,R.uniform(-.009,.019),R.uniform(.004,.036),0,0xb1b29a)
model('OuterNoticeGlass',(-10.99,0,3.28),signframe,pi/2)
def boardstrip(m):
 # Attached to existing Notice board edge and front (not a replacement board).
 for x in [-.32,.075,.285]:
  m.ring(x,0,0,.0033,.0009,0x5b5140,'matte','xy',8,3)
  m.rod((x,0,-.001),(x,0,.0012),.0019,0x594d3c,'matte',6)
 m.grid(6,3,lambda u,v:(-.37+.22*u,.014+.029*v,.003+.012*u*u*v),0xc9b9a0,'paper')
 for j in range(10):nick(m,-.31+j*.059,-.004,.001,.006,-.005,0,0xbf9b6e)
 # top corner lifted edge and small split
 stroke(m,[(.27,.014,.001),(.29,.008,.011),(.325,.013,.005),(.349,.019,.002)],.0024,0xd2ad7d,'wood')
model('OriginalNoticePinTraces',(-2.91,2.036,.264),boardstrip)
def parcel(m):
 # Roof over the candidate collection alcove; stand under rain cover.
 b(m,0,2.105,-.095,1.58,.08,1.10,0x839183,'paint',.005)
 for x in [-.72,.72]:
  b(m,x,1.029,-.39,.067,2.03,.068,0x798a78,'metal')
  b(m,x,1.10,-.04,.055,1.81,.71,0xbfc7ad,'glass',0)
 # Fixed older sheet metal parcel cupboard. No fictional access code works.
 b(m,0,.79,0,1.27,1.57,.36,0x858c81,'paint',.009)
 for k in range(4):
  for j in [-1,0,1]:
   x=.411*j;y=.24+.35*k
   b(m,x,y,.188,.395,.321,.021,0x9ea698 if (k+j)%3 else 0x8e998e,'paint',.004)
   b(m,x+.119,y,.206,.059,.126,.011,0x657369,'metal');m.rod((x+.119,y,.21),(x+.119,y,.217),.012,0x9da99d,'metal',8)
   label(m,x-.081,y+.102,.203,str(k+1)+str(j+2) if k<3 else '旧',.077,.027)
 for j in range(11):
  y=R.uniform(.18,1.52);x=R.choice([-.633,.633])+R.uniform(-.008,.005)
  nick(m,x,y,.198,.010,-.014,0,0xc2b39b)
 b(m,-.53,.12,.200,.047,.044,.002,0x9d9b88,'matte',.002)
 m.grid(5,3,lambda u,v:(.07+.14*u,.407+.087*v,.204+.012*u*v),0xc6c2a6,'paper')
 for j in range(3):
  for k in range(3):b(m,.095+.024*k,.422+.019*j,.218 if j==2 else .211,.014,.012,.001,0x758177,'matte',0)
model('ParcelCabinet',(6.38,0,-1.21),parcel,0)
def canopy(m):
 # Independent 1.5m corrugated weather hood over existing entry door, true wall bracket and drainage.
 for j in range(15):
  x=-1.20+j*.16
  m.grid(4,8,lambda u,v:(x+.160*u,.103-.18*v+.022*sin(2*pi*u),.03+(1.41 if j==14 else 1.50)*v),lambda u,v:tint(0x7d9084,.86+.14*sin(2*pi*u)),'paint')
 for x in [-1.02,1.02]:
  stroke(m,[(x,-.36,.024),(x,-.020,1.35),(x,-.026,.10),(x,-.36,.024)],.023,0x7c7664,'metal',6)
  for j in range(2):b(m,x,-.32+.23*j,.007,.083,.085,.016,0x8e8d72,'metal')
 for i in range(3):b(m,0,-.012-i*.001,.34+.49*i,2.40,.040,.043,0x758b7b,'metal')
 # Gutter, fitting and vertical downpipe, rust streak at front edge.
 stroke(m,[(-1.23,-.084,1.53),(1.23,-.084,1.53),(1.27,-.10,1.48),(1.27,-.10,.10),(1.27,-2.15,.097)],.030,0x9d9a82,'metal',8)
 for j in range(10):
  x=R.uniform(-1.16,1.14);z=R.uniform(1.42,1.53)
  m.grid(1,1,lambda u,v:(x+u*.031,-.074+.006*sin(u*5),z+v*.028),0xa18463,'matte')
model('EntryRainhood',(-.06,2.47,.136),canopy)
def bicycle(m,x,z,c):
 # Real circular framed wheels, paired rims/rubber, thin spokes, bike seat and chainring.
 for zz in [-.55,.55]:
  m.ring(x,.333,z+zz,.302,.021,0x64665c,'matte','yz',24,4)
  m.ring(x,.333,z+zz,.273,.010,0xa7ada0,'metal','yz',24,4)
  for j in range(10):
   angle=j*tau/10
   m.rod((x,.333,z+zz),(x,.333+.267*cos(angle),z+zz+.267*sin(angle)),.0019,0xa2aa9e,'metal',4)
 A=(x,.34,z-.55);B=(x,.68,z-.20);C=(x,.34,z+.03);D=(x,.72,z+.38);E=(x,.34,z+.55)
 for p,q in [(A,B),(A,C),(B,C),(B,D),(C,D),(D,E)]:
  m.rod(p,q,.019,c,'paint',8)
 m.rod(B,(x,.85,z-.24),.014,0xa5aa9a,'metal',8);b(m,x,.856,z-.25,.14,.037,.21,0x655c52,'fabric',.008)
 stroke(m,[(x,.72,z+.38),(x,.94,z+.41),(x-.11,.98,z+.42),(x-.23,.95,z+.42)],.012,0x959d8d,'metal',6)
 stroke(m,[(x,.94,z+.41),(x+.17,.98,z+.42),(x+.25,.95,z+.42)],.012,0x959d8d,'metal',6)
 m.ring(x+.026,.34,z+.03,.092,.012,0x888b79,'metal','yz',22,5)
def bikes(m):
 for x in [-1.45,1.45]:
  for z in [-.60,.60]:
   b(m,x,.065,z,.20,.13,.20,0x979b8a,'stone',.006)
   b(m,x,1.00,z,.076,1.93,.074,0x7a7e6b,'metal')
   for j in range(3):b(m,x,.18+.44*j,z+.040,.027,.056,.002,0x997858,'matte')
 for z in [-.6,.6]:b(m,0,1.956,z,3.12,.064,.065,0x7e8878,'metal')
 for i in range(16):
  if i==14:continue # real missing panel, not an image of a hole
  x=-1.56+i*.195;m.grid(4,6,lambda u,v:(x+.194*u,2.05-.14*v+.027*sin(tau*u),-.73+1.47*v),0x8b9990,'paint')
 for j in range(4):
  m.grid(7,7,lambda u,v:(1.16+.12*u,.044*sin(u*16+v*4)+1.94-.25*v,.71+.009*sin(u*25)),0x8c9583,'fabric')
 bicycle(m,-.70,-.02,0x728976);bicycle(m,.54,-.02,0x81735f)
model('BicycleShelter',(8.88,0,-1.38),bikes)
def charger(m):
 b(m,1.46,.70,.605,.245,1.40,.30,0xb8b19b,'stone',.009)
 with m.transform((0,0,.24)):
  # One visibly connected mains outlet on sheltered masonry pillar near bikes. Decoration only.
  b(m,1.46,.79,.48,.19,.22,.13,0xa4a897,'paint',.006);b(m,1.46,.795,.552,.14,.157,.012,0xd1c3a1,'paint',.004)
  b(m,1.46,.774,.565,.072,.068,.024,0x777f6c,'metal',.004)
  for i in [-1,1]:m.rod((1.46+i*.015,.775,.576),(1.46+i*.015,.775,.597),.004,0xb1ab93,'metal',6)
  m.rod((1.46,.774,.588),(1.46,.774,.608),.026,0x77786a,'paint',12)
  for j in range(3):
   curved(m,lambda t:(1.46+.10*cos(t*2*pi),.62+.052*sin(t*2*pi)-.043*t-.039*j,.604),20,.004,0x625e52,'paint')
  stroke(m,[(1.46,.774,.612),(1.51,.66,.614),(1.57,.40,.62),(1.49,.16,.60)],.004,0x68695c,'paint',6)
  b(m,1.46,1.17,.641,.115,.08,.006,0xceb997,'paper');text(m,'充电',1.46,1.17,.647,.026)
model('ChargingOutlet',(8.88,0,-1.38),charger)
# Warm stored-room light is part of the local controller in runtime; no geometry duplication.
st.area('cloud',(0,7,5),(CENTER[0],1,CENTER[2]),450,7)
cam=st.camera('Trace design',(-7.3,1.7,1.3),(CENTER[0],.9,-3.4),42);sc.camera=cam
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out/'residence-storage-d2.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(out/'residence-storage-d2.glb'),export_format='GLB',export_yup=True,export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_texcoords=True,export_cameras=False,export_lights=False,export_animations=False,export_extras=True)

