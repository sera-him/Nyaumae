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
def art(kind):
 base={'yield':(220,211,181),'nostop':(45,76,105),'street':(47,96,129),'parking':(51,83,88),'notice':(187,153,75),'works':(193,158,86)}[kind]
 w,h=(500,170) if kind=='street' else (400,280) if kind in ('parking','works','notice') else (280,280)
 im=Image.new('RGB',(w,h),base); dr=ImageDraw.Draw(im)
 def label(p,s,size,fill):dr.text(p,s,font=ImageFont.truetype(font,size,index=2),fill=fill,anchor='mm')
 if kind=='yield':
  dr.polygon([(4,4),(275,4),(140,270)],fill=(151,52,43));dr.polygon([(35,26),(244,26),(140,222)],fill=(229,219,188));label((140,93),'让',68,(81,71,61))
 elif kind=='nostop':
  dr.ellipse((4,4,275,275),fill=(157,58,48));dr.ellipse((25,25,254,254),fill=base)
  for d in [1,-1]:dr.line((58,140-82*d,222,140+82*d),width=17,fill=(169,64,49))
 elif kind=='street':
  dr.rounded_rectangle((5,5,w-5,h-5),radius=11,outline=(210,217,201),width=5);label((w//2,72),'滨 海 路',66,(221,226,205));label((w//2,137),'BINHAI LU',24,(226,219,189))
 elif kind=='parking':
  dr.rounded_rectangle((8,8,w-8,h-8),radius=10,outline=(210,213,183),width=5);label((115,106),'P',109,(224,221,193));label((220,219),'临时停车',46,(223,217,186));dr.polygon([(202,97),(290,97),(290,68),(345,110),(290,155),(290,125),(202,125)],fill=(222,216,186))
 else:
  dr.rectangle((6,6,w-6,h-6),outline=(69,66,54),width=6)
  for i in range(8):dr.polygon([(10+i*49,10),(35+i*49,10),(16+i*49,36),(-9+i*49,36)],fill=(54,57,50))
  label((w//2,118),'路面养护' if kind=='works' else '慢行绕行',62,(62,62,51));label((w//2,207),'行人请绕行' if kind=='works' else '临时通道',43,(77,68,55))
 # Wear at edges grows inward in irregular streaks; leave title legible.
 for i in range(450):
  x=rng.randrange(w); y=rng.randrange(h); edge=min(x,y,w-x,h-y); 
  if edge<14 or rng.random()<.08:dr.line((x,y,x+rng.randrange(1,12),y+rng.randrange(0,3)),fill=rng.choice([(151,139,111),(116,113,99),(172,156,127)]),width=rng.randrange(1,3))
 ar=np.array(im).astype(int);noise=np.random.default_rng(sum(kind.encode())).normal(0,4.,(h,w,1));im=Image.fromarray(np.clip(ar+noise,0,255).astype('uint8'));f=io.BytesIO();sheet=Image.new('RGB',(w,h+12),(255,255,255));sheet.paste(im,(0,0));sheet.save(f,format='PNG',optimize=True);tex[kind]=(f.getvalue(),h/(h+12))
def plate(x,y,z,w,h,kind,shape='rect'):
 # polygon has matching back skin, side rim and chunky fixing clamps, not a floating sticker.
 if shape=='yield':uv=[(.02,.02),(.98,.02),(.5,.97)]
 elif shape=='circle':uv=[(.5+.49*cos(t*pi/24),.5+.49*sin(t*pi/24)) for t in range(48)]
 else:uv=[(.018,0),(.982,0),(1,.03),(1,.97),(.982,1),(.018,1),(0,.97),(0,.03)]
 front=[[x+(u-.5)*w,y+(.5-v)*h,z+.017] for u,v in uv];back=[[a,b,z-.019] for a,b,_ in front]
 art(kind);tri(list(reversed(front)),0xffffff,kind,list(reversed(uv)));tri(back,0x858b80)
 for i,a in enumerate(front):
  j=(i+1)%len(front);tri([a,front[j],back[j],back[i]],0xa29c87)
 for dx in [-1,1]:rod((x+dx*w*.27,y,z+.018),(x+dx*w*.27,y,z+.024),.009,0x817968,6)
def pole(x,z,height):
 box(x,.185,z,.31,.14,.30,stone);rod((x,.24,z),(x,height,z),.045,iron,12,'metal')
 for dx in [-1,1]:
  for dz in [-1,1]:rod((x+dx*.104,.249,z+dz*.09),(x+dx*.104,.266,z+dz*.09),.016,rust,6)
 for y in [.32,.43,1.2,height-.25]:
  rod((x,y,z),(x,y+.018,z),.049,0x956b53,10)
def bind(n):global node;node=n
# Two poles frame the cross street, outside merchant and player spawns.
bind('C_YieldPost');pole(-7.16,9.49,2.73)
for y in [1.99,2.38]:box(-7.16,y,9.538,.29,.045,.055,0x7d7767)
bind('C_YieldFace');plate(-7.16,2.26,9.597,.80,.70,'yield','yield')
bind('C_NoPark');pole(7.62,9.45,2.69);plate(7.62,2.21,9.553,.69,.69,'nostop','circle')
bind('C_BlueSign');pole(-8.85,9.47,2.54);plate(-8.85,2.36,9.565,1.20,.368,'street')
bind('C_RetroTab')
# Two peeled foil corners exposing brown adhesive; raised flap catches raking light.
for x in [-9.40,-8.31]:
 tri([(x,2.252,9.584),(x+.048,2.252,9.584),(x+.043,2.285,9.584)],0x887653)
 tri([(x+.003,2.251,9.585),(x+.045,2.255,9.603),(x+.043,2.283,9.585)],0xe3d3a1,'foil')
bind('C_ParkingArrow');pole(9.70,9.52,2.23);plate(9.70,1.98,9.61,.59,.403,'parking')
# Staggered frames, separate feet, actual joints, reflectors and a battered notice.
bind('C_Barriers')
for cx,cz,tilt in [(5.22,11.48,.09),(6.77,11.63,-.08)]:
 for dx in [-.69,.69]:
  x=cx+dx;z=cz+dx*tilt;box(x,.046,z,.31,.09,.406,0x615c50);rod((x,.055,z),(x,.89,z),.029,rust,9)
 for y in [.24,.81,.881]:rod((cx-.69,y,cz-.69*tilt),(cx+.69,y,cz+.69*tilt),.024,0xb9ad86,8)
 for j in range(9):
  dx=-.57+j*.142;z=cz+dx*tilt
  rod((cx+dx,.252,z),(cx+dx,.804,z),.015,0x8d7960 if j%3==0 else 0xb8b0a0,7)
 for dx in [-.48,.43]:box(cx+dx,.839,cz+dx*tilt+.022,.114,.036,.025,0xd4a27d,'foil')
bind('C_WorksBoard');cx,cz=4.31,11.72
for dx in [-.31,.31]:
 rod((cx+dx,.04,cz+.21),(cx+dx,1.08,cz),.022,rust,8);rod((cx+dx,.04,cz-.34),(cx+dx,1.08,cz),.022,rust,8)
 box(cx+dx,.053,cz+.24,.27,.105,.131,0x8c6048)
plate(cx,.711,cz+.126,.82,.542,'works')
bind('C_WorkSpoil')
for j in range(31):
 a=rng.uniform(0,pi*2);d=rng.uniform(.03,.40);x=5.52+d*cos(a);z=11.08+.6*d*sin(a);h=.034+(.41-d)*.23
 rod((x,.001,z),(x,h,z+.014),rng.uniform(.021,.09),rng.choice([0x8a735c,0x827766,0xa2937b,0x77766c]),5)
bind('C_CatsEyes')
for i in range(7):
 x=2.68;z=10.39+i*.51
 # chamfered base, two inset reflector prisms, worn black rubber tire marks
 low=[(x+dx,.004,z+dz) for dx,dz in [(-.062,-.038),(.062,-.038),(.066,.032),(-.063,.033)]]
 high=[(x+(a-x)*.76,.024+(i==3)*.005,z+(c-z)*.66) for a,_,c in low];tri(high[::-1],0x8e8a78)
 for j in range(4):tri([low[j],low[(j+1)%4],high[(j+1)%4],high[j]],0x625f56)
 if i!=4:box(x,.02,z+.027,.066,.013,.007,0xddb077,'foil')
 for j in range(4):box(x+rng.uniform(-.06,.06),.003,z+rng.uniform(.045,.086),.014,.003,.018,0x514e4b)
bind('C_CycleLine')
for j in range(26):
 z=10.22+j*.126
 if j not in [6,7,17]:box(-4.08,.006,z,.084+rng.uniform(-.015,.009),.005,.123,0xbfbba8 if j%7 else 0xaca797)
 for k in range(2):box(-4.08+rng.uniform(-.045,.045),.010,z+rng.uniform(-.049,.049),rng.uniform(.004,.021),.002,rng.uniform(.006,.026),0x656564)
# Adjoining weathered sign, fence and return-route anchors are deliberately not added.
# Restore surroundings named by source; the original cardboard and crate geometry stays original.
bind('C_RecyclingReturns')
for i in range(3):
 x=-3.95+i*.103;z=-10.63+(i%2)*.038
 for h0,h1,r in [(.119,.128,.034),(.128,.259,.040),(.259,.283,.03),(.283,.315,.016)]:rod((x,h0,z),(x,h1,z),r,0x738b73 if i!=1 else 0x9a775b,10)
rod((-3.645,.127,-10.69),(-3.631,.324,-10.70),.092,0x957552,9)
rod((-3.631,.319,-10.70),(-3.636,.348,-10.70),.069,0xad916b,8)
rod((-3.636,.339,-10.70),(-3.66,.324,-10.67),.007,0xd3bd8a,6)
bind('C_FishIce')
# Existing crate is orange, x=-3.008 z=-5.087; place fragments between fish, not on a new crate.
for j in range(22):
 x=-3.006+rng.uniform(-.147,.139);z=-5.085+rng.uniform(-.194,.213)
 h=rng.uniform(.248,.309);r=rng.uniform(.014,.033);rod((x,h,z),(x+r*.29,h+r*.8,z),r,0xc3d7d2 if j%3 else 0xa6c5c4,5,'foil')
for j in range(12):
 y=.178+.041*(j%5);z=-5.08+rng.uniform(-.21,.21);tri([(-2.784,y,z),(-2.782,y+.008,z+.006),(-2.783,y+.002,z+.017)],0xcad1bc,'foil')
# The original green return crate is separate from the orange draining one.
bind('C_FishIce')
for j in range(26):
 x=-3.37+rng.uniform(-.139,.145);z=-7.269+rng.uniform(-.230,.208);y=rng.uniform(.244,.296);r=rng.uniform(.020,.036)
 rod((x,y,z),(x+.004,y+.6*r,z),r,0xc2d6d6 if j%2 else 0xa5c5c4,5)
for i in range(2):
 x=-3.376+i*.087;z=-7.30+i*.058;y=.303
 cross=[(x,y+.028,z-.104),(x+.027,y+.005,z),(x,y-.016,z+.099),(x-.027,y+.005,z)]
 for j in range(4):
  tri([cross[j],cross[(j+1)%4],(x,y+.04,z)],0x688e8e if j%2 else 0x859390)
 tri([(x,y+.013,z+.087),(x-.019,y+.043,z+.14),(x+.018,y+.041,z+.139)],0x648280)
# Hollow dipper hanging from the outward edge: rolled lip, bowl floor, hook and long handle.
x,z=-3.123,-7.32
for i in range(14):
 t=i*2*pi/14;u=(i+1)*2*pi/14
 a=(x+.062*cos(t),.371,z+.062*sin(t));b=(x+.062*cos(u),.371,z+.062*sin(u))
 c=(x+.034*cos(u),.317,z+.034*sin(u));d=(x+.034*cos(t),.317,z+.034*sin(t))
 tri([a,b,c,d],0x729c9b);tri([c,d,(x,.315,z)],0x608987);rod(a,b,.004,0x94ada3,5)
rod((x,.366,z-.052),(x+.013,.502,z-.15),.010,0x86aaa4,7);rod((x+.013,.502,z-.15),(x-.087,.498,z-.156),.006,0x6b8582,6)
bind('C_DrainBed')
# A chamfered skirt catches the edge of two continuation plates beside the native grate.
for z in [6.272,5.620]:
 x=3.05;box(x,.1175,z,.307,.006,.641,0x343f3c)
 for dz in [-.307,.307]:box(x,.126,z+dz,.314,.016,.022,0x786b58)
 for dx in [-.15,.15]:box(x+dx,.124,z,.021,.016,.631,0x696b54)
 for j in range(13):
  dz=-.281+j*.046;box(x,.125,z+dz,.281-(j==10)*.034,.017,.018,0x796e58 if j%4 else 0x646954)
 for j in range(12):
  dx=rng.uniform(-.12,.12);dz=rng.uniform(-.31,.31);tri([(x+dx,.136,z+dz),(x+dx+.022,.138,z+dz+.01),(x+dx+.008,.135,z+dz+.029)],rng.choice([0x918260,0x59683f,0x9d8152]))
# Moss, trapped leaves and sand sit around the original downpipe catchplate (0.355×0.31m).
for j in range(18):
 x=4.091+rng.uniform(-.12,.13);z=4.855+rng.uniform(-.12,.12)
 tri([(x,.138,z),(x+.01,.140,z+.004),(x+.009,.139,z+.023)],rng.choice([0x6b794d,0x927953,0x738157]))
bind('C_RainRills')
for x,z,lo in [(4.09,4.855,.139),(3.05,6.272,.133),(3.05,5.62,.133)]:
 for j in range(8):
  a=x+(j-3.5)*.026;b=z+.25;w=.0019
  p=(a,lo,b);q=(a+.009,lo+.0004,z+.13);e=(a-.006,lo+.0002,z+.055)
  tri([p,(p[0]+w,lo,b),q,(q[0]-w,lo,q[2])],0x92aeb1);tri([q,(q[0]+w,lo,q[2]),e],0x7b9b9c)

def finish():
 out={'asset':{'version':'2.0','generator':'Nyaumae C authored corner / market_corner.py'},'scene':0,'scenes':[{'nodes':[]}],'nodes':[],'meshes':[],'materials':[],'textures':[],'images':[],'accessors':[],'bufferViews':[],'buffers':[{'byteLength':0}]}; blob=bytearray();mats={}
 def buf(b,target=None):
  while len(blob)%4:blob.append(0)
  o=len(blob);blob.extend(b);v=dict(buffer=0,byteOffset=o,byteLength=len(b))
  if target:v['target']=target
  out['bufferViews'].append(v);return len(out['bufferViews'])-1
 def acc(items,dtype,typ,tar,comp,mm=False):
  ar=np.array(items,dtype=dtype); a=dict(bufferView=buf(ar.tobytes(),tar),componentType=comp,count=len(ar),type=typ)
  if mm:a.update(min=ar.min(axis=0).tolist(),max=ar.max(axis=0).tolist())
  out['accessors'].append(a);return len(out['accessors'])-1
 for m in ['paint','metal','foil',*tex]:
  p={'metallicFactor':.46 if m=='metal' else .23 if m=='foil' else .04,'roughnessFactor':.24 if m=='foil' else .78 if m=='paint' else .62};mats[m]=len(out['materials'])
  if m in tex:
   out['images'].append(dict(name='C_'+m,mimeType='image/png',bufferView=buf(tex[m][0])));out['textures'].append(dict(source=len(out['images'])-1));p['baseColorTexture']={'index':len(out['textures'])-1}
  out['materials'].append(dict(name='Corner_'+m,pbrMetallicRoughness=p,doubleSided=True))
 for name,groups in G.items():
  obj=dict(name=name,mesh=len(out['meshes']));out['scenes'][0]['nodes'].append(len(out['nodes']));out['nodes'].append(obj);prims=[]
  chosen=next((k for k in groups if k in tex),'foil' if name=='C_RetroTab' else 'metal' if name=='C_YieldPost' else 'paint')
  p,n,k,t,e=[],[],[],[],[]
  for m,(P,N,K,T,E) in groups.items():
   e.extend([len(p)+v for v in E]);p.extend(P);n.extend(N);k.extend(K)
   t.extend([(u,v*tex[m][1]) for u,v in T] if m in tex else [[.5,.995]]*len(T))
  attr=dict(POSITION=acc(p,'<f4','VEC3',34962,5126,True),NORMAL=acc(n,'<f4','VEC3',34962,5126),COLOR_0=acc(k,'<f4','VEC4',34962,5126),TEXCOORD_0=acc(t,'<f4','VEC2',34962,5126))
  prims.append(dict(attributes=attr,indices=acc(e,'<u2','SCALAR',34963,5123),material=mats[chosen]))
  out['meshes'].append(dict(name=name,primitives=prims))
 while len(blob)%4:blob.append(0)
 out['buffers'][0]['byteLength']=len(blob);j=json.dumps(out,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
 Path(sys.argv[1]).write_bytes(struct.pack('<4sIIII',b'glTF',2,28+len(j)+len(blob),len(j),0x4e4f534a)+j+struct.pack('<II',len(blob),0x004e4942)+blob)
if __name__=='__main__':finish()
