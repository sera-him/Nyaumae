"""A parallel harbour workshop. Geometry only. Uses the original port_mesh authoring API
(x,height,z metres). Call build_port_supplement() after build_finds() in the port builder.
No file writes or scene resets occur on import. Keeps old RNG state for downstream rebuilds.
"""
from port_mesh import *
from math import sin, cos, pi, tau

def oval(x,y,z,rx,rz,r,c,n=28):
    tube([(x+rx*cos(i*tau/n),y,z+rz*sin(i*tau/n)) for i in range(n+1)],r,c,5,B)
def cane(rx=.282,rz=.202,h=.235):
    # Open weave, eight staggered circumferential ribbons crossing bent splints.
    for i in range(16):
        a=i*tau/16
        tube([(rx*(.70+.28*t)*cos(a),h*t,rz*(.72+.28*t)*sin(a)) for t in (0,.22,.55,.81,1)],.0074,fade(oak,.12),5,W)
    for j in range(7):
        t=.065+.137*j
        tube([((rx*(.7+.28*t)+.0068*cos(i*pi/2+j*pi))*cos(i*tau/32),t*h,
              (rz*(.72+.28*t)+.0068*cos(i*pi/2+j*pi))*sin(i*tau/32)) for i in range(33)],.0076,fade(pine if j%3==0 else wood,.115),4,W)
    oval(0,h,0,rx,rz,.0145,tint(oak,.96));oval(0,.01,0,rx*.71,rz*.73,.01,bark)
    for j in range(6):
        i=(j-2.5)/3;half=rx*.68*max(.01,1-i*i)**.5
        box(0,.017,i*rz*.69,half*2,.016,.032,fade(wood),W,.003)
    for sign in (-1,1):
        tube([(sign*(rx+.006),h*.8,-.047),(sign*(rx+.025),h+.036,-.049),
              (sign*(rx+.012),h+.051,.018),(sign*rx,h*.87,.06)],.009,rope,5)
def crate(w,d,h,col):
    # Actual open corners, rim, 3 opposed rails, handle openings, drainage floor with gaps.
    for i in range(7):
        box((i-3)*w*.124,.017,0,w*.104,.032,d*.93,tint(col,.8),P,.006)
    for sgn in (-1,1):
        x=sgn*w*.48
        for t in (-1,1):
            z=t*d*.477
            box(x,h/2,z,.035,h,.034,fade(col),P,.006)
            box(x,h*.2,z,.039,h*.105,.04,ash,P,.003)
        for j in range(3):
            y=.047+j*(h-.092)/2
            box(x,y,0,.023,.026,d*.95,fade(col,.045),P,.005)
        for k in (-1,0,1):
            box(x,h*.49,k*d*.267,.025,h*.67,.017,fade(col),P,.003)
        box(x,h,0,.043,.024,d*1.01,tint(col,1.12),P,.006)
    for sgn in (-1,1):
        z=sgn*d*.482
        for j in range(3):
            y=.047+j*(h-.092)/2
            box(0,y,z,w*.955,.026,.024,fade(col,.055),P,.004)
        for k in (-2,-1,0,1,2):
            box(k*w*.167,h*.4,z,.018,h*.6,.024,col,P,.004)
        for k in (-1,1):
            box(k*w*.365,h-.028,z,w*.265,.052,.028,col,P,.006)
        box(0,h,z,w*1.01,.022,.043,tint(col,1.08),P,.006)
        with at((.16*w,.1,z+.014*sgn)):
            for j in range(6):spot(u(-.12,.12),u(-.034,.036),0,u(.014,.05),.009,salt,B,'z',5)
def fish(x,y,z,length,col,yaw):
    # Spindle sections, silver belly, forked tail and two real eyes.
    with at((x,y,z),yaw=yaw,roll=.03):
        rows=[]
        for q,r in [(-.51,.018),(-.36,.06),(-.14,.086),(.12,.096),(.31,.069),(.46,.036),(.50,.009)]:
            ring0=[]
            for j in range(8):
                a=tau*j/8
                ring0.append(s.vert((q*length,sin(a)*r*length,cos(a)*r*length*1.59),
                                    tint(col,.68) if sin(a)>.35 else (0xd0d9ce if sin(a)<-.3 else 0x9dbdbd)))
            rows.append(ring0)
        bands(rows,B,True,True)
        poly([(-.48*length,0,0),(-.7*length,.03*length,.116*length),(-.653*length,0,0),(-.70*length,.025*length,-.11*length)],0x7e9d9d,B)
        for sg in (-1,1):
            orb(.34*length,.016*length,sg*.081*length,.019*length,.017*length,.013*length,ink,6,3)
            orb(.345*length,.019*length,sg*.088*length,.005*length,.006*length,.005*length,salt,5,3)
            for k in range(4):
                spot((-.19+k*.108)*length,.047*length,sg*.092*length,.03*length,.012*length,0xc8d8d0,B,'z',5)
def chip(x,y,z,r,seed):
    with at((x,y,z),yaw=seed*.587,pitch=.084*sin(seed)):
        orb(0,0,0,r,.42*r,r*.78,pick([0xb5cdd0,0xc2d8d4,0xd7e4dc,0xa9c4c9]),5 if seed%3 else 6,3,L,.27)
        spot(-.12*r,.329*r,.03*r,.74*r,.25*r,0xebf0e2,B,'y',5)
def scales(x,y,z,w,d,n=8):
    for j in range(n):
        spot(x+u(-.5,.5)*w,y+u(0,.002),z+u(-.5,.5)*d,u(.007,.019),u(.005,.013),pick([0xb8c9c6,0xdbcbc5,0xe0d8c8]),B,'y',6)
def bead(x,y,z,r=.007):
    orb(x,y,z,r,r*1.42,r*.73,0xb7d1cf,7,4,L)
def stone():
    # Three-layer worn granite top: continuous bevel, crown dimmed away from seated middle, speckled edge.
    x,z=.25,10.80
    with at((x,0,z)):
        for i in (-1,1):
            with at((.43*i,0,0),yaw=.012*i):
                box(0,.029,0,.324,.059,.48,0x666e67,G,.019)
                box(0,.179,0,.266,.288,.391,0x798171,G,.025)
                box(0,.323,0,.318,.04,.424,0xa4a597,G,.01)
                for j in range(12):spot(u(-.12,.12),u(.072,.285),.197,.019,u(.006,.021),pick([0x667666,0xa9a699,0x676e67]),G,'z',5)
        # Elliptically radiused corners; longitudinal top remains stable, not a pebble scaled into a stool.
        rings=[]
        for lev,dd in [(0,.039),(.017,.016),(.047,0),(.117,.006),(.144,.026),(.154,.042)]:
            pts=[]; hw=.735-dd; hd=.252-dd; radius=.088
            for cx,cz,a0 in [(hw-radius,hd-radius,0),(-hw+radius,hd-radius,pi/2),
                                 (-hw+radius,-hd+radius,pi),(hw-radius,-hd+radius,3*pi/2)]:
                for j in range(5):
                    a=a0+j*pi/8
                    pts.append(s.vert((cx+radius*cos(a),.334+lev,cz+radius*sin(a)),tint(0xb4b2a1,.801+1.01*lev)))
            rings.append(pts)
        bands(rings,G,True,False);s.face(rings[0],G);s.face(rings[-1][::-1],G)
        for j in range(68):
            xx,zz=u(-.62,.62),u(-.177,.177)
            spot(xx,.4886,zz,u(.003,.011),u(.002,.006),pick([0x999d91,0x65716d,0xc9c8b3]),G,'y',5)
        for j in range(23):
            xx=u(-.61,.61); yy=u(.361,.434)
            spot(xx,yy,.251,u(.006,.026),u(.004,.013),pick([0x6c7871,0xa5a596,0xc0beaa]),G,'z',5)
        for j in range(4):tube([(-.66+j*.005,.409-j*.003,.244),(-.648+j*.006,.408,.244),(-.646+j*.007,.413,.245)],.0015,salt,4)
    return finish('PortA_StoneBench_1144_1344')
def make_sorting():
    # Sorting island faces the berth. Label-free, permeable objects: no fake solid grids.
    x,z=-.25,2.52
    with at((x,0,z)):
        for i in (-1,1):
            for j in (-1,1):
                box(i*1.027,.382,j*.309,.075,.765,.074,tint(0x547573,.91),P,.009)
                box(i*1.027,.025,j*.309,.109,.051,.105,0x3a4c4c,S,.008)
            box(i*1.026,.16,0,.05,.072,.627,0x436963,P,.007)
        for j in (-1,1):
            box(0,.715,j*.317,2.17,.094,.049,0x567b70,P,.006)
            box(0,.181,j*.296,2.132,.05,.041,0x506661,P,.004)
        for j in range(5):
            zz=(j-2)*.151
            box(0,.777,zz,2.31,.059,.146,fade(0xa2815d,.09),W,.01)
            for sg in (-1,1):pole(sg*1.072,zz,.8065,.003,.007,0x8b8b76,6,m=S)
        for j in range(4):
            spot(-.76+j*.448,.808, .21-.072*(j%3),.34,.13,0x85968a,H,'y',11)
        scales(-.48,.811,.23,.6,.08,10)
        # Shallow catch gutter along the near edge gives drops a destination.
        box(0,.568,.403,2.202,.016,.095,0x849695,S,.004)
        for sg in (-1,1):
            box(0,.586,.403+sg*.045,2.202,.038,.009,0x778988,S,.002)
            rod((1.028*sg,.567,.405),(1.029*sg,.62,.304),.012,iron,6,S)
    finish('PortA_SortingTable')
    # Sources 0284 and 0434 are companion designs, focused on two different real containers.
    with at((x-.711,.813,z+.009),yaw=-.035):
        crate(.64,.46,.196,0x39756f)
        for j in range(20):chip(u(-.261,.261),.112+u(-.012,.017),u(-.165,.156),u(.029,.075),j)
        fish(.014,.165,.018,.398,0x597e82,.36)
        fish(-.10,.131,-.086,.29,0x79929b,-.24)
        for j in range(14):chip(u(-.238,.238),.163+u(-.008,.024),u(-.14,.145),u(.018,.042),j+32)
        for j in range(7):bead(u(-.244,.25),u(.054,.153),.231,.004+u(0,.005))
    finish('PortA_IcedCatch_0284')
    with at((x+.012,.81,z+.025),yaw=-.04):
        cane(.302,.224,.205)
        fish(-.077,.156,.036,.295,0x7b9b98,-.29)
        for j in range(56):
            angle=u(0,tau);rad=.84*sqrt(u(0,1))
            chip(.29*rad*cos(angle),.143+u(0,.053),.207*rad*sin(angle),u(.016,.046),j+11)
        for j in range(8):bead(u(-.16,.16),.112+u(-.038,.031),.2,.0047)
    finish('PortA_FlakeBasket_0434')
    with at((x+.724,.813,z+.013),yaw=.052):
        crate(.584,.459,.196,0x5e8782)
        for j,(xx,zz,yy) in enumerate([(-.125,-.095,.097),(.117,-.112,.105),(-.108,.088,.107),(.119,.088,.1),(-.013,-.026,.194)]):
            with at((xx,yy,zz),yaw=u(-.115,.1)):
                box(0,0,0,.215,.114,.15,0xc5dada,L,.016)
                box(0,-.024,0,.19,.028,.119,0xaac5c7,B,.009)
                for i in range(4):
                    bead(u(-.073,.071),.058,u(-.045,.054),.006)
                spot(-.041,.0572,.033,.067,.018,salt,B,'y',5)
        scales(.04,.03,.138,.25,.09,7)
    finish('PortA_BlockIce_0586')
    # Left raised green crate drains through last floor slat into the metal channel.
    with at((x-.711,.808,z+.009)):
        for j in range(16):
            bead(u(-.245,.245),u(.006,.115),.236,.0049)
        tube([(.184,.02,.224),(.185,.013,.238),(.187,.007,.259),(.188,.003,.286),
              (.184,.005,.32),(.187,.002,.355),(.189,-.001,.383)],.0053,0xbcd5d6,6,L)
        bead(.189,-.012,.383,.0099)
    finish('PortA_DrainLip_0484')
    for j in range(3):
        with at((0,0,0)): bead(0,0,0,.0072+.0007*j)
        finish('PortA_Drip'+str(j),(x-.522+j*.004,.776-j*.071,z+.392))
    # Air spaces remain between the nested cane baskets; fifth basket lies mouth-down behind.
    for j in range(4):
        with at((-1.161+.011*sin(j),.012+.106*j,1.83+.011*j),yaw=.073*j):
            cane(.27-.004*j,.195-.003*j,.224)
            if j==3:
                scales(0,.034,0,.24,.111,12)
                for k in range(4):chip(u(-.092,.103),.044,u(-.075,.075),u(.014,.024),k+18)
    with at((-.63,.22,1.795),roll=pi-.031,yaw=.138):cane(.238,.18,.206)
    finish('PortA_AiryBasketStack_0234')
    # Three stackable rectangular transfer crates plus a separate open return crate.
    for j in range(3):
        with at((.05+.006*j,.014+j*.144,1.765),yaw=-.038+.023*j):
            crate(.514,.361,.205,[0x436e77,0x688b76,0x457578][j])
            if j==2:
                scales(0,.036,.04,.32,.174,13)
                spot(.087,.035,.062,.095,.029,0x86574f,B,'y',7)
        if j==0:
            with at((.05,.00,1.765)):
                bead(-.169,.026,.176,.006);spot(-.167,.002,.196,.081,.036,0x7b8270,H)
    with at((.642,.012,1.795),yaw=.124):crate(.499,.361,.186,0x708f79)
    finish('PortA_TransferCrates_0532')

def build_port_supplement():
    previous=rng.getstate()
    try:
        rng.seed(30261228)
        stone();make_sorting()
    finally:rng.setstate(previous)
