"""Tackle shop, repair apron and hanging fixtures. WG2A 2434 / 2484 / 2534 / 2734 / 2783."""
from port_mesh import *

ORIGIN=(-4.5,0.,4.3)
# Local X towards the container yard, positive Z towards the quay.
def hardware_hook(size=1.,c=iron):
    t=.0036*size
    pts=[(-.022,.003,-.065),(-.022,.003,.029)]
    for i in range(1,10):
        a=pi-pi*i/9
        pts.append((.022*cos(a),.003,.029+.022*sin(a)))
    pts.extend([(.021,.004,.012),(.013,.007,-.001)])
    tube([V(p)*size for p in pts],[t]*(len(pts)-1)+[.00027],c,5,S)
    tube([V((.017,.004,.006))*size,V((.011,.006,.011))*size],[t*.76,.00021],worn,4,S)
    ring(-.022*size,.003,-.072*size,.007*size,t*.61,c,n=8,q=4,m=S)

def float_pin(x,z,base,col,height=.17):
    k=height/.17
    lathe(x,base,z,[(0,.003,wood),(.047*k,.004,wood),(.055*k,.013,linen),
        (.077*k,.018,linen),(.086*k,.018,navy),(.09*k,.018,navy),
        (.102*k,.016,col),(.12*k,.007,col),(.123*k,.0035,salt),(.155*k,.0035,salt),
        (.156*k,.0035,coral),(.17*k,.003,coral)],col,B,9)

def shuttle(x,y,z,angle=0.):
    with at((x,y,z),yaw=angle):
        outline=[(-.111,.001,0),(-.084,.002,-.014),(.091,.002,-.014),(.111,.002,-.003),
                 (.092,.002,.014),(-.086,.002,.014),(-.111,.001,0)]
        tube(outline,.0045,pine,5)
        rod((-.06,.002,0),(.105,.002,0),.003,oak)
        for j in range(5):
            a=j*.005-.04
            rod((a,.007,-.017),(a+.005,.007,.017),.0026,linen,5)

def spool(x,y,z,r=.075,col=linen):
    lathe(x,y,z,[(0,r,bark),(.12*r,r,oak),(.16*r,.68*r,oak),
          (.18*r,.87*r,col),(1.43*r,.84*r,col),(1.44*r,r,wood),(1.58*r,r,pine),
          (1.6*r,.28*r,pine),(1.61*r,.26*r,tar)],col,B,13,sm=False)
    for j in range(4):ring(x,y+(.26+j*.33)*r,z,.85*r,.05*r,fade(col),n=10,q=4)
    tube([(x,y+.46*r,z+.8*r),(x+r,y+.22*r,z+1.2*r),
          (x+r*1.22,y+.008,z+r),(x+r*1.4,y+.005,z+.9*r)],.0023,col,4)

def ball(x,y,z,r,col):
    orb(x,y+r,z,r,r,r,col,11,7)
    for j in range(5):
        with at((x,y+r,z),yaw=j*.82,pitch=.3+j*.22):
            ring(0,0,0,r,.003,fade(col,.13),n=12,q=4)

def casket(number):
    """Individual hinge construction, open interior and working-size contents."""
    metal=number in (2534,2734)
    w,d,h=(.44,.31,.073) if metal else (.48,.33,.103)
    m=S if metal else W
    color={2534:0x8a4735,2734:0x5a766a,2434:0xbb7549,2484:0x995d36}[number]
    thick=.009 if metal else .018
    mid=tint(color,.69)
    box(0,.009,0,w,.017,d,mid,m,b=.006)
    box(0,.018,0,w-thick*2,.005,d-thick*2,0x806858 if not metal else 0xb6a184,F,.003)
    for j in (-1,1):
        box(j*(w-thick)/2,h/2,0,thick,h,d,color,m,.003)
        box(0,h/2,j*(d-thick)/2,w-thick*2,h,thick,color,m,.003)
        rod((-w/2,h,j*d/2),(w/2,h,j*d/2),.004,pine if not metal else worn,5,S)
        rod((j*w/2,h,-d/2),(j*w/2,h,d/2),.003,oak if not metal else worn,5,S)
        for side in (-1,1):
            x=j*(w/2-thick-.014)
            rod((x,h/2,d/2-.004),(x,h/2,d/2+.004),.005,darkrust,6,S)
            if metal:
                spot(x*.99,h*.58,d/2+.0006,.046,.024,tint(rust,.76),S,'z')
                box(j*(w/2-.009),h*.24,side*(d/2-.009),.02,h*.49,.021,rust,S,.004)
        rod((.13*j-.024,h-.004,-d/2),(.13*j+.024,h-.004,-d/2),.007,tin,9,S)
    flecks(0,h*.5,d/2+.0008,w*.91,h*.76,19,rust if metal else salt,size=.011)
    flecks(0,h*.77,d/2+.00093,w*.97,h*.31,35,salt,size=.004)
    # Rounded clasp with a narrow insertion slot and pin.
    box(0,h*.66,d/2+.003,.045,.029,.008,ochre if not metal else worn,S,.003)
    box(0,h*.69,d/2+.0073,.022,.009,.002,ink)
    angle={2434:.97,2484:1.18,2534:1.03,2734:1.27}[number]
    with at((0,h,-d/2),pitch=-angle):
        box(0,0,d*.5,w,.014,d,color,m,.006)
        box(0,-.0075,d*.5,w-.046,.007,d-.04,0xbfa078 if not metal else 0x82705f,m,.003)
        for j in (-1,1):
            box(j*(w/2-.011),-.01,d*.5,.017,.018,d,mid,m,.004)
            box(0,-.01,d*.5+j*(d/2-.009),w,.018,.018,mid,m,.004)
        for j in range(15):
            spot(u(-.17,.17),-.01171,u(.025,d-.023),u(.004,.029),u(.004,.016),fade(darkrust,.27),B,'y')
        box(0,-.018,d-.011,.044,.025,.026,ochre,S,.004)
    if number==2434:
        box(-.036,.056,-.073,.35,.069,.121,0x9b6b40,W,.011)
        for i,c in enumerate([ochre,coral,sea,red,jade,ochre,coral]):
            float_pin(-.18+i*.047,-.04,.088,c,.177-.017*(i%3))
        for i,c in enumerate([ochre,salt,sea]):
            spool(-.139+.12*i,.021,.074,.049,c)
        spool(.166,.021,.012,.044,linen)
    elif number==2484:
        for i in range(3):
            box(-.185+i*.092,.062,-.02,.012,.084,.22,oak,W)
            for j in range(3):
                with at((-.139+i*.092,.024,-.079+j*.076),yaw=.25+u(-.13,.15),pitch=.03):
                    orb(0,.018,0,.021,.018,.029,pick([iron,ink,worn]),8,5,S)
                    ring(0,.018,-.033,.007,.0024,worn,'z',9,4,S)
        shuttle(.134,.027,0,pi/2+.08)
        shuttle(.176,.032,0,pi/2-.04)
        for i in range(6):
            ring(-.155+i*.046,.026,.12,.012,.003,tin,n=9,q=4,m=S)
    elif number==2534:
        for row in range(2):
            for i in range(6):
                with at((-.155+i*.063,.022,-.049+row*.118),yaw=.045+u(-.07,.07)):
                    hardware_hook(.81,pick([ink,worn,darkrust]))
        spool(.31,.0,.031,.063,linen)
    else:
        box(0,.046,0,w-.017,.052,.008,iron,S)
        for i in (-1,1):
            box(.071*i,.046,0,.008,.052,d-.014,iron,S)
        for row in range(2):
            for i in range(3):
                x=(i-1)*.142
                z=-.058+.134*row
                spot(x,.0215,z,.11,.07,0x75604c,H)
                for k in (-1,1):
                    with at((x+k*.029,.023,z),yaw=u(-.17,.17)):
                        hardware_hook(.71+row*.125,pick([iron,ink,darkrust]))
    flecks(0,.0219,0,w*.91,d*.8,20,linen,'y',.005)

def tackle():
    with at(ORIGIN,yaw=pi/2):
        for x,num,angle in [(-1.43,2534,.07),(-.44,2434,.0),(.45,2484,-.065),(1.37,2734,.105)]:
            with at((x,.93,.182),yaw=angle):
                casket(num)
        # Wooden line spools, hanging corks, loose twine and folded nets on the rack.
        for i in range(4):
            spool(-1.79+i*.18,1.245,-.454,.058+.007*(i%3),[ash,salt,sea,sand][i])
        shuttle(-1.22,1.264,-.312,.06)
        ball(.88,1.247,-.402,.116,rope)
        ball(.684,1.247,-.407,.081,linen)
        for j in range(3):
            with at((.78+.081*j,1.26,-.275)):
                hardware_hook(.9)
        for j in range(2):
            x0=-1.06+j*2.45
            y0=2.15
            def bead(t):
                return x0+.58*t,y0-(.37+j*.04)*sin(pi*t),-.336+.032*sin(t*2*pi)
            tube([bead(k/18) for k in range(19)],.006,rope,5)
            for i in range(7):
                p=bead(.105+i*.131)
                col=pick([coral,orange,linen,ochre]) if not j else pick([wood,oak,pine])
                orb(*p,.052,.058,.054,col)
                for h in range(4): spot(p[0]+u(-.023,.023),p[1]+u(-.03,.03),p[2]+.05,.013,.008,salt,B,'z',5)
            for xx in (x0,x0+.58):
                rod((xx,y0,-.59),(xx,y0,-.314),.011,iron)
                ring(xx,y0,-.336,.021,.007,rope,'z',10,4)
                for t in (-1,1):
                    tube([(xx,y0,-.336),(xx+t*.014,y0-.065,-.316),
                          (xx+t*.037,y0-.084,-.3)],.0028,rope,4)
        for xx in (-.85,-.73,-.61):
            with at((xx,1.57,-.35),pitch=-pi/2):
                hardware_hook(1.44)
        shuttle(-.699,1.261,-.352)
        for k in range(3):
            orb(-.69+.14*k,1.307,-.46,.056,.057,.059,pick([chalk,orange]),8,5)
        # A slatted mesh tray, split corner and blistering whitewash.
        with at((.157,1.245,-.428)):
            box(0,.016,0,.567,.032,.274,bark,W)
            for j in (-1,1):
                box(.268*j,.085,0,.034,.17,.27,wood,W,.01)
                box(0,.078,.139*j,.57,.156,.023,sea,W,.008)
            for i in range(3):
                def strip(a,b):
                    return (.467*(a-.5),.118+.041*i+.021*sin(10*a+2*b+i),.234*(b-.5))
                woven(strip,10,6,.0053,pick([jade,mint,sand]))
            flecks(0,.086,.151,.514,.121,52,linen,size=.015)
            poly([(.235,.15,.1514),(.219,.071,.1514),(.224,.147,.1514)],bark)
        for i in range(4):
            ring(2.263+i*.13,1.271,-.376,.05,.013,pick([darkrust,rust,iron]),n=12,q=5,m=S)
            box(2.26+i*.13,1.25,-.547,.092,.045,.072,fade(rust,.23),S,.01)
        for i in range(3):
            rod((2.41+.07*i,1.25,-.311),(2.478+.07*i,1.255,-.332),.012,iron,6,S)
        flecks(2.45,1.246,-.39,.61,.3,22,sand,'y',.017)
    finish('Near_Tackle_2434_2484_2534_2734')

def repair_net():
    with at((-2.97,.013,7.62),yaw=.22):
        def fn(i,j):
            return ((i-.5)*1.52+.064*sin(8*j+2*i),.024+.014*cos(19*i+2*j)+.006*sin(15*j)+.06*i**7,
                    (j-.5)*1.24+.054*sin(11*i+.12*j))
        holes={(12,4),(13,5),(13,3),(14,4),(15,3),(16,2),(17,1),(16,0)}
        woven(fn,20,16,.0069,0x7f9d8c,holes)
        for i,j in list(sorted(holes))[:6]:
            p=V(fn(i/20,j/16))
            for k in range(4):
                tube([p,p+V((.025,.014,-.025)),p+V((.06+u(-.019,.019),.002,u(-.081,-.038)))],
                      [.0024,.0015,.0005],sand,4)
        for j in range(20):
            p=V(fn(rng.randrange(20)/20,1))
            tube([p,p+V((.013,.022,.041)),p+V((.052,.025,.069))],.0028,linen,4)
        for j in (0,1):
            x,y,z=fn(j,1-j)
            orb(x,.111,z,.118,.114,.119,orange if j else 0xc8ac62,12,7)
            ring(x,.119,z,.118,.009,salt,n=14)
            ring(x,.225,z,.026,.007,ash,'z',10)
        for j in range(56):
            x,y,z=fn(u(.025,.99),u(.025,.98))
            spot(x,y+.004,z,u(.014,.04),u(.012,.029),pick([ash,salt,shell,linen]),S)
        for j in range(8):
            x,y,z=fn(u(.1,.95),u(.1,.9))
            spot(x,.001,z,.14,.19,fade(muddy,.24),G)
            for k in range(2):
                tube([(x+.04*sin(i*.85+k)+i*.011,.018+.012*cos(i*.75),z+i*.032) for i in range(7)],
                     [.008,.01,.006,.015,.011,.008,.001],fade(weed,.28),4)
    finish('RepairNet_2783')

def shop():
    with at(ORIGIN,yaw=pi/2):
        # Timber shed on concrete plinth. Different roof pitches and a shallow arcade.
        box(0,.083,-1.36,7.16,.166,4.13,0x87796a,G,.033)
        box(0,1.79,-3.336,7.,3.58,.15,linen,P)
        for j in (-1,1):
            box(j*3.42,1.46,-1.42,.15,2.92,3.88,linen,P)
            box(j*3.47,.59,-1.42,.11,.86,3.88,sea,P)
            for i in range(8):box(j*3.53,1.54,-3.26+i*.526,.06,2.82,.055,wood,W)
            poly([(j*3.45,2.9,-3.34),(j*3.45,2.9,.54),(j*3.45,3.92,-1.4)],linen,P)
        for x in (-3.36,-2.126,2.126,3.36):
            box(x,1.46,.55,.156,2.92,.15,0x704631,W,.017)
            box(x,.155,.55,.266,.31,.276,0x8c877b,G,.033)
            rod((x,2.04,.51),(x,2.524,1.41),.049,bark,6,W)
            for yy in (.25,2.348):
                box(x,yy,.55,.17,.07,.17,iron,S)
        box(0,2.621,.59,7.16,.35,.18,wood,W,.024)
        box(0,2.864,.55,7.3,.196,.26,bark,W,.019)
        for j in range(5):
            box(0,3.014+j*.137,.311-j*.332,6.96,.131,.093,fade(linen),W)
        for x in (-.934,.934):
            rod((x,2.939,1.52),(x,3.671,1.52),.027,navy)
            rod((x,3.114,.29),(x,3.384,1.52),.024,navy)
        for side in (-1,1):
            with at((0,3.35,-1.416+side*1.279),pitch=side*.405):
                box(0,0,0,7.66,.131,2.84,navy,P)
                for j in range(35):
                    x=(j-17)*.216
                    box(x,.076,0,.215,.029,2.86,fade(sea,.14),P)
                    box(x-.099,.102,0,.029,.046,2.9,0x70ada3,P)
                box(0,-.027,side*1.4,7.735,.19,.09,navy,P)
        rod((-3.92,3.978,-1.416),(3.92,3.978,-1.416),.124,sea,9,P)
        # Warehouse shelves and uprights, service shutters.
        for i in range(30):
            box(-3.28+i*.226,1.46,-.687,.221,2.54,.074,fade(0x426661),W)
        for i in range(6):
            box((i-2.5)*1.32,1.374,-.477,.061,2.45,.461,wood,W,.008)
        for yy in (.542,1.202,1.663,2.268):
            box(0,yy,-.461,6.72,.086,.448,oak,W,.012)
            box(0,yy-.025,-.232,6.72,.051,.026,bark,W)
        for i in range(16):
            x=-3.04+i*.411
            for y in ((.587,2.311,1.706) if i in (0,1,2,3,13,14,15) else (.587,2.311)):
                box(x,y+.091,-.446,.366,.182,.324,fade(pick([wood,bark,sea,ochre])),W,.012)
                box(x,y+.102,-.274,.126,.034,.011,iron,S)
        for i in range(4):
            x=(i-1.5)*1.05
            box(x,.535,.134,1.041,.736,.76,0x436f68,W)
            box(x,.54,.516,.942,.632,.035,0x284842,W)
            for j in range(6):
                box(x+(j-2.5)*.141,.541,.541,.136,.568,.044,fade(sea),W,.007)
        box(0,.849,.135,4.32,.134,.843,oak,W,.013)
        for j in range(4):
            box(0,.924,-.188+j*.207,4.36,.012,.203,fade(pine),W)
        box(0,.861,.56,4.381,.06,.052,bark,W)
        for x in (-2.84,2.864):
            for i in range(5):
                box(x+.028*sin(i),.268+i*.208,-.05,.814,.192,.642,fade(pick([wood,ash,sea])),P,.019)
                box(x,.298+i*.208,.28,.205,.061,.034,0x2c4046,P,.012)
        # Draped canvas awning with wired seam and imperfect scallops.
        for i in range(16):
            c=0xdcb887 if i%2 else 0xa94d38
            def shade(a,b):
                q=(a+i)*.448-3.584
                return (q,2.946-.431*b-.073*sin(pi*b)+.024*sin(a*pi),.719+1.146*b)
            def edge(a,b):
                x,y,z=shade(a,1.)
                return x,y-b*(.138+.066*sin(pi*a)),z+b*.027+.027*sin(a*pi)
            cloth(shade,4,5,c)
            cloth(edge,6,1,c)
            tube([edge(k/6,1.) for k in range(7)],.0087,rope,4)
        for j in (-1,1):
            rod((j*3.36,2.78,.6),(j*3.36,2.46,1.84),.042,iron,7)
            rod((j*3.36,2.15,.63),(j*3.36,2.46,1.63),.034,iron,7)
        rod((-3.62,2.459,1.811),(3.62,2.459,1.811),.052,navy,9)
        # Sea-green enamel ellipse and split-tail fish, no fictitious business name.
        for x in (-.743,.743):
            rod((x,3.51,-.818),(x,3.51,1.519),.042,bark)
        orb(0,3.438,1.52,1.35,.507,.057,navy,24,14)
        ring(0,3.438,1.55,1.305,.031,rope,'z',38,6,B,.36)
        poly([(-.795,3.386,1.589),(-.55,3.549,1.589),(-.11,3.651,1.589),(.46,3.45,1.589),
              (.811,3.603,1.589),(.672,3.396,1.589),(.82,3.161,1.589),(.463,3.302,1.589),
              (-.017,3.183,1.589),(-.476,3.241,1.589)],linen)
        spot(-.49,3.42,1.592,.104,.104,ink,B,'z',12,.02)
        for j in range(3):
            tube([(-.29+j*.129,3.55,1.593),(-.36+j*.129,3.382,1.593),(-.29+j*.129,3.241,1.593)],.016,sea,5)
        for x in (-2.661,2.661):
            pole(x,1.269,2.234,.422,.019,ink)
            lathe(x,2.184,1.269,[(0,.164),(.036,.161),(.119,.065),(.157,.054)],jade,P,15)
            orb(x,2.169,1.269,.081,.063,.081,linen,10,6,E)
        # Three stations for hand-tied cordage on the shop floor.
        for i in range(3):
            x=-3.21+.46*i
            coil(x,.024,1.03,.174,.027,fade(rope,.19),4)
            tube([(x,.018,.826),(x,.188,.851),(x,.228,.949),(x,.23,1.133),(x,.185,1.214),(x,.031,1.223)],.014,navy,6,F)
        for i in range(7):
            x=-3.31+.11*i
            path=[(x+.093*sin(j*.81+i),.023,1.26+j*.066) for j in range(8)]
            tube(path,.013,fade(rope,.22),5)
            for j in range(3):
                tube([path[-1],(path[-1][0]+u(-.06,.06),.017,1.794+u(-.04,.095))],[.004,.001],sand,4)
    finish('QuayTackleShop_2781')
    tackle()
    repair_net()

