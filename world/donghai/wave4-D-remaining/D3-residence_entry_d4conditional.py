"""Conditional D4 entrance objects. Only integrate if the independently verified index-only saving is adopted.
W4D_E-prefixed actual editable geometry, no collector placeholders or personal labels.
"""
import bpy,sys,argparse
from pathlib import Path
from random import Random
p=argparse.ArgumentParser();p.add_argument('--out',required=True,type=Path);a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);O=a.out.resolve();O.mkdir(parents=True,exist_ok=True)
sys.path.insert(0,str(Path(__file__).resolve().parent));import studio as st
from studio import *
R=Random(83822)
for k,(tex,s,r,m,alpha) in list(st.PBR.items()):st.PBR[k]=(None,s,r,m,alpha)
st.PBR['mirror']=(None,1,.22,.91,1)
st.setup('东海市候选 · 门内雨天痕迹');sc=bpy.context.scene
def model(name,at,fn):
 m=Mesh('W4D_E_'+name,at)
 with m.transform(at):fn(m)
 m.finish()
def b(m,x,y,z,w,h,d,c,k='wood',bv=0):m.box(x,y,z,w,h,d,c,k,bv)
def rod(m,p,q,r,c,k='metal',n=5):m.rod(p,q,r,c,k,n)
def line(m,p,r,c,k='metal',n=4):m.sweep(p,r,c,k,n)
def poly(m,pts,c,k='matte'):m.shape(pts,[tuple(range(len(pts)))],c,k)
def quad(m,x,y,z,w,d,c,k='paper'):poly(m,[(x-w*.5,y,z-d*.5),(x-w*.5,y,z+d*.5),(x+w*.5,y,z+d*.5),(x+w*.5,y,z-d*.5)],c,k)
def paper(m,x,y,z,w,d,c=0xd8c7a9):
 quad(m,x,y,z,w,d,c,'paper')
 for j in range(3):quad(m,x-.006,y+.0005,z-d*.3+j*d*.16,w*.68-j*.01,.0018,0x8e826b,'matte')
def shoe(m,x,y,z,c,turn=0):
 # Manifold low-poly cloth shoe, foot-shaped toe/heel sections, not a cube.
 with m.transform((x,y,z),yaw=turn):
  pts=[];faces=[];sections=[(-.096,.025,.032),(-.051,.044,.047),(.032,.048,.037),(.086,.029,.023)]
  for zz,w,h in sections:
   pts.extend([(-w,.007,zz),(-w*.94,h*.64,zz),(-w*.48,h,zz),(w*.48,h,zz),(w*.94,h*.64,zz),(w,.007,zz)])
  for j in range(len(sections)-1):
   for k in range(5):faces.append((j*6+k,j*6+k+1,(j+1)*6+k+1,(j+1)*6+k))
   faces.append((j*6,(j+1)*6,(j+1)*6+5,j*6+5))
  faces.extend([(0,1,2,3,4,5),(18,23,22,21,20,19)])
  m.shape(pts,faces,[tint(c,.84+.12*(i%6 in [2,3])) for i in range(len(pts))],'fabric',True)
  poly(m,[(-.034,.029,-.008),(.034,.029,-.008),(.030,.030,.022),(-.030,.030,.022)],0x69665b,'fabric')
def cabinet(m):
 for x in [-.345,.345]:b(m,x,.447,0,.031,.874,.29,0xa58b66)
 b(m,0,.447,.141,.68,.874,.021,0x91795b)
 for yy in [.055,.287,.525,.875]:b(m,0,yy,0,.70,.031,.299,0xb49b73,'wood',0)
 # Half-open right hinged cabinet door, opposite open shelves with old footwear.
 with m.transform((.345,.439,-.150),yaw=-.32):
  b(m,-.166,0,0,.32,.77,.022,0xa4875f,'wood',0)
  b(m,-.166,0,-.014,.271,.669,.008,0x987b56,'wood')
  b(m,-.270,.065,-.021,.056,.016,.011,0x8f846c,'metal')
 for x,turn in [(-.23,.14),(-.117,-.06)]:shoe(m,x,.068,-.028,0x77786b,pi+turn)
 shoe(m,-.18,.294,-.008,0x9e8b71,pi-.30)
 # Low layer paper, shoe polish miniature tin, cloth and old worn newspaper.
 paper(m,-.025,.072,.035,.20,.158)
 m.turn(-.032,.072,-.085,[(0,.028),(.022,.031),(.022,.026),(.008,.025),(.008,.001)],0x6f715e,'paint',8)
 with m.transform((.021,.100,-.064),roll=.28):m.rod((0,0,0),(0,.004,0),.031,0x9b906a,'metal',8)
 m.grid(4,3,lambda u,v:(-.12+.115*u,.306+.0027*sin(u*11+v*7),-.123+.133*v),0xa69f88,'fabric')
 for j in range(9):quad(m,-.32+j*.073,.894,-.124,.012,.004,0xa99b80,'matte')
 for j in range(4):poly(m,[(-.358,.13+.15*j,-.137),(-.345,.155+.15*j,-.146),(-.358,.173+.15*j,-.146)],0xdfc394)
model('ShoeCabinet',(2.12,0,-.32),cabinet)
def keydish(m):
 # Woven shallow key bowl, two silhouette-correct metal keys in recess.
 m.turn(-.075,0,-.025,[(0,.038),(.028,.071),(.031,.064),(.008,.046),(.007,.001)],0xa58e69,'wood',10)
 for i in range(8):
  aa=tau*i/8
  poly(m,[(-.075+.065*cos(aa),.025,-.025+.065*sin(aa)),(-.075+.069*cos(aa+.11),.027,-.025+.069*sin(aa+.11)),(-.075+.069*cos(aa+.09),.031,-.025+.069*sin(aa+.09))],0xc2a985,'wood')
 def key(x,z,ang):
  with m.transform((x,.018,z),yaw=ang):
   pts=[]
   for rad in [.011,.006]:
    for j in range(9):
     aa=tau*j/9;pts.append((rad*cos(aa),0,rad*sin(aa)))
   m.shape(pts,[(j,(j+1)%9,(j+1)%9+9,j+9) for j in range(9)],0xc3bda2,'metal')
   poly(m,[(.010,0,-.004),(.046,0,-.004),(.046,0,.006),(.038,0,.006),(.038,0,.002),(.030,0,.002),(.030,0,.007),(.022,0,.003),(.010,0,.003)],0xada894,'metal')
 key(-.09,-.041,.62);key(-.063,-.007,-.95)
 paper(m,.092,.004,-.029,.16,.091)
model('KeyBasketSlip',(2.12,.899,-.32),keydish)
def hooks(m):
 b(m,0,0,0,.57,.066,.011,0x9e8763,'wood',0)
 for i in range(5):
  x=-.244+i*.122
  pp=[(x,.013,-.01),(x,-.035,-.019),(x,-.044,-.042),(x,-.021,-.047)]
  for j in range(3):
   a=pp[j];v=pp[j+1];poly(m,[(a[0]-.006,a[1],a[2]),(a[0]+.006,a[1],a[2]),(v[0]+.006,v[1],v[2]),(v[0]-.006,v[1],v[2])],0x9b957e,'metal')
 # Two aged cloth carry bags and a narrow apron, directly attached to separate true hooks.
 for x,w,h,c in [(-.209,.21,.263,0xb4a587),(.133,.142,.198,0x889486)]:
  for s in [-1,1]:
   m.grid(4,3,lambda u,v:(x+(u-.5)*w*(.87+.13*sin(pi*v)),-.073-h*v,-.032+s*.022*sin(pi*u)*sin(pi*v)),lambda u,v:tint(c,.90+.08*sin(pi*u)), 'fabric',True,s>0)
  for k in [-1,1]:
   p1=(x+k*w*.23,-.073,-.037);p2=(x+k*w*.18,-.036,-.044);p3=(x,-.020,-.044)
   for a,v in [(p1,p2),(p2,p3)]:poly(m,[(a[0]-.003,a[1],a[2]),(a[0]+.003,a[1],a[2]),(v[0]+.003,v[1],v[2]),(v[0]-.003,v[1],v[2])],c,'fabric')
 m.grid(6,6,lambda u,v:(-.036+(u-.5)*(.135+.07*min(v*3,1)),-.082-.336*v,-.027-.009*sin(u*16+v*7)),0x6d7d83,'fabric',True,True)
 poly(m,[(-.095,-.083,-.028),(-.078,-.031,-.041),(-.070,-.033,-.041),(-.087,-.083,-.028)],0x5e7279,'fabric');poly(m,[(-.030,-.023,-.044),(.023,-.083,-.028),(.015,-.083,-.028),(-.038,-.023,-.044)],0x5e7279,'fabric')
 for j in range(5):poly(m,[(-.27+j*.12,-.033,-.016),(-.253+j*.12,-.033,-.016),(-.25+j*.12,-.023,-.016)],0xc5b18a)
model('DoorHooksBagsApron',(2.02,1.54,-.142),hooks)
def mirror(m):
 # Real reflective metallic pane with physical frame and worn rubber edging; no claim of real render-to-texture mirror.
 b(m,0,1.16,0,.452,1.548,.021,0xa68d65,'wood',0)
 b(m,0,1.16,-.014,.398,1.492,.005,0xadb9b2,'mirror')
 for x in [-.208,.208]:b(m,x,1.16,-.018,.012,1.503,.002,0x756e5b,'paint')
 for i in range(5):
  x=R.uniform(-.18,.17);y=R.uniform(.47,1.78);poly(m,[(x,y,-.017),(x+.017,y+.006,-.017),(x+.014,y+.018,-.017)],0xa7b4aa,'mirror')
model('Mirror',(-1.03,0,-.143),mirror)
def stripRing(m,r,y,c,n=12):
 pts=[]
 for sy in [-1,1]:
  for j in range(n):a=tau*j/n;pts.append((r*cos(a),y+sy*.007,r*sin(a)))
 m.shape(pts,[(j,(j+1)%n,(j+1)%n+n,j+n) for j in range(n)],c,'metal')
def rack(m):
 # Rack and wet tray physical, independent of the original entry cabinet.
 for i in range(4):
  aa=tau*i/4;x=.108*cos(aa);z=.108*sin(aa)
  b(m,x,.225,z,.018,.432,.018,0x858a79,'metal')
  for j in range(2):poly(m,[(x-.009,.084+j*.19,z+.010),(x+.009,.09+j*.19,z+.010),(x+.008,.112+j*.19,z+.010)],0x987456)
 for y in [.095,.42]:stripRing(m,.112,y,0x8d937f,12)
 for x,z,h,c in [(-.042,-.022,.714,0x637581),(.052,.026,.613,0x887764)]:
  m.turn(x,.024,z,[(0,.005),(.11,.031),(.20,.032),(h*.70,.022),(h*.77,.006)],c,'fabric',7)
  rod(m,(x,.03,z),(x,h+.06,z),.0049,0x878e80)
  line(m,[(x,h,z),(x,h+.054,z),(x+.022,h+.070,z),(x+.045,h+.061,z),(x+.049,h+.037,z)],.009,0x937851,'wood',4)
model('IronUmbrellaRack',(-1.11,0,-.44),rack)
def drip(m):
 m.turn(0,0,0,[(0,.103),(.006,.140),(.018,.143),(.019,.133),(.010,.125),(.009,.001)],0xa6a18c,'metal',10)
 poly(m,[(-.074,.011,.029),(-.051,.011,-.061),(.054,.011,-.070),(.080,.011,.035),(.033,.011,.082)],0x8ba9a3,'glaze')
 for j in range(8):quad(m,R.uniform(-.061,.061),.013,R.uniform(-.060,.06),.012,.006,0x92876d,'matte')
 for j in range(4):poly(m,[(-.12+.06*j,.019,-.063),(-.104+.06*j,.019,-.071),(-.11+.06*j,.02,-.057)],0x997954)
model('WetUmbrellaTray',(-1.11,0,-.44),drip)
def shoebox(m):
 # Old wooden shoebox, visibly separate from cabinet; open lid and paper shoebox inside.
 for z in [-.112,.112]:b(m,0,.077,z,.26,.142,.015,0x9d815b)
 for x in [-.124,.124]:b(m,x,.077,0,.013,.145,.223,0xa1865f)
 b(m,0,.012,0,.26,.02,.225,0x94795a)
 b(m,0,.073,0,.205,.095,.171,0xb1a18b,'paper')
 b(m,0,.124,0,.215,.012,.181,0xa99d84,'paper')
 with m.transform((0,.151,.107),tilt=.27):
  b(m,0,0,-.108,.267,.018,.228,0xa38a63,'wood',0)
 for j in range(4):poly(m,[(-.115+.058*j,.122,-.120),(-.104+.058*j,.132,-.120),(-.093+.058*j,.128,-.120)],0xd1b99b)
model('WoodenShoeBox',(-.76,0,-.31),shoebox)
for mat in bpy.data.materials:
 if not mat.name.startswith('W4D_E_'):
  mat['baseMapMaterial']=mat.name
  mat.name='W4D_E_'+mat.name
st.area('review',(0,4,2),(1,.8,-.4),280,6);sc.camera=st.camera('Entrance',(.4,1.45,-1.62),(1.20,.85,-.20),36)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(O/'residence-entry-d4conditional.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(O/'residence-entry-d4conditional.glb'),export_format='GLB',export_yup=True,export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_texcoords=True,export_cameras=False,export_lights=False,export_animations=False,export_extras=True)

