"""A4 Shore/Racks, standalone incremental workshop for exact V15.
All coordinates in original glTF (x,height,z) metres. No existing mesh changed.
Use the original port_mesh API and old materials; names record original eligible IDs.
"""
from port_mesh import *
from math import sin,cos,tau,pi
def weather_wood(x,y,z,w,h,d,col=0x987954):
    box(x,y,z,w,h,d,fade(col,.12),W,.009)
    for k in range(3):spot(x+u(-.32,.32)*w,y+h/2+.001,z+u(-.35,.35)*d,u(.19,.37)*w,.014*max(d,.3),fade(bark),B,'y',5)
def rope_tie(x,y,z,r=.032):
    for k in range(2):ring(x,y+k*.022,z,r,.008,rope,'y',10,4)
def buoy():
    for n,world in enumerate([(10.83,-1.10,7.86),(12.72,-1.10,-2.69)]):
        # Oil-dark float skirt, actual symmetric tapered cylinder and red/white stripes.
        lathe(0,0,0,[(-.25,.252),( -.15,.33),(.05,.345),(.15,.32)],0x623d32,P,16,sm=False)
        lathe(0,0,0,[(.15,.32),(.40,.31),(.43,.28)],0xc1b8a3,P,16,sm=False)
        lathe(0,0,0,[(.43,.28),(.61,.26),(.69,.22)],red,P,16,sm=False)
        for yy in (.11,.432,.63):
            ring(0,yy,0,.319 if yy<.2 else .271 if yy>.6 else .284,.012,worn,n=16,q=5,m=S)
        for sg in (-1,1):
            pole(sg*.135,.0,.689,.52,.020,iron,8,m=S);rod((sg*.135,.74,0),(0,1.235,.02),.017,rust,7,S)
        rod((-.157,1.198,0),(.157,1.198,0),.018,iron,7,S)
        box(0,1.10,.041,.25,.158,.024,0x394d4c,S,.007)
        stencil('31' if n==0 else '32',0,1.104,.056,.085,linen)
        box(0,1.266,0,.076,.105,.074,0xc65740,P,.012)
        ring(0,1.33,0,.043,.008,worn,n=10,q=4,m=S)
        # Independent safety ring and visible catenary disappearing below surface, never mooring tie.
        ring(0,-.22,0,.09,.019,darkrust,'x',12,5,S)
        for k in range(5):
            ring(-.031*k,-.27-.100*k,.018*k,.055,.012,iron,'x' if k%2 else 'z',10,4,S,stretch=1.45)
        for k in range(9):
            a=u(0,tau)
            with at(yaw=a):spot(.01,u(.16,.58),.312 if k<5 else .27,u(.021,.084),.026,fade(rust),B,'z',6)
        finish('PortA4_AnchorMark'+str(n)+'_0340',world)
def debris_piece(t,x,z,sc=1):
    if t%3==0:
        with at((x,.017,z),yaw=t*.67):
            poly([(-.072,0,-.024),(-.032,-.005,.036),(.064,.004,.032),(.091,0,-.012),(.026,.006,-.049)],0xb5a477 if t%2 else linen,B)
            for i in range(2):spot(-.025+i*.037,.004,.015,.039,.009,fade(sand),B)
    elif t%3==1:
        with at((x,.021,z),yaw=t*.44):
            box(0,0,0,.102*sc,.021,.074*sc,0xbcc6bd if t%2 else 0x778c85,B,.009)
            spot(0,.012,0,.05,.024,0x60756e,B)
    else:
        with at((x,.01,z),yaw=t*.47):
            poly([(-.081,0,-.005),(-.025,.013,-.026),(.058,.019,-.012),(.096,.003,.013),(.022,-.004,.031)],0x797b42,B)
            rod((-.072,.008,-.002),(.085,.006,.014),.0025,0xa19267,4)
def litter():
    # Keep a tiny residual physically present after cleanup; other pieces come back sequentially.
    for k in range(6):debris_piece(k,-.19+.079*k,.04*sin(k*1.4),.77+(.04*k))
    finish('PortA4_ResidualLine_0489',(3.63,-1.065,-10.18))
    for j in range(4):
        for k in range(7):debris_piece(j*7+k,u(-.155,.155),-.224+k*.073+u(-.012,.012),u(.69,1.12))
        finish('PortA4_CleanableDrift'+str(j)+'_0489',(3.74+.08*sin(j),-1.065,-10.18-.58+.37*j))
def marker_posts():
    for z,num in [(-3.53,'17'),(-7.04,'18'),(-11.08,'19')]:
        x=2.83
        box(x,.032,z,.167,.065,.171,0x8b8d80,G,.017)
        pole(x,z,.058,.099,.063,darkrust,10,m=S)
        for i in range(6):pole(x,z,.15+i*.141,.144,.038,linen if i%2 else red,9,m=P)
        pole(x,z,.992,.038,.040,rust,10,m=S)
        with at((x-.034,.922,z),yaw=-pi/2):
            box(0,.04,0,.164,.144,.021,bark,W,.011)
            box(0,.04,.013,.142,.122,.008,0xb9b590,P,.008)
            stencil(num,0,.039,.019,.069,0x465b59)
        for i in range(6):
            a=tau*i/6
            with at((x,.07+.046*(i%3),z),yaw=a):spot(.04,0,.002,.021,.013,fade(rust),B,'z',5)
    finish('PortA4_BreakwaterMarkers_0490')
def frame_rack(x,z,span,ground,top,col=0x886d4c):
    for sg in (-1,1):
        zz=z+sg*span/2
        box(x,(ground+top)/2,zz,.105,top-ground,.105,fade(col),W,.011)
        # Lower pole in wet mud and cross-brace, rather than floating legs.
        rod((x,ground+.19,zz),(x+.29,ground+.025,zz+.13*sg),.041,bark,7,W)
        box(x,ground+.055,zz,.12,.20,.13,0x6d6550,W,.009)
        rope_tie(x,top-.087,zz)
    rod((x,top,z-span*.56),(x,top,z+span*.56),.053,col,8,W)
    for sg in (-1,1):rod((x,top-.29,z+sg*span*.49),(x,top-.033,z+sg*span*.32),.018,wood,6,W)
def net_patch(w,h,kind=0,offset=0):
    nx,ny=(14,12) if not kind else (10,9)
    def pt(a,b):
        edge=(a-.5)*w+offset
        yy=-h*b+.038*sin(pi*a)*b*b
        xx=.03*sin(tau*a+3*b)+.07*sin(pi*b)*sin(pi*a)
        return xx,yy,edge+.021*sin(11*b+5*a)*b
    for i in range(nx+1):
        a=i/nx;points=[pt(a,j/ny)for j in range(ny+1)]
        if kind and i in (0,3,8):points=points[0:ny-1]
        tube(points,.0038 if not kind else .0043,fade(0x817b61,.18),4)
    for j in range(ny+1):
        b=j/ny;points=[pt(i/nx,b)for i in range(nx+1)]
        if kind and j in (5,8):points=points[1:-1]
        tube(points,.0041,fade(0x8d8b73,.17),4)
    for i in range(0,nx+1,3):
        a=i/nx;xx,yy,zz=pt(a,0)
        orb(xx,yy-.025,zz,.042,.051,.048,pick([coral,linen,0xaaa078]),8,4,B,.14)
        ring(xx,yy-.025,zz,.025,.005,rope,'x',8,4)
    for i in range(5):
        a=u(.03,.96);xx,yy,zz=pt(a,1)
        tube([(xx,yy,zz),(xx+.026*u(-1,1),yy-u(.04,.09),zz+.016)],[.004,.001],sand,4)
def drying_net():
    x,z,top=5.65,9.55,.62
    frame_rack(x,z,1.46,-1.17,top)
    for sg in (-1,1):rod((x+.02,top-.70,z+sg*.72),(x+.28,top-.81,z+sg*.78),.026,bark,7,W)
    finish('PortA4_RackFrame_2288')
    net_patch(1.35,1.02)
    finish('PortA4_WindNet_2288',(x,top-.021,z))
def dried_fish(x,y,z,n):
    # Actual flattened split fish body, flesh/back palette, gill marks and forked tail.
    with at((x,y,z),roll=u(-.07,.07),yaw=u(-.16,.16)):
        size=u(.23,.34);half=size*.32
        rows=[]
        for a in range(7):
            u0=a/6-.5; width=half*max(.12,sin(pi*a/6)**.67)
            yy=size*u0
            rows.append([s.vert((.013*cos(k*tau/8)*(1-abs(u0)),yy,width*sin(k*tau/8)),0x96754b if k%2 else 0xb8945f)for k in range(8)])
        bands(rows,B,True,True)
        poly([(0,-size*.48,0),(0,-size*.77,half*.76),(.004,-size*.67,0),(0,-size*.76,-half*.72)],bark,B)
        for side in (-1,1):
            for k in range(4):rod((side*.014,-size*.31+k*.046,0),(side*.013,-size*.36+k*.048,half*.53),.0022,sand,4)
            orb(side*.015,size*.34,.018,.0055,.006,.006,ink,5,3)
        tube([(0,size*.48,0),(0,size*.5,.012),(0,size*.56,.012)],.0025,rope,4)
def fish_screen():
    x,z,top=6.06,11.22,.68
    frame_rack(x,z,1.28,-1.24,top,0x8d7b5c)
    for zz in (z-.64,z+.64):rod((x,top-.94,zz),(x,top-.94,z-zz+z),.032,bark,7,W)
    finish('PortA4_FishDryFrame_2386')
    # Small coarse net as screen, fish on independent suspended cords.
    for i in range(9):
        zz=-.52+i*.13
        tube([(0,0,zz),(.013,-.52,zz),(.019,-.94,zz)],.0033,0x8d8368,4)
    for j in range(8):
        yy=-.11*j;tube([(0,yy,-.54),(.025,yy,0),(0,yy,.54)],.0033,0xb6a17e,4)
    for i in range(7):dried_fish(-.036,-.26-.08*(i%2),-.46+.152*i,i)
    for i in range(3):dried_fish(-.038,-.67,-.36+i*.32,i+9)
    finish('PortA4_WindFish_2386',(x,top-.026,z))
    # Low bamboo carrying tray near the rack, open rim and slats.
    with at((5.86,-.78,11.95)):
        for j in range(8):box(0,.01,-.19+j*.048,.40,.022,.031,wood,W,.006)
        for j in range(4):ring(0,.03+j*.03,0,.22,.010,fade(oak),n=16,q=4,stretch=.82)
        for j in range(12):
            a=j*tau/12;rod((.18*cos(a),.02,.14*sin(a)),(.216*cos(a),.13,.18*sin(a)),.009,wood,5,W)
    finish('PortA4_DryingTray_2386')
def rope_drying():
    x,z,top=6.45,13.12,.51
    for sg in (-1,1):
        zz=z+sg*.69
        pole(x,zz,-1.11,top+1.11,.055,wood,8,m=W);rope_tie(x,top-.043,zz)
    line((x,top,z-.72),(x,top,z+.72),.016,rope,.06,12,B)
    finish('PortA4_RopeFrame_2436')
    for k,ofs in enumerate([-.38,.36]):
        net_patch(.58,.68+.17*k,1,ofs)
        for i in range(2):ring(0,.016,ofs-.23+.46*i,.025,.007,rope,'x',8,4)
    finish('PortA4_WindStrips_2436',(x,top-.065,z))
def spare_floats():
    # Actual blank canvas and old hollow floats, distinct from hanging net weights.
    x,z=1.03,-2.95
    with at((x,0,z)):
        def rag(a,b):return (-.38+.76*a,.014+.018*sin(11*a+7*b),-.29+.58*b+.022*cos(9*a))
        cloth(rag,12,9,0x817766,F,True)
        for j in range(13):
            xx=(j%4-1.5)*.153+u(-.035,.035);zz=(j//4-1.4)*.146+u(-.019,.028);yy=.055 if j<10 else .139
            with at((xx,yy,zz),yaw=u(0,tau),roll=u(-.31,.32)):
                # Real through-hole; flattened oblong molded float.
                ring(0,0,0,.054,.039,pick([0xbb7960,0xaca693,0xd5be9e]),'x',12,5,stretch=1.18)
                for k in range(2):ring(0,0,0,.050+k*.032,.004,worn,'x',10,4)
                if j%3==0:line((-.024,.025,0),(-.071,.002,.131),.006,rope,.018,7)
        for k in range(11):spot(u(-.34,.34),.016,u(-.24,.24),.018,.014,fade(sand),B)
    finish('PortA4_SpareFloats_0438')
def table_rag():
    # Supporting detail on the actual already-installed A1 sorting table, not a second table.
    with at((.88,.803,2.48)):
        def rag(a,b):return (.012+.128*a-.019*sin(15*b),-.34*b+.009*sin(8*a+11*b),-.10+.23*a+.021*cos(4*b))
        cloth(rag,11,12,0x9c8768,F,True)
        for j in range(9):
            p=rag(j/8,1);tube([p,(p[0]+.008,p[1]-.021,p[2]+u(-.012,.012))],[.003,.0005],sand,4)
    finish('PortA4_TableRag_0334')
def readable_register():
    # Original 3207 is partly behind the working fender. Repeat the exact fictional number on a clear hull band.
    # Real raised stencil facets only; attached to the original Trawler at runtime.
    with at((-.40,.715,1.324)):
        box(0,0,-.007,.53,.202,.014,0x264a49,P,.004)
        stencil('3207',0,0,.003,.16,linen)
    finish('PortA4_ReadableRegister_0081',(7.74,-1.10,2.35))
def build():
    saved=rng.getstate()
    try:
        rng.seed(20261229041)
        buoy();litter();marker_posts();drying_net();fish_screen();rope_drying();spare_floats();table_rag();readable_register()
    finally:rng.setstate(saved)
