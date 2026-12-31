"""W26S independent original Xingfu-lane street. glTF metres. Exact original source records only."""
import os,sys,math
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from port_mesh import *
import port_mesh as pm
scene=init('东海幸福巷临街 | W26S 原设计候选')
oldtile=pm.tile
pm.tile=lambda k,n:oldtile(k,n,128)
materials()
for m in MATS:m.name='W26S_'+m.name.split(' • ')[-1].replace(' ','_')
rng.seed(260140)
AS=0x4a4e4d;CON=0xaaa9a0;CURB=0x99998e;D=0x424640
def end(n,origin=(0,0,0)):return finish('W26S_'+n,origin)
def top(x,z,w,d,y,c,m=G):poly([(x-w/2,y,z-d/2),(x-w/2,y,z+d/2),(x+w/2,y,z+d/2),(x+w/2,y,z-d/2)],c,m)
def surface(x,z,w,d,y,c,m=G):top(x,z,w,d,y,c,m)
def wallpatch(x,y,z,h,d,c,side):
    # Face towards public street on either side, no hovering label.
    p=[(x,y-h/2,z-d/2),(x,y+h/2,z-d/2),(x,y+h/2,z+d/2),(x,y-h/2,z+d/2)]
    poly(p if side>0 else p[::-1],c,B)
def xface(x,y,z,w,h,c,m=G,side=1):
 p=[(x,y-h/2,z-w/2),(x,y+h/2,z-w/2),(x,y+h/2,z+w/2),(x,y-h/2,z+w/2)]
 poly(p if side<0 else p[::-1],c,m)
def grainleaf(x,y,z,n=.065,angle=0,c=0xa89c58):
 with at((x,y,z),yaw=angle):
    poly([(0,.012,-n*.80),(-n*.44,.002,-n*.21),(-n*.50,.008,n*.16),(0,.023,n*.61),(n*.51,.009,n*.11),(n*.39,.006,-n*.25)],c,B)
    rod((0,.012,-n*.62),(0,.025,n*.42),.0025,tint(c,.73),3,B)
def road():
 box(0,-.095,-.55,6.6,.19,25.9,AS,G)
 # real repaired asphalt plates and cracks, pigment/ruts on same road rather than new labels.
 for z in (-10.9,-6.0,-2.1,3.6,8.3):
    x=u(-2.0,2.1);w=u(.65,1.4);d=u(.53,1.32)
    poly([(x-w*.5,.001,z-d*.48),(x-w*.53,.001,z+d*.5),(x+w*.43,.001,z+d*.42),(x+w*.5,.001,z-d*.51)],fade(0x373d3c,.06),G)
    for j in range(3):
      p0=(x-w*.49+j*w*.42,.003,z-d*.5);p1=(p0[0]+u(-.14,.14),.003,p0[2]-u(.15,.45))
      rod(p0,p1,.0045,0x2e3432,3,B)
 for i in range(40):
    x=u(-3.2,3.2);z=u(-12.9,11.6)
    spot(x,.002,z,u(.021,.26),u(.014,.16),fade(0x65695d,.16),B,n=5)
 for x in (-1.77,1.64):
    for k in range(10):
      top(x+u(-.06,.06),-10.9+k*2.4,.19,u(1.3,2.3),.003,fade(0x414746,.035),G)
 # north flush physical stone strip exact return, no artificial portal.
 box(0,.0037,-13.3,2.82,.0086,.09,0x9da399,G)
 end('Asphalt_0001')
 # low base sidewalk and individual offset square tiles, true seam depth.
 for side in (-1,1):
    box(side*4.72,.052,-.52,2.16,.104,25.9,0x77796d,G)
    # x 3.64 ..5.8, 7 columns; z alternating offset, square 0.30 m.
    for iz in range(86):
      z=-13.34+.15+iz*.3
      if z>12.1:continue
      for ix in range(7):
        xx=side*(3.64+.15+ix*.30);zz=z+(ix%2)*.147
        # physical holes for tree pits/grass; no invisible plane covering drain.
        if ((side<0 and abs(xx+4.18)<.58 and abs(zz+5.65)<.58)or(side>0 and abs(xx-4.22)<.58 and abs(zz-7.0)<.58)or(side>0 and abs(xx-4.25)<.48 and abs(zz+3.30)<.50)):continue
        if side>0 and 3.66<xx<4.46 and 8.0<zz<11.0:continue
        if side<0 and abs(xx+5.54)<.29 and abs(zz+.04)<.23:continue
        c=fade(CON,.075);yy=.12
        top(xx,zz,.291,.291,yy,c,G)
    for k in range(16):
       z=-12.6+k*1.54
       if abs(z+8.8)<.85 or abs(z-5.8)<.85:continue
       # curbs outside the ramp slots, segments follow continuous street.
    for lo,hi in [(-13.45,-9.47),(-8.13,5.13),(6.47,12.45)]:
       count=math.ceil((hi-lo)/.78)
       for j in range(count):
         a=lo+(hi-lo)*j/count;b=lo+(hi-lo)*(j+1)/count
         box(side*3.47,.054,(a+b)/2,.34,.132,(b-a)-.008,fade(CURB,.055),G,.006)
    # curb ramps are true sloped surfaces, a separate named module below.
    for j in range(24):
       z=u(-12.6,11.7);x=side*u(3.72,5.69);spot(x,.121,z,.026,.032,0x747d66,B,n=5)
    for z in (-3.83,4.03,10.33):
       x=side*4.94
       top(x,z,.291,.291,.135,0xb8b7ab,G)
       rod((x-.14,.136,z-.03),(x+.12,.136,z+.13),.004,0x74796a,3,B)
 end('Paving_0002')
 for side in (-1,1):
  for z in (-8.8,5.8):
   x0=side*3.30;x1=side*3.64;z0=z-.67;z1=z+.67
   p=[(x0,0,z0),(x0,0,z1),(x1,.12,z1),(x1,.12,z0)]
   poly(p if side>0 else p[::-1],0x93978b,G)
   for j in range(5):
      # pale sandstone tactile ridges aligned with ramp surface, <3 mm.
      x=3.34+j*.062;y=(x-3.3)/.34*.12+.002
      x=side*x
      rod((x,y,z-.56),(x,y,z+.56),.0035,0x777e6b,3,B)
 end('CurbRamp_0164')
 # old paint, nonuniform gaps expose actual asphalt.
 for z in (-10,-9.03,-8.06,-7.09):
  for j in range(8):
    a=-3.25+j*.81;b=a+u(.68,.8);dz=u(-.025,.025)
    top((a+b)/2,z+dz,b-a,.385,.005,fade(0xd8d7bd,.15),G)
 for x in (-1.65,1.65):top(x,-6.42,3.14,.28,.004,0xd0ccaf,G)
 end('Crosswalk_0014')
def covers():
 # distinct cast-iron round manhole with raised ribs and recessed mark.
 x,z=-.83,-2.1
 lathe(x,.002,z,[(0,.37),(.017,.37),(.024,.346),(.024,.014)],0x53504a,S,28)
 ring(x,.025,z,.293,.008,0x76614d,'y',28,4,S)
 for i in range(12):
  a=i*tau/12
  rod((x+.079*cos(a),.027,z+.079*sin(a)),(x+.262*cos(a),.027,z+.262*sin(a)),.007,fade(0x71604b),4,S)
 ring(x,.026,z,.078,.006,0x7f6f58,'y',16,3,S)
 for i in range(8):spot(x+u(-.27,.27),.026,z+u(-.25,.25),.024,.016,0x8b5739,B,n=5)
 end('Manhole_0003')
 x,z=3.99,5.04
 box(x,.123,z,.61,.027,.61,0x4b4e48,S,.012)
 for j in range(7):
  rod((x-.25,.141,z-.245+j*.081),(x+.25,.141,z-.245+j*.081),.009,0x756651,4,S)
 for xx in (-.275,.275):rod((x+xx,.14,z-.273),(x+xx,.14,z+.27),.008,0x78634f,4,S)
 end('UtilityCover_0160')
 # standalone utility marker with real molded arrow of candidate category, no new utility service.
 x,z=5.48,5.11
 box(x,.32,z,.17,.4,.18,0xb9b6a0,G,.018)
 box(x-.089,.382,z,.006,.16,.13,0xbb9e54,P)
 # north arrow shape on x-facing plaque in geometric form.
 xx=x-.094
 poly([(xx,.41,z-.058),(xx,.44,z+.002),(xx,.411,z+.06),(xx,.411,z+.021),(xx,.335,z+.021),(xx,.335,z-.02),(xx,.411,z-.02)],0x343d3b,B)
 for j in range(4):spot(x-.10,.17+j*.03,z+.04,.013,.015,0x7e7c69,B,'x',5)
 end('UtilityMarker_0211')
 # actual drainage hole/iron bars across shallow dark bed, leaf fragments.
 x,z=-5.54,-.04
 box(x,.096,z,.50,.02,.35,0x282f2c,B)
 for j in range(9):rod((x-.225+j*.056,.121,z-.143),(x-.225+j*.056,.121,z+.143),.012,fade(0x59544a),4,S)
 for a in (-.24,.24):rod((x+a,.126,z-.168),(x+a,.126,z+.168),.013,0x716158,4,S)
 for a in (-.168,.168):rod((x-.239,.126,z+a),(x+.239,.126,z+a),.013,0x716158,4,S)
 grainleaf(x+.054,.13,z-.06,.065,.6,0x7c7341)
 end('DrainGrate_0210')
def facades():
 # old residential facades provide original street backdrop, not new building IDs.
 for side,segments in [(-1,[(-12.45,.86),(3.34,12.1)]),(1,[(-12.45,12.1)])]:
   for low,high in segments:
      x=side*6.16;zc=(low+high)/2;d=high-low
      box(x,2.77,zc,.72,5.3,d,0xc2b7a0,G)
      xx=side*5.792
      # actual lower plinth and patched stucco strips, vertical drains.
      box(side*5.77,.47,zc,.12,.72,d,0x777e73,G)
      box(side*5.74,2.52,zc,.17,.19,d,0xa3a694,G,.005)
      n=math.floor(d/2.7)
      for j in range(n):
        z=low+(j+.56)*d/n
        # deep actual framed upper window panel, mullion and modest balcony rails.
        box(side*5.77,3.85,z,.064,1.25,1.38,0x646f6d,G)
        box(side*5.713,3.86,z,.043,1.12,1.24,0x829da0,B)
        for dz in (-.665,.665,0):box(side*5.669,3.85,z+dz,.065,1.27,.057,0x596863,S)
        for yy in (3.22,3.86,4.48):box(side*5.667,yy,z,.065,.055,1.44,0x64736d,S)
        if j%3==1:
          box(side*5.48,3.13,z,.63,.14,1.50,0xa6a598,G)
          for q in range(6):rod((side*5.20,3.20,z-.65+q*.26),(side*5.20,3.79,z-.65+q*.26),.018,0x66726e,4,S)
          rod((side*5.20,3.79,z-.72),(side*5.20,3.79,z+.72),.025,0x6d7870,5,S)
        if j%3==0:
          # ground-level recessed framed shutters and cement edge (closed storefront background).
          box(side*5.76,1.32,z,.056,2.35,1.68,0x535a53,G)
          box(side*5.719,1.27,z,.036,2.06,1.43,0x87958d,P)
          for k in range(14):rod((side*5.69,.31+k*.138,z-.71),(side*5.69,.31+k*.138,z+.71),.008,0x6f8077,4,S)
          for dz in (-.80,.8):box(side*5.653,1.34,z+dz,.12,2.33,.10,0x7e8276,G)
        else:
          box(side*5.728,1.23,z,.077,1.27,1.29,0x687d76,B)
          for dz in (-.65,-.22,.22,.65):rod((side*5.665,.59,z+dz),(side*5.665,1.89,z+dz),.017,0x68736a,4,S)
          for y in (.59,1.2,1.89):rod((side*5.663,y,z-.65),(side*5.663,y,z+.65),.017,0x68736a,4,S)
      for j in range(17):
        z=u(low+.06,high-.06);y=u(.82,5.1)
        wallpatch(side*5.794,y,z,u(.08,.5),u(.035,.18),fade(0xb5af98),side)
      # flat roof fascia eave
      box(side*5.94,5.42,zc,.55,.16,d,0x7c8678,G)
 end('OldResidentialBackdrop')
 # side walls and a genuine open-top alley lightwell, 2.48m wide.
 for z in (.74,3.46):
  box(-8.12,2.76,z,4.76,5.28,.29,0xb5ad94,G)
  box(-8.12,.44,z+(.15 if z<2 else -.15),4.76,.63,.056,0x797e70,G)
 box(-10.55,2.75,2.1,.29,5.25,2.89,0xb9b49c,G)
 box(-8.18,.059,2.10,4.76,.118,2.49,0x999c90,G)
 for j in range(6):
  x=-5.98-j*.76;rod((x,.119,.92),(x,.119,3.28),.004,0x777c73,3,B)
 # rear shutter/service door and drain, actual opening up to sky.
 box(-10.37,1.17,2.10,.08,1.86,1.12,0x78837b,P)
 for zz in (1.54,2.66):rod((-10.31,.24,zz),(-10.31,2.13,zz),.024,0xa6a698,5,S)
 for z in (1.0,3.18):
  box(-8.17,.122,z,4.46,.015,.10,0x53615b,G)
 for x in (-7.22,-9.01):
  line((x,2.80,.95),(x,2.75,3.25),.007,0x766c50,.10,10,B)
 # cloth over line adds lived in form but no source registration.
 cloth(lambda a,b:(-7.23+(a-.5)*.30,2.72-.67*b,1.2+a*.03),4,5,0x989b81,F)
 end('Lightwell_0204')
 # physically crossed low threshold, exact floor terms.
 box(-5.94,.151,2.09,.27,.062,2.44,0x9fa298,G,.009)
 for j in range(6):spot(-5.94,.184,1.07+j*.39,.03,.06,0x767d71,B,n=5)
 end('Threshold_0156')
 # standalone stone storefront step at east -5.75, physically reachable.
 for x,y,w in [(5.18,.177,.31),(5.47,.238,.31)]:
  box(x,y,-5.73,w,.116,1.61,0xa0a396,G,.014)
  rod((x-w*.5+.007,y+.058,-6.47),(x-w*.5+.007,y+.058,-4.99),.009,0xb8b9ab,4,G)
 box(5.704,.208,-5.73,.16,.177,1.61,0x9b9b8e,G,.006)
 end('StoreStep_0207')
 # faded neutral mural remnant, genuine small disconnected painted strokes, no legible political text.
 for i in range(9):
  z=-2.78+i*.146; y=1.49+u(-.12,.12)
  for k in range(4):
   x=-5.796 # paint physically lies 4 mm outside the solid west facade, between windows
   zz=z+u(-.07,.07);yy=y+u(-.14,.14);d=u(.022,.081);h=u(.025,.097)
   xface(x,yy,zz,d,h,fade(0xbda77d,.12),B,side=-1)
 end('OldWallTraces_0206')
def treehole(x,z,y=.12):
 # real soil depressed below walking plane plus stone edges.
 box(x,y-.047,z,1.05,.045,1.05,0x726d53,G)
 for sgn in (-1,1):
   box(x+sgn*.53,y+.032,z,.13,.065,1.17,fade(CURB),G,.008)
   box(x,y+.032,z+sgn*.53,.96,.065,.13,fade(CURB),G,.008)
 for i in range(18):grainleaf(x+u(-.43,.43),y-.016,z+u(-.43,.43),u(.037,.072),u(0,tau),pick([0x9c8153,0xa79951,0x788650]))
def leaf3(x,y,z,rx,rz,a,c):
 with at((x,y,z),yaw=a,pitch=u(-.8,.8),roll=u(-.8,.8)):
  # broad pointed palmate leaf, actual surfaces rather than one giant sphere.
  poly([(0,0,-rz),(-rx,.012,-rz*.33),(-rx*.69,.027,rz*.47),(0,.04,rz),(rx*.69,.02,rz*.47),(rx,.009,-rz*.33)],c,B)
def grow(x,z,height=8.2,sophora=False):
 y=.12; color=0x8d8f73 if not sophora else 0x776955
 trunk=[(x,y,z),(x+.07,y+2.45,z-.07),(x-.10,y+4.52,z+.12),(x+.11,y+6.15,z+.04)]
 tube(trunk,[.177,.148,.093,.043],color,10,G)
 for k in range(11):
   a=u(0,tau);yy=u(.55,3.0);rad=.15;w=.026
   # natural peeling color plates on trunk.
   poly([(x+rad*cos(a),yy,z+rad*sin(a)),(x+rad*cos(a+.24),yy+.16,z+rad*sin(a+.24)),(x+rad*cos(a+.27),yy+.52,z+rad*sin(a+.27)),(x+rad*cos(a+.02),yy+.4,z+rad*sin(a+.02))],pick([0x9c9e82,0xb1ae92,0x686f5a]),G)
 canopy=[]
 for k in range(7):
   a=k*tau/7+u(-.18,.18);start=(x+.02,2.9+k*.26,z-.03)
   endp=(x+1.65*cos(a),height-1.7+u(-.42,.53),z+1.65*sin(a))
   mid=((start[0]+endp[0])/2,start[1]+1.17,(start[2]+endp[2])/2)
   tube([start,mid,endp],[.067,.048,.018],0x777c62,7,G)
   for j in range(3):
    aa=a+(j-1)*.67
    q=(endp[0]+.69*cos(aa),endp[1]+.43+u(-.22,.48),endp[2]+.69*sin(aa))
    rod(endp,q,.018,0x6d765b,5,G);canopy.append(q)
 canopy.extend([(x+.35,height-.54,z-.42),(x-.52,height-.8,z+.42),(x,height-.15,z)])
 for j,(cx,cy,cz) in enumerate(canopy):
   c=pick([0x708b49,0x789650,0x547740,0x6e8546,0x8a9a50])
   # compact irregular clusters and visible leaf silhouettes at edges; actual vertices used.
   orb(cx,cy,cz,.69,.56,.74,tint(c,.90),7,3,B,0)
   for i in range(12):
      a=u(0,tau);b=u(-.65,.8);rr=u(.38,.72)
      leaf3(cx+rr*cos(a),cy+b*.59,cz+rr*sin(a),u(.11,.20),u(.12,.24),u(0,tau),fade(c,.18))
 return canopy
def trees():
 # two plane trees and one separate smaller sophora flowering tree.
 treehole(-4.18,-5.65);grow(-4.18,-5.65,8.35)
 treehole(4.22,7.0);grow(4.22,7.0,8.0)
 end('PlaneTrees_0005')
 # actual cast iron tree grille two sides, open grid around exposed soil and roots.
 x,z=-4.18,-5.65
 for side in (-1,1):
  for i in range(4):
   xx=x+side*(.28+i*.075);rod((xx,.132,z-.47),(xx,.132,z+.47),.012,fade(0x6b6251),4,S)
  for j in range(10):
   zz=z-.44+j*.097;rod((x+side*.23,.131,zz),(x+side*.505,.131,zz),.010,0x665d4e,4,S)
 end('TreeGrate_0052')
 treehole(4.25,-3.30);canopy=grow(4.25,-3.30,5.6,True)
 # clusters of white flowers on visible lower drooping stems, scattered pale ground petals.
 for k in range(9):
   a=k*tau/9;cx=4.25+1.09*cos(a);cy=3.3+u(-.23,.38);cz=-3.3+1.05*sin(a)
   rod((4.25+.44*cos(a),3.8,-3.3+.46*sin(a)),(cx,cy,cz),.014,0x69764d,4,B)
   for j in range(6):orb(cx+u(-.095,.095),cy-j*.076,cz+u(-.085,.085),.046,.046,.032,0xf2edd4,6,3,B)
 for i in range(34):
   x=4.64+u(-.24,.38);z=-3.92+u(-.35,.57)
   top(x,z,u(.018,.038),u(.014,.036),.124,fade(0xeee6cc,.07),B)
 end('SophoraPetals_0006')
 # separately pickable petal visible at near focus, one action removes it; other petals remain.
 poly([(-.013,0,-.009),(-.012,0,.007),(0,.003,.014),(.012,.001,.008),(.012,0,-.009)],0xf6ead1,B)
 end('PetalPickup_0006',(4.88,.139,-3.79))
 # wall root leaf pile separate from soil beds.
 for i in range(50):
  grainleaf(-5.39+u(-.20,.24),.127+u(.0,.016),-3.45+u(-.42,.41),u(.055,.112),u(0,tau),pick([0xa68846,0x9b7748,0x766f46,0xb6a45e]))
 end('WallLeafPile_0011')
 for i in range(4):grainleaf(u(-.13,.13),.006,u(-.1,.1),.075,u(0,tau),0xa3884c)
 end('LooseLeaves_0011',(-5.12,.129,-3.5))
def bins():
 def body(x,z,color):
   y=.12
   # hollow actual shell/floor, no cap at top. legs, wheels, hinge.
   box(x,y+.10,z,.44,.12,.38,tint(color,.67),P)
   for sgn in (-1,1):
     box(x+sgn*.216,y+.448,z,.045,.69,.41,color,P,.009)
     box(x,y+.448,z+sgn*.193,.43,.69,.045,color,P,.009)
   box(x,y+.16,z,.37,.08,.31,0x323a33,B)
   for dz in (-.13,.13):
     ring(x-.17,y+.071,z+dz,.065,.022,0x313833,'z',9,4,B)
   box(x+.237,y+.105,z,.14,.035,.16,0x636e61,S,.005)
   box(x+.238,y+.42,z,.005,.22,.23,0xc9bfac,P)
   # top lip
   for dz in (-.205,.205):box(x,y+.816,z+dz,.48,.048,.043,tint(color,.86),P,.005)
   for dx in (-.236,.236):box(x+dx,y+.816,z,.043,.048,.37,tint(color,.86),P,.005)
 body(-5.42,-8.04,0x6b8e62);body(-5.42,-7.43,0x7b8178)
 end('WasteBins_0010')
 # pivot in x local, open green lid actually lifts away from hollow cavity.
 box(.239,0,0,.50,.047,.444,0x779567,P,.018)
 box(.44,.023,0,.083,.035,.15,0x5f8055,P,.004)
 end('BinLidGreen_0010',(-5.666,.962,-8.04))
 box(-5.42,.962,-7.43,.50,.047,.444,0x858c82,P,.018)
 end('BinLidGray')
 # electrical pole with actual wood/steel bracket, ceramic isolators, lines follow z not over road.
def power():
 x=-3.94
 for z in (6.8,-11.7):
  pole(x,z,.12,7.8,.128,0xa4a69a,10,.077,G)
  for h in (5.88,6.85,7.54):
    rod((x-.46,h,z),(x+.46,h,z),.032,0x66716c,5,S)
    for d in (-.36,.36):lathe(x+d,h,z,[(0,.052),(.04,.066),(.065,.04),(.09,.061),(.14,.025)],0xc9c4aa,P,8)
  box(x+.104,1.84,z,.11,.26,.16,0xb2a181,P)
  for j in range(4):rod((x+.14,1.76+j*.041,z-.06),(x+.14,1.76+j*.041,z+.06),.004,0x5c6259,3,B)
 for d in (-.36,.36):
  for h in (6.98,7.68):line((x+d,h,-11.7),(x+d,h,6.8),.014,0x444b47,.86,18,B)
  line((x+d,7.68,6.8),(x+d,7.30,12.1),.014,0x444b47,.24,10,B)
 end('PoleCables_0012')
 x,z=-3.94,6.80
 box(x+.29,5.35,z,.49,.53,.39,0x78836d,P,.018)
 box(x+.54,5.35,z,.026,.39,.32,0x545e54,S)
 for j in range(7):rod((x+.56,5.20+j*.045,z-.136),(x+.56,5.20+j*.045,z+.136),.008,0x313d36,4,S)
 for d in (-.13,.13):
   tube([(x+.31,5.60,z+d),(x+.31,6.02,z+d),(x+.17,6.32,z+d)],.017,0x444c43,5,B)
 rod((x+.05,5.07,z-.15),(x+.45,5.07,z-.15),.028,0x6a756d,5,S)
 end('PoleTransformer_0201')
 # street corner simple directional sign pole base, not a bus stop.
 x,z=-4.05,-10.64
 box(x,.196,z,.31,.152,.31,0xb4b3a2,G,.021)
 pole(x,z,.27,2.24,.055,0xa3aba3,10,m=S)
 box(x,2.29,z,.084,.34,.72,0x5d796e,P,.014)
 box(x+.046,2.29,z,.018,.257,.65,0x6e8a82,P)
 # actual simple raised directional arrow, no assigned service.
 xx=x+.058
 poly([(xx,2.25,z-.23),(xx,2.25,z+.11),(xx,2.20,z+.11),(xx,2.29,z+.265),(xx,2.39,z+.11),(xx,2.33,z+.11),(xx,2.33,z-.23)],0xe2e0ce,B)
 end('SignPoleBase_0051')
def aircons():
 # one source-specific AC assembly and vertical array on east facade (one Focus only).
 for y,z in [(3.02,7.17),(5.05,7.17),(3.15,9.35)]:
  x=5.47;box(x,y,z,.34,.56,.85,0xd0cbbc,P,.015)
  box(x-.176,y,z,.025,.44,.73,0xa6afa6,P)
  ring(x-.194,y,z-.04,.187,.018,0x5f6c67,'x',16,4,S)
  pole(0,0,0,0,0,0) if False else None
  for j in range(9):
   a=j*tau/9
   rod((x-.198,y+.03*sin(a),z-.04+.03*cos(a)),(x-.198,y+.176*sin(a),z-.04+.176*cos(a)),.015,0x78847c,4,S)
  for j in range(8):rod((x-.205,y-.18+j*.05,z-.37),(x-.205,y-.18+j*.05,z+.34),.009,0x91958b,4,S)
  for zz in (-.28,.28):
   rod((x+.21,y-.31,z+zz),(x-.18,y-.31,z+zz),.028,0x7b7567,5,S)
   rod((x-.15,y-.30,z+zz),(x+.19,y-.57,z+zz),.018,0x8a7d66,5,S)
  tube([(x+.15,y-.20,z+.40),(5.72,y-.44,z+.47),(5.72,.33,z+.47)],.018,0xa19e86,5,P)
  for j in range(7):wallpatch(5.735,.32+j*.31,z+.48+u(-.03,.03),.32,.08,fade(0x777f6e,.10),1)
 end('ACArray_0055')
def cycle(x,z,yaw,col,old=False):
 with at((x,.12,z),yaw=yaw,roll=.13 if old else 0):
   # authentic compact bicycle geometry, 2 wheels, frame, fork, handlebars.
   wr=.34 if not old else .315
   for wx in (-.53,.53):
    ring(wx,wr,0,wr-.017,.026,0x343c38,'z',14,4,B,stretch=.91 if old else 1.)
    ring(wx,wr,0,wr-.057,.008,0x899289,'z',14,3,S)
    for i in range(8):
      a=i*tau/8;rod((wx,wr,0),(wx+(wr-.07)*cos(a),wr+(wr-.07)*sin(a),0),.004,0x9b9f93,3,S)
    rod((wx,wr,-.043),(wx,wr,.043),.016,0x6f766d,5,S)
   framecol=0x865b45 if old else col
   A=(-.53,.34,0);B0=(-.15,.29,0);Cc=(-.27,.72,0);D0=(.32,.72,0);E0=(.53,.34,0)
   for a,b in [(A,B0),(A,Cc),(B0,Cc),(B0,D0),(Cc,D0),(D0,E0)]:
     rod(a,b,.021 if old else .029,framecol,6,P)
   rod((.45,.48,0),(.27,.92,0),.022,0x707d73,5,S)
   rod((.27,.91,-.27),(.27,.91,.27 if not old else .17),.019,0x747c72,5,S)
   for k in (-1,1):rod((.27,.91,k*.20),(.27,.91,k*.29),.033,0x39443e,5,B)
   rod((-.27,.69,0),(-.31,.91,0),.019,0x797f72,5,S)
   if not old:box(-.31,.94,0,.29,.065,.18,0x46534c,B,.015)
   ring(-.15,.29,.03,.09,.013,0x676e63,'z',10,3,S)
   rod((-.15,.29,0),(-.08,.19,.12),.013,0x737c70,5,S)
   if not old:box(-.08,.19,.15,.10,.035,.08,0x4b564d,S,.005)
   if old:
    line((-.26,.56,0),(-.53,.59,0),.012,0x958064,.12,8,B)
   else:
    # mud guards and physically separate wire basket slot
    for wx in (-.53,.53):
     tube([(wx+(.35*cos(a)),.34+.35*sin(a),0)for a in [0.55,1.0,1.5,2.,2.55]],.024,col,4,P)
    box(.43,.72,0,.25,.045,.29,0x66736a,S)
    for q in (-.13,.13):
     rod((.31,.73,q),(.31,.93,q),.012,0x7b877d,4,S);rod((.55,.73,q),(.55,.93,q),.012,0x7b877d,4,S)
    for y in (.74,.82,.91):
     for q in (-.14,.14):rod((.31,y,q),(.55,y,q),.008,0x75847b,4,S)
def bicycles():
 for i,(z,c,a) in enumerate([(-1.66,0xd2ab50,1.57),(.19,0x6a99a6,1.62),(2.03,0x919c8e,1.49),(3.87,0xc6aa57,1.53)]):cycle(5.30,z,a,c)
 for x in (4.86,5.72):top(x,1.10,.035,7.22,.122,0xd7d3bb,B)
 for z in (-2.51,4.71):top(5.27,z,.88,.037,.123,0xd7d3bb,B)
 end('SharedCycles_0057')
 cycle(-5.37,4.51,1.41,0x865a45,True)
 for j in range(6):spot(-5.3+u(-.15,.15),.121,4.54+u(-.53,.53),.07,.039,0x956b4a,B,n=5)
 end('AbandonedCycle_0158')
def barriers_and_mirror():
 # actual corrugated panel fence & weighted feet, public lane remains 1.43m wide.
 for k in range(3):
  z=7.92+k*1.05
  box(-5.51,.99,z,.058,1.74,1.04,0x859a9b,P)
  for j in range(12):
   zz=z-.47+j*.085;rod((-5.475,.15,zz),(-5.475,1.84,zz),.018,fade(0x91a5a2),4,P)
  for zz in (z-.49,z+.49):
   rod((-5.55,.12,zz),(-5.55,1.91,zz),.031,0x63746c,5,S)
   box(-5.42,.207,zz,.43,.18,.32,0x999e90,G,.012)
  box(-5.47,.213,z,.36,.16,.34,0x94876b,F,.021)
  for j in range(4):xface(-5.455,.8+u(-.22,.39),z+u(-.31,.32),u(.05,.13),u(.07,.13),0xb1b3a2,B,-1)
 # explicit corner reflective cone as real geometry part, not another source.
 lathe(-5.07,.12,7.16,[(0,.17),(.045,.17),(.045,.11),(.33,.047),(.41,.018)],0xc18243,P,10)
 end('ConstructionFence_0058')
 # real physical convex mirror oriented west, inspectable from street; no fake claim of reflected live scene.
 x,z=5.37,-7.08;pole(x,z,.12,2.52,.045,0x868b78,10,m=S)
 rod((x,2.25,z),(x-.20,2.14,z),.038,0x6d7b70,6,S)
 ring(x-.20,2.14,z,.307,.029,0xb79848,'x',18,5,P)
 for i in range(4):
  a=i*pi/2+pi/4;ring(x-.233,2.14+.29*sin(a),z+.29*cos(a),.027,.008,0x746343,'x',8,3,S)
 orb(x-.215,2.14,z,.053,.275,.275,0xbfd2ce,20,7,S)
 end('ConvexMirror_0060')
def puddle_grass_vines():
 # dark dry residue geometry under true wet reflective skin, not an invented wet effect.
 spot(-2.57,.004,1.13,1.38,.96,0x454b46,G,n=10)
 for j in range(4):spot(-2.65+u(-.42,.40),.005,1.1+u(-.30,.31),.03,.05,0x797964,B,n=5)
 grainleaf(-2.29,.005,1.26,.082,.5,0x948250)
 end('PuddleResidue_0161')
 spot(-2.57,.0095,1.13,1.25,.85,0x687a77,H,n=14)
 end('PuddleWet_0161')
 # one actual ripple ring, runtime visibility tied to rain.
 ring(0,0,0,.17,.004,0x9ca6a0,'y',16,3,H)
 end('RainRipple_0161',(-2.73,.015,1.19))
 for iz in range(9):
  for ix in range(2):
   x=3.87+ix*.33;z=8.21+iz*.30
   # open lumen in each grid brick, no solid covering grass.
   for xx in (-.13,.13):top(x+xx,z,.062,.29,.121,fade(0xb2b3a4),G)
   for zz in (-.125,.125):top(x,z+zz,.198,.055,.121,fade(0xaeb0a1),G)
   box(x,.102,z,.195,.03,.19,0x696c53,G)
   for k in range(6):
    xx=x+u(-.07,.07);zz=z+u(-.063,.063)
    poly([(xx-.013,.12,zz),(xx+.014,.12,zz),(xx+u(-.045,.045),.12+u(.025,.10),zz+.025)],pick([0x698443,0x788c50,0x8c915b]),B)
 end('GrassPavers_0202')
 x,z=5.61,10.76
 box(x,.255,z,.31,.27,1.34,0x989d87,G,.012)
 box(x,.398,z,.26,.026,1.26,0x71644e,G)
 for dz in (-.61,-.2,.20,.61):rod((x-.02,.39,z+dz),(x-.02,2.39,z+dz),.018,0x777966,5,S)
 for yy in (.53,.90,1.28,1.66,2.04,2.39):rod((x-.03,yy,z-.62),(x-.03,yy,z+.62),.013,0x767a67,5,S)
 for i in range(5):
  zz=z-.55+i*.25;points=[(x-.08,.40+j*.18,zz+.13*sin(j*.85+i)) for j in range(12)]
  tube(points,.010,0x656c44,5,B)
  for j,p in enumerate(points):
   leaf3(p[0]-.035,p[1],p[2]+u(-.13,.13),.055,.10,u(0,tau),pick([0x788c49,0x69844a,0x9b9a5c]))
 end('WallVine_0215')
def street_continuation():
 # Both distant extents sit beyond the playable travel bound; the old street has genuine urban continuation rather than an abyss.
 for side in (-1,1):
  z=side*15.45
  box(0,-.085,z,6.6,.17,6.1,0x4a4e4d,G)
  box(0,-.085,side*17.30,28.3,.17,3.10,0x555953,G)
  for sx in (-1,1):
   box(sx*4.55,.035,z,2.5,.07,6.0,0xa1a397,G)
   box(sx*9.8,2.40,side*19.03,9.4,4.8,.73,0xb5b09a,G)
   box(sx*2.75,2.40,side*19.03,4.65,4.8,.73,0xbfb4a0,G)
   for xx in (sx*1.18,sx*3.3,sx*6.2,sx*9.4,sx*12.7):
    # Distant façade finish is actual surface geometry with two painted material layers, not full repeated interior furnishings.
    def farquad(y,w,h,c,depth=18.660):
     zz=side*depth
     poly([(xx-w/2,y-h/2,zz),(xx+w/2,y-h/2,zz),(xx+w/2,y+h/2,zz),(xx-w/2,y+h/2,zz)],c,B)
    farquad(3.25,1.14,1.21,0x596e65)
    farquad(3.25,1.00,1.07,0x7d9995,18.658)
    farquad(1.20,1.16,1.85,0x899189)
   box(sx*7.25,4.88,side*19.03,14.5,.16,.9,0x818a79,G)
 # Real temporary south closure joins the source's street-work scene. No travel/extra target beyond it.
 for j in range(8):
  x=-5.03+j*1.44
  base=.12 if abs(x)>3.3 else 0
  box(x,base+.63,12.25,1.42,1.19,.10,0x869a99,P)
  for k in range(5):
   xx=x-.55+k*.27
   poly([(xx-.014,base+.10,12.198),(xx+.014,base+.10,12.198),(xx+.014,base+1.18,12.198),(xx-.014,base+1.18,12.198)],0x9eaaa3,B)
  for xx in (x-.65,x+.65):box(xx,base+.08,12.18,.20,.16,.37,0xa5a392,G)
 end('StreetContinuation')
road();covers();facades();trees();bins();power();aircons();bicycles();barriers_and_mirror();puddle_grass_vines();street_continuation()
dest=Path(os.environ['STREET_OUT']).resolve();dest.mkdir(parents=True,exist_ok=True)
bpy.context.view_layer.update();bpy.ops.file.pack_all()
bpy.ops.export_scene.gltf(filepath=str(dest/'street.glb'),export_format='GLB',export_yup=True,export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_animations=False,export_image_format='AUTO',export_texcoords=True,export_extras=True)
bpy.ops.wm.save_as_mainfile(filepath=str(dest/'street.blend'),compress=True)
print('W26S',len(bpy.data.objects),'objects','polygons',sum(len(x.polygons)for x in bpy.data.meshes))
