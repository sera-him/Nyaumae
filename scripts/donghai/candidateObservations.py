"""Nine previously unbuilt, source-reviewed Donghai observations.
Reuses the original project's metre, palette, texture and editable-mesh workshop.
All three locations are separately labelled candidate scenes. No invented canon.
Run with existing Blender/bpy Python; stage outputs never overwrite original models.
"""
import sys
from pathlib import Path
ROOT=Path(sys.argv[sys.argv.index('--repo')+1]).resolve() if '--repo' in sys.argv else Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'scripts/donghai'))
import studio as st
from studio import *
OUT=Path(sys.argv[sys.argv.index('--out')+1]).resolve()
assert OUT.drive.upper()=='E:',OUT
for sub in ('model','source','proof','work'):(OUT/sub).mkdir(parents=True,exist_ok=True)
st.MODEL=OUT/'model';st.SOURCE=OUT/'source';st.PROOF=OUT/'proof';st.WORK=OUT/'work'
# Keep the established original physical tiled textures, not a second generated texture set.
st.TILES=ROOT/'tmp/donghai/textures'
def ball(m,x,y,z,rx,ry,rz,c,kind='matte',n=18,nv=10):
    def pt(u,v):
        a=u*2*pi;b=(v-.5)*pi
        return (x+rx*cos(a)*cos(b),y+ry*sin(b),z+rz*sin(a)*cos(b))
    m.grid(n,nv,pt,c,kind,True)
def finish(m):return m.finish()
def board():
    m=Mesh('CommunityPaving')
    m.box(0,-.045,0,28,.09,26,0x85897d,'stone',.012)
    for i in range(14):
        for j in range(13):
            h=0x92958d if (i+j)%3 else 0xa5a39a
            m.box(-13+i*2,.002,-12+j*2,1.982,.023,1.978,tint(h,U(.91,1.07)),'stone',.011)
    for x in [-13,13]:
        m.box(x,.10,0,.24,.19,26,0x6f7469,'stone',.025)
    m.finish()
def building():
    m=Mesh('SixStoreyCandidateFacade')
    # Ground vestibule opening (x ±1.46); preserve clear step-free central route.
    for side in [-1,1]:
        m.box(side*3.765,1.48,-3.05,4.60,2.96,.24,0xa59788,'wall',.015)
        m.box(side*5.98,1.48,-6.2,.20,2.96,6.4,0x9b9187,'wall',.015)
        m.box(side*1.55,1.48,-6.15,.19,2.96,6.18,0xb9ada0,'wall',.01)
        m.box(side*1.455,.108,-6.15,.034,.19,6.1,0x655e55,'stone',.005)
        m.box(side*1.455,.13,-6.15,.03,.025,6.1,0xb6ada0,'paint',.003)
    m.box(0,1.50,-9.24,12,.3,.28,0x958777,'wall')
    m.box(0,2.97,-6.2,12,.21,6.43,0x7f786c,'stone',.016)
    m.box(0,.015,-6.2,2.9,.03,6.15,0x9a968a,'stone',.006)
    # Original older apartment style: façade bays, drainage seams, projecting sills.
    for level in range(1,6):
        y=level*3.02
        m.box(0,y+.12,-6.15,12,.24,6.47,0x8b887d,'stone',.022)
        m.box(0,y+2.73,-3.11,12,.60,.22,tint(0xb3a79a,U(.9,1.04)),'wall',.01)
        for x in [-5.5,-2.75,0,2.75,5.5]:
            m.box(x,y+1.37,-3.12,.40,2.62,.23,0xa9a093,'wall',.013)
        for x in [-4.1,-1.38,1.38,4.1]:
            m.box(x,y+.62,-3.10,2.35,.94,.23,0xa69a88,'wall',.01)
            m.box(x,y+1.77,-3.09,2.35,.25,.21,0x948b7d,'wall',.01)
            m.box(x,y+1.26,-3.00,1.89,1.17,.065,0x53717b,'glass',.006)
            m.box(x,y+1.26,-3.00,.055,1.19,.082,0x50595a,'metal')
            for sx in [-1,1]:
                m.box(x+sx*.97,y+1.26,-3.00,.073,1.28,.105,0x4f5859,'metal',.004)
            for sy in [-1,1]:
                m.box(x,y+1.26+sy*.6,-3.0,2.01,.065,.105,0x50595a,'metal',.004)
            m.box(x,y+.62,-2.96,2.14,.10,.26,0xbeb3a1,'stone',.016)
        for side in [-1,1]:
            m.box(side*5.98,y+1.5,-6.23,.2,2.8,6.20,0x9d9388,'wall',.01)
    m.box(0,18.3,-6.15,12.35,.28,6.65,0x8a8879,'stone',.025)
    for side in [-1,1]:
        m.rod((side*5.66,.04,-2.92),(side*5.66,18.05,-2.92),.047,0x536c67,'metal',12)
        for h in range(1,19,3):m.ring(side*5.66,h,-2.92,.055,.006,iron,'metal','xz',18,6)
    m.box(0,2.72,-2.72,3.45,.14,.76,0x6c7470,'stone',.02)
    m.finish()
    stairs=Mesh('VesitbuleStairs')
    for j in range(12):
        stairs.box(0,.09+j*.16,-8.18-j*.16,2.65,.18,.38,tint(0x9b9a8e,.9+j*.012),'stone',.01)
    # Locked stair continuation; the present candidate is only a ground level visit.
    stairs.box(0,1.02,-8.30,2.82,.052,.056,0x5e6661,'metal')
    for x in [-1.29,-.64,0,.64,1.29]:
        stairs.rod((x,.03,-8.30),(x,1.03,-8.30),.019,iron,'metal',8)
    stairs.finish()
def chips(m,w,h,face=.034,count=35,base=0x9a9286):
    # Small, low-contrast abrasion at vulnerable edges, not bold floating triangles.
    for j in range(count):
        edge=j%4
        x=(1 if edge==0 else -1)*U(w*.36,w*.47) if edge<2 else U(-w*.46,w*.46)
        y=(1 if edge==2 else -1)*U(h*.35,h*.45) if edge>1 else U(-h*.45,h*.45)
        q=U(.0018,.0055)
        pts=[(x+q*U(.57,1.12)*cos(i*2*pi/6),y+q*U(.48,1.08)*sin(i*2*pi/6),face) for i in range(6)]
        m.shape(pts,[(0,1,2,3,4,5)],tint(base,U(.66,.94)),'matte')
    # Fine streaks rather than large angular decals.
    for j in range(max(3,count//8)):
        x=U(-w*.40,w*.40);y=U(-h*.37,h*.37);q=U(.0008,.0016);l=U(.008,.020)
        m.shape([(x-q,y-l,face),(x+q,y-l,face),(x+q*.7,y+l,face),(x-q*.7,y+l,face)],[(0,1,2,3)],tint(base,U(.76,.91)),'matte')
def nailhole(m,x,y,face):
    # dark recess represented by a shallow inner disk and weathered ring.
    n=18
    pts=[(x+rad*cos(2*pi*i/n),y+rad*sin(2*pi*i/n),face) for rad in (.006,.011) for i in range(n)]
    m.shape(pts,[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],0x786955,'matte')
    m.shape([(x,y,face+.00015)]+[(x+.006*cos(2*pi*i/n),y+.006*sin(2*pi*i/n),face+.00015) for i in range(n)],[(0,i+1,(i+1)%n+1) for i in range(n)],0x39372f,'matte')
def hallway_detail(id,side,z,y,kind):
    # Local face +Z faces inward; each source is separately named/inspectable.
    x=side*1.445
    sign=-side*pi/2
    root=node(id,(x,y,z));m=Mesh(id+'-surface',parent=root)
    with m.transform(yaw=sign):
        if kind=='holes':
            m.box(0,0,.001,.32,.16,.004,0xaba092,'wall',.009)
            for a in [-.103,.103]:
                nailhole(m,a,0,.0045)
            chips(m,.30,.14,.0048,22,0xa69d91)
        elif kind=='bell':
            m.box(0,0,.018,.164,.213,.036,0x6d726a,'metal',.012)
            m.box(0,.012,.038,.136,.175,.008,0x939384,'paint',.009)
            for j in range(5):m.box(0,.043+j*.012,.043,.075,.003,.004,0x394039,'matte')
            m.box(0,-.06,.046,.055,.043,.004,0xa9a198,'paint',.008)
            for a in [-.065,.065]:m.box(a,-.084,.042,.012,.012,.007,0x68604f,'metal',.002)
            chips(m,.15,.20,.049,34,0x939384)
        elif kind=='enamel':
            m.box(0,0,.013,.305,.168,.026,0x355f6d,'paint',.014)
            m.box(0,0,.029,.282,.145,.004,0xd4be95,'paint',.012)
            # weathered two unclaimed abstract numerals, not a factual address.
            for xnum in [-.05,.038]:
                for dy in [-.038,.038]:m.box(xnum,dy,.034,.047,.008,.004,0x6c6a59,'paint')
                m.box(xnum+.019,0,.034,.009,.08,.004,0x6c6a59,'paint')
            for a in [-.122,.122]:m.box(a,0,.035,.015,.017,.007,0x80705c,'metal',.003)
            chips(m,.28,.14,.038,40,0xb5a07c)
        elif kind=='lamp':
            m.box(0,0,.014,.18,.23,.028,0x646a64,'metal',.024)
            m.rod((0,-.05,.03),(0,-.05,.124),.018,0x505853,'metal',12)
            # Quasi ceramic socket opening, no bulb or emission.
            with m.transform((0,-.05,.129),tilt=pi/2):
                m.turn(0,0,0,[(0,.053),(.016,.055),(.033,.046),(.034,.031),(.014,.03)],0xa6a094,'glaze',28)
            for a in [-.055,.055]:m.box(a,.086,.031,.014,.014,.005,0x514b43,'metal')
            chips(m,.18,.22,.036,22,0x727567)
        else:
            m.box(0,0,.013,.29,.144,.027,0x735547,'metal',.011)
            m.box(0,.05,.033,.247,.021,.018,0x958375,'metal')
            m.box(0,-.05,.033,.247,.021,.018,0x5d5849,'metal')
            for x0 in [-.115,.115]:
                m.box(x0,0,.037,.036,.046,.011,0x4d4c43,'metal',.006)
                m.box(x0,0,.044,.013,.013,.004,0xa29a85,'metal',.002)
            chips(m,.27,.13,.039,30,0x765e50)
    m.finish()
def pigeons():
    m=Mesh('LowUtilityShed')
    m.box(8,1.49,3.1,4.0,2.98,4.1,0x9d9788,'wall',.013)
    m.box(8,3.04,3.1,4.24,.15,4.29,0x7f8176,'stone',.018)
    m.box(8,1.06,5.17,1.05,2.02,.095,0x536b64,'wood',.012)
    m.box(8,1.75,1.02,1.18,.76,.075,0x596f77,'glass',.01)
    m.finish()
    m=Mesh('wg2b-0041-wooden-loft')
    m.box(8.11,3.19,4.68,1.08,.08,.62,0x816b52,'wood')
    for side in [-1,1]:
        m.box(8.11+side*.52,3.38,4.68,.045,.38,.62,0x9d815e,'wood',.006)
        m.box(8.11+side*.18,3.38,4.41,.026,.38,.04,0x96785c,'wood')
    m.box(8.11,3.38,4.38,1.08,.38,.03,0x826a52,'wood')
    m.box(8.11,3.59,4.68,1.14,.047,.69,0x6c6653,'wood',.009)
    for i in range(36):
        x=U(7.1,9.2);z=U(4.03,5.16)
        m.box(x,3.119,z,U(.013,.036),.005,U(.014,.032),choose([0xc3b9a1,0x9c9987]),'matte',.002)
    m.finish()
    poses=[(6.35,3.12,5.04),(6.9,3.12,5.04),(7.45,3.12,5.04),(8.,3.12,5.04),(8.55,3.12,5.04),(9.1,3.12,5.04),(9.65,3.12,5.04)]
    for i,p in enumerate(poses):
        g=node('ResidentPigeon'+str(i),p);g.rotation_euler.z=U(-pi,pi)
        bird=Mesh('PigeonBody'+str(i),parent=g)
        body=choose([0x7c8a91,0x74828b,0x919b9d])
        ball(bird,0,.13,0,.106,.098,.174,body,'matte')
        ball(bird,0,.202,.114,.057,.079,.072,0x4f6871,'matte')
        ball(bird,0,.26,.161,.057,.057,.057,0x677783,'matte')
        bird.rod((0,.26,.205),(0,.249,.252),.012,0xe0c9a0,'matte',7,.003)
        for side in [-1,1]:
            ball(bird,side*.044,.275,.177,.009,.010,.01,black,'matte',10,7)
            bird.rod((side*.04,.075,-.015),(side*.04,.013,.0),.006,0xb46e68,'matte',7)
            for j in range(3):bird.rod((side*.04,.01,0),(side*.04+(j-1)*.015,.008,.035),.004,0xb46e68,'matte',6)
        bird.box(0,.104,-.182,.09,.018,.14,0x576979,'matte',.009)
        bird.finish()
        for side in [-1,1]:
            wingroot=node('PigeonWing'+str(i)+('L' if side<0 else 'R'),(side*.077,.146,-.003),g)
            wing=Mesh('PigeonFeather'+str(i)+str(side),parent=wingroot)
            ball(wing,side*.016,-.003,-.027,.055,.034,.143,0x647684,'matte',16,9)
            for j in range(5):
                wing.rod((side*.026,.008,-.123),(side*(.025+j*.003),.008,.028-j*.020),.003,0x3d4e5c,'matte',6)
            wing.finish()
def community():
    setup('东海旧住宅楼道与低屋顶观察 · 候选')
    board();building();pigeons()
    for id,side,z,y,kind in [
      ('wg2b-1589',-1,-4.55,1.50,'holes'),
      ('wg2b-1639',-1,-5.92,1.53,'bell'),
      ('wg2b-1689',-1,-7.25,1.58,'enamel'),
      ('wg2b-1739',1,-5.15,1.82,'lamp'),
      ('wg2b-1789',1,-6.82,1.49,'metal')]:hallway_detail(id,side,z,y,kind)
    save('community',{'street':((1.8,1.68,11.5),(1,4,-3.08),25),'hall':((0,1.61,-3.6),(0,1.46,-7.9),28),'bell':((-.56,1.52,-5.92),(-1.445,1.53,-5.92),41),'pigeons':((8.0,1.7,10.3),(8.2,3.42,4.87),37)}, lambda: area('Natural vestibule bounce',(0,2.45,-3.35),(0,1.4,-7.5),145,2.8,(.84,.9,1)))
def parking():
    setup('东海市 · 旧停车场凉棚观察角（候选局部）')
    m=Mesh('WeatheredParkingLot')
    m.box(0,-.06,0,28,.12,26,0x858884,'stone',.015)
    # Only a local portion of the large former parking lot, not a falsely precise full plan.
    for side in (-1,1):
        m.box(side*13.3,1.3,0,.31,2.6,26,0x9d9a8c,'wall',.025)
    m.box(0,1.3,-12.8,27,2.6,.31,0xa5a092,'wall',.025)
    for x in range(-11,12,3):
        for j in range(3):m.box(x+.03,.012,4.2+j*2,.075,.012,1.88,choose([0xdbd7bd,0xbcb8aa,0xd1cbb3]),'paint',.005)
    for i in range(58):
        x=U(-12.5,12.5);z=U(-12.4,12.0)
        m.sweep([(x,.009,z),(x+U(.09,.26),.01,z+U(-.3,.3)),(x+U(.25,.5),.011,z+U(-.5,.5))],.012,0x4b5148,'stone',4)
    for x in [-8.9,8.9]:
      for z in [-8.6,2.8]:m.rod((x,.02,z),(x,14.9,z),.15,0x4d625b,'metal',14)
    for x in [-9,-6,-3,0,3,6,9]:
        m.rod((x,14.85,-8.6),(x,15.40,-2.9),.075,iron,'metal',12)
        m.rod((x,15.40,-2.9),(x,14.95,2.8),.075,iron,'metal',12)
    for z,y in [(-8.6,14.85),(-2.9,15.40),(2.8,14.95)]:
        m.rod((-9,y,z),(9,y,z),.10,0x536d64,'metal',14)
    # Existing novel canopy material, tentative shape without asserting exact dimensions.
    m.grid(38,25,lambda u,v:(-9+18*u,14.9+.5*sin(pi*v)+.035*sin(18*u)*sin(24*v),-8.6+11.4*v),lambda u,v:tint(0x36574b,.88+.13*sin(11*u)*cos(17*v)),'fabric')
    m.finish()
    m=Mesh('wg2b-0043-preserved-items')
    # Stainless bowl from original prose, not invented coarse pottery or a carved name.
    m.turn(-3.6,0,-7.7,[(0,.115),(.025,.185),(.10,.234),(.167,.256),(.173,.255),(.165,.244),(.095,.219),(.033,.164),(.022,.115),(.022,.001)],0xb8c7c9,'metal',64)
    m.ring(-3.6,.167,-7.7,.254,.005,0xd2d9d5,'metal','xz',56,7)
    m.turn(-2.76,0,-7.65,[(0,.11),(.01,.115),(.245,.115),(.255,.121),(.27,.121),(.276,.001)],0x9d9990,'metal',48)
    m.ring(-2.76,.252,-7.65,.121,.006,0x936a50,'metal','xz',42,6)
    m.box(-2.76,.117,-7.53,.135,.084,.007,0xe1d6b5,'paper',.004)
    # Wrapped notebook with folded, opaque fabric, as in source; no fabricated inscriptions.
    m.box(-3.25,.065,-7.20,.32,.11,.23,0x456052,'fabric',.015)
    m.box(-3.25,.125,-7.20,.31,.012,.22,0x4b685a,'fabric',.006)
    for x in [-3.38,-3.12]:m.sweep([(x,.13,-7.31),(x,.14,-7.09),(x,.04,-7.09)],.009,0x68877b,'fabric',7)
    m.finish()
    save('parking-observation',{'canopy':((0,1.72,11),(0,7,-3.5),24),'items':((-3.2,.85,-6.25),(-3.25,.1,-7.53),34)})
def cat_body(parent,base,scale,label,coat):
    x,y,z=base;s=scale
    n=node(label,base,parent);m=Mesh(label+'Body',parent=n)
    ball(m,0,.22*s,0,.17*s,.16*s,.30*s,coat,'fabric',26,16)
    for side in [-1,1]:
      ball(m,side*.092*s,.10*s,.17*s,.083*s,.082*s,.12*s,coat,'fabric',16,10)
      ball(m,side*.09*s,.094*s,-.14*s,.102*s,.08*s,.12*s,coat,'fabric',16,10)
    m.finish()
    h=node(label+'Head',(0,.30*s,.235*s),n)
    hm=Mesh(label+'HeadMesh',parent=h)
    ball(hm,0,0,0,.13*s,.124*s,.136*s,coat,'fabric',24,16)
    ball(hm,0,-.041*s,.098*s,.084*s,.058*s,.058*s,0xc6b5a0,'fabric',18,12)
    for side in [-1,1]:
      hm.shape([(side*.106*s,.068*s,-.018*s),(side*.039*s,.088*s,-.046*s),(side*.081*s,.207*s,-.016*s),(side*.116*s,.086*s,.034*s)],[(0,1,2),(0,2,3),(1,3,2)],coat,'fabric',True)
      if label.startswith('Kitten'):
        hm.rod((side*.041*s,.02*s,.112*s),(side*.087*s,.02*s,.102*s),.005*s,0x514744,'matte',6)
      else:
        ball(hm,side*.051*s,.024*s,.113*s,.028*s,.019*s,.014*s,0x8eaa71,'matte',12,8)
        ball(hm,side*.051*s,.024*s,.126*s,.007*s,.015*s,.005*s,0x252c28,'matte',10,7)
        for j in range(3):hm.rod((side*.038*s,-.033*s,.139*s),(side*(.13+j*.007)*s,-.016*s-j*.018*s,.125*s),.0016*s,0xc4b9a9,'matte',5)
    hm.shape([(-.017*s,-.033*s,.151*s),(.017*s,-.033*s,.151*s),(0,-.052*s,.158*s)],[(0,1,2)],0x9a695e,'matte')
    hm.finish()
    tail=node(label+'Tail',(0,.203*s,-.246*s),n)
    tm=Mesh(label+'TailMesh',parent=tail)
    tm.sweep([(0,0,0),(.11*s,-.06*s,-.10*s),(.21*s,-.10*s,-.18*s),(.26*s,-.11*s,-.12*s),(.24*s,-.1*s,-.055*s)], [.04*s,.039*s,.035*s,.026*s,.013*s],coat,'fabric',12)
    tm.finish()
    return n
def bridge():
    setup('东海市 · 桥洞下猫窝观察（候选）')
    m=Mesh('RiverBridgeUnderpass')
    m.box(0,-.06,0,29,.12,26,0x848a81,'stone',.012)
    m.box(-11.9,.01,-.4,4.2,.075,26,0x516f71,'glaze',.01)
    m.box(-9.75,.31,0,.29,.62,26,0xaca699,'stone',.025)
    # Broad arch; individual wedge voussoirs and weathered piers.
    for z in [-3,3]:
      for i in range(30):
        a=i*pi/30;b=(i+1)*pi/30
        pts=[]
        for zz in [z-.42,z+.42]:
          for rad in [4.0,4.58]:
            pts.extend([(rad*cos(a),rad*sin(a)+.16,zz),(rad*cos(b),rad*sin(b)+.16,zz)])
        m.shape(pts,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],tint(0x99998f,U(.84,1.07)),'stone')
    m.grid(32,12,lambda u,v:(4.0*cos(pi*u),.16+4.0*sin(pi*u),-3.42+6.84*v),lambda u,v:tint(0x92938a,.9+.10*cos(29*u)*cos(25*v)),'stone',False)
    for side in [-1,1]:
      m.box(side*5.05,1.72,0,1.58,3.44,7,0x888e85,'stone',.03)
      for j in range(7):m.box(side*4.25,.27+j*.49,0,.085,.04,6.96,0x565f56,'stone')
    m.box(0,4.92,0,13,.34,7.55,0x9b9e90,'stone',.02)
    for side in [-1,1]:
      m.box(0,5.41,side*3.8,13,.56,.22,0x93968a,'stone',.03)
    m.finish()
    nest=Mesh('wg2b-0042-nest')
    nest.grid(18,16,lambda u,v:(3.25+.8*u,.025+.018*sin(16*u)*cos(13*v),-2.28+.66*v),0x77776a,'fabric')
    nest.finish()
    g=node('CatsFamily')
    cat_body(g,(3.62,.005,-2.22),1.0,'MotherCat',0x8c776a)
    for i,(dx,dz,c) in enumerate([(-.26,.19,0xa2907e),(-.02,.12,0x716965),(.20,.15,0xb4a08c),(.42,.19,0x8c786f)]):
      cat_body(g,(3.49+dx,.022,-1.93+dz),.43,'Kitten'+str(i),c)
    save('bridge-observation',{'river':((-3.4,1.7,10),(0,2.4,-1),27),'cats':((2.55,1.05,-.42),(3.56,.22,-1.94),34)}, lambda: area('Reflected open-sky daylight',(1.0,2.9,.7),(3.53,.25,-1.93),95,3.6,(.82,.92,1)))
def flat_mark(m,pts,w,c):
    for (a,b),(d,e) in zip(pts,pts[1:]):
        l=max(.00001,sqrt((d-a)**2+(e-b)**2)); x=(e-b)*w/l;z=-(d-a)*w/l
        m.shape([(a+x,.0372,b+z),(d+x,.0372,e+z),(d-x,.0372,e-z),(a-x,.0372,b-z)],[(0,1,2,3)],c,'stone')
def tile():
    setup('东海老街单块磨痕石砖（候选）')
    m=Mesh('wg2b-1486-abraded-paver')
    # Slab laid nearly flush, exact extension position chosen on existing free aisle.
    m.box(0,.018,0,.72,.038,.57,0x85877d,'stone',.006)
    for i in range(14):
      x=U(-.27,.27);z=U(-.20,.20)
      flat_mark(m,[(x,z),(x+U(-.025,.025),z+U(.013,.065)),(x+U(.025,.07),z+U(.04,.1))],U(.0015,.004),choose([0x77776c,0x686d63,0x93958a]))
    # Indistinct, eroded geometry rather than invented readable inscription.
    for cx in [-.145,0,.125]:
      for i in range(4):
        x=cx+U(-.034,.034);z=U(-.038,.038)
        flat_mark(m,[(x,z),(x+U(-.025,.025),z+U(-.028,.028)),(x+U(-.035,.035),z+U(-.025,.025))],.003,0x6c6e65)
    m.finish()
    save('market-worn-tile',{'tile':((.45,.6,.62),(0,.02,0),45)})
selected=sys.argv[sys.argv.index('--only')+1].split(',') if '--only' in sys.argv else ['community','parking','bridge','tile']
for fn in (community,parking,bridge,tile):
    if fn.__name__ not in selected:continue
    print('MAKE',fn.__name__,flush=True);fn()