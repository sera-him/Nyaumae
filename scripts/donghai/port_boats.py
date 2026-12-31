"""Planked hulls, wheelhouse, fittings and berth. All children follow the local waterline."""
from port_mesh import *

WATER=-1.1
BOATS=[(7.74,WATER,2.35),(7.834,WATER,-.80)]
# Stations: longitudinal coordinate, half-beam at rail, sheer rise.
OFFSETS=[(-3.51,.82,.112),(-3.169,1.006,.08),(-2.46,1.17,.044),
         (-1.518,1.29,.014),(-.441,1.325,0),(.54,1.324,.014),
         (1.53,1.21,.047),(2.313,.973,.108),(2.898,.662,.223),
         (3.364,.324,.371),(3.636,.063,.509)]

def dimensions(x):
    for (a,b,c),(d,e,f) in zip(OFFSETS,OFFSETS[1:]):
        if x<=d:
            t=(x-a)/(d-a)
            return b+(e-b)*t,c+(f-c)*t
    return OFFSETS[-1][1:]

def planking(index):
    base=sea if not index else 0x255476
    stripe=coral if index else ochre
    levels=[(-.35,.47,rust),(-.046,.808,darkrust),(.028,.845,linen),(.124,.882,navy),
            (.316,.935,base),(.533,.964,base),(.688,.98,base),(.809,.989,linen),
            (.941,.997,base),(1.024,1.,stripe)]
    for side in (-1,1):
        for j,((y0,m0,_),(y1,m1,c)) in enumerate(zip(levels,levels[1:])):
            rows=[]
            col=fade(c,.074)
            for x,w,sheer in OFFSETS:
                l=sheer
                rows.append([s.vert((x,y+l,side*(w*q+extra)),k) for y,q,extra,k in [
                    (y0,m0,0,tint(col,.7)),(y0+.014,m0,.017,col),(y1,m1,.017,tint(col,1.04)),(y1,m1,0,tint(col,.74))]])
            bands(rows,P,False,False,side>0)
        path=[(x,1.053+a,side*w) for x,w,a in OFFSETS]
        tube(path,.059,wood if not index else linen,8,W)
        tube([(x,.815+a,side*(w+.016)) for x,w,a in OFFSETS],.023,linen,6)
        for j in range(25):
            x=-3.34+j*.265
            w,a=dimensions(x)
            rod((x,.565,side*(w-.083)),(x,1.05+a,side*(w-.041)),.036,fade(wood),5)
        # Deep scratches cut across the paint at the waterline.
        for _ in range(50):
            x=u(-3.12,2.34)
            h=u(.08,.959)
            w,a=dimensions(x)
            for (y0,m0,_),(y1,m1,_) in zip(levels,levels[1:]):
                if y0<=h<=y1:
                    beam=(m0+(m1-m0)*(h-y0)/(y1-y0))*w+.023
                    spot(x,h+a,side*beam,u(.031,.306),u(.006,.029),pick([wood,bark,linen,rust,ash]),B,'z',5)
                    break
        # A cracked overlaid repair board, pin heads and faded registration stencil.
        with at((.31,.502,side*1.294),yaw=(pi if side<0 else 0.)):
            box(0,0,0,.674,.199,.042,wood,W,.012)
            for k in (-1,1):
                for j in (-1,1):
                    rod((k*.292,j*.054,.02),(k*.292,j*.054,.036),.014,darkrust,6,S)
            flecks(0,.04,.022,.49,.073,6,linen,size=.017)
        with at((-1.326,.621,side*1.292),yaw=(pi-.042 if side<0 else -.042)):
            stencil('3207' if not index else '916',0,.022,.012,.145,linen)
        # Bollard eyes at 1.5 m intervals.
        for x in (-2.8,-1.3,.2,1.7):
            w,l=dimensions(x)
            p=(x,1+l,side*(w+.018))
            box(*p,.145,.124,.06,iron,S,.012)
            ring(x,.977+l,side*(w+.066),.058,.012,worn,'z',11,5,S)
            for a in (-1,1):
                rod((x+a*.048,1.038+l,side*w),(x+a*.048,1.038+l,side*(w+.062)),.013,rust,5,S)
        # Timber rail stanchions on a pair of shallow curves around the bow.
        def rai(x):
            w,l=dimensions(x)
            return x,1.421+l,side*(w-.048)
        span=[rai(.644+i*.464) for i in range(7)]
        tube(span,.027,tin,7,S)
        for x,y,z in span:
            pole(x,z,y-.42,.42,.021,worn,6,m=S)
            pole(x,z,y-.42,.061,.043,rust,7,m=S)
        ring(*span[0],.049,.012,worn,'x',10,4,S)
    for i in range(37):
        x=-3.404+i*.19
        w,l=dimensions(x)
        box(x,.565+l*.24,0,.185,.139,1.908*w,fade(pick([wood,oak,bark,0x936346]),.05),W,.009)
        for k in (-1,1):
            pole(x,w*.854*k,.635+l*.24,.005,.012,darkrust,5)
    # End planking, keel and stem.
    for (y0,b0,_),(y1,b1,c) in zip(levels,levels[1:]):
        poly([(-3.51,y+.112,sg*.822*m) for y,m,sg in [(y0,b0,-1),(y0,b0,1),(y1,b1,1),(y1,b1,-1)]],c,P)
    box(-3.492,1.139,0,.112,.114,1.672,wood,W,.018)
    box(3.587,1.027,0,.144,1.068,.173,0x603f32,W,.024)
    for x in (-2.62,-1.8,.36,1.334,2.382):
        spot(x,.651,0,.641,.404,0x785842,H)
        flecks(x,.653,0,.578,.652,13,shell,'y',.017)
    # Bolted hatch and hasps.
    with at((1.553,.661,0)):
        box(0,.119,0,1.254,.237,1.355,rust,P,.026)
        for i in range(6):
            box((i-2.5)*.209,.241,0,.202,.048,1.38,fade(oak),W,.009)
        for side in (-1,1):
            box(0,.277,side*.485,1.205,.063,.077,bark,W)
            for i in range(3):
                x=-.416+i*.416
                box(x,.19,side*.696,.104,.146,.038,iron,S,.009)
                ring(x,.176,side*.725,.039,.011,tin,'z',9,4,S)
                rod((x,.115,side*.666),(x,.115,side*.728),.015,darkrust,6,S)
        spot(-.14,.266,.147,.554,.321,0x75563f,H)
        flecks(0,.268,.051,1.035,.887,32,salt,'y',.023)
    # Deck hardware and outboard with three blades and starter cord.
    with at((-3.699,.082,-.106)):
        box(.092,.68,0,.207,.543,.249,worn,S,.037)
        box(0,.867,0,.47,.411,.39,0x385769,P,.087)
        box(0,.962,0,.488,.059,.41,linen,P,.022)
        box(0,.717,0,.478,.053,.401,ink,P,.013)
        pole(.011,0,.012,.699,.081,iron,10,.112,S)
        rod((-.188,.073,0),(.172,.073,0),.075,iron,10,S)
        for i in range(3):
            with at((-.15,.073,0),pitch=tau*i/3):
                orb(0,.091,0,.019,.109,.057,ash,7,4,S)
        tube([(.149,.924,.19),(.127,.619,.276),(.006,.578,.277),(-.081,.783,.19)],.009,rope)
        flecks(-.028,.826,.196,.33,.103,13,sand,size=.009)

def pilothouse(index):
    with at((-1.247,.64,0)):
        # Open glazing on all sides. The seat and tiller are visible through the panes.
        for j in (-1,1):
            box(0,.369,j*.71,1.75,.734,.061,linen,P,.013)
            box(.871*j,.374,0,.052,.742,1.478,linen,P,.012)
            box(0,.126,j*.745,1.796,.18,.043,sea,P)
            for k in (-1,1):
                box(j*.857,.74,.711*k,.077,1.48,.076,bark,W)
            for side in (-1,1):
                box(side*.433,1.077,j*.709,.776,.622,.014,glass,L)
                box(j*.868,1.081,side*.336,.012,.604,.607,glass,L)
            box(0,1.102,j*.715,.056,.766,.075,navy,P)
            box(.866*j,1.101,0,.067,.772,.061,navy,P)
            for y in (.708,1.423):
                box(0,y,j*.721,1.819,.088,.094,wood,W)
                box(.874*j,y,0,.061,.087,1.366,wood,W)
            rod((.862*j,1.218,-.621),(.862*j,1.059,.047),.012,ash,5)
            flecks(.043,1.066,.721*j,1.552,.523,44,salt,size=.012)
            ring(-.473,.414,.756*j,.166,.026,rust,'z',18,6,S)
            rod((-.473,.414,.751*j),(-.473,.414,.771*j),.158,0x558e8f,16)
        box(0,1.511,0,1.964,.156,1.642,sea if not index else red,P,.04)
        box(0,1.594,0,2.016,.053,1.694,linen,P,.018)
        for k in range(5):
            box((k-2)*.385,1.635,0,.046,.038,1.616,ash)
        box(-.19,.542,0,.399,.134,.492,bark,W,.04)
        box(-.405,.805,0,.086,.495,.498,wood,W,.021)
        pole(-.19,0,0,.524,.093,iron)
        box(.669,.459,0,.298,.918,1.281,navy,P)
        rod((.267,.944,.047),(.662,.79,.047),.05,worn,9,S)
        ring(.27,.954,.047,.237,.024,oak,'x',18,7,W)
        for i in range(6):
            a=i*pi/3
            rod((.27,.954,.047),(.27,.954+.274*cos(a),.047+.274*sin(a)),.016,wood,6)
        for k in range(3):
            rod((.501,.814,-.245+.242*k),(.52,.814,-.245+.242*k),.079,tin,10,S)
        box(-.792,1.784,-.164,.108,.286,.589,ochre,P)
        pole(-.553,.126,1.615,1.036,.017,iron)
        box(-.553,2.467,.126,.046,.041,.761,ash)
        ring(.179,.41,.797,.243,.055,coral,'z',16,6)
        for i in range(4):
            with at((.179,.41,.797),roll=i*pi/2):
                box(0,.241,0,.085,.121,.119,linen,B,.012)

def tire(x,y,z,axis='z',r=.218,side=1):
    with at((x,y,z),pitch=pi/2 if axis=='y' else 0.):
        ring(0,0,0,r,.079,rubber,'z',18,7)
        ring(0,0,.069*side,r,.014,0x515453,'z',18,4)
        for i in range(9):
            with at(roll=i*tau/9):
                box(0,r+.077,0,.031,.009,.078,0x454e51)
        for i in range(4):
            spot(-.06+i*.019,-.223+i*.033,.075*side,.023,.012,linen,B,'z',4)

def rubbing_strips(index):
    for side in (-1,1):
        for x in (-1.367,.758,2.169):
            w,l=dimensions(x)
            tire(x,.694+l,side*(w+.116),side=side)
            tube([(x-.069,1.039+l,side*w),(x,.864+l,side*(w+.118)),
                  (x+.071,1.049+l,side*w)],.016,rope,5)
            ring(x,1.058+l,side*w,.045,.015,sand,'x',10,4)
    for x in (-2.857,2.487):
        box(x,.72,0,.196,.186,.283,bark,W)
        pole(x,0,.796,.297,.076,iron,9,m=S)
        pole(x,0,1.039,.055,.111,worn,10,m=S)
        coil(x,.817,0,.117,.018,rope,3)
        for a in (-1,1):
            pole(x,a*.115,.816,.024,.022,rust,6)
    coil(.216,.65,-.584,.23,.034,jade,4)
    coil(-2.784,.658,.576,.205,.021,rope,3)
    box(-2.503,.818,-.588,.561,.363,.549,sea,P,.019)
    box(-2.503,1.018,-.588,.595,.054,.568,linen,P)
    box(-2.503,1.064,-.588,.185,.056,.077,iron,S)
    box(.105,.866,.661,.654,.414,.449,orange,P,.016)
    for j in range(4):
        box(.105,.741+.084*j,.891,.675,.022,.033,ochre)
    rod((-.192,1.08,-1.),(2.903,1.167,-.458),.033,pine,7,W)
    with at((2.664,1.158,-.5),yaw=-.175):
        box(0,0,0,.682,.063,.162,wood,W,.026)
    # Crossbeam, mast and weather pennant halyard.
    pole(-.033,0,.642,3.475,.054,bark,9,.031,W)
    box(-.033,2.864,0,.085,.116,2.431,oak,W,.018)
    for j in (-1,1):
        line((-.033,3.746,0),(-.033,2.883,j*1.153),.012,ink,.024)
        line((-.033,3.983,0),(-3.157,1.097,j*.816),.009,navy,.045)
        line((-.033,3.886,0),(3.358,1.413,j*.297),.01,navy,.074)
        rod((-.033,2.446,0),(-.033,2.865,j*.741),.021,navy)
    tube([(-.033,2.833,.978),(-.033,2.349,.978),(-.033,2.312,1.031),
          (-.033,2.342,1.084),(-.033,2.401,1.104)],.015,iron,6,S)
    ring(-.033,4.097,0,.045,.009,tin,'x',10,4,S)
    orb(-.033,4.16,0,.046,.06,.046,coral,8,4,E)

def side_pocket():
    # Loaded nylon bag, hanging from the larger trawler's aft starboard side.
    def pocket(a,b):
        x=-2.65+(a-.5)*1.055
        w,l=dimensions(x)
        bulge=(sin(pi*a)**.74)*(sin(pi*b)**.47)
        return (x,.536+.59*b+.045*cos(tau*a)+l,w+.055+.224*bulge)
    for i in range(4):
        x=-2.963+i*.19
        w,_=dimensions(x)
        orb(x,.884+.066*sin(i),w+.089,.193,.224,.114,pick([linen,coral,moss,navy]),9,6,F,.21)
    with at((-2.746,.89,1.21),yaw=-.05):
        box(0,0,0,.344,.24,.148,ash,P,.027)
        ring(.079,.131,0,.054,.014,rust,'z',11,4,S)
    woven(pocket,16,10,.0092,0x85af99)
    for j in (0,.25,.5,.75,1):
        x,y,z=pocket(j,1)
        ring(x,y+.005,z-.031,.056,.013,rope,'x',10,4)
    for i in range(16):
        p=V(pocket((i+.5)/16,.037))
        tube([p,p+V((.021,-.046,.021)),p+V((u(-.064,.061),-.079,u(.013,.081)))],
              [.004,.0028,.0003],linen,4)
        p=pocket(i/16,.25)
        spot(*p,.025,.017,salt,B,'z',5)
    # Hanger, wet side and splinter scars.
    for k in range(7):
        x=-2.062+k*.031
        w,a=dimensions(x)
        spot(x,.712+.022*k,w+.006,.11,.013,pick([wood,linen]),B,'z',6)

def build_boats():
    for index,origin in enumerate(BOATS):
        obj=group('Trawler' if not index else 'Dayboat',origin)
        planking(index)
        pilothouse(index)
        rubbing_strips(index)
        finish('PlankedHull'+str(index),parent=obj)
        if not index:
            side_pocket()
            finish('LoadedPocket_0682',parent=obj)
        for j in range(3):
            def pennant(a,b):
                return .189*(a+j),-.047*a-.012*j+.045*sin(3.7*a+j)-b*(.23-.031*(a+j)),.054*sin(2.92*a+j*2.87)
            cloth(pennant,4,2,(coral if not index else blue) if j!=1 else chalk)
        finish('Pennant'+str(index),(-.029,4.04,0),obj)

