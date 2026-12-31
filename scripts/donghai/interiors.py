"""Domestic furniture and soft goods from the Donghai household descriptions."""
from studio import *
from garden import planter

def cushion(m,x,y,z,w,h,d,col,dimple=.22):
    # Sewn seam joins two gently inflated surfaces, compressed in the middle.
    def layer(u,v,side=1):
        a=2*u-1;b=2*v-1
        fullness=max(0,(1-a*a)*(1-b*b))**.51
        centre=1-dimple*max(0,1-2.4*(a*a+b*b))**2
        return (x+a*w*.5*(1-.035*b**6),y+side*h*.51*fullness*centre+
                .015*h*sin(a*15+b*19),z-b*d*.5*(1-.065*a**6))
    for side in (-1,1):
        m.grid(12,9,lambda u,v:layer(u,v,side),lambda u,v:tint(col,.83+.174*sin(pi*u)**.5),'fabric',True,side<0)
    for v in [0,1]:
        m.sweep([layer(i/18,v) for i in range(19)],.004,tint(col,.84),'fabric',5)

def bed():
    m=Mesh('QuiltedBed',(-4.055,0,-3.978))
    b=m.box
    with m.transform((-4.055,0,-3.978)):
        for s in [-1,1]:
            for j in [-1,1]:
                b(.841*s,.142,1.002*j,.083,.28,.082,walnut,'wood',.008)
            b(.868*s,.246,0,.058,.21,2.11,0xad6943,'wood',.012)
            b(.876*s,.558,-1.017,.079,.998,.083,walnut,'wood',.013)
        b(0,.263,1.014,1.762,.237,.072,walnut,'wood',.016)
        b(0,.359,0,1.726,.141,2.054,0xe2d5b3,'fabric',.052)
        b(0,.657,-1.048,1.74,.699,.087,honey,'wood',.022)
        for i in range(14):
            b(-.782+i*.12,.693,-.995,.106,.481,.029,tint(0xbd7c49,U(.81,1.04)),'wood',.008)
        b(0,1.021,-1.022,1.892,.082,.13,0x864829,'wood',.013)
        # Checked bedspread follows the mattress edge rather than stretching a cube.
        def drape(u,v):
            a=u*2-1
            s=1 if a>0 else -1
            x=1.031*a;z=.706-.728*2*v
            y=.489+.021*sin(u*21+v*6)*sin(v*9)+.01*sin(u*55+v*4)+.018*sin(u*15+4)
            if abs(x)>.86:
                y-=(abs(x)-.86)**1.12*1.24
                x=s*(.86+.084*sin(min(1,(abs(x)-.86)/.176)*pi*.5)+.009*sin(v*23))
            if v>.862:
                y+=.049*sin((v-.862)*pi/.138)+.051*u**3
                z+=.113*((v-.862)/.138)**2
            return (x,y,z)
        m.grid(50,34,drape,lambda u,v:0xf4deb1 if v>.86 else 0xeecc9b if round(v*34)%7==1 else
               0x699894 if round(u*50)%7==1 else 0x4d7c7c,'fabric')
        for j in [0,1]:
            m.sweep([drape(i/40,j) for i in range(41)],.008,ivory,'fabric',6)
        for s in [-1,1]:
            with m.transform((.412*s,.515,-.718),yaw=.062*s,tilt=.135):
                cushion(m,0,0,0,.755,.246,.426,0xf4d7a9,.42)
        with m.transform((.022,.497,.855),yaw=.012):
            cushion(m,0,0,0,1.612,.202,.293,0xba6343,.04)
        for j in [-1,1]:
            with m.transform((.13*j+.355,.038,1.329+j*.047),yaw=-.21*j):
                m.orb(0,0,0,.062,.019,.144,0x775549,'fabric')
                m.orb(0,.011,0,.059,.015,.14,0xc97d5b,'fabric')
                m.grid(12,6,lambda u,v:(.057*cos(u*pi),.015+.059*sin(u*pi)*(.91+.09*cos(v*5)),.014-v*.125),0xb15946,'fabric')
                m.sweep([(.057*cos(u*pi/20),.015+.058*sin(u*pi/20),.016) for u in range(21)],.005,ivory,'fabric',5)
    m.finish()
    # Sun-faded linen, hung on a physical rod on the west wall.
    m=Mesh('CurtainRail')
    m.rod((-5.554,2.52,-4.671),(-5.554,2.52,-1.068),.022,brass)
    for z in [-4.679,-1.06]:m.orb(-5.554,2.52,z,.052,.052,.052,walnut,'wood')
    m.finish()
    for j in [-1,1]:
        z=-2.864+j*1.727
        m=Mesh('CurtainL' if j<0 else 'CurtainR',(-5.554,2.476,z))
        for i in range(9):
            m.ring(-5.554,2.505,z-j*(i+.5)*.186,.038,.005,brass,'metal','xy',12)
        def fold(u,v):
            f=15.71*pi*u
            return (-5.516+.065*cos(f+v*.59)+.015*sin(u*15+v*8)+.049*v**4,
                    2.482-2.375*v-.021*v*sin(f),z-j*u*(1.676+.034*v)+.014*cos(f))
        m.grid(94,14,fold,lambda u,v:0xc56844 if .849<v<.941 else
               tint(0xe7ad70,.78+.11*cos(u*pi*15.71)+.1*v),'fabric',True,j<0)
        m.finish()

def bookcase(m,x,y,z):
    with m.transform((x,y,z)):
        b=m.box
        b(0,.843,-.154,.958,1.635,.036,walnut,'wood')
        for i in [-1,1]:b(.462*i,.842,0,.048,1.683,.346,honey,'wood',.006)
        for j in range(5):b(0,.061+j*.394,0,.96,.041,.348,honey,'wood',.006)
        for j in range(4):
            a=-.414
            for i in range(17 if j!=2 else 11):
                w=U(.025,.058);h=U(.147,.301);d=.18+U(-.014,.04)
                if a+w>.406:break
                with m.transform((a+w*.5,.081+.394*j,U(-.026,.028)),roll=0 if i!=10 or j!=2 else -.21):
                    b(0,h*.5,0,w,h,d,choose([ink,jade,stone,0xc65d49,0xd49858,0xe9d6a9,blue,0x7f5340]),'paper',.002)
                    b(0,h-.009,0,w-.007,.018,d-.022,ivory,'paper')
                    for t in [.181,.765,.847]:
                        b(0,h*t,d*.5+.001,w*.82,.005,.002,ivory if t>.2 else honey,'paper')
                a+=w+.003
        with m.transform((.277,.977,.054),tilt=-.149):
            b(0,0,0,.206,.242,.027,walnut,'wood',.008)
            b(0,0,.014,.169,.204,.002,0x98aa91,'paper')
            m.orb(.01,.022,.017,.046,.059,.002,0xddae76,'paper')
            m.orb(.015,-.073,.018,.074,.049,.002,0x487470,'paper')
def living():
    m=Mesh('LivingRoom')
    b=m.box
    # Three-place sofa facing south. Pressure marks and seams follow each cushion.
    with m.transform((1.303,0,-3.85)):
        for s in [-1,1]:
            for j in [-1,1]:m.rod((s*.778,0,j*.331),(s*.779,.172,j*.331),.039,walnut,'wood',8)
        b(0,.222,0,1.87,.242,.842,0x476268,'fabric',.034)
        b(0,.597,-.366,1.868,.608,.19,0x657e83,'fabric',.051)
        for s in [-1,1]:
            b(.863*s,.454,0,.198,.43,.819,0x658692,'fabric',.059)
            m.grid(6,9,lambda u,v:(s*(.866+(u-.5)*.267),.681-.168*abs(u-.5)**3*5,.12-(v-.5)*.417),
                   0xe1c49d,'fabric')
        for j in [-1,0,1]:
            cushion(m,.505*j,.387,.047,.52,.2,.71,0x809c9e)
            with m.transform((.514*j,.662,-.202),tilt=-1.35,roll=U(-.046,.051)):
                cushion(m,0,0,0,.54,.217,.501,0x698b8a,.088)
        with m.transform((.554,.676,.048),tilt=-1.012,yaw=-.185,roll=-.212):
            cushion(m,0,0,0,.411,.18,.391,0xda8c56)
        for k in range(9):
            m.orb(U(-.42,-.13),.464,U(-.045,.234),.005,.005,.005,0xc1bca5,'fabric',5,3)
    with m.transform((1.345,0,-2.426)):
        for i in [-1,1]:
            for j in [-1,1]:
                m.rod((.5*i,.01,.254*j),(.463*i,.389,.227*j),.021,walnut,'wood',8,.029)
        b(0,.177,0,1.016,.025,.516,honey,'wood',.006)
        b(0,.394,0,1.117,.069,.603,0xb67b4d,'wood',.015)
        b(0,.429,0,1.078,.008,.569,0xe1ae71,'wood',.004)
        with m.transform((-.109,.449,.024),yaw=.34):
            b(0,0,0,.264,.022,.191,0x3264a4,'paint',.009)
            b(0,.011,0,.238,.003,.166,0x162838,'glaze',.001)
            b(0,.013,0,.214,.002,.149,0x2a424e,'glaze',.0008)
            # Blue folio lies unfolded to the left, with a simple original cat sticker.
            b(-.264,-.009,0,.257,.005,.188,0x3579bd,'paint',.002)
            for t in [-1,1]:
                b(-.264+t*.046,-.006,0,.002,.002,.174,0x285794,'paint')
                m.shape([(-.257+t*.027,-.004,-.047),(-.252+t*.008,-.004,-.008),(-.254+t*.034,-.004,-.007)],[(0,1,2)],ivory,'paper')
            m.orb(-.254,-.003,0,.042,.001,.031,ivory,'paper',22,5)
            for t in [-1,1]:
                m.orb(-.254+t*.015,-.001,-.003,.003,.001,.004,ink,'paper',8,4)
                m.orb(-.254+t*.024,-.001,.008,.006,.001,.0035,clay,'paper',8,4)
            m.orb(-.254,-.001,.007,.004,.001,.003,walnut,'paper',8,4)
            for x in [-.123,.123]:
                for z in [-.087,.087]:m.orb(x,.008,z,.006,.002,.004,0x6d9dba,'paint',6,3)
        m.turn(.296,.433,.106,[(0,.052),(.012,.078),(.026,.103),(.032,.105),(.03,.094),(.012,.063),(.012,.001)],ivory,'glaze')
        m.ring(.296,.464,.106,.101,.0036,jade,'glaze','xz')
        m.turn(.382,.433,-.133,[(0,.018),(0,.053),(.101,.053),(.101,.017),(0,.017)],paper,'paper',20)
        m.ring(.382,.534,-.133,.018,.002,walnut,'paper','xz')
    bookcase(m,3.755,0,-4.976)
    m.finish()

def window(m,x,y,z,w,h,vertical=3,kind='glass'):
    b=m.box
    b(x,y,z,w,h,.018,0xa2c8ce,kind)
    for sign in (-1,1):
        b(x+sign*w/2,y,z,.069,h+.062,.082,ivory,'paint',.004)
        b(x,y+sign*h/2,z,w,.062,.081,ivory,'paint',.004)
    for i in range(1,vertical):
        b(x+w*(i/vertical-.5),y,z,.039,h,.052,0x668782,'paint')
    b(x,y+h*.263,z,w,.037,.07,0x688678,'paint')
    b(x,y-h*.5-.067,z,w+.2,.088,.366,0xd3c2a9,'stone',.012)

def shell():
    m=Mesh('Apartment')
    b=m.box
    # The front hall and living room connect the bedroom with the courtyard.
    b(-.56,1.395,-5.392,10.55,2.79,.194,0xf7d9ac,'wall')
    for x in [-5.805,4.695]:
        b(x,.404,-2.68,.18,.808,5.41,0x86a398,'wall')
        b(x,2.48,-2.68,.18,.716,5.41,0xfbdfb1,'wall')
        for z,w in [(-4.97,.931),(-.591,1.319)]:
            b(x,1.423,z,.18,1.433,w,0xeed5ac,'wall')
        with m.transform((x,0,-2.861),yaw=pi/2 if x<0 else -pi/2):
            window(m,0,1.467,0,3.27,1.361)
    for x,w in [(-3.33,5.084),(2.721,4.104)]:
        b(x,1.392,0,w,2.79,.258,0xf1d1a2,'wall')
        b(x,.408,.134,w,.816,.032,0x7e9990,'wall')
        b(x,.071,.157,w,.142,.057,0x536b63,'stone')
        b(x,.84,.157,w,.041,.051,0xc1c295,'paint')
    b(-.06,2.495,0,1.482,.557,.258,0xe2bd87,'wall')
    for x in [-.766,.668]:
        b(x,1.114,0,.094,2.23,.318,0x2d6461,'wood',.009)
    b(-.06,2.223,0,1.58,.121,.348,0x2d6461,'wood',.014)
    b(-.058,2.526,0,1.802,.109,.816,0x647b6c,'metal',.011)
    for z,w in [(-4.045,2.62),(-.734,1.468)]:
        b(-1.435,1.393,z,.164,2.79,w,0xfbe1b9,'wall')
        b(-1.435,.068,z,.181,.136,w,walnut,'wood')
    b(-1.435,2.49,-2.066,.165,.612,1.309,wheat,'wall')
    for z in [-2.734,-1.468]:b(-1.436,1.116,z,.214,2.232,.058,walnut,'wood')
    b(-1.436,2.181,-2.098,.209,.072,1.312,walnut,'wood')
    b(-.55,2.846,-2.62,10.721,.131,5.746,0xffedcf,'wall')
    for i in range(24):
        for j in range(4):
            x=-5.722+j*2.68+(i%3)*.69
            lo=max(-5.73,x-1.38);hi=min(4.62,x+1.295)
            if hi>lo:b((lo+hi)*.5,-.031,-.135-i*.228,hi-lo-.003,.072,.226,tint(0xd29966,U(.84,1.076)),'wood')
        b(4.146,-.044,-.135-i*.228,.92,.085,.226,honey,'wood')
        start=-5.722+(i%3)*.69-1.38
        if start>-5.73:b((start-5.73)*.5,-.031,-.135-i*.228,start+5.729,.072,.226,honey,'wood')
    b(-.55,-.051,-2.62,10.55,.094,5.42,0x6d422f,'wood')
    # Carpet and an entry mat have separate fibres and woven borders.
    for x,z,w,d,col in [(1.33,-2.675,2.386,1.912,0x669491),(-.056,-.536,1.115,.65,0x9a6a47)]:
        b(x,.01,z,w,.009,d,col,'fabric')
        for s in [-1,1]:
            b(x+w*.455*s,.016,z,.018,.002,d*.901,wheat,'fabric')
            b(x,.016,z+d*.45*s,w*.916,.002,.021,wheat,'fabric')
    for x in [-.06,1.379,-3.887]:
        z=-1.04 if x<0 and x>-.2 else -2.53
        m.rod((x,2.472,z),(x,2.803,z),.009,ink)
        m.turn(x,2.32,z,[(0,.246),(.016,.245),(.108,.112),(.173,.056)],jade,'paint')
        m.orb(x,2.341,z,.151,.068,.151,ivory,'light:rooms')
    m.finish()

def upper():
    m=Mesh('ApartmentBalconies')
    b=m.box
    for k in range(2):
        y=2.888+k*2.845
        b(-.55,y+1.416,-2.816,10.687,2.872,5.389,0xe3c399 if not k else 0xedcd9f,'wall')
        for i in range(4):
            x=-4.488+i*2.596
            window(m,x,y+1.506,-.079,1.79,1.594,3,'paint')
            b(x,y+1.506,-.101,1.791,1.58,.047,0x294858,'matte')
            if (i+k)%2:
                b(x,y+.068,.438,2.373,.146,1.217,0xe7cc9e,'stone',.023)
                for j in range(13):b(x-1.096+.1827*j,y+.613,1.004,.032,.967,.031,jade,'metal')
                for q in [-1,1]:b(x+1.09*q,y+1.09,.449,.041,.05,1.157,iron,'metal')
                b(x,y+1.09,1.004,2.248,.061,.061,0x426866,'paint',.005)
                planter(m,x-.646,y+.142,.655,1.62)
                planter(m,x-.146,y+.142,.643,.93,True)
            else:
                for j in range(7):
                    b(x-.84+.28*j,y+2.383,.129,.244,.066,.466,0x417572 if j%2 else ivory,'fabric')
                b(x+.176,y+.323,.142,.726,.386,.336,0xd4cba8,'paint',.034)
                m.ring(x+.073,y+.323,.32,.149,.012,iron,'metal')
                for j in range(7):b(x+.073,y+.198+j*.042,.327,.3,.012,.024,0x889c97,'metal')
        b(-.55,y+2.813,-2.598,10.995,.164,5.737,0x809484,'stone',.019)
    m.finish()
