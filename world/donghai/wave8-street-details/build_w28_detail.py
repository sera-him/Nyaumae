"""W28S original detail-only append to immutable W26 street (no new area or old meshes); glTF metres."""
import os,sys,math
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from port_mesh import *
import port_mesh as pm
scene=init('幸福巷 | 原W28S独立增量')
oldtile=pm.tile;pm.tile=lambda k,n:oldtile(k,n,96)
materials()
for m in MATS:m.name='W28S_'+m.name.split(' • ')[-1].replace(' ','_')
rng.seed(282601)
def end(n):return finish('W28S_'+n)
def top(x,z,w,d,y,c,m=G):poly([(x-w/2,y,z-d/2),(x-w/2,y,z+d/2),(x+w/2,y,z+d/2),(x+w/2,y,z-d/2)],c,m)
def zface(x,y,z,w,h,c,m=G,side=1):
 p=[(x-w/2,y-h/2,z),(x+w/2,y-h/2,z),(x+w/2,y+h/2,z),(x-w/2,y+h/2,z)]
 poly(p if side>0 else p[::-1],c,m)
def xface(x,y,z,d,h,c,m=G,side=1):
 p=[(x,y-h/2,z-d/2),(x,y+h/2,z-d/2),(x,y+h/2,z+d/2),(x,y-h/2,z+d/2)]
 poly(p if side>0 else p[::-1],c,m)
def leaf(x,y,z,r,c,m=B,a=0):
 with at((x,y,z),yaw=a):poly([(0,.006,-r),(-r*.5,0,-.18*r),(-r*.39,.005,.61*r),(0,.012,r),(r*.43,.003,.55*r),(r*.48,.003,-.22*r)],c,m)
def leafwall(x,y,z,r,c):
 poly([(x,y+r,z),(x-r*.58,y+r*.15,z-.005),(x-r*.55,y-r*.54,z-.006),(x,y-r*.85,z-.003),(x+r*.5,y-r*.53,z-.008),(x+r*.58,y+r*.15,z-.006)],c,B)
def entrybox():
 # Existing north alley wall z=.885; physical partly open fixed box, observe only.
 x,z=-6.66,.94;y=1.62
 box(x,y,z,.31,.26,.11,0x717e71,P,.006);box(x,y,z+.059,.266,.211,.008,0x373e37,P)
 for dx in (-.145,.145):box(x+dx,y,z+.066,.03,.246,.04,0x61736b,S)
 for dy in (-.119,.119):box(x,y+dy,z+.066,.302,.025,.04,0x7c887d,S)
 for i,c in enumerate((0x887055,0x4e5b4f,0xa8946c)):
  xx=x-.069+i*.067;tube([(xx,y-.073,z+.075),(xx-.015,y+.024,z+.082),(xx+.013,y+.079,z+.078)],.011,c,5,B);box(xx,y-.016,z+.089,.028,.055,.025,0x434a41,B)
 with at((x-.156,y,z+.072),yaw=-.75):
  box(.141,0,.015,.289,.25,.025,0x8a9180,P,.006);box(.232,0,.034,.028,.055,.02,0x59645a,S)
 for dys in (-.085,.077):rod((x-.151,y+dys,z+.06),(x-.151,y+dys+.037,z+.06),.017,0x74604d,6,S)
 tube([(x-.10,y-.135,z+.014),(x-.10,1.27,z+.009),(x-.16,.70,z+.008),(x-.13,.20,z+.006)],.016,0x515d4f,5,B)
 for yy in (.52,1.08,1.40):box(x-.14,yy,z+.011,.055,.038,.038,0x788075,S)
 end('EntryLineBox_0109')
 x,z=-6.68,.94
 box(x,2.72,z,.47,.075,.08,0x695e4e,S,.004)
 for j in (-1,0,1):
  xx=x+j*.16
  lathe(xx,2.72,z+.080,[(0,.034),(.025,.049),(.047,.032),(.070,.052),(.089,.031),(.116,.045),(.149,.028)],0xc4bf9e,P,n=9)
  ring(xx,2.8,z+.080,.049,.008,0x635b4b,'y',10,3,S)
  tube([(xx,2.87,z+.087),(xx-.08,3.22,z+.20),(xx-.14,3.64,z+.42)],.014,0x48514a,5,S)
 tube([(x,2.75,z+.087),(x+.03,2.43,z+.05),(x+.02,1.77,z+.02)],.016,0x535c4d,5,S)
 end('WallPorcelain_0505')
def ac_additions():
 # New bead/outlet detail to existing AC, not a duplicate main array.
 x,z=5.71,7.64
 tube([(x,.334,z),(5.665,.309,z),(5.634,.273,z)],.017,0xa3a58d,7,P)
 orb(5.636,.240,z,.015,.027,.015,0xc0c8b7,8,5,H)
 spot(5.56,.125,z,.29,.22,0x687b70,H,n=10)
 for i in range(9):
  xx=5.48+u(-.105,.10);zz=z+u(-.09,.10);spot(xx,.126,zz,.022,.024,0x7e8d66,H,n=5)
 end('ACDripDetail_0154')
 # Upper AC protection only, center left physically open; old lower AC and upper alias remain visible.
 x,y,z=5.18,5.05,7.17
 for zz in (z-.466,z+.466):
  for yy in (y-.34,y+.34):rod((x,yy,zz),(5.65,yy,zz),.019,0x778073,5,S)
  rod((x,y-.34,zz),(x,y+.34,zz),.022,0x748073,5,S)
 for yy in (y-.34,y+.34):rod((x,yy,z-.466),(x,yy,z+.466),.019,0x727d71,5,S)
 for j in range(6):
  yy=y-.275+j*.11
  for side in (-1,1):
   z0=z+side*.20;z1=z+side*.44
   box(x-.004,yy,(z0+z1)/2,.055,.039,abs(z1-z0),fade(0x879085,.08),S)
 for zz in (z-.46,z+.46):rod((5.64,y-.34,zz),(5.64,y+.34,zz),.017,0x796f5d,5,S)
 end('ACProtection_0305')
def pavement():
 # Specific localized mortar repair, separate from W26 generic paving/old lifted tiles.
 x,z=-4.91,-9.48
 poly([(x-.42,.122,z-.33),(x-.39,.123,z+.29),(x+.42,.124,z+.30),(x+.41,.125,z-.34)],0x949990,G)
 for iz in (-.17,.12):
  for ix in (-.25,.05,.35):
   if iz==.12 and ix==-.25:continue
   top(x+ix,z+iz,.269,.267,.13,fade(0xbdbdb0,.055),G)
 xx=x-.25;zz=z+.12
 poly([(xx-.136,.130,zz-.135),(xx-.135,.132,zz+.133),(xx+.134,.142,zz+.131),(xx+.136,.136,zz-.134)],0xc5c3af,G)
 for a,b in [((x-.43,.124,z-.14),(x-.11,.131,z+.07)),((x-.13,.131,z+.07),(x+.13,.128,z+.28)),((x+.12,.128,z+.28),(x+.38,.126,z+.34))]:rod(a,b,.0038,0x766e58,3,G)
 for i in range(10):spot(x+u(-.40,.40),.131,z+u(-.29,.28),.016,.024,0x9a8e70,G,n=5)
 end('RepairSlab_0155')
 # Real individual perforated cover segments on existing alley gutter z=1.0.
 z=1.0
 for i in range(7):
  xx=-9.36+i*.46
  for dz in (-.065,.065):rod((xx-.198,.136,z+dz),(xx+.198,.136,z+dz),.010,0x625d4c,4,S)
  for j in range(6):
   xj=xx-.17+j*.066;rod((xj,.134,z-.061),(xj,.134,z+.061),.011,fade(0x6c634e),4,S)
  top(xx-.21,z,.024,.151,.123,0x8f9382,G)
  if i==3:spot(xx,.139,z+.026,.032,.015,0x888057,S,n=5)
 end('AlleyGutterCovers_0254')
 x,z=-7.53,2.72
 box(x,.123,z,.50,.022,.50,0x55544a,S,.007)
 for k in range(6):
  v=z-.194+k*.078;rod((x-.213,.139,v),(x+.213,.139,v),.0085,fade(0x79654c),4,S)
 for dx in (-.22,.22):rod((x+dx,.139,z-.213),(x+dx,.139,z+.213),.008,0x75614a,4,S)
 for a in (-1,1):rod((x+a*.243,.123,z-.23),(x+a*.29,.122,z-.36),.0035,0x716b56,3,S)
 end('AlleyManhole_0310')
 # Physical miniature transverse side intercept behind old route ending x=-9.5, not a new walk zone.
 x,z=-9.79,1.34
 for dx in (-.090,.090):box(x+dx,.139,z,.038,.042,.60,0x828779,G,.004)
 top(x,z,.147,.575,.121,0x434f40,G)
 for j in range(5):rod((x-.069,.155,z-.23+j*.073),(x+.069,.155,z-.23+j*.073),.009,0x6c6553,4,S)
 for i in range(3):leaf(x+u(-.044,.043),.126,z+.14+u(-.05,.08),.031,0x786a3c,G,u(0,tau))
 end('InterceptDrain_0502')
def guy_anchor():
 a=(-3.94,6.63,-11.70);b=(-5.44,.25,-12.63)
 tube([a,(-4.52,4.16,-12.07),(-4.99,2.24,-12.40),b],.016,0x716352,6,S)
 rod((-4.99,2.24,-12.40),(-5.06,1.94,-12.45),.043,0xd0c4a7,9,S)
 box(-5.44,.171,-12.63,.34,.103,.37,0xa5a28c,G,.012);ring(-5.44,.285,-12.63,.087,.016,0x73614a,'z',12,4,S)
 for i in range(4):spot(-5.45+u(-.12,.12),.226,-12.64+u(-.12,.12),.028,.016,0x817962,G,n=5)
 end('PoleGuyAnchor_0261')
def pipe():
 # Fixed pipe on actual exterior facade; clamp and lower elbow two physical components, never separate building.
 x,z=-5.70,-.38
 pole(x,z,.31,3.58,.045,0x88968b,9,m=P)
 for y in (.91,1.88,2.87,3.76):
  box(x-.041,y,z,.06,.17,.117,0x81775d,P,.003)
  ring(x,y,z,.053,.014,0x716451,'y',10,4,S)
  rod((x-.062,y,z+.050),(x-.006,y,z+.050),.011,0x7f6d54,5,S);rod((x-.062,y,z-.050),(x-.006,y,z-.050),.011,0x7f6d54,5,S)
 end('RainpipeClamps_0354')
 tube([(x,.385,z),(x,.28,z),(x+.064,.21,z),(x+.169,.186,z),(x+.251,.185,z)],.045,0x858e78,9,P)
 ring(x+.251,.185,z,.047,.012,0x665d4d,'x',12,4,S)
 poly([(x+.252,.185+.030*cos(tau*i/10),z+.030*sin(tau*i/10)) for i in range(10)],0x303b34,S)
 spot(x+.27,.123,z,.19,.16,0x75816f,P,n=8)
 end('RainpipeElbow_0404')
def rear_step_curtain():
 # Existing closed rear service door. Steps remain outside safe walk to preserve prior floor/controller.
 x,z=-10.15,2.10
 box(x+.10,.177,z,.36,.118,1.21,0xa1a293,G,.010);box(x-.085,.237,z,.26,.118,1.19,0xa9a697,G,.012)
 rod((x+.277,.234,z-.57),(x+.277,.234,z+.57),.009,0xb6b7a7,4,G)
 rod((x+.045,.294,z-.56),(x+.045,.294,z+.56),.008,0xb6b6a5,4,G)
 for i in range(5):spot(x+.10,.238,z-.45+i*.22,.041,.032,0x838d76,G,n=5)
 end('AlleyRearStep_0259')
 x,z=-10.22,2.10;rod((x,2.205,z-.58),(x,2.205,z+.58),.023,0x736d5c,5,S)
 for j in range(11):
  if j in (5,6):continue
  zz=z-.53+j*.104;bottom=.47+u(-.045,.064);c=pick([0x87978e,0x8f9d93,0x9da59b,0x788981])
  def p(a,b,zz=zz,bottom=bottom,j=j):
   y=2.20-(2.20-bottom)*b
   return (x+.025*sin(a*pi*2)+.012*sin(b*7+j),y,zz+(a-.5)*.098+(.038*sin(b*pi) if j<5 else -.025*sin(b*pi)))
  cloth(p,3,9,c,F)
  if j in (0,10):rod((x+.015,2.18,zz),(x+.013,2.114,zz),.008,0x7b7566,4,S)
 end('AlleyDoorCurtain_0359')
def age_wall():
 for i in range(36):
  x=-8.12+u(-.60,.60);z=1.18+u(.01,.23)
  spot(x,.1235,z,u(.016,.12),u(.025,.08),pick([0x455a37,0x62734a,0x737a46,0x394f35]),B,n=5)
  if i%4==0:leaf(x,.125,z,.042,0x968b56,B,u(0,tau))
 end('AlleyMoss_0304')
 for i in range(4):
  x=-9.85+i*.22;ps=[(x+.105*sin(j*.71+i),.19+j*.182,(3.270 if .19+j*.182<.755 else 3.292)-.009*sin(j*.40)) for j in range(16)]
  tube(ps,.010,0x5b6d45,5,B)
  for j,p in enumerate(ps):
   if j%2==0 or j>7:
    dx=u(-.07,.07);leafwall(p[0]+dx,p[1]+u(-.05,.055),p[2]-.015,u(.044,.084),pick([0x627644,0x4e683b,0x78864c,0x929352]))
 end('AlleyClingingVine_0353')
 # Local brick exposure on plaster at actual z=3.315; no new wall/room.
 # The old concrete skirting runs to y=.755 and protrudes to z=3.282.
 # Use its actual front face for low exposed brick (3mm separation, not inside plaster).
 x0=-8.46
 for row in range(6):
  y=.38+row*.095 if row!=4 else .727
  z=3.279 if row<5 else 3.311;hh=.048 if row==4 else .083
  for j in range(7):
   x=x0+j*.202+(row%2)*.098
   if (row==5 and j in (0,1,6))or(row==4 and j==0):continue
   zface(x,y,z,.192,hh,fade(0x9d765d,.11),G,side=-1)
   if row<3 or (row==3 and j%2==0):
    # Two distinct non-overlapping irregular salt flakes, rather than coplanar rectangles.
    # Preserve the generator's RNG call count for all subsequent, already verified meshes.
    for k in range(2):
     ox,oy=u(-.058,.06),u(-.021,.022);w0,h0=u(.037,.11),u(.015,.035);c=fade(0xc9c6a9,.09)
     cx=x+(-.046 if k==0 else .046)+ox*.09;cy=y+oy*.85;ww=min(w0,.064);hh=min(h0,.027);zz=z-.0023
     q=[(cx-ww*.49,cy-hh*.16,zz),(cx-ww*.22,cy-hh*.49,zz),(cx+ww*.13,cy-hh*.35,zz),(cx+ww*.49,cy-hh*.13,zz),(cx+ww*.32,cy+hh*.30,zz),(cx+ww*.03,cy+hh*.50,zz),(cx-ww*.35,cy+hh*.26,zz)]
     poly(q[::-1],c,G)
 for j in range(10):spot(-8.45+j*.158,.123,3.17,.057,.031,0x6e7b58,G,n=5)
 end('ExposedBrickEfflorescence_0552')
def clutter():
 # Three materially different compact objects in existing side recesses; don't count separate board pile.
 x,z=-6.77,3.02
 box(x,.138,z,.60,.036,.32,0x827966,W,.004)
 for i in range(31):
  a=u(-.27,.27);b=u(-.16,.16);rr=1-min(1,(a/.32)**2+(b/.20)**2);y=.15+u(.028,.105)*rr
  orb(x+a,y,z+b,u(.032,.075),u(.028,.067),u(.022,.058),pick([0x4d5149,0x4a4940,0x626256,0x736354]),6,3,B,.12)
 end('CinderHeap_0510')
 x,z=-8.72,1.31;box(x,.138,z,.64,.038,.32,0x8e8168,W,.005)
 for j in range(10):
  xx=x+(j%3-1)*.19+u(-.022,.021);zz=z+(j//3%2-.5)*.12+u(-.012,.012);yy=.18+(j//6)*.07
  with at((xx,yy,zz),yaw=u(-.18,.18)):
   box(0,0,0,.19,.064,.096,fade(0x9f7254,.14),G,.005);top(0,.007,.08,.04,.033,0xc5b7a1,G)
 for j in range(4):orb(x+u(-.27,.27),.145,z+u(-.15,.15),.025,.021,.023,0x9e9381,6,3,G,.14)
 end('BrickStack_0602')
 x,z=-9.10,3.05
 for layer in (0,1):
  yy=.14+layer*.31;r=.212 if layer==0 else .195
  for i in range(12):
   a=tau*i/12
   tube([(x+.77*r*cos(a),yy,z+.77*r*sin(a)),(x+.92*r*cos(a),yy+.14,z+.92*r*sin(a)),(x+r*cos(a),yy+.29,z+r*sin(a))],.012,0x9d916c,4,W)
  for j in range(4):
   q=j/3;ring(x,yy+.028+q*.249,z,r*(.78+.22*q),.012,fade(0x958963),'y',14,4,W)
  box(x,yy+.021,z,r*1.40,.036,r*1.40,0x7c7658,W)
 cloth(lambda a,b:(x-.14+.28*a,.50+.06*sin(pi*a)*sin(pi*b),z-.14+.28*b),6,6,0x8d9281,F)
 end('BasketStack_0705')
def hydrant():
 x,z=5.12,-10.75;y=.12
 lathe(x,y,z,[(0,.145),(.065,.145),(.093,.094),(.46,.086),(.50,.111),(.58,.098),(.64,.058),(.69,.020)],0xb26b50,P,13)
 for yy in (.085,.454,.53):ring(x,y+yy,z,.103,.012,0x775847,'y',12,4,S)
 rod((x,y+.355,z),(x-.187,y+.355,z),.064,0x9c654b,9,P)
 ring(x-.183,y+.355,z,.068,.012,0x6f5949,'x',12,4,S)
 rod((x-.187,y+.355,z),(x-.208,y+.355,z),.046,0x7a5945,8,S);rod((x,y+.355,z),(x+.11,y+.355,z),.048,0x9c6550,8,S)
 for i in range(5):spot(x+u(-.072,.073),y+.025,z+u(-.06,.06),.027,.024,0x8f7659,P,n=5)
 xface(x-.084,y+.245,z,.085,.09,0xc6b89d,P,side=-1)
 end('StreetHydrant_0555')
entrybox();ac_additions();pavement();guy_anchor();pipe();rear_step_curtain();age_wall();clutter();hydrant()
dest=Path(os.environ['W28_OUT']).resolve();dest.mkdir(exist_ok=True,parents=True)
bpy.context.view_layer.update();bpy.ops.file.pack_all()
bpy.ops.export_scene.gltf(filepath=str(dest/'street-detail.glb'),export_format='GLB',export_yup=True,export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_animations=False,export_image_format='AUTO',export_texcoords=True,export_extras=True)
bpy.ops.wm.save_as_mainfile(filepath=str(dest/'street-detail.blend'),compress=True)
print('W28S objects',len(bpy.data.objects),'polys',sum(len(x.polygons)for x in bpy.data.meshes))
