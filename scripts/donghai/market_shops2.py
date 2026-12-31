"""Editable authored metre-space streetscape. Build: python market_corner.py OUTPUT.glb [CJK_TTF].
Python 3, numpy, Pillow. No remote assets. X east, Y up, Z toward the crossing.
Names refer to precise physical anchors, not to sprites or invisible colliders.
"""
import sys,math,random,json,struct,io
from pathlib import Path
import numpy as np
from PIL import Image,ImageFont,ImageDraw
from collections import defaultdict
from math import sin,cos,pi
rng=random.Random(613)
font=sys.argv[2] if len(sys.argv)>2 else '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
G=defaultdict(lambda:defaultdict(lambda:[[],[],[],[],[]])); tex={}; node=None
iron=0x53615b; rust=0x91583e; stone=0xa49c89; milk=0xe4dcc6
def tri(ps,c,mat='paint',uv=None):
 ps=np.array(ps,float); normal=np.cross(ps[1]-ps[0],ps[2]-ps[0]); length=np.linalg.norm(normal)
 if length<1e-9:return
 p,n,k,t,e=G[node][mat]; i=len(p); p.extend(ps.tolist()); n.extend([list(normal/length)]*len(ps))
 col=[(c>>s&255)/255 for s in (16,8,0)]
 k.extend([[(q/12.92 if q<=.04045 else ((q+.055)/1.055)**2.4) for q in col]+[1.]]*len(ps))
 t.extend(uv if uv is not None else [[0,0]]*len(ps))
 for j in range(1,len(ps)-1):e.extend([i,i+j,i+j+1])
def box(x,y,z,w,h,d,c,mat='paint'):
 pts=[[x+sx*w/2,y+sy*h/2,z+sz*d/2] for sx,sy,sz in ((-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1))]
 for q in ((4,5,6,7),(1,0,3,2),(0,4,7,3),(5,1,2,6),(3,7,6,2),(0,1,5,4)):tri([pts[i] for i in q],c,mat)
def rod(a,b,r,c,sides=8,mat='paint'):
 a=np.array(a);b=np.array(b);u=(b-a)/np.linalg.norm(b-a);k=np.array([1.,0,0]) if abs(u[0])<.9 else np.array([0.,0,1]);v=np.cross(u,k);v/=np.linalg.norm(v);w=np.cross(u,v)
 ring=[r*(v*cos(i*2*pi/sides)+w*sin(i*2*pi/sides)) for i in range(sides)]
 for i,h in enumerate(ring):
  j=ring[(i+1)%sides];tri([a+h,a+j,b+j,b+h],c,mat)
 tri([a+h for h in reversed(ring)],c,mat);tri([b+h for h in ring],c,mat)
def bind(n):global node;node=n
# Each localized geometry group is authored in scene coordinates; its UV map shares
# a page only with opaque C2 surfaces. Texture tiles have padded white borders.
marks={};objects=[]
def start(name):
 global node;node=name
def plate2(name,x,y,z,w,h,caption,base=(88,62,43),ink=(234,222,195),normal='z',board=0x7c6650,frame=.018,weather=.8):
 # Builds a three-dimensional painted panel with separate metal/wood casing and pins.
 H=256;W=max(48,min(1100,round(H*w/h)));im=Image.new('RGB',(W,H),base);dr=ImageDraw.Draw(im)
 for i in range(230):
  a=rng.randrange(W);b=rng.randrange(H);d=rng.randrange(5,40);t=rng.randint(-14,16)
  dr.line((a,b,a+d,b+rng.randrange(-1,2)),fill=tuple(min(255,max(0,c+t)) for c in base),width=1)
 if '\n' not in caption and h>w*1.6:caption='\n'.join(caption)
 lines=caption.split('\n');space=.79 if name=='buns' else .95
 size=int(min(H*.89/len(lines),W*space/max(map(len,lines))))
 f=ImageFont.truetype(font,max(size,13),index=2)
 for j,line in enumerate(lines):
  dr.text((W*(.59 if name=='buns' else .50),(j+.5)*H/len(lines)),line,font=f,fill=ink,anchor='mm')
 if name=='buns':
  cx=int(W*.104);cy=int(H*.62);r=int(H*.27)
  dr.pieslice((cx-r,cy-r,cx+r,cy+r),180,360,fill=ink)
  dr.rounded_rectangle((cx-r,cy,cx+r,cy+int(r*.3)),radius=3,fill=ink)
  for j in [-1,0,1]:dr.arc((cx+j*r//2-r//4,cy-r*2,cx+j*r//2+r//4,cy-r),90,270,fill=ink,width=4)
 for i in range(int(280*weather)):
  a=rng.randrange(W);b=rng.randrange(H)
  if min(a,b,W-1-a,H-1-b)<8 or rng.random()<.06:
   dr.line((a,b,a+rng.randrange(1,9),b+rng.randrange(0,3)),fill=tuple((base[k]+ink[k])//2 for k in range(3)),width=1)
 marks[name]=im.resize((512,160),Image.Resampling.BICUBIC)
 def pt(u,v,shift):
  if normal=='z':return [x+(u-.5)*w,y+(.5-v)*h,z+shift]
  # All x walls face back into the street; viewed from center, horizontal u along ±Z.
  s=1 if normal=='x' else -1
  return [x+s*shift,y+(.5-v)*h,z-s*(u-.5)*w]
 verts=[pt(u,v,.024) for u,v in [(0,1),(1,1),(1,0),(0,0)]]
 if normal=='z':box(x,y,z,w+frame*2,h+frame*2,.047,board)
 else:box(x,y,z,.047,h+frame*2,w+frame*2,board)
 tri(verts,0xffffff,name,[(0,1),(1,1),(1,0),(0,0)])
 for u in [.04,.96]:
  p=pt(u,.08,.026);q=pt(u,.08,.031);rod(p,q,.008 if w>.4 else .004,0x8d8575,5)
 return pt(.5,.5,.024)
def line(a,b,width,color):
 d=np.array(b)-a;n=np.array([-d[1],d[0],0.]);n=n/np.linalg.norm(n)*width*.5 if np.linalg.norm(n)>0 else np.array([width*.5,0,0])
 tri([np.array(a)-n,np.array(a)+n,np.array(b)+n,np.array(b)-n],color)
def seam(a,b,c,w=.003):rod(a,b,w,c,5)
def cyl(x,y,z,r,h,c,s=10):rod((x,y,z),(x,y+h,z),r,c,s)
def benchplank(x,y,z,w,h,d,c):box(x,y,z,w,h,d,c)
def ringbody(x,y,z,r0,r1,h,c,n=12):
 for j in range(n):
  t=j*2*pi/n;u=(j+1)*2*pi/n
  def p(a,r,h):return (x+r*cos(a),y+h,z+r*sin(a))
  tri([p(t,r0,0),p(u,r0,0),p(u,r1,h),p(t,r1,h)],c)
  tri([p(t,r1,h),p(u,r1,h),p(u,r1-.009,h-.01),p(t,r1-.009,h-.01)],0xd0ae74 if c>0x8f0000 else c)
def bowl(x,y,z,r,c):ringbody(x,y,z,r*.66,r,.044,c,10);cyl(x,y+.002,z,r*.65,.008,c,10)
def gridbox(x,y,z,w,d,h,col,slats=5):
 box(x,y+.014,z,w,.028,d,col);p=col
 for s in [-1,1]:
  for t in [-1,1]:box(x+s*w*.45,y+h*.52,z+t*d*.44,.026,h,.028,p)
 for j in range(3):
  for s in [-1,1]:
   a=y+.057+j*(h-.073)/2
   box(x,a,z+s*d*.50,w,.023,.017,col);box(x+s*w*.5,a,z,.017,.023,d,col)
 for s in [-1,1]:
  for j in range(slats):box(x+(j/(slats-1)-.5)*w*.86,y+h*.45,z+s*d*.5,.018,h*.86,.018,p)
  for j in range(4):box(x+s*w*.5,y+h*.45,z+(j/3-.5)*d*.83,.018,h*.86,.018,p)
def bread(x,y,z,r):
 n=12
 for j in range(n):
  t=j*2*pi/n;u=(j+1)*2*pi/n
  def p(a,f,h):return (x+f*r*cos(a),y+h,z+f*r*sin(a))
  for (f,h),(g,k) in zip([(0.76,.009),(1.0,.028),(.86,.052),(.53,.075)],[(1.,.028),(.86,.052),(.53,.075),(.15,.091)]):
   tri([p(t,f,h),p(u,f,h),p(u,g,k),p(t,g,k)],0xf0e2be if j%3 else 0xe0d0a1)
  tri([p(t,.15,.091),p(u,.15,.091),(x,y+.094,z)],0xf4e8cc)
# ±outside flanking sidewall front (walkable on crossing side). Separate candidate
# bun breakfast kiosk, not relabeling a previously occupied shop.
start('C2_BunsFront')
x,z=-11.15,9.10
box(x,.50,z,2.10,.77,.49,0x8c6050);box(x,.90,z+.026,2.28,.085,.67,0xb19b7e);box(x,1.35,z-.265,2.10,.83,.078,0x517267)
for a in [-.98,.98]:box(x+a,1.56,z-.16,.072,1.35,.072,0x4d6865)
for j in range(7):
 box(x-.85+j*.283,.50,z+.258,.008,.66,.005,0x79584b)
for cx in [-11.74,-11.21,-10.68]:
 ringbody(cx,.941,z+.04,.228,.238,.117,0xa9804d,16);cyl(cx,.945,z+.04,.226,.014,0xc5aa6e,16)
 for u,v in [(-.08,-.066),(.08,-.066),(-.05,.078),(.10,.07)]:bread(cx+u,1.005,z+.04+v,.067)
 # bamboo lash and woven lid stacked upright behind
 for j in range(7):seam((cx-.21+j*.065,.973,z-.09),(cx-.21+j*.065,.973,z+.15),0xf0c499,.005)
start('C2_BunsSign')
plate2('buns',x,1.94,9.11,1.56,.48,'阿芳包子铺',(151,45,37),(255,229,174),board=0x89483a,frame=.04)
start('C2_BunsMenu')
plate2('menu',-10.17,1.122,9.428,.31,.23,'奶黄包 2\n豆沙包 2\n鲜肉包 3',(201,185,145),(51,47,38),board=0x956f45,frame=.006)
box(-10.17,1.038,9.344,.24,.05,.18,0xa99a78)
start('C2_BunsBoard')
for u in [-.335,.335]:
 rod((-12.44+u,.129,9.36),(-12.44+u,.99,9.47),.033,0x80664d,6);rod((-12.44+u,.129,9.79),(-12.44+u,.99,9.47),.033,0x80664d,6)
plate2('chalkmenu',-12.44,.62,9.566,.62,.76,'早点\n今日热卖\n现蒸包子',(47,59,53),(213,207,184),board=0x8b7356,frame=.045)
start('C2_BunsAwning')
for u in [-1.,1.]:
 rod((x+u,2.61,8.96),(x+u,2.25,10.04),.032,0x7d7668,8);rod((x+u,2.12,8.99),(x+u,2.25,10.00),.026,0x826c55,6)
for j in range(8):
 a=x-1.05+j*.2625;b=a+.263;h=.02*sin(j*1.8)
 tri([(a,2.64,8.96),(b,2.64,8.96),(b,2.26+h,10.06),(a,2.26+h,10.06)],0xa46c4d if j%2 else 0xc5b488)
 tri([(a,2.26+h,10.06),(b,2.26+h,10.06),(b,2.10+h,10.08),(a,2.10+h,10.08)],0x9f684d if j%2 else 0xbbac8b)
plate2('awningflag',-12.15,1.86,10.02,.161,.41,'早\n点',(140,64,48),(222,196,145),board=0x8d543d,frame=.003)
# Distinct dry-goods hanging wood board and the old barber sign: no covering original façade signs.
start('C2_DryWood')
plate2('drysign',4.032,2.53,-6.67,1.02,.35,'杂货·竹器',(104,77,48),(216,194,151),'-x',0x795b43,.025)
for zz in [-7.06,-6.28]:rod((4.22,2.96,zz),(4.01,2.72,zz),.013,0x61564a,7)
start('C2_BarberWood')
plate2('barbersign',-3.962,2.61,7.35,.89,.305,'老街理发',(99,73,47),(202,179,137),'x',0x916f4a,.025)
for zz in [7.02,7.68]:rod((-4.21,2.91,zz),(-3.963,2.78,zz),.014,0x796450,6)
# Address plaque at the back gate and a lit wall-mounted lamp with wire. Text remains candidate.
start('C2_Door')
box(3.845,1.20,-10.43,.16,2.18,1.06,0x6e6451)
for j in range(5):box(3.745,1.2,-10.85+j*.21,.035,2.07,.196,0x8f7959 if j%2 else 0x837052)
for y in [.36,1.88]:
 box(3.71,y,-10.43,.055,.087,1.03,0x5b6154)
for z in [-10.98,-9.88]:box(3.70,1.20,z,.135,2.24,.099,0x78654b)
box(3.76,2.34,-10.43,.17,.139,1.22,0x635f50)
rod((3.68,1.17,-10.31),(3.67,1.03,-10.31),.018,0x99886a,7)
start('C2_HouseNumber')
plate2('houseno',3.683,1.94,-10.38,.203,.102,'幸福巷 08',(49,81,107),(216,219,199),'-x',0xa29c85,.008)
start('C2_HouseLampCase')
box(3.74,2.457,-10.37,.228,.103,.177,0x65574a);box(3.653,2.554,-10.37,.204,.065,.256,0x594f46)
rod((3.82,2.575,-10.37),(4.10,2.985,-10.37),.009,0x5d574d,6)
start('C2_HouseLamp')
box(3.631,2.456,-10.37,.035,.082,.152,0xf2d9a7,'houseglow')
# Old electric meter cabinet with recessed black glazed apertures and individual dials.
start('C2_Meter')
box(-4.118,1.479,-8.804,.21,.58,.643,0x999b89);box(-3.998,1.479,-8.804,.035,.539,.601,0xc2bbaa)
for zc in [-9.01,-8.804,-8.60]:
 box(-3.975,1.55,zc,.018,.127,.149,0x535d57);box(-3.962,1.55,zc,.011,.106,.126,0xa7b0a4)
 for j in range(3):box(-3.954,1.54,zc+(j-1)*.028,.004,.009,.019,0x48544c)
 rod((-3.96,1.34,zc),(-3.94,1.34,zc),.014,0x89754c,6)
for zz in [-9.052,-8.55]:box(-3.972,1.30,zz,.018,.058,.028,0x655648)
rod((-4.08,1.781,-8.85),(-4.16,2.01,-8.85),.025,0x63695e,6)
# Rolled-up shop shutter in a vacant bay, channels at two jambs.
start('C2_Shutter')
box(4.225,2.23,-9.0,.175,.22,1.19,0x837f72);box(4.195,1.67,-9.0,.064,.92,1.11,0x746e63)
for i in range(14):
 y=1.23+i*.068
 box(4.15,y,-9.0,.029,.056,1.09,0x9b9b86 if i%4 else 0x7d8175)
 box(4.13,y+.024,-9.0,.018,.012,1.11,0x766e60)
for zc in [-9.58,-8.42]:
 box(4.13,1.26,zc,.18,1.99,.088,0x6c685a)
 for s in [-1,1]:box(4.035,1.26,zc+s*.036,.052,1.99,.018,0x817767)
 for i in range(4):rod((4.016,.48+.44*i,zc),(4.008,.48+.44*i,zc),.012,0x805c46,6)
# Weathered Spring couplet in front plane of another unoccupied jamb; gate plaque.
start('C2_Couplet')
for zc,text in [(-10.82,'岁岁平安'),(-9.97,'家家顺意')]:
 plate2('couplet'+text,3.627,1.66,zc,.103,.78,text,(158,84,75),(96,64,58),'-x',0xa36c60,.001)
start('C2_GatePlaque')
plate2('gate',3.68,2.80,-10.44,.66,.212,'平安巷院',(118,82,57),(191,170,126),'-x',0x896c4e,.023)
# White chalk doodles on wall at back, on actual raised wall paint. No invented canon information.
start('C2_Chalk')
for path in [[(-1.30,.84),(-1.16,1.02),(-.98,.91),(-.87,1.03),(-.73,.87),(-.80,.65),(-1.22,.61),(-1.30,.84)],[(-1.22,.75),(-1.14,.79)],[(-.96,.75),(-.88,.79)],[(-1.05,.69),(-.99,.68),(-.93,.71)],[(-.42,.98),(-.28,1.09),(-.14,.92),(-.28,.81),(-.42,.98)]]:
 for a,b in zip(path,path[1:]):line((a[0],a[1],-12.079),(b[0],b[1],-12.079),.012,0xc6c9b5)
rod((-1.21,.126,-11.67),(-1.163,.135,-11.63),.015,0xd6d8c6,6)
# Side canopy of woven canvas with threaded repairs (one particular small fixture).
start('C2_ClothAwning')
for z in [-3.95,-4.98]:
 rod((4.33,2.63,z),(3.31,2.22,z),.027,0x7e664c,7);rod((4.30,1.97,z),(3.31,2.22,z),.022,0x766249,6)
for j in range(7):
 z=-5.00+j*.153;b=z+.156;a=2.22-.024*cos(j)
 tri([(4.29,2.63,z),(4.29,2.63,b),(3.29,a,b),(3.29,a,z)],0xa5a397 if j!=3 else 0x8a9b92)
 tri([(3.29,a,z),(3.29,a,b),(3.28,a-.132,b),(3.28,a-.143,z)],0x9c9989)
for z in [-4.95,-4.05]:rod((3.32,2.21,z),(4.23,2.39,z),.009,0xbeac8a,5)
# Stack and filled crate are two independent physical features at actual vegetable stall.
start('C2_EmptyVegStack')
for i in range(5):
 gridbox(-2.82+.012*(i%2),.118+i*.094,-2.15,.45,.34,.153,0x698169 if i%2 else 0x8d8e68,4)
for x,z in [(-2.85,-2.13),(-2.99,-2.34),(-2.65,-2.22)]:
 tri([(x,.64,z),(x+.065,.645,z+.011),(x+.088,.644,z+.072),(x+.012,.642,z+.051)],0x9d984c)
start('C2_FullVegCrate')
gridbox(-3.60,.119,.54,.58,.36,.217,0x567c62,5)
for j in range(7):
 x=-3.80+j*.064;z=.56+rng.uniform(-.05,.05)
 cyl(x,.15,z,.018,.16,0xb3b66f,5)
 for dx in [-1,1]:
  a=(x,.226,z);b=(x+.049*dx,.306,z-.047);c=(x+.056*dx,.327,z+.078);m=(x+.035*dx,.344,z+.039);q=(x,.287,z+.067)
  tri([a,b,m,q],0x68955c if j%2 else 0x8caa67);tri([b,c,m],0x527d4c);tri([c,q,m],0x8ca562)
# A wall-side heap of boxes and tied waste paper, separate from C1 compressed cardboard.
start('C2_WoodBoxHeap')
gridbox(3.79,.12,-11.31,.61,.43,.30,0x937b55,4)
for y,z in [(.156,-10.91),(.202,-10.87),(.246,-10.95)]:box(3.72,y,z,.57,.04,.46,0xa88b5f)
for i in range(4):box(3.60+i*.085,.144,-10.53,.11,.056,.09,0x9d745d)
start('C2_CardboardBoxes')
for i,(x,z) in enumerate([(3.73,-11.80),(3.80,-11.32),(3.77,-11.73)]):
 y=.25+i*.14;w=.46-i*.065;d=.35;h=.26-i*.032
 box(x,y,z,w,h,d,0xb09a73);box(x,y+h*.5+.003,z,w*.94,.016,d*.94,0xbfa986)
 box(x,y+h*.5+.011,z,.064,.008,d+.012,0xd2c6a3)
 box(x-w*.5-.003,y,z,.008,.061,d*.86,0xa6916e)
start('C2_WastePaper')
for i in range(12):
 x=-3.97+rng.uniform(-.021,.021);y=.135+i*.014;z=-9.85+rng.uniform(-.038,.038)
 box(x,y,z,.32,.013,.27,0xc1bba7 if i%3 else 0xd4cab4)
for a in [-4.06,-3.88]:
 rod((a,.30,-9.99),(a,.30,-9.70),.006,0x826e53,5);rod((a,.30,-9.70),(a,.134,-9.70),.005,0x826d53,5)
# Standard 7.5 m east-side cast pole, warm lamp, grounded locked distribution cabinet.
start('C2_StreetPole')
x,z=11.35,9.50;box(x,.18,z,.39,.19,.38,0xa7a08c)
for a,b,r in [(.26,.52,.092),(.52,7.21,.062)]:rod((x,a,z),(x,b,z),r,0x515f57,10)
rod((x,7.20,z),(x-.36,7.62,z),.047,0x5a665d,8);rod((x-.36,7.62,z),(x-1.16,7.62,z+.13),.043,0x5a665e,8)
box(x-1.13,7.57,z+.12,.38,.103,.24,0x687267)
for i in range(2):box(x+.063,.85+i*.20,z+.006,.008,.068,.093,0x9e9a80)
start('C2_StreetLamp')
box(x-1.13,7.504,z+.12,.331,.041,.205,0xe3d6b5,'streetglow')
start('C2_Distribution')
box(11.89,.65,9.37,.60,1.04,.40,0x829287);box(11.89,.65,9.583,.553,.985,.046,0xa1a396)
for j in range(4):box(11.89,.91+j*.055,9.611,.254,.024,.018,0x556960)
rod((12.10,.76,9.61),(12.10,.70,9.67),.016,0x6e6651,6);box(12.10,.684,9.67,.045,.067,.035,0xb49a62)
for i in range(6):box(11.63+.09*i,.146+i*.005,9.594,.071,.023,.008,0x9d795b)
start('C2_PoleJunction')
box(11.35,.62,9.574,.142,.208,.083,0x886a54);box(11.35,.62,9.621,.122,.187,.031,0x7c766b)
rod((11.35,.683,9.640),(11.35,.683,9.646),.01,0xaf9670,6)
def surface_tiles():
 presets={'wood':('wood',17),'metal':('metal',24),'canvas':('canvas',13),'paper':('paper',19),'vegetable':('vegetable',14),'wicker':('wicker',19)}
 for name,(kind,strength) in presets.items():
  xx,yy=np.meshgrid(np.arange(512),np.arange(160));gen=np.random.default_rng(sum(name.encode()))
  field=np.full((160,512),239.,float)
  if kind=='wood':field+=14*np.sin(yy*.35+1.1*np.sin(xx*.011))+5*np.cos(yy*1.13+np.sin(xx*.019))
  if kind=='canvas':field+=5*np.cos(xx*2.32)+6*np.cos(yy*2.11)+5*np.sin(yy*.18+xx*.027)
  if kind=='metal':field+=8*np.sin(xx*.05+np.sin(yy*.14))*np.sin(yy*.083)+2*np.sin(xx*1.9)
  if kind=='paper':field+=7*np.cos(xx*.039)*np.sin(yy*.116)+5*np.cos(yy*.25)
  if kind=='vegetable':field+=4*np.sin(yy*.27)+6*np.sin(xx*.023+yy*.096)
  if kind=='wicker':field+=11*np.sin(xx*.57)*np.cos(yy*.59)+7*np.cos(yy*.7)
  field+=gen.normal(0,2.1,field.shape)
  im=Image.fromarray(np.repeat(np.clip(field[:,:,None],0,255).astype('uint8'),3,axis=2));dr=ImageDraw.Draw(im)
  for j in range(75):
   x,y=rng.randrange(512),rng.randrange(160);k=190 if kind=='paper' else 209
   dr.line((x,y,x+rng.randrange(4,36),y+rng.randint(-1,2)),fill=(k,k,k),width=1)
  marks['surf_'+name]=im
surface_tiles()
# Renderer building: single material atlas for opaque fixtures, two glow material instances.
def writeglb(path,editable=False):
 n=len(marks);cellw,cellh=516,164;cols=3;rows=math.ceil(n/cols);W,H=cols*cellw,rows*cellh+16
 sheet=Image.new('RGB',(W,H),'white');coords={}
 for j,(k,v) in enumerate(marks.items()):
  x=(j%cols)*cellw+2;y=(j//cols)*cellh+2;sheet.paste(v,(x,y));coords[k]=(x,y)
 f=io.BytesIO();sheet.save(f,format='JPEG',quality=92,subsampling=0);picture=f.getvalue()
 d={'asset':{'version':'2.0','generator':'C2 district fixtures / original procedural mesh'},'scene':0,'scenes':[{'nodes':[]}],'nodes':[],'meshes':[],'materials':[],'textures':[],'images':[],'accessors':[],'bufferViews':[],'buffers':[{'byteLength':0}]};blob=bytearray()
 def buf(b,target=None):
  while len(blob)%4:blob.append(0)
  o=len(blob);blob.extend(b);v=dict(buffer=0,byteOffset=o,byteLength=len(b))
  if target:v['target']=target
  d['bufferViews'].append(v);return len(d['bufferViews'])-1
 def acc(data,dtype,typ,target,comp,mm=False):
  a=np.array(data,dtype=dtype);v=dict(bufferView=buf(a.tobytes(),target),componentType=comp,count=len(a),type=typ)
  if mm:v.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
  d['accessors'].append(v);return len(d['accessors'])-1
 d['images'].append(dict(name='C2_shop_atlas',mimeType='image/jpeg',bufferView=buf(picture)));d['textures'].append(dict(source=0))
 for m in ['paint','houseglow','streetglow','bunsglow','woodwet']:
  p=dict(baseColorTexture=dict(index=0),roughnessFactor=.76 if m=='paint' else .44,metallicFactor=.03)
  v=dict(name='C2_'+m,pbrMetallicRoughness=p,doubleSided=True)
  if m.endswith('glow'):v.update(emissiveFactor=[0,0,0])
  d['materials'].append(v)
 # Combine only static objects in same local cluster, recording precise source faces.
 clusters={
  'Buns':['C2_BunsFront','C2_BunsMenu','C2_BunsBoard','C2_BunsAwning'],
  'WestWall':['C2_BarberWood','C2_Meter','C2_WastePaper','C2_EmptyVegStack','C2_FullVegCrate'],
  'EastWall':['C2_Door','C2_HouseNumber','C2_HouseLampCase','C2_Shutter','C2_Couplet','C2_GatePlaque','C2_ClothAwning','C2_Chalk','C2_WoodBoxHeap','C2_CardboardBoxes'],
  'Street':['C2_StreetPole','C2_Distribution','C2_PoleJunction'],
  'C2_DryWood':['C2_DryWood'],'C2_BunsSign':['C2_BunsSign'],'C2_HouseLamp':['C2_HouseLamp'],'C2_StreetLamp':['C2_StreetLamp']}
 if editable:clusters={n:[n] for n in G}
 for label,names in clusters.items():
  assert all(name in G for name in names)
  p,n,k,t,e=[],[],[],[],[];ranges=[];mat='houseglow' if label=='C2_HouseLamp' else 'streetglow' if label=='C2_StreetLamp' else 'bunsglow' if label=='C2_BunsSign' else 'woodwet' if label=='C2_DryWood' else 'paint'
  for name in names:
   st=len(e)//3
   for m,(P,N,K,T,E) in G[name].items():
    e.extend(len(p)+i for i in E);p.extend(P);n.extend(N);k.extend(K)
    if m in coords:
     a,b=coords[m];t.extend(((a+.5+u*511)/W,(b+.5+v*159)/H) for u,v in T)
    else:
     kind='paper' if name in ['C2_CardboardBoxes','C2_WastePaper','C2_Couplet'] else 'canvas' if name in ['C2_ClothAwning','C2_BunsAwning'] else 'vegetable' if name=='C2_FullVegCrate' else 'wood' if name in ['C2_Door','C2_WoodBoxHeap','C2_BunsFront','C2_BunsBoard','C2_BarberWood','C2_DryWood'] else 'metal'
     if name.endswith('Lamp') or name=='C2_Chalk':t.extend([[.5,(H-3)/H]]*len(T))
     else:
      a,b=coords['surf_'+kind];ps=np.array(P);norm=np.abs(np.array(N));mins=ps.min(0);span=np.maximum(ps.max(0)-mins,.15);uv=[]
      for pos,N0 in zip(ps,norm):
       ax=int(np.argmax(N0));u,v=([1,2] if ax==0 else [0,2] if ax==1 else [0,1]);U=(pos[u]-mins[u])/span[u];V=(pos[v]-mins[v])/span[v];uv.append(((a+.5+511*U)/W,(b+.5+159*V)/H))
      t.extend(uv)
   ranges.append(dict(source=name,start=st,end=len(e)//3))
  p0=dict(attributes=dict(POSITION=acc(p,'<f4','VEC3',34962,5126,True),NORMAL=acc(n,'<f4','VEC3',34962,5126),COLOR_0=acc(k,'<f4','VEC4',34962,5126),TEXCOORD_0=acc(t,'<f4','VEC2',34962,5126)),indices=acc(e,'<u2','SCALAR',34963,5123),material=['paint','houseglow','streetglow','bunsglow','woodwet'].index(mat))
  name=label if editable else 'C2Batch_'+label
  d['nodes'].append(dict(name=name,mesh=len(d['meshes']),extras={'sourceFaces':ranges}));d['scenes'][0]['nodes'].append(len(d['nodes'])-1);d['meshes'].append(dict(name=name,primitives=[p0]))
 while len(blob)%4:blob.append(0)
 d['buffers'][0]['byteLength']=len(blob);j=json.dumps(d,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
 Path(path).write_bytes(struct.pack('<4sIIII',b'glTF',2,28+len(j)+len(blob),len(j),0x4e4f534a)+j+struct.pack('<II',len(blob),0x004e4942)+blob)
if __name__=='__main__':writeglb(sys.argv[1],len(sys.argv)>3 and sys.argv[3]=='--editable')
