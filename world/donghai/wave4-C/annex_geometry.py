"""Nyaumae market annex modeling primitives + fully local authored atlas (Python/Pillow/numpy).
Y up, meters; source nodes/pivots named before export. No borrowed external geometry or logos."""
from pathlib import Path
from contextlib import contextmanager
from collections import defaultdict
import math,struct,json,io,sys,random
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from math import sin,cos,pi
rng=random.Random(4928)
FONT='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
G=defaultdict(lambda:defaultdict(list));META={};TILES={};CURRENT='';M=np.eye(4)
MATS={
 'paint':(0.04,.76,1.,None), 'steel':(.66,.32,1.,None), 'glass':(.02,.11,.24,'BLEND'),
 'plastic':(.03,.49,1.,None),'wood':(.04,.78,1.,None),'glow':(.03,.47,1.,None),
 'vapor':(0.,.87,.7,'BLEND'),'liquid':(.05,.2,1.,None),'paper':(0.,.86,1.,None)
}
def color(c):
 if isinstance(c,int):v=[(c>>s&255)/255 for s in [16,8,0]]
 else:v=list(c)
 return tuple(round(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4,6) for x in v)+(1.,)
def tint(c,f):
 return sum(max(0,min(255,round(((c>>s)&255)*f)))<<s for s in [16,8,0])
def pos(p):return tuple((M@np.array([*p,1.]))[:3])
def norm(n):
 a=M[:3,:3]@np.array(n);return tuple(a/max(1e-10,np.linalg.norm(a)))
@contextmanager
def local(x=0,y=0,z=0,yaw=0):
 global M
 prev=M;T=np.array([[cos(yaw),0,sin(yaw),x],[0,1,0,y],[-sin(yaw),0,cos(yaw),z],[0,0,0,1.]])
 M=prev@T
 try:yield
 finally:M=prev
@contextmanager
def part(name,pivot=None,id=None,kind='static'):
 global CURRENT
 prev=CURRENT;CURRENT=name
 if name not in META:META[name]={'pivot':pos(pivot) if pivot is not None else (0.,0.,0.),'sourceId':id,'kind':kind}
 try:yield
 finally:CURRENT=prev
def face(ps,c,mat='paint',tile='plain',uv=None,normals=None,outward=None):
 if len(ps)<3:return
 ps=np.array(ps,float);nn=np.cross(ps[1]-ps[0],ps[2]-ps[0]);ll=np.linalg.norm(nn)
 if ll<1e-10:return
 if outward is not None and np.dot(nn,np.array(outward))<0:
  ps=ps[::-1]
  if uv is not None:uv=uv[::-1]
  if normals is not None:normals=normals[::-1]
  nn=-nn
 n=nn/ll
 if uv is None:
  axis=int(np.argmax(abs(n)));u,v=([2,1] if axis==0 else [0,2] if axis==1 else [0,1]);d=ps.max(0)-ps.min(0);mins=ps.min(0)
  uv=[((p[u]-mins[u])/max(d[u],1e-8),1-(p[v]-mins[v])/max(d[v],1e-8)) for p in ps]
 pv=[pos(p) for p in ps];ns=[norm(x) for x in normals] if normals is not None else [norm(n)]*len(ps);col=color(c)
 G[CURRENT][mat].append((pv,ns,col,tile,uv))
def box(x,y,z,w,h,d,c,mat='paint',tile='plain',bevel=0):
 if min(w,h,d)<=0:return
 r=min(bevel,w*.22,h*.22,d*.22)
 center=np.array([x,y,z]);e=np.array([w,h,d])/2
 def f(ps):face([center+np.array(v) for v in ps],c,mat,tile,outward=np.mean(ps,axis=0))
 for a in range(3):
  b,j=[i for i in range(3) if i!=a]
  for s in [-1,1]:
   q=[]
   for v,t in [(-1,-1),(1,-1),(1,1),(-1,1)]:
    P=[0.,0.,0.];P[a]=s*e[a];P[b]=v*(e[b]-r);P[j]=t*(e[j]-r);q.append(P)
   f(q)
 if not r:return
 for a,b in [(0,1),(0,2),(1,2)]:
  k=3-a-b
  for s in [-1,1]:
   for t in [-1,1]:
    q=[]
    for v,u in [(-1,0),(1,0),(1,1),(-1,1)]:
     p=[0.,0.,0.];p[k]=v*(e[k]-r);p[a]=s*(e[a]-(r if u else 0));p[b]=t*(e[b]-(0 if u else r));q.append(p)
    f(q)
 for s in [-1,1]:
  for t in [-1,1]:
   for u in [-1,1]:
    sign=np.array([s,t,u]);q=[]
    for a in range(3):
     p=e-r;p[a]=e[a];q.append(p*sign)
    f(q)
def lathe(x,y,z,profile,c,mat='paint',tile='plain',n=12):
 # profile=(height,radius), monotonic upward or hollow rim; preserve rounded normal.
 for j in range(len(profile)-1):
  a,r=profile[j];b,R=profile[j+1];dh=b-a;dr=R-r
  if abs(dh)+abs(dr)<1e-8:continue
  for k in range(n):
   t=tau*k/n;u=tau*(k+1)/n
   p=[(x+r*cos(t),y+a,z+r*sin(t)),(x+r*cos(u),y+a,z+r*sin(u)),(x+R*cos(u),y+b,z+R*sin(u)),(x+R*cos(t),y+b,z+R*sin(t))]
   ns=[np.array([dh*cos(q),-dr,dh*sin(q)]) for q in [t,u,u,t]]
   face(p,c,mat,tile,[(k/n,a),((k+1)/n,a),((k+1)/n,b),(k/n,b)],normals=ns,outward=(cos((t+u)/2)*dh,-dr,sin((t+u)/2)*dh))
tau=2*pi
def cyl(x,y,z,r,h,c,mat='paint',tile='plain',n=14):
 lathe(x,y,z,[(0,0),(0,r),(h,r),(h,0)],c,mat,tile,n)
def rod(a,b,r,c,mat='steel',tile='steel',n=8):
 a=np.array(a);b=np.array(b);d=b-a;L=np.linalg.norm(d)
 if L<1e-6:return
 w=d/L;t=np.array([1.,0.,0.]) if abs(w[0])<.95 else np.array([0.,0.,1.]);u=np.cross(w,t);u/=np.linalg.norm(u);v=np.cross(w,u)
 pts=[r*(u*cos(k*tau/n)+v*sin(k*tau/n)) for k in range(n)]
 for k,p in enumerate(pts):
  q=pts[(k+1)%n];face([a+p,a+q,b+q,b+p],c,mat,tile,outward=p+q);face([a,a+q,a+p],c,mat,tile,outward=-w);face([b,b+p,b+q],c,mat,tile,outward=w)
def sphere(x,y,z,rx,ry,rz,c,mat='paint',tile='plain',n=12,m=6):
 for j in range(m):
  a=-pi/2+pi*j/m;b=-pi/2+pi*(j+1)/m
  for k in range(n):
   t=tau*k/n;u=tau*(k+1)/n
   def p(h,s):return(x+rx*cos(h)*cos(s),y+ry*sin(h),z+rz*cos(h)*sin(s))
   ps=[p(a,t),p(a,u),p(b,u),p(b,t)];nn=[((p0-x)/rx**2,(p1-y)/ry**2,(p2-z)/rz**2) for p0,p1,p2 in ps]
   # Explicit cap triangles avoid a degenerate pole quad.
   if j==0:ps=ps[1:];nn=nn[1:]
   elif j==m-1:ps=ps[:3];nn=nn[:3]
   face(ps,c,mat,tile,normals=nn,outward=np.mean(nn,axis=0))
def line(a,b,width,c,mat='paint',tile='plain'):
 d=np.array(b)-a;t=np.array([-d[1],d[0],0.]);t=t/max(1e-9,np.linalg.norm(t))*width*.5
 face([np.array(a)-t,np.array(a)+t,np.array(b)+t,np.array(b)-t],c,mat,tile)
def panel(x,y,z,w,h,tile,c=0xffffff,mat='paint'):
 face([(x-w/2,y-h/2,z),(x+w/2,y-h/2,z),(x+w/2,y+h/2,z),(x-w/2,y+h/2,z)],c,mat,tile,[(0,1),(1,1),(1,0),(0,0)])
def label_tile(key,text,w=1.,h=1.,bg=0xf4e7c8,ink=0x314c48,sub=None):
 if key in TILES:return key
 ratio=w/h;W=max(96,min(2100,int(384*ratio)));H=max(64,min(1400,round(W/ratio)))
 def rgb(x):return ((x>>16)&255,(x>>8)&255,x&255)
 base=rgb(bg);im=Image.new('RGBA',(W,H),base+(255,));dr=ImageDraw.Draw(im)
 dr.rounded_rectangle((7,7,W-7,H-7),radius=9,outline=rgb(tint(bg,.83))+(255,),width=4)
 lines=text.split('\n');fs=min(int(H*.7/len(lines)),int(W*.91/max(len(s) for s in lines)));font=ImageFont.truetype(FONT,max(15,fs),index=2)
 for j,s in enumerate(lines):dr.text((W/2,(j+.5)*(H*.79 if sub else H)/len(lines)),s,font=font,fill=rgb(ink)+(255,),anchor='mm')
 if sub:
  fs=min(35,int(W*.88/len(sub)));dr.text((W/2,H*.877),sub,font=ImageFont.truetype(FONT,max(12,fs),index=2),fill=rgb(ink)+(255,),anchor='mm')
 for j in range(60):
  x=rng.randrange(W);y=rng.randrange(H)
  if y<10 or x<10 or rng.random()<.02:dr.line((x,y,x+rng.randrange(1,14),y+1),fill=rgb(tint(bg,.81))+(255,),width=1)
 tw=max(96,min(768,round(192*ratio)));th=max(46,min(640,round(tw/ratio)));TILES[key]=im.resize((tw,th),Image.Resampling.BICUBIC);return key
def surface(name,kind):
 S=192;yy,xx=np.mgrid[0:S,0:S];rr=np.random.default_rng(sum(name.encode()));v=np.full((S,S),244.,float)
 if kind=='steel':v+=10*np.sin(yy*.22)+6*np.sin(yy*2.7)+1.5*np.sin(xx*.16)
 elif kind=='wood':v+=17*np.sin(yy*.32+1.8*np.sin(xx*.036))+6*np.cos(yy*1.12+np.sin(xx*.017))
 elif kind=='tile':v+=5*np.sin(xx*.06+yy*.03)*np.cos(xx*.018-yy*.057)
 elif kind=='canvas':v+=8*np.sin(xx*2.4)*np.cos(yy*2.4)+3*np.sin(xx*.14)
 elif kind=='paper':v+=7*np.cos(xx*.08)*np.sin(yy*.13)+3*np.cos(yy*.29)
 elif kind=='rice':v=215+32*np.sin(xx*1.99+np.sin(yy*.58))*np.sin(yy*2.5+np.cos(xx*.7))
 v+=rr.normal(0,2.6,(S,S));x=np.clip(v,0,255).astype('uint8');a=np.dstack([x,x,x,np.full_like(x,255)]);im=Image.fromarray(a,'RGBA')
 if kind=='vapor':
  q=np.exp(-((xx-S*.5)**2/(S*.27)**2+(yy-S*.5)**2/(S*.36)**2)*2);a=np.dstack([np.full_like(x,255),np.full_like(x,255),np.full_like(x,253),(q*115).astype('uint8')]);im=Image.fromarray(a,'RGBA')
 TILES[name]=im
for n,k in [('plain','tile'),('steel','steel'),('wood','wood'),('tile','tile'),('cloth','canvas'),('paper','paper'),('rice','rice'),('vapor','vapor')]:surface(n,k)
def atlas_glb(path,light_extra=None):
 W=2048;x=2;y=2;rowh=0;coords={}
 for name,a in sorted(TILES.items(),key=lambda p:(-p[1].height,-p[1].width,p[0])):
  assert a.width<W-4
  if x+a.width+2>W:x=2;y+=rowh+4;rowh=0
  coords[name]=(x,y,a.width,a.height);x+=a.width+4;rowh=max(rowh,a.height)
 H=y+rowh+2;im=Image.new('RGBA',(W,H),(255,255,255,255))
 for name,a in TILES.items():
  x,y,w,h=coords[name];im.paste(a,(x,y))
  # Pad exact edge texels to prevent atlas bleed in mip filtering.
  im.paste(a.crop((0,0,1,h)).resize((2,h)),(x-2,y));im.paste(a.crop((w-1,0,w,h)).resize((2,h)),(x+w,y))
  im.paste(a.crop((0,0,w,1)).resize((w,2)),(x,y-2));im.paste(a.crop((0,h-1,w,h)).resize((w,2)),(x,y+h))
 bufio=io.BytesIO();im.save(bufio,format='PNG',optimize=True);picture=bufio.getvalue()
 d={'asset':{'version':'2.0','generator':'Nyaumae C4 local procedural authored annex'},'scene':0,'scenes':[{'nodes':[]}],'nodes':[],'meshes':[],'materials':[],'textures':[{'source':0,'sampler':0}],'images':[],'samplers':[{'wrapS':33071,'wrapT':33071,'magFilter':9729,'minFilter':9987}],'accessors':[],'bufferViews':[],'buffers':[{'byteLength':0}]};b=bytearray()
 def buff(data,target=None):
  while len(b)%4:b.append(0)
  off=len(b);b.extend(data);v={'buffer':0,'byteOffset':off,'byteLength':len(data)}
  if target:v['target']=target
  d['bufferViews'].append(v);return len(d['bufferViews'])-1
 def acc(ar,dt,ty,target,ctype,mm=False):
  a=np.array(ar,dtype=dt);v={'bufferView':buff(a.tobytes(),target),'componentType':ctype,'count':len(a),'type':ty}
  if mm:v.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
  d['accessors'].append(v);return len(d['accessors'])-1
 d['images']=[{'name':'W4C_A_annex_atlas','bufferView':buff(picture),'mimeType':'image/png'}]
 mats={}
 for name,(metal,rough,alpha,blend) in MATS.items():
  rec={'name':'W4C_A_'+name,'doubleSided':True,'pbrMetallicRoughness':{'metallicFactor':metal,'roughnessFactor':rough,'baseColorFactor':[1,1,1,alpha],'baseColorTexture':{'index':0}}}
  if blend:rec['alphaMode']=blend
  if name=='glow':rec['emissiveFactor']=[.46,.4,.31]
  if name=='vapor':rec['doubleSided']=True
  mats[name]=len(d['materials']);d['materials'].append(rec)
 for name,groups in G.items():
  m=META[name];pivot=m['pivot'];prims=[]
  for mat,faces in groups.items():
   P=[];N=[];C=[];U=[];I=[];lookup={}
   for ps,ns,c,tile,uv in faces:
    x,y,tw,th=coords[tile];ids=[]
    for p,normal,(u,v) in zip(ps,ns,uv):
     u=max(0,min(1,u));v=max(0,min(1,v));tex=((x+.5+u*(tw-1))/W,(y+.5+v*(th-1))/H)
     q=tuple(round(p[k]-pivot[k],6) for k in range(3));n=tuple(round(a,5) for a in normal);uv=tuple(round(a,7) for a in tex);k=(q,n,c,uv)
     if k not in lookup:lookup[k]=len(P);P.append(q);N.append(n);C.append(c);U.append(uv)
     ids.append(lookup[k])
    for j in range(1,len(ids)-1):
     if len({ids[0],ids[j],ids[j+1]})==3:I.extend([ids[0],ids[j],ids[j+1]])
   if not I:continue
   attr={'POSITION':acc(P,'<f4','VEC3',34962,5126,True),'NORMAL':acc(N,'<f4','VEC3',34962,5126),'COLOR_0':acc(C,'<f4','VEC4',34962,5126),'TEXCOORD_0':acc(U,'<f4','VEC2',34962,5126)}
   ix=acc(I,'<u2' if len(P)<65536 else '<u4','SCALAR',34963,5123 if len(P)<65536 else 5125)
   prims.append({'attributes':attr,'indices':ix,'material':mats[mat]})
  if not prims:continue
  node={'name':name,'mesh':len(d['meshes']),'extras':{'sourceId':m['sourceId'] or 'structural','kind':m['kind']}}
  if any(abs(p)>1e-8 for p in pivot):node['translation']=list(pivot)
  d['scenes'][0]['nodes'].append(len(d['nodes']));d['nodes'].append(node);d['meshes'].append({'name':name,'primitives':prims})
 while len(b)%4:b.append(0)
 d['buffers'][0]['byteLength']=len(b);j=json.dumps(d,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
 Path(path).write_bytes(struct.pack('<4sIIII',b'glTF',2,28+len(j)+len(b),len(j),0x4e4f534a)+j+struct.pack('<II',len(b),0x004e4942)+b)
 summary={'nodes':len(d['nodes']),'draws':sum(len(m['primitives']) for m in d['meshes']),'triangles':sum(d['accessors'][p['indices']]['count']//3 for m in d['meshes'] for p in m['primitives']),'bytes':Path(path).stat().st_size,'atlas':[W,H],'tileCount':len(TILES)}
 print(summary);return summary
