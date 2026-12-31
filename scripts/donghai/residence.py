"""Affiliated courtyard, guard room and apartment. Run after surfaces.py, with Blender 4.5."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from studio import *
from hall import booth, mail, board
from garden import tree, shrub, planter, seat, gutter, lightpost
from interiors import bed, living, shell, upper

setup('东海市 · 梧桐树下的院落（候选）')

def bedside():
    # wg2a 0042, 0243, 2349, 2399, 2449. The empty shelf is open at the front.
    base=node('Bedside',(-2.47,0,-4.845))
    m=Mesh('Dovetail',parent=base)
    b=m.box
    for i in [-1,1]:
        for j in [-1,1]:
            m.rod((.321*i,.018,.203*j),(.327*i,.134,.21*j),.024,walnut,'wood',10,.039)
        b(.36*i,.331,0,.041,.462,.483,0xac6943,'wood',.005)
        b(.355*i,.33,.243,.03,.468,.013,0xc5814c,'wood',.002)
    for y in [.106,.314,.562]:
        b(0,y,0,.72,.032,.48,honey,'wood',.005)
    b(0,.325,-.232,.7,.46,.018,walnut,'wood')
    b(0,.57,0,.812,.054,.535,0xb87950,'wood',.009)
    b(0,.575,.266,.784,.014,.004,0xeeb574,'wood')
    for j in range(3):
        w=.31-.017*j
        z=.067+j*.014
        with m.transform((-.092,.144+.042*j,z),yaw=.1-.13*j):
            b(0,0,0,w,.034,.28,ivory,'paper',.003)
            for s in [-1,1]:b(0,.017*s,0,w+.006,.003,.285,[jade,clay,blue][j])
    m.finish()
    m=Mesh('BedDrawer',(0,.439,.238),base)
    b=m.box
    for i in (-1,1):
        b(.316*i,0,-.199,.016,.145,.423,wheat,'wood')
        b(.277*i,0,.023,.005,.154,.002,honey,'wood')
    b(0,-.067,-.193,.629,.012,.42,honey,'wood')
    b(0,0,-.409,.63,.154,.02,honey,'wood')
    b(0,0,0,.655,.196,.044,0x975937,'wood',.009)
    b(0,0,.022,.555,.152,.006,0xc37f4e,'wood',.003)
    for x in [-.075,.075]:
        m.rod((x,0,.024),(x,0,.056),.014,brass)
    m.sweep([(-.084,-.003,.051),(-.069,0,.062),(.069,0,.062),(.084,-.003,.051)],.009,0xbd843d)
    for i in range(8):
        with m.transform((U(-.2,.2),-.032+i*.002,U(-.31,-.085)),yaw=U(-.3,.3)):
            b(0,0,0,.146,.001,.092,choose([paper,ivory,0xb6c9b8]),'paper')
    m.finish()
    m=Mesh('DarnedCloth',parent=base)
    cloth=lambda u,v:(-.383+.748*u,.601+.0022*sin(33*u+v)*cos(24*v)+.0024*sin(11*v+u),.209-.416*v+.004*sin(37*u))
    m.grid(32,19,cloth,lambda u,v: 0x9e6849 if (u-.275)**2+2.15*(v-.65)**2<.017 and v>.63 else (0xcc8b62 if min(u,v,1-u,1-v)<.045 else 0xf6d9a6),'fabric')
    for i in range(2):
        m.sweep([(x,y+.002,z) for x,y,z in [cloth(k/64,.057+i*.028) for k in range(65)]],.0011,jade,'fabric',5)
    for j in range(78):
        x,y,z=cloth((j+.3)/78,0)
        m.rod((x,y,z),(x+U(-.004,.004),y-.003,z+U(.006,.018)),.0012,ivory,'fabric',4)
    m.finish()
    # Weighted foot, fabric lead, a hinged gooseneck, brass lampholder and 32 sewn pleats.
    m=Mesh('EnamelLamp',parent=base)
    with m.transform((-.202,.607,-.063)):
        m.turn(0,0,0,[(0,.001),(.003,.105),(.01,.113),(.022,.112),(.03,.104),(.037,.07),(.043,.028),(.059,.019),(.061,.001)],jade,'paint',40)
        for r,h in [(.106,.026),(.11,.009),(.03,.043)]:m.ring(0,h,0,r,.0026,brass,'metal','xz',40)
        for j in range(23):
            a=U(.25,3.11);r=U(.076,.097)
            # Chips follow the conical foot instead of standing proud of it.
            m.grid(3,1,lambda u,v:((r+v*.0022)*cos(a+u*.08),.0373-(r+v*.0022-.07)*.206,(r+v*.0022)*sin(a+u*.08)),choose([0x817862,slate,0xb17d55]),'paint')
        m.rod((.05,.034,.059),(.05,.054,.059),.009,ivory,'glaze')
        m.rod((0,.055,0),(0,.308,0),.012,brass)
        m.turn(0,.05,0,[(0,.018),(.022,.025),(.035,.023),(.041,.017),(.067,.013)],ink,'paint')
        m.sweep([(0,.286,0),(0,.335,0),(.015,.37,0),(.041,.385,0),(.071,.379,0),(.084,.349,0)],.0102,brass,'metal',14)
        m.turn(.084,.315,0,[(0,.031),(.015,.033),(.041,.024),(.054,.011)],ivory,'glaze')
        m.orb(.084,.296,0,.039,.055,.039,ivory,'light:table',20,12)
        for i in range(3):
            a=i*tau/3
            m.rod((.084,.337,0),(.084+cos(a)*.085,.407,sin(a)*.085),.0024,brass,'metal',6)
        def shade(u,v):
            a=u*tau
            r=.156-.074*v+.006*cos(a*32)
            return .084+cos(a)*r,.228+.184*v,-sin(a)*r
        m.grid(128,5,shade,lambda u,v:tint([0xc7884d,0xe5a860,0xffce83,0xf7ce91,0xeeae67,0xbe844c][round(v*5)],.975+.025*cos(32*tau*u)),'fabric:shade',False)
        for y,r in [(.229,.156),(.411,.082)]:m.ring(.084,y,0,r,.005,0x915739,'fabric','xz',64)
        m.sweep([(.1,.339,0),(.166,.279,0),(.213,.224,0),(.215,.155,0)],.0012,brass,'metal',6)
        for j in range(6):
            m.orb(.214,.221-.011*j,.003,.003,.004,.003,brass,'metal',6,4)
        m.orb(.215,.151,.003,.006,.011,.006,clay)
        m.sweep([(-.08,.013,-.05),(-.146,.009,-.12),(-.145,0,-.208),(-.137,-.025,-.238),(-.14,-.43,-.257)],.0041,walnut,'fabric')
    m.finish()
    m=Mesh('StoppedClock',parent=base)
    with m.transform((.195,.704,-.068),yaw=-.16,tilt=-.08):
        for x in [-.061,.061]:
            m.rod((x,-.094,.028),(.72*x,-.054,.002),.007,0x8d5338,r2=.011)
            m.rod((x,-.094,-.03),(.72*x,-.054,-.008),.007,brass,r2=.012)
        m.rod((0,0,-.04),(0,0,.03),.085,0xf7dfab,'paint',40)
        m.ring(0,0,.032,.079,.009,0x976345,'metal',n=40)
        m.ring(0,0,.032,.086,.0034,ivory,'paint',n=40)
        # Dial texture on a radial fan.
        pts=[(0,0,.032)]+[(.076*cos(tau*i/48),.076*sin(tau*i/48),.032) for i in range(48)]
        m.shape(pts,[(0,i+1,(i+1)%48+1) for i in range(48)],0xffffff,'print',False,
            [((1344+2420*x)/1536,1-(480-2420*y)/1536) for x,y,z in pts])
        for a,length,w,c in [(-.61,.041,.005,ink),(2.41,.056,.0037,ink),(-2.07,.06,.0012,clay)]:
            m.rod((0,0,.035),(-length*sin(a),length*cos(a),.0355),w/2,c,n=6)
        m.rod((0,0,.036),(0,0,.04),.005,brass)
        m.rod((0,0,.041),(0,0,.042),.073,0xcce3d6,'glass',36)
        m.box(0,.086,0,.048,.012,.029,clay,'paint',.003)
        for i in range(2):
            m.rod((.067*i-.036,0,-.042),(.067*i-.036,0,-.054),.011,brass)
    m.finish()
    m=Mesh('ChargeAndSpectacles',parent=base)
    with m.transform((.258,.613,.093),yaw=-.27):
        m.box(0,0,0,.162,.013,.078,0x415164,'metal',.006)
        m.box(0,.007,0,.152,.002,.071,0x122433,'glaze',.001)
        m.box(-.069,.0085,0,.004,.001,.013,slate)
        m.box(-.088,0,0,.017,.008,.013,paper,'paint',.002)
        m.sweep([(-.091,0,0),(-.114,-.002,-.006),(-.128,-.004,-.034),(-.121,0,-.071),(-.131,.006,-.09),(-.16,.006,-.096),(-.166,0,-.126),(-.159,-.004,-.23),(-.159,-.017,-.305),(-.159,-.43,-.32)],.0021,ivory,'paint',6)
    for k in range(4):
        m.sweep([(.038+(.061+.002*k)*cos(i*tau/32),.61+.004*k,.142+.032*sin(i*tau/32+.04*k)) for i in range(32)],.002,0xe0c99a,'paint',6,False,True,True)
    m.box(.101,.618,.139,.014,.022,.013,0x525042,'fabric',.002)
    m.rod((.017,.627,.171),(.077,.612,.192),.002,ivory,'paint',6)
    m.box(.086,.612,.193,.022,.01,.012,0xceb78f,'paint',.002)
    m.box(.102,.612,.193,.011,.005,.009,0x828b80,'metal')
    with m.transform((-.165,.621,.123),yaw=.157,tilt=-.9):
        for side in (-1,1):
            m.sweep([(side*.034+cos(tau*j/28)*.028,.018*sin(tau*j/28),0) for j in range(28)],.0012,walnut,'metal',6,False,True,True)
            m.sweep([(.063*side,0,0),(.066*side,0,-.004),(.061*side,.002,-.009),(-.04*side,.004,-.018),(-.057*side,-.006,-.018)],.0015,0x6d4633,'paint',6)
        m.sweep([(-.006,.002,0),(0,.006,0),(.006,.002,0)],.0016,brass)
    m.finish()

def courtyard():
    m=Mesh('Courtyard')
    b=m.box
    b(0,-.142,0,30,.25,28,0xa19f8d,'stone')
    for i in range(-9,10):
        for j in range(-1,13):
            x=i*1.125+j%2*.5625
            z=j*1.04+.532
            if j<0 and -5.75<x<4.8: continue
            b(x,-.025,z,1.119,.05,1.034,tint(0xc4bca8,U(.90,1.05)),'stone')
    for x,z in [(-4.4,1.09),(4.6,7.87),(-7.54,7.2),(8.933,-4.649),(-7.946,-6.129)]:
        b(x,.094,z,3.65,.221,1.383,0x8d8776,'stone',.036)
        b(x,.221,z,3.457,.045,1.233,0x604934,'bark')
        for side in [-1,1]:
            b(x,.236,z+.652*side,3.73,.097,.125,0xc5b498,'stone',.016)
            b(x+1.795*side,.236,z,.136,.097,1.342,0xc5b498,'stone',.016)
        tree(m,x,.238,z,U(4.5,6.64))
        for i in range(12):
            shrub(m,x+U(-1.57,1.57),.232,z+U(-.4,.4),U(.24,.52),6)
    for x,z in [(-1.311,.529),(-1.779,.411),(4.116,.51),(5.373,3.337)]:
        planter(m,x,0,z,U(1,1.72))
    for x in [-5.465,4.422]:gutter(m,x,.251,8.52)
    for x,z in [(-6.84,3.74),(6.956,7.185),(-2.332,10.555)]:lightpost(m,x,z)
    # A stepped brick perimeter with green coping tiles, open to the south.
    for x,z,w,d in [(0,-9.5,23,.23),(-11.42,1.55,.21,22.1),(11.42,1.55,.21,22.1),(-7.04,12.61,8.99,.23),(7.04,12.61,8.99,.23)]:
        b(x,.796,z,w,1.593,d,0xc8b89e,'wall')
        b(x,.194,z,w+.031,.388,d+.031,0x93897a,'stone')
        b(x,1.602,z,w+.114,.113,d+.114,0x486864,'stone',.016)
    for sign in [-1,1]:
        for i in range(6):
            z=12.465-i*4.24
            b(sign*11.38,.922,z,.423,1.855,.393,0x95674f,'wall')
            b(sign*11.38,1.876,z,.486,.119,.454,0x506760,'stone',.015)
        for j in range(3):
            tree(m,sign*12.912,0,7.714-j*7.659,U(5.9,8.1),.245,5)
    for i in range(176):
        x=U(-8.08,8.08);z=U(.34,11.088)
        if abs(x)<2 and i%3:continue
        with m.transform((x,.004,z),yaw=U(-pi,pi)):
            col=choose([0x8b7341,0x838244,0xb38d4c,0xc99145])
            m.shape([(-.081,0,0),(-.028,.006,.036),(.044,0,.027),(.094,.019,0),(.004,0,-.038),(-.045,0,-.033)],
                   [(0,1,2,3),(0,3,4,5)],col,'matte')
    m.finish()
    seat(-4.365,2.352,'East',2.102)
    seat(4.135,9.265,'West',1.824,1)

def light_room():
    area('Bedside bounce',(-2.15,2.38,-2.62),(-2.59,.6,-4.67),53,1.6)
    area('Amber pool',(-2.59,.842,-4.906),(-2.58,.61,-4.84),.78,.19,(1,.61,.27))
    area('Ceiling light',(1.2,2.26,-2.36),(1,0,-2.11),58,1.05)
    area('Window',(-5.432,2.34,-2.754),(-3.633,.286,-3.517),38,1.55,(.85,.93,1))

def build():
    bedside()
    bed(); living(); shell(); upper()
    courtyard(); mail(); booth(); board()
    save('residence',{
        'yard':((-.439,1.872,10.594),(-.156,1.936,.5),25),
        'lamp':((-2.105,1.24,-3.80),(-2.47,.775,-4.84),35.2),
        'mail':((2.052,1.474,2.748),(2.66,1.164,.39),35),
        'room':((-1.803,1.452,-1.681),(-3.86,.809,-3.908),25),
    },light_room)
if __name__=='__main__':build()
