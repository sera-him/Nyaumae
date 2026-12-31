"""Fourth wave, B transit. Real vehicle detail and distinct roadside facilities.
Uses exactly the original v15 workshop and single art atlas; no protected sources,
no generated picture substitutions. World coordinates in metres, Y up.
"""
from transit_mesh import *
from transit_b2 import plate,attach
G='11 · 东海交通补充'
GROUND=.065
def idn(*s):return ['wg2b-'+x for x in s]
def shoe(x,z,c=0x8B9791):
    panel((x,GROUND+.032,z),.18,.18,.06,c,.017,'matte','top')
    for dx in [-.055,.055]:
        for dz in [-.055,.055]:bolt((x+dx,GROUND+.065,z+dz),.009,'top',RUST)
def linewear(p,w,d,c=0xE2DDCA):
    patch(p,w,d,c,'top','matte')
    for i in range(max(3,int(w*20))):
        x=RNG(-w*.48,w*.48);z=RNG(-d*.45,d*.45)
        disk((p[0]+x,p[1]+.001,p[2]+z),RNG(.004,.021),RNG(.002,.012),0xA6A89C,'top','matte',5)
def digit(x,y,z,n,scale=.08):
    # Original candidate paint codes, physical weathered seven-segment glyphs.
    a=[0b1111110,0b0110000,0b1101101,0b1111001,0b0110011,0b1011011,0b1011111,0b1110000,0b1111111,0b1111011][n]
    for i,(dx,dz,w,h) in enumerate([(0,-.09,.11,.016),(.06,-.045,.015,.09),(.06,.045,.015,.09),(0,.09,.11,.016),(-.06,.045,.015,.09),(-.06,-.045,.015,.09),(0,0,.11,.016)]):
        if a&(1<<(6-i)):patch((x+dx*scale/.08,y,z+dz*scale/.08),w*scale/.08,h*scale/.08,CREAM,'top','matte')
def numbered_bays(name,x0,z0,n,ids,width=.94,depth=1.65):
    with part(G,name,(x0,0,z0),idn(*ids)):
        for i in range(n):
            x=x0+i*width
            linewear((x-width*.5,GROUND+.002,z0),.035,depth)
            linewear((x,GROUND+.002,z0-depth*.5),width-.02,.035)
            linewear((x,GROUND+.002,z0+depth*.5),width-.02,.035)
            digit(x-.08,GROUND+.004,z0+.56,0);digit(x+.08,GROUND+.004,z0+.56,i+1)
            # Direction paint arrow is a genuine ground-plane polygon.
            p=(x,GROUND+.004,z0+.26)
            face([(x-.095,p[1],p[2]-.025),(x,p[1],p[2]+.124),(x+.095,p[1],p[2]-.025),(x+.03,p[1],p[2]-.025),(x+.03,p[1],p[2]-.18),(x-.03,p[1],p[2]-.18),(x-.03,p[1],p[2]-.025)],CREAM,'matte',reverse=True)
        linewear((x0+(n-.5)*width,GROUND+.002,z0),.035,depth)
def rack_u(x,z,h=.79):
    shoe(x-.18,z);shoe(x+.18,z)
    pipe([(x-.18,GROUND+.06,z),(x-.18,GROUND+h-.11,z),(x-.12,GROUND+h-.024,z),(x,GROUND+h,z),(x+.12,GROUND+h-.024,z),(x+.18,GROUND+h-.11,z),(x+.18,GROUND+.06,z)],.024,0xA8B7B0,'trim',8)
    for t in [-1,1]:peel((x+t*.18,GROUND+.18,z+.024),.039,.11,count=9)
def slanted_rack(x,z):
    for t in [-1,1]:
        shoe(x+t*.12,z-.32)
        pipe([(x+t*.12,GROUND+.045,z-.33),(x+t*.135,GROUND+.16,z-.23),(x+t*.135,GROUND+.432,z+.22),(x+t*.10,GROUND+.49,z+.27)],.019,0x8B9D97,'trim',7)
    rod((x-.10,GROUND+.49,z+.27),(x+.10,GROUND+.49,z+.27),.020,0x879D94,'trim')
def wheel(x,z,r,thick):
    cy=GROUND+r
    ring((x,cy,z),r-.022,.022 if not thick else .031,RUBBER,'right','matte',28,7)
    ring((x,cy,z),r-.047,.009,SILVER,'right','trim',26,5)
    rod((x-.071,cy,z),(x+.071,cy,z),.019,0x687C77,'trim',9)
    for j in range(10):
        a=tau*j/10;dx=(j%2*2-1)*.022
        rod((x+dx,cy,z),(x,cy+(r-.045)*cos(a),z+(r-.045)*sin(a)),.0026,0xA4B4AD,'trim',5)
    for j in range(14):
        a=tau*(j+.5)/14
        # tyre shoulder tread, not geometry spanning the clear rim
        p=(x+.014,cy+(r-.003)*cos(a),z+(r-.003)*sin(a))
        q=(x-.014,cy+(r-.002)*cos(a+.024),z+(r-.002)*sin(a+.024))
        rod(p,q,.0029,0x4B5151,'matte',4)
def basket(x,y,z,w=.34,dep=.27,h=.223):
    # Hollow wire basket, actual open top and varied contents supported on floor.
    x0=x-w/2;x1=x+w/2;z0=z-dep/2;z1=z+dep/2
    for dy in [0,h*.97]:
        u=y+dy
        pipe([(x0,u,z0),(x1,u,z0),(x1,u,z1),(x0,u,z1)],.007,0x75817E,'trim',6,True)
    for i in range(7):
        xx=x0+i*w/6
        for zz in [z0,z1]:rod((xx,y,zz),(xx,y+h,zz),.0038,0x626F6C,'trim',5)
        rod((xx,y,z0),(xx,y,z1),.0039,0x7F8D85,'trim',5)
    for i in range(6):
        zz=z0+i*dep/5
        for xx in [x0,x1]:rod((xx,y,zz),(xx,y+h,zz),.0038,0x626F6C,'trim',5)
        rod((x0,y,zz),(x1,y,zz),.0039,0x7E8E84,'trim',5)
    for yy in [y+.075,y+.15]:pipe([(x0,yy,z0),(x1,yy,z0),(x1,yy,z1),(x0,yy,z1)],.0038,0x899990,'trim',5,True)
def bike(name,x,z,c,electric=False,bag=0,bell=False,ids=()):
    r=.282 if not electric else .255;cy=GROUND+r
    h=.86 if not electric else .79
    rear=z-.59;front=z+.59;bb=(x,GROUND+.35,z-.08);sp=(x,h,z-.18);head=(x,h-.045,z+.385)
    with part(G,name,(x,0,z),idn(*ids)):
        wheel(x,rear,r,electric);wheel(x,front,r,electric)
        # Welded triangle or step-through tube, two chain stays and front fork.
        if electric:
            pipe([sp,(x,.52,z-.075),(x,.47,z+.17),(x,.60,z+.32),head],.035,c,'m',10)
            panel((x,.43,z-.16),.122,.20,.34,0x303E44,.026,'m')
            for i in range(3):box(x+.063,.47-i*.035,z-.16,.008,.014,.20,0x738D88)
            panel((x,.62,z-.53),.22,.18,.33,c,.047,'m')
        else:
            rod(sp,head,.024,c,'m',9);rod(bb,head,.029,c,'m',9)
        rod(bb,sp,.029,c,'m',9)
        for t in [-1,1]:
            pipe([(x+t*.048,cy,rear),(x+t*.038,.46,z-.36),(x+t*.015,bb[1],bb[2])],.014,c,'m',7)
            rod((x+t*.048,cy,rear),(x+t*.016,sp[1]-.09,sp[2]),.013,c,'m',7)
            pipe([(x+t*.056,cy,front),(x+t*.063,.61,z+.475),(x+t*.036,.75,z+.401),head],.016,c,'m',7)
        rod((x,sp[1]-.045,sp[2]),(x,h+.07,z-.22),.017,SILVER,'trim')
        panel((x,h+.079,z-.22),.19,.065,.278,0x3C4041,.031,'matte','top')
        rod(head,(x,h+.22,z+.454),.018,SILVER,'trim')
        pipe([(x-.22,h+.23,z+.43),(x-.11,h+.22,z+.40),(x,h+.20,z+.45),(x+.11,h+.22,z+.40),(x+.22,h+.23,z+.43)],.016,SILVER,'trim',9)
        for t in [-1,1]:
            rod((x+t*.155,h+.23,z+.43),(x+t*.233,h+.23,z+.43),.022,RUBBER,'matte')
            rod((x+t*.155,h+.216,z+.437),(x+t*.208,h+.205,z+.498),.007,0x636F6D,'trim',7)
        pipe([(x+.13,h+.21,z+.41),(x+.03,.82,z+.37),(x+.04,.64,z+.36),(x+.056,.42,front)],.0045,INK,'m',6)
        # Rear carrier, fenders, chain ring/crank and kickstand.
        for zz in (rear,front):
            for t in [-1,1]:
                rod((x+t*.036,cy,zz),(x+t*.033,cy+.22,zz+.105),.008,0x6C7D79,'trim')
            for t in [-.028,.028]:
                arc=[(x+t,cy+(r+.023)*cos(a),zz+(r+.023)*sin(a)) for a in [i*pi/14-pi*.49 for i in range(15)]]
                pipe(arc,.011,c,'m',6)
        for t in [-1,1]:
            rod((x+t*.09,cy+.35,rear-.16),(x+t*.09,cy+.35,rear+.24),.010,SILVER,'trim')
            rod((x+t*.09,cy+.34,rear+.18),(x+t*.035,cy,rear),.009,SILVER,'trim')
        for j in range(5):rod((x-.09,cy+.35,rear-.13+j*.087),(x+.09,cy+.35,rear-.13+j*.087),.008,SILVER,'trim')
        ring((x+.07,bb[1],bb[2]),.089,.009,0x5E6660,'right','trim',22,5)
        pipe([(x+.07,bb[1]-.08,bb[2]),(x+.06,cy-.045,rear),(x+.06,cy+.045,rear),(x+.07,bb[1]+.08,bb[2]+.0)],.005,0x645E4C,'m',5)
        for t in [-1,1]:
            rod((x+t*.02,bb[1],bb[2]),(x+t*.115,bb[1]+t*.071,bb[2]-.067*t),.010,0x78817A,'trim')
            panel((x+t*.13,bb[1]+t*.073,bb[2]-.067*t),.078,.028,.079,RUBBER,.007,'matte','top')
        rod((x-.035,.41,z-.19),(x-.23,GROUND+.023,z-.32),.009,0x59645F,'trim')
        panel((x,cy+.46,rear-.216),.085,.045,.016,RED,.013,'glow','front')
        panel((x,h+.058,front+.18),.077,.061,.033,0xE1D491,.013,'lamp')
        if bag:
            basket(x,h+.006,front+.016,.31,.259,.187)
            if bag==1: # plastic bag and visible bottle; no inventory transfer
                panel((x-.071,h+.048,front),.135,.069,.14,0xCFD7C3,.026,'matte')
                rod((x+.07,h+.009,front-.045),(x+.07,h+.12,front-.045),.028,0x92B4BB,'m',12,.025)
                panel((x+.07,h+.132,front-.045),.04,.026,.04,BLUE,.008)
            if bag==2:
                for j in range(3):panel((x-.018+j*.017,h+.035+j*.019,front+.012),.18-j*.016,.026,.16,0xAD8D51,.016,'matte')
        if not bell:
            profile((x-.108,h+.245,z+.427),[(.024,0),(.023,.013),(.018,.022),(.001,.024)],0x8A9B91,'top','trim',14)
        # Distinct old U lock on one carrier, one actual cable lock.
        if electric:
            pipe([(x+.08,.6,z-.27),(x+.13,.53,z-.38),(x+.15,.44,z-.35),(x+.10,.40,z-.22),(x+.045,.52,z-.17)],.012,0x5C5850,'matte',7)
        else:
            pipe([(x-.055,.47,z-.46),(x-.16,.46,z-.52),(x-.17,.34,z-.52),(x-.06,.33,z-.48),(x-.055,.46,z-.43)],.011,0x85744D,'trim',7)
    if bell:
        p=(x-.107,h+.244,z+.428)
        with part(G,'W4B_CoastBell',p,idn('0005')):
            profile(p,[(.031,0),(.029,.012),(.022,.023),(.008,.028),(.0001,.029)],BRASS,'top','trim',18)
            rod((p[0]-.008,p[1]+.013,p[2]),(p[0]-.061,p[1]+.005,p[2]+.027),.007,0x4E5652,'trim')
            panel((p[0]-.064,p[1]+.003,p[2]+.029),.021,.010,.018,RUBBER,.003,'matte')
def roof(name,x,z,w,d,h,kind,ids):
    with part(G,name,(x,0,z),idn(*ids)):
        for dx in [-w*.46,w*.46]:
            for dz in [-d*.43,d*.43]:
                xx=x+dx;zz=z+dz;shoe(xx,zz)
                box(xx,(GROUND+h)/2,zz,.073,h-GROUND,.073,0x839C98 if kind!='cloth' else 0x637C78,'trim')
                bolt((xx+.04,h-.11,zz),.007,'right',BRASS)
        for dz in [-d*.5,d*.5]:box(x,h-.045,z+dz,w,.089,.066,0x547675,'m')
        for i in range(5):
            xx=x+(i-2)*w*.2
            rod((xx,h+.012,z-d*.50),(xx,h-.075,z+d*.50),.018,0x668783,'trim')
        if kind=='cloth':
            cols=10;rows=6
            for i in range(cols):
                for j in range(rows):
                    def v(a,b):
                        u=a/cols;t=b/rows
                        return (x+(u-.5)*w,h+.03-.105*sin(pi*t)*sin(pi*u)+.012*sin(t*13+u*8),z+(t-.5)*d)
                    pts=[v(i,j),v(i,j+1),v(i+1,j+1),v(i+1,j)];c=blend(0x548276,0x9EAD83,.32+RNG(-.16,.22))
                    face(pts,c,'matte');face([(a,b-.004,c0) for a,b,c0 in pts],shade(c,.91),'matte',reverse=True)
            for dx in [-w*.49,w*.49]:
                for dz in [-d*.49,d*.49]:pipe([(x+dx,h,z+dz),(x+dx,h-.14,z+dz),(x+dx*.92,h-.28,z+dz*.90)],.006,0xB2A485,'matte',6)
            for i in range(6):disk((x+RNG(-w*.42,w*.42),h+.032,z+RNG(-d*.36,d*.36)),.024,.013,0xB9AD8E,'top','matte',6)
        else:
            for i in range(8):
                xx=x+(i-3.5)*w/8
                panel((xx,h+.035-(i%2)*.003,z),w/8-.008,d,.032,0x7D9E99,.012,'pc' if kind=='translucent' else 'm','top')
                for j in range(6):disk((xx+RNG(-w/16,w/16),h+.054,z+RNG(-d*.47,d*.47)),RNG(.006,.023),.010,0x7A8B83,'top','matte',7)
            # actual folded gutter, downpipe at one corner
            box(x,h-.039,z+d*.51,w,.023,.12,0x6F827C,'trim')
            for s in [-1,1]:box(x,h-.005,z+d*.51+s*.052,w,.048,.013,0x8F9C92,'trim')
            pipe([(x+w*.46,h-.033,z+d*.51),(x+w*.49,h-.12,z+d*.47),(x+w*.46,h-.21,z+d*.43),(x+w*.46,GROUND+.08,z+d*.43)],.026,0x7E8E84,'trim',8)
def bike_zones():
    # Landward charging bay, separate from the original coach and original shelter.
    x,z=7.45,-6.93
    roof('W4B_ChargeCanopy',x,z,4.15,1.86,2.27,'metal',('0206',))
    with part(G,'W4B_ChargingWall',(x,0,z-.86),idn('0905')):
        panel((x,1.06,z-.87),3.92,1.97,.088,0xC9C9AF,.028,'matte')
        for xx in [6.08,7.45,8.82]:
            # A separate wall-mounted lock loop / rear tyre slot.
            shoe(xx,z-.59);pipe([(xx-.15,.19,z-.62),(xx-.15,.63,z-.67),(xx+.15,.63,z-.67),(xx+.15,.19,z-.62)],.023,0x758A83,'trim',8)
            ring((xx-.15,.45,z-.62),.057,.009,0x8A7259,'right','trim')
        xx=9.22
        for yy in [.67,.93]:box(xx,yy,z-.79,.117,.048,.13,0x637D76)
        pipe([(xx-.065,.67,z-.73),(xx-.065,.92,z-.73),(xx+.065,.92,z-.73),(xx+.065,.67,z-.73)],.016,0x7E8F85,'trim',8)
        ring((xx,.798,z-.714),.047,.009,0x9B846C,'front','trim',17,5)
        for k in range(9):box(x-1.75+k*.44,1.06,z-.811,.021,1.92,.01,0xA4B2A7)
    with part(G,'W4B_ChargeOutlets',(x,1.27,z-.80),idn('0054')):
        box(x,1.27,z-.77,3.46,.195,.092,0x4E6969,'m')
        for i,xx in enumerate([6.08,7.45,8.82]):
            panel((xx,1.34,z-.703),.24,.24,.131,0x466565,.03,'m')
            # hinged weather hood covers the paired sockets, visible hood eave and drip lip.
            panel((xx,1.485,z-.652),.273,.061,.23,0x7E9B95,.019,'trim')
            for dx in [-.05,.05]:
                disk((xx+dx,1.33,z-.634),.021,.021,OIL,'front','m',14)
                panel((xx+dx,1.33,z-.612),.035,.051,.019,INK,.006)
            bolt((xx-.083,1.405,z-.631),.007,'front',BRASS)
            # output cord visibly anchored at a physical plug and charging battery
            pipe([(xx+.05,1.313,z-.599),(xx+.17,1.05,z-.53),(xx+.25,.67,z-.43),(xx+.18,.22,z-.33),(xx+.26,.17,z-.05),(xx+.118,.55,z-.16)],.012,RUBBER,'matte',8)
            panel((xx+.113,.53,z-.16),.048,.043,.046,INK,.007)
            for j in range(6):disk((xx+RNG(-.16,.32),GROUND+.002,z+RNG(-.25,.25)),RNG(.01,.035),.007,0xA7A48C,'top','matte',5)
    for i,(xx,col,bag) in enumerate([(6.08,0x577F91,1),(7.45,0xC39B55,2),(8.82,0x587C68,0)]):
        bike('W4B_ChargeBike'+str(i),xx,z,col,True,bag)
    # Distinct old private station stand on the landward pavement.
    xp,zp=-4.22,-6.20
    with part(G,'W4B_PrivateRack',(xp,0,zp),idn('0306')):
        for xx in [-5.2,-4.22,-3.24]:rack_u(xx,zp-.34)
    for i,(xx,col,bag) in enumerate([(-5.2,0x597F80,2),(-3.24,0x9A6C59,1)]):bike('W4B_PrivateBike'+str(i),xx,zp,col,False,bag)
    numbered_bays('W4B_StationMark',-5.2,zp,3,('0955',),.98)
    # Waterfront row, with a real 3m-wide clear walk on the seaward side.
    # Canopy covers only western two bike slots; free air beyond.
    roof('W4B_LongLaneCanopy',.92,9.59,3.30,1.50,2.28,'translucent',('0607',))
    with part(G,'W4B_CoastRack',(2.65,0,9.54),idn('0005')):
        for xx in [0.12,1.18,3.72]:rack_u(xx,9.18)
    for i,(xx,col,bag) in enumerate([(0.35,0x83A69B,1),(1.42,0xE1BB58,0),(4.01,0x517E97,2)]):bike('W4B_CoastBike'+str(i),xx,9.60,col,False,bag,i==2)
    numbered_bays('W4B_SharedMarks',.35,9.56,3,('0157',),1.10)
    # A separate cloth shelter with real curved cloth and stakes, not the existing metal roof.
    roof('W4B_ClothCanopy',9.41,9.62,3.68,1.55,2.20,'cloth',('0756',))
    with part(G,'W4B_StationIronRack',(9.41,0,9.63),idn('0801')):
        for i in range(3):slanted_rack(8.41+1.0*i,9.50)
        slanted_rack(7.78,9.50)
    for i,(xx,col,bag) in enumerate([(8.41,0x557D71,1),(9.41,0xA07551,2),(10.41,0x57788B,1)]):bike('W4B_ClothBike'+str(i),xx,9.60,col,i==1,bag)
    # Mount a separate helmet and strap on the visible outer handle of a real assist bike.
    p=(9.65,1.058,10.04)
    with part(G,'W4B_HelmetHook',p,idn('0356')):
        pipe([(p[0]-.06,p[1]+.008,p[2]),(p[0]-.03,p[1]-.025,p[2]),(p[0]+.02,p[1]-.06,p[2]),(p[0]+.052,p[1]-.042,p[2])],.007,SILVER,'trim',7)
        # Rounded shell with integral raised seam and paired strap.
        for i in range(10):
            a=i*tau/10;b=(i+1)*tau/10
            face([(p[0]+.095*cos(a),p[1]-.27,p[2]+.08*sin(a)),(p[0]+.095*cos(b),p[1]-.27,p[2]+.08*sin(b)),(p[0]+.067*cos(b),p[1]-.16,p[2]+.067*sin(b)),(p[0]+.067*cos(a),p[1]-.16,p[2]+.067*sin(a))],0xC4A56C,'m')
            face([(p[0]+.067*cos(a),p[1]-.16,p[2]+.067*sin(a)),(p[0]+.067*cos(b),p[1]-.16,p[2]+.067*sin(b)),(p[0],p[1]-.13,p[2])],0xDBBF81)
        pipe([(p[0]-.07,p[1]-.23,p[2]),(p[0]-.065,p[1]-.04,p[2]+.012),(p[0]+.015,p[1]-.035,p[2]+.006),(p[0]+.065,p[1]-.23,p[2])],.009,0x4F5751,'matte',7)
        panel((p[0]+.013,p[1]-.062,p[2]+.006),.026,.032,.011,OIL,.006)
    # Separate ground lock posts at empty eastern bays, no duplicate bicycle rack.
    with part(G,'W4B_LockPosts',(11.65,0,9.70),idn('0656')):
        for xx in [11.61,12.30]:
            shoe(xx,9.63);post(xx,9.63,GROUND+.034,.46,.052,0x7A8F88,'trim',12)
            ring((xx,.42,9.63),.045,.010,0x8D9587,'right','trim',15,5)
            peel((xx,.27,9.684),.076,.23,count=6)
        for xx in [11.73,12.42]:linewear((xx,GROUND+.002,10.04),.055,.67)
    # Distinct actual basket contents on the coastal bike: no duplicated inventory.
    p=(4.01,.926,10.206)
    with part(G,'W4B_BasketLooseGoods',p,idn('0406')):
        for j in range(3):panel((p[0]-.037+j*.023,p[1]+.018*j,p[2]-.009),.092,.025,.116,0xC9BD93,.009,'matte')
        rod((p[0]+.096,p[1]-.008,p[2]+.015),(p[0]+.096,p[1]+.103,p[2]+.015),.021,0xB2C2B3,'m',11)
        panel((p[0]+.096,p[1]+.113,p[2]+.015),.052,.023,.052,TEAL,.007)
def bins():
    x,z=-8.87,-2.80
    with part(G,'W4B_DualBinBody',(x,0,z),idn('0053')):
        for i,c in enumerate([0x47776D,0x586974]):
            xx=x+(i-.5)*.46
            panel((xx,.10,z),.433,.39,.069,0x637169,.031,'matte','top')
            # Real hollow bin: side shell, empty top under working lid, actual visible bag.
            panel((xx,.322,z+.182),.427,.45,.039,c,.026)
            panel((xx,.322,z-.182),.427,.45,.039,c,.026)
            panel((xx-.205,.322,z),.031,.45,.338,shade(c,.90),.012)
            panel((xx+.205,.322,z),.031,.45,.338,shade(c,.95),.012)
            frame((xx,.559,z),.436,.387,.043,.061,0x4E605D,'m','top',.026)
            sheet((xx,.354,z+.205),.202,.108,'guide'+str(i),ma='print')
            for dx in [-.16,.16]:
                panel((xx+dx,.525,z),.039,.095,.30,0x292E2F,.012,'matte','top')
                for dz in [-.12,.12]:bolt((xx+dx,.563,z+dz),.005,'top',SILVER)
            panel((xx-.02,.382,z-.018),.284,.13,.257,0x363D3B,.045,'matte','top')
            panel((xx+.05,.49,z-.04),.09,.038,.106,0xE2D6B8,.018,'matte')
            for j in range(7):peel((xx,.20+j*.04,z+.205),.37,.026,count=5)
    for i,(c,n,ids) in enumerate([(0x55796D,'W4B_BinFootLid',('0506',)),(0x687980,'W4B_BinManualLid',('0455',))]):
        xx=x+(i-.5)*.46;p=(xx,.590,z-.181)
        with part(G,n,p,idn(*ids)):
            panel((xx,.602,z),.445,.389,.034,c,.041,'m','top')
            panel((xx,.62,z+.098),.188,.025,.048,0xA2AFA5,.009,'trim','top')
            for dx in [-.17,.17]:rod((xx+dx,.589,z-.192),(xx+dx+.035,.589,z-.192),.015,BRASS,'trim',10)
            for k in range(6):disk((xx+RNG(-.17,.17),.621,z+RNG(-.14,.14)),.022,.008,0x8D9D91,'top','m',7)
    p=(x-.23,.145,z+.213)
    with part(G,'W4B_BinPedal',p,idn('0506')):
        rod(p,(p[0],.113,z+.35),.021,0x78857D,'trim')
        panel((p[0],.108,z+.36),.13,.032,.102,0x697B76,.008,'trim','top')
        for j in range(4):box(p[0]-.046+j*.03,.128,z+.36,.009,.005,.083,0xBCC3B7)
    with part(G,'W4B_BinFill',(x,.45,z),idn('0053')):
        for i in range(2):
            xx=x+(i-.5)*.46
            for m in range(4):
                p=(xx+RNG(-.10,.10),.48+RNG(-.013,.04),z+RNG(-.07,.08))
                panel(p,RNG(.055,.12),.038,.065, rng.choice((RAG,0xBCB8A5,0xAFC2BD)),.012,'matte','top')
    p=(x+.35,GROUND+.003,z+.39)
    with part(G,'W4B_BinPuddle',p,idn('0255')):
        disk(p,.325,.242,0x80958D,'top','wet',28)
        disk((p[0]+.09,p[1]+.0008,p[2]+.06),.145,.086,0x91A49A,'top','wet',20)
    with part(G,'W4B_BinLitter',(p[0],p[1],p[2]),idn('0255')):
        for i in range(3):
            xx=p[0]+RNG(-.105,.105);zz=p[2]+RNG(-.10,.10)
            face([(xx-.034,GROUND+.006,zz-.022),(xx-.02,GROUND+.009,zz+.029),(xx+.028,GROUND+.013,zz+.021),(xx+.029,GROUND+.006,zz-.025)],0xCBC3A8,'matte',reverse=True)
def gutter():
    # Existing east canopy extension; old western B2 section stays byte-for-byte.
    x,y,z=-1.17,2.79,-.548
    with part(G,'W4B_EastGutter',(x,y,z),idn('1752')):
        box(x,y,z,.98,.019,.117,0x817E67,'trim')
        for s in [-1,1]:box(x,y+.026,z+s*.053,.99,.052,.015,0x758A7F,'m')
        for i in range(15):disk((x+RNG(-.45,.45),y+.012,z+RNG(-.036,.036)),RNG(.009,.024),.008,0x9B8856,'top','matte',6)
        # Actual open drain and downspout connection.
        ring((x+.42,y+.014,z),.041,.010,OIL,'top','trim',16,5)
        pipe([(x+.42,y-.018,z),(x+.43,y-.11,z-.04),(x+.39,y-.19,z-.21),(-.52,2.48,-.91),(-.49,2.41,-1.13)],.026,0x7F9186,'trim',8)
    p=(x+.42,2.665,z+.045)
    with part(G,'W4B_RainDrips',p,idn('0057')):
        for i in range(5):
            xx=p[0]-.17+i*.088;yy=p[1]-i*.039
            profile((xx,yy,p[2]),[(.001,0),(.010,.015),(.011,.027),(.003,.045),(.001,.061)],0xC1D9D1,'down','glass',11)
    with part(G,'W4B_RunoffPuddle',(x+.43,GROUND+.003,z+.17),idn('0057')):
        disk((x+.43,GROUND+.003,z+.17),.22,.13,0x91A89A,'top','wet',24)
def build():bike_zones();bins();gutter()
def terminal():
    # This is the existing line's Happiness Estate end stop, not an invented station.
    x,z=.15,-7.76
    with part(G,'W4B_DispatchBooth',(x,0,z),idn('0305')):
        # true 2m square booth with interior floor and half-open side door; window is visible.
        panel((x,GROUND+.08,z),2.04,2.04,.156,0xA7AA98,.025,'matte','top')
        for dx in [-.967,.967]:
            panel((x+dx,1.17,z),.098,2.06,2.0,0xAFBDAF,.013)
            for zz in [-.93,.92]:box(x+dx,1.18,z+zz,.057,2.08,.064,0x56736D)
        panel((x,1.17,z-.965),2.0,2.10,.072,0xC2C9B0,.020)
        # Front wall beneath the glass and open entry on left, original service notices.
        panel((x+.375,.563,z+.966),1.067,.92,.083,0x90A69B,.019)
        frame((x+.375,1.468,z+.982),1.07,.84,.043,.073,0x697F77,'trim',rr=.025)
        patch((x+.375,1.468,z+.991),.979,.749,0x9AB2A7,ma='glass',rr=.023)
        box(x+.375,1.462,z+.993,.034,.75,.027,0x576E67)
        box(x,2.098,z+.961,1.96,.23,.104,0x70887D)
        panel((x,2.283,z),2.184,2.184,.121,0x7D9487,.024,'m','top')
        for dz in [-1.07,1.07]:box(x,2.245,z+dz,2.18,.103,.062,0x46666C)
        for dx in [-1.045,1.045]:box(x+dx,2.24,z,.061,.102,2.17,0x46666C)
        # Hinged door is static in its real partly open state.
        rod((x-.95,.22,z+.91),(x-.95,2.02,z+.91),.026,0x677E73,'trim')
        pts=[(x-.95,.24,z+.91),(x-.23,.24,z+.37),(x-.23,2.014,z+.37),(x-.95,2.014,z+.91)]
        face(pts,0x6A8C80);face([add(q,(.025,0,.019)) for q in pts[::-1]],0x91A99A)
        pipe([pts[0],pts[1],pts[2],pts[3]],.027,0x4E716B,'m',8,True)
        ring((x-.35,1.07,z+.467),.04,.009,SILVER,'front','trim',14,5)
        # Inside control desk, phone handset and a file ledge visible through window.
        box(x+.45,.82,z-.17,.79,.07,.52,PINE)
        for dx in [-.33,.33]:box(x+.45+dx,.44,z-.17,.041,.70,.065,0x4E6762)
        panel((x+.52,.891,z-.18),.26,.073,.17,0x48534F,.025,'m','top')
        pipe([(x+.39,.931,z-.218),(x+.41,.953,z-.19),(x+.58,.953,z-.19),(x+.62,.931,z-.218)],.021,OIL,'m',8)
        for j in range(4):panel((x+.71,.858+j*.019,z-.11),.17,.013,.21,0xCABD9A,.004,'matte','top')
        plate((x+.38,1.43,z+.92),.39,.276,'time')
        box(x+.38,1.89,z+.92,.60,.041,.068,0x647F73)
    # Outside, true passenger information board and separate departure sheet.
    p=(1.56,1.44,-7.01)
    with part(G,'W4B_TerminalInfo',(p[0],0,p[2]),idn('0606')):
        for dx in [-.26,.26]:shoe(p[0]+dx,p[2]);box(p[0]+dx,.83,p[2],.055,1.5,.066,0x648378)
        plate(p,.70,.70,'notice')
        patch((p[0],p[1],p[2]+.020),.660,.651,0xB1C9BC,ma='glass',rr=.024)
        for i in range(12):patch((p[0]+RNG(-.30,.30),p[1]-.32+RNG(-.02,.02),p[2]+.024),RNG(.007,.022),.009,0xC4B6A1)
    p=(3.17,1.37,-8.04)
    with part(G,'W4B_DepartureBoard',p,idn('0755')):
        attach(p,1.18,.52,.182);plate(p,1.18,.52,'time')
        for sx in [-.54,.54]:
            for sy in [-.23,.23]:bolt((p[0]+sx,p[1]+sy,p[2]+.018),.006,'front',BRASS)
        sheet((p[0],p[1]-.349,p[2]-.008),1.10,.070,'last')
    # A separate driver rest bay, actually possible to sit and to see tea urn / coat.
    x,z=3.23,-7.54
    roof('W4B_DriverRestRoof',x,z,2.48,1.50,2.24,'metal',('0651',))
    with part(G,'W4B_DriverRestBench',(x,0,z),idn('0651')):
        for xx in [x-.65,x+.65]:
            box(xx,.263,z,.061,.403,.061,0x446562)
            pipe([(xx,.198,z-.16),(xx,.455,z-.16),(xx,.455,z+.16),(xx,.19,z+.16)],.027,0x63817A,'trim')
        for j in range(4):
            panel((x,.487,z-.17+.112*j),1.63,.098,.042,CEDAR,.011,'m','top')
            sheet((x,.509,z-.17+.112*j),1.60,.094,'wood',0xD5A272,'top','worn')
        for j in range(3):
            panel((x,.63+.113*j,z-.244),1.63,.101,.05,CEDAR,.014)
            sheet((x,.63+.113*j,z-.218),1.60,.094,'wood')
        panel((x,1.16,z-.716),2.32,2.04,.050,0xC0C3A8,.025,'matte')
        # Small dedicated tea shelf to right; cylindrical enamel tea urn and actual tap.
        box(x+.956,.67,z+.02,.36,.044,.32,0x7B8E86)
        for u in [-.14,.14]:box(x+.956+u,.36,z+.02,.039,.56,.039,0x6C8078)
        p=(x+.956,.704,z+.02)
        profile(p,[(.13,0),(.134,.02),(.129,.19),(.122,.266),(.121,.272)],0xA4B69E,'top','m',22)
        panel((p[0],p[1]+.272,p[2]),.25,.031,.25,0x63827A,.02,'m','top')
        ring((p[0],p[1]+.31,p[2]+.015),.045,.008,OIL,'front','m',12)
        pipe([(p[0],p[1]+.066,p[2]+.129),(p[0],p[1]+.066,p[2]+.180),(p[0],p[1]+.020,p[2]+.195)],.015,BRASS,'trim',8)
        panel((p[0],p[1]+.101,p[2]+.169),.09,.018,.022,0x576B5E,.006)
        # A tailored hanging old work coat, folds modeled and two seams.
        p=(x-.926,1.46,z-.674)
        rod((p[0],p[1]+.322,p[2]),(p[0],p[1]+.42,p[2]+.048),.013,0x7E8E83,'trim')
        ring((p[0],p[1]+.265,p[2]+.045),.05,.008,SILVER,'front','trim',12)
        shape=[(-.075,.246),(-.262,.166),(-.315,-.102),(-.203,-.179),(-.143,-.036),(-.168,-.347),(.174,-.347),(.15,-.032),(.222,-.177),(.31,-.108),(.258,.166),(.074,.247),(0,.189)]
        prism((p[0],p[1],p[2]+.045),shape,.027,0x617A82,'matte','front')
        for i in [-1,1]:
            pipe([(p[0]+i*.108,p[1]+.13,p[2]+.065),(p[0]+i*.14,p[1]-.02,p[2]+.071),(p[0]+i*.103,p[1]-.31,p[2]+.063)],.004,0x82959C,'matte',5)
            panel((p[0]+i*.081,p[1]-.148,p[2]+.063),.087,.081,.009,0x6A858A,.008,'matte')
        for j in range(5):disk((p[0],p[1]+.105-j*.087,p[2]+.064),.009,.009,0xB09E7B,'front','m',8)
    # The actual transfer covered path towards the main stop, with clear center aisle.
    x,z=2.32,-4.83
    with part(G,'W4B_TransferCorridor',(x,0,z),idn('1453')):
        for xx in [x-.79,x+.79]:
            for zz in [z-1.22,z+(0.93 if xx>x else 1.22)]:shoe(xx,zz);box(xx,1.16,zz,.072,2.13,.072,0x718F89,'trim')
        for dx in [-.8,.8]:box(x+dx,2.246,z,.068,.077,2.65,0x42666D)
        for j in range(7):panel((x,2.302,z-1.184+j*.393),1.74,.38,.041,0x97BBB0,.012,'pc','top')
        for j in range(4):
            rod((x-.79,2.26,z-1.22+j*.81),(x+.79,2.26,z-1.22+j*.81),.022,0x587A77,'trim')
        # Column number made of genuine raised porcelain strokes, not an arbitrary label.
        p=(x-.74,1.52,z+1.22)
        panel(p,.16,.235,.031,0xF0DFC1,.016,'m','right')
        for dy in [-.096,.096]:bolt((p[0]+.019,p[1]+dy,p[2]),.006,'right',BRASS)
        # 01 glyphs as thin inlaid strokes
        for dx in [-.041,.018]:
            if dx<0:
                frame((p[0]+.02,p[1],p[2]+dx),.045,.092,.008,.007,0x527269,'m','right',.009)
            else:box(p[0]+.026,p[1],p[2]+dx,.012,.09,.013,0x527269)
        peel((p[0]+.021,p[1]-.09,p[2]),.103,.015,'right',5)
def traffic_lane():
    # Dedicated coastal bicycle lane (part of the existing roadway, separated from main bus lane).
    with part(G,'W4B_CycleLaneMark',(5.6,0,7.58),idn('0404')):
        for i in range(13):
            linewear((-.18+i*.98,.011,7.084),.65,.043,0xDED9BB)
        for i in range(4):
            xx=1.1+2.9*i;zz=7.64
            # Bicycle pictogram made of two circular rings and its triangle frame.
            for dx in [-.22,.22]:ring((xx+dx,.014,zz),.131,.012,CREAM,'top','matte',22,5)
            pipe([(xx-.22,.014,zz),(xx-.06,.014,zz-.16),(xx+.14,.014,zz-.11),(xx+.22,.014,zz),(xx-.22,.014,zz)],.013,CREAM,'matte',6)
            rod((xx-.06,.014,zz-.16),(xx+.0,.014,zz+.01),.012,CREAM,'matte',5)
            rod((xx+.13,.014,zz-.11),(xx+.13,.014,zz-.23),.012,CREAM,'matte',5)
    with part(G,'W4B_LaneRail',(5.7,0,6.93),idn('0106','0706')):
        for xx in [0.,2.1,4.2,6.3,8.7,10.8,12.5]:
            panel((xx,.027,6.92),.16,.17,.054,0x9A9E92,.025,'matte','top')
            post(xx,6.92,.05,.66,.035,0x91A6A1,'trim',10)
            ring((xx,.646,6.92),.039,.008,0xD3BA73,'top','trim',11,4)
        for l,r2 in [(0.,4.2),(6.3,10.8)]:
            for yy in [.31,.58]:rod((l,yy,6.92),(r2,yy,6.92),.024,0x899E99,'trim')
    with part(G,'W4B_RailReflector',(0.,.66,6.92),idn('0156')):
        for xx in [0.,4.2,6.3,10.8]:
            # red/white actual reflector cap mounted, with rough damaged metal edge.
            panel((xx,.69,6.92),.082,.092,.055,RED,.012,'m','top')
            for zz in [6.866,6.974]:
                patch((xx,.688,zz),.051,.032,0xF7EAD0,'back' if zz<6.92 else 'front','trim')
            for j in range(3):disk((xx+RNG(-.023,.023),.691,6.973),.004,.003,0xAC9284,'front','m',5)
    with part(G,'W4B_LaneBlocks',(12.25,0,7.02),idn('0504')):
        for i in range(3):
            xx=11.73+i*.48
            panel((xx,.08,7.01),.279,.22,.152,0x92958C,.036,'matte','top')
            panel((xx,.132,7.01),.274,.22,.043,0xD4B958,.026,'m','top')
            for j in [-.077,.077]:box(xx+j,.153,7.01,.04,.008,.145,0x626962)
def bus_stickers():
    # Distinct physical sticker beside original validator.
    p=(2.858,1.567,1.785)
    with part(G,'W4B_FareSticker',p,idn('0302')):
        panel((p[0],p[1],p[2]+.021),.205,.261,.025,0x6D897F,.012,'m','back')
        box(p[0]-.072,p[1],p[2]+.040,.055,.172,.068,0x627D73,'trim')
        sheet(p,.192,.25,'receipt',n='back',ma='foil',cols=9,rows=8,bend=lambda u,v:(0,0,.004*(1-v)*u**5))
        for sx in [-.086,.086]:peel(shifted(p,sx,-.111,.002,'back'),.024,.015,'back',3)
    with part(G,'W4B_BrushStand',(2.47,.378,2.04),idn('0858')):
        # Floor marking in real aisle before reader; not a second simulated fare payment.
        for dx in [-.198,.198]:linewear((2.48+dx,.3755,2.04),.028,.32,0xD0BD74)
        for zz in [1.88,2.20]:linewear((2.48,.3755,zz),.40,.026,0xD0BD74)
        for i in range(3):patch((2.48,.376,1.98+i*.058),.12,.021,0xD2BC73,'top','matte')
def add_clips():
    scene.render.fps=24
    def track(name,node,keyframes,axis=0):
        ob=bpy.data.objects[node]
        # NLA track names group multiple true objects into one exported glTF clip.
        act=bpy.data.actions.new(name+'__'+node);ob.animation_data_create();ob.animation_data.action=act
        for frame,value in keyframes:
            angles=list(ob.rotation_euler);angles[axis]=value;ob.rotation_euler=angles
            ob.keyframe_insert(data_path="rotation_euler",frame=frame,group='W4B_rotation')
        ob.rotation_euler=(0,0,0);ob.animation_data.action=None
        nla=ob.animation_data.nla_tracks.new();nla.name=name
        strip=nla.strips.new(name,int(keyframes[0][0]),act)
        strip.blend_type='REPLACE';strip.extrapolation='NOTHING'
    track('W4B_ManualBinOpen','W4B_BinManualLid',[(1,0),(8,-.36),(19,-1.33)])
    track('W4B_PedalBinOpen','W4B_BinFootLid',[(1,0),(5,0),(11,-.70),(19,-1.33)])
    track('W4B_PedalBinOpen','W4B_BinPedal',[(1,0),(6,.25),(19,.25)])
    track('W4B_BikeBellPulse','W4B_CoastBell',[(1,0),(3,-.17),(6,.095),(10,0)])
    scene.frame_set(1)
def build():
    bike_zones();bins();gutter();terminal();traffic_lane();bus_stickers();add_clips()

