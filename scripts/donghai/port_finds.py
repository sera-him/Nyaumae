"""The old ferry and seawall. 22 individually inspectable category-B finds.

These are separable optional set dressings, never pickups. The studio uses a
real through-bore on the torn planks and stone eyes, so cracks continue inside
the cut instead of being painted into a circle on the exposed face.
"""
from port_mesh import *
from port_shop import float_pin


def end(n, pivot, mat=B):
    """Give each small find a single draw, an editing pivot and its original ID."""
    s.idx[:] = [mat] * len(s.idx)
    mark = finish('LODcut_wg2b_%04d' % n, pivot)
    mark['distance'] = 10.5
    mark['candidate'] = True
    return mark


def drill(w, d, depth, r, color, rim, wall=darkrust, broken=False):
    # Open rectangular stock. Six cross sections form the chamfered outside,
    # round-over, inner wall and exit. No solid cap across the bore.
    def section(kind, radius, y, c):
        row=[]
        for k in range(24):
            a=k*tau/24
            x,z=cos(a),-sin(a)
            length=radius
            if kind=='board':
                length=min(w/max(.0001,abs(x)),d/max(.0001,abs(z)))*.5*radius
                if broken and x>.84:
                    length*=1+.083*sin(19*a)
            else:
                length*=1+.036*sin(7*a)+.017*cos(5*a)
            row.append(s.vert((x*length,y,z*length),fade(c,.052)))
        return row
    rings=[
        section('board',1.,-depth,tint(color,.64)),
        section('board',1.,-.009,color),
        section('board',.976,0,tint(color,1.08)),
        section('round',1.38*r,0,rim),
        section('round',1.106*r,-.0035,tint(rim,1.12)),
        section('round',r,-.011,wall),
        section('round',.972*r,-depth,tint(wall,.61))
    ]
    bands(rings+[rings[0]],B,True)


def broken_cork(r=.021, h=.057):
    # Bare end grain, water-darkened base, tapered cork and a split in the end.
    lathe(0,0,0,[(0,r*.8,bark),(h*.1,r*.814,wood),(h*.14,r*.844,sand),
          (h*.81,r,pine),(h,r*.954,oak)],wood,B,11,sm=False)
    ring(0,h+.0005,0,r*.72,.00127,bark,n=11,q=4)
    poly([(-r,h+.001,0),(-.12*r,h+.001,-r*.051),(.61*r,h+.001,.17*r),
          (-.13*r,h+.001,.022*r)],darkrust)


def fray(origin, direction, n=4, l=.046):
    p=V(origin)
    v=V(direction).normalized()
    for j in range(n):
        a=v.orthogonal().normalized()
        b=a.cross(v)
        lateral=a*u(-.013,.013)+b*u(-.021,.021)
        tube([p,p+v*.01+lateral*.33,p+v*l*.6+lateral,p+v*l+lateral*.86],
             [.0027,.0022,.0015,.00041],fade(rope,.23),4)


def worn_shell(x,y,z,size):
    """Radial shell ribs in a half-open fan against a rock edge."""
    with at((x,y,z),yaw=u(-.45,.45),pitch=.16):
        color=pick([linen,shell,sand,salt])
        apex=s.vert((0,0,-size*.41),tint(color,.74))
        rim=[]
        for j in range(9):
            t=j/8.
            a=-1.12+t*2.24
            rim.append(s.vert((size*.62*sin(a),size*(.22*sin(pi*t)+.067*(j%2)),
                               size*(.93*cos(a)-.216)),color if j%2 else tint(color,.78)))
        for i,j in zip(rim,rim[1:]):s.face([apex,i,j],B)


def wall_eyes():
    for n,z,r in [(644,-8.806,.091),(1590,-12.971,.076)]:
        # Face +X. Upper edge of each distinct ashlar has a heavily worn lip.
        with at(roll=-pi/2):
            drill(.392,.543,.207,r,0x9c9381,
                  0xaf9f80 if n==644 else 0x995137,0x4f5348 if n==644 else darkrust)
            for j in range(3):
                a=.694+j*1.997
                path=[(cos(a+t*.4)*(r+.027+t*.084),.002,sin(a+t*.4)*(r+.027+t*.084))
                      for t in (0,.35,.47,.758)]
                tube(path,[.003,.004,.002,.0008],muddy,4)
            if n==644:
                for j in range(23):
                    a=u(-.625,1.452)
                    d=u(.091,.135)
                    orb(d*cos(a),.003,d*sin(a),u(.006,.019),.006,.012,
                        pick([moss,kelp,weed]),5,3,B,.235)
            else:
                ring(0,-.017,0,.076,.008,rust,n=18,q=5)
                for k in range(9):
                    a=u(.33,.84)
                    x,z0=.083*cos(a),.083*sin(a)
                    spot(x+u(.04,.115),.001,z0,.094,.009,fade(rust,.28),B,'y',5)
        if n==644:
            # A different, snapped pile next to the eye. New bollards stay intact.
            pole(-.097,.349,-.324,.432,.085,bark,9,.076)
            for k in range(8):
                a=k*tau/8
                tube([(-.097+cos(a)*.065,.064,.349+sin(a)*.063),
                      (-.097+cos(a)*.066,u(.132,.18),.349+sin(a)*.071)],
                      [.026,.002],pick([wood,bark,sand]),5)
        end(n,(3.247,-.245,z),G)

    for n,z in [(694,-10.645),(844,-11.588)]:
        # Split block with a recess deep enough for the sideways implement.
        for j in (-1,1):
            with at((-.026,-.095*j,.014*j),roll=.055*j):
                box(0,0,0,.249,.136,.451,fade(0x948775),G,.018)
            for k in range(9):
                spot(.099,.094*j+u(-.031,.036),u(-.18,.14),u(.008,.05),.014,
                     pick([muddy,sand,ash]),G,'x',5)
        if n==694:
            with at((.093,-.003,-.148),yaw=.022,pitch=pi/2,roll=.039):
                float_pin(0,0,0,0xb96646,.244)
                ring(0,.095,0,.017,.003,rope,n=9,q=4)
        else:
            with at((.062,-.004,-.049),pitch=pi/2,roll=-.24):
                broken_cork(.029,.119)
            for i in range(6):
                spot(.114,.003,u(-.027,.043),.008,.012,sand,B,'x',5)
        for j in range(8):
            worn_shell(.108+u(-.014,.02),-.021,.103+u(-.041,.097),u(.022,.042))
        end(n,(3.159,-.244,z))


def hanging_floats(n,z):
    # The knot and tack share a hinge under the iron awning seam. The weather
    # controller rotates the full cord slightly around this point.
    rod((-.108,.023,0),(.023,.002,0),.009,rust,7)
    orb(.024,.001,0,.007,.015,.015,iron,6,4)
    ring(0,-.012,0,.022,.006,rope,'x',11,4)
    length=.715 if n==744 else .602
    def p(t):
        return .006+.015*sin(13*t),-length*t,t*.036+.027*sin(7*t)
    tube([p(j/15) for j in range(16)],.0064,fade(rope),5)
    for j in range(6 if n==744 else 5):
        x,y,k=p(.117+j*(.136 if n==744 else .16))
        with at((x,y,k),pitch=.124*sin(j*.7),roll=.24*cos(j*2.272)):
            col=pick([0xc45b41,0xd7ad63,0xc28a58,0xd06442]) if n==744 else pick([sand,ash,sea])
            lathe(0,0,0,[(-.045,.012),(-.031,.033),(-.014,.04),(.004,.04,linen),
                  (.012,.038,linen),(.022,.035),(.039,.019),(.041,.011)],col,B,9)
            ring(0,-.05,0,.011,.0045,oak,n=7,q=4)
            if j%2==0:fray((.006,-.05,.001),(1,-2,.15),3,.029)
            for i in range(4):
                spot(.04,u(-.013,.014),u(-.008,.008),.008,.005,salt,B,'x',4)
    x,y,k=p(1)
    with at((x,y-.077,k),pitch=.035):
        broken_cork(.034,.078)
        ring(0,.037,0,.034,.005,rope,n=10,q=4)
        fray((.018,.043,.008),(.74,-1,.09))
    end(n,(-2.654,2.459,z))


def nail_coils():
    for i,(n,x,z) in enumerate([(794,1.978,-11.874),(944,2.386,-9.678),(994,1.634,-7.952)]):
        pole(0,0,.004,.099,.017,darkrust,9)
        pole(0,0,.088,.033,.038,worn,8)
        spot(0,.007,0,.334,.267,0x66594a,G)
        turns=2+i
        with at(yaw=-.42+i*.72):
            tube([(.048*cos(j*pi/7),.021+.022*j/14,.048*sin(j*pi/7))
                  for j in range(15)],.0094,0xcda978,6)
            def curl(t):
                r=.068+.029*t
                return r*cos(t*tau),.02+.002*cos(t*13),r*sin(t*tau)
            tube([curl(k/15) for k in range(turns*15+1)],.011,fade(rope),5)
            p=curl(turns)
            tube([p,(p[0],.022,.108),(.079,.024,.153),(.068,.021,.195)],.009,pine,5)
            with at((.068,.021,.184),pitch=pi/2):
                broken_cork(.019,.083)
                ring(0,.023,0,.021,.005,rope,n=9,q=4)
            fray((.069,.02,.196),(-1,.06,.18))
            for j in range(11):
                a=u(0,turns)
                px,py,pz=curl(a)
                spot(px,py+.011,pz,.011,.006,salt,B,'y',5)
        end(n,(x,0,z))


def wedge(width=.058,depth=.136,h=.082,c=oak):
    # Wedge ends are split and asymmetrical, never cylindrical plugs.
    lo=[]
    for sign in (-1,1):
        x=width*.5*sign
        lo.append([s.vert((x,y,z),col) for y,z,col in
                   [(0,0,bark),(0,depth,c),(.14*h,depth,tint(c,.89)),(h,0,c)]])
    bands(lo,W,True)
    for row in lo:s.face(row,W)
    poly([(-.009,h+.001,0),(-.002,h+.001,0),
         (.006,.611*h,depth*.47),(-.004,h*.81,depth*.221)],bark)
    tube([(.006,h*.644,depth*.38),(.022,.322*h,.792*depth),(.017,.135*h,depth)],
         [.0017,.0022,.0006],bark,4)


def ferry_piles():
    for j,(n,x) in enumerate([(1039,3.779),(1139,5.584),(1289,6.767),(1389,8.186)]):
        h=.604-.033*j
        lathe(0,0,0,[(-1.14,.119,kelp),(-.94,.12,0x534833),(-.08,.109,bark),
            (.061,.101,0x744d35),(.184,.103,wood),(.338,.096,0x885935),
            (h-.026,.101,0xa97348),(h,.089,0xca9158)],wood,W,13,sm=False)
        for i in range(3):
            ring(0,h+.0004,0,.021+i*.02,.0019,bark,n=11,q=4)
            ring(0,.245+.028*i,0,.101,.006,0x65442e,n=12,q=4)
        for i in range(6):
            a=u(0,6.28)
            with at(yaw=a):
                poly([(-.006,.122,.099),(.002,h*.658,.101),(.003,h*.763,.098),
                      (.009,h*.61,.102),(.008,.174,.103)],fade(bark))
        if n==1039:
            rod((0,.398,-.074),(.003,.401,-.116),.013,darkrust,8)
            orb(.003,.401,-.121,.028,.029,.011,rust,9,5)
            spot(.002,.4,-.131,.024,.024,worn,B,'z',6)
            for i in (-1,1):
                tube([(.004,.398,-.103),(.023*i,.362,-.097),(.021*i,.318,-.1),
                      (.03*i,.294,-.096)],[.004,.003,.002,.0005],darkrust,4)
        else:
            for i in range(3):
                ring(0,.195+i*.031,0,.115,.014,fade(rope),n=16,q=5)
            ring(-.013,.219,-.129,.038,.012,rope,'z',11,4)
            tube([(-.088,.233,-.061),(-.048,.238,-.124),(.011,.223,-.142),
                  (.032,.147,-.127),(.002,.111,-.134)],.013,sand,5)
            fray((.003,.111,-.133),(-1,-1,0))
            if n==1139:
                with at((.023,.249,-.085),pitch=-pi/2+.137):
                    broken_cork(.029,.089)
            else:
                # End grain faces the camera looking toward +Z.
                with at((-.004,.213,-.168),pitch=-.079,roll=.146 if j==2 else -.205):
                    wedge(.063,.121,.117 if j==2 else .084,pine if j==2 else wood)
            rod((-.064,.252,-.093),(.012,.22,-.143),.004,sand,4)
        end(n,(x,0,5.934),W)
    with at(yaw=.43):
        wedge(.087,.178,.064,0xc59869)
        for j in range(3):
            tube([(-.06,.001,.014+j*.023),(-.033,.059,.028+j*.022),
                  (.04,.071-j*.007,.026+j*.023),(.059,.019,.039+j*.027)],.004,rope,4)
        fray((.06,.016,.061),(.67,0,1))
    end(1089,(3.975,.031,5.613),W)


def splinters():
    # Three broken pieces of abandoned ferry decking piled on two old sleepers.
    for n,x,z,yaw in [(1239,.138,6.536,-.281),(1339,.335,7.212,.113),(1439,.32,7.917,.457)]:
        with at(yaw=yaw):
            for side in (-1,1):
                box(.37*side,.043,0,.104,.086,.41,bark,W,.012)
            if n!=1239:
                with at((.316,.149,0)):
                    drill(.346,.243,.062,.048,0xba8b64,0xddad79,bark,True)
                    poly([(-.046,.002,.022),(-.064,.002,.019),(-.137,.002,.069),
                          (-.16,.002,.08),(-.071,.002,.028)],darkrust)
                box(-.174,.118,0,.641,.062,.241,0xa87853,W,.006)
                for j in range(4):
                    spot(-.15,.15,-.061+.046*j,u(.211,.481),.009,fade(bark,.13))
            else:
                box(-.035,.129,0,.936,.083,.244,0xab784f,W,.011)
                for i in range(2):
                    spot(-.322,.174,-.044+.083*i,.125,.063,rust)
                    pole(-.33,-.05+.091*i,.16,.024,.018,iron,6)
                    pole(-.33,-.05+.091*i,.182,.009,.021,darkrust,8)
                poly([(.128,.173,.011),(.205,.173,.026),(.297,.173,.017),
                      (.411,.173,.034),(.289,.173,.005),(.214,.173,.014)],darkrust)
            for i in range(4):
                z0=u(-.1,.1)
                tube([(-.439,.117,z0),(-.501,.126,z0),(-u(.522,.609),.119,z0-.008)],
                     [.015,.011,.001],pick([oak,wood,bark]),4)
        end(n,(x,.001,z),W)
    # A piece of driftwood stuck below the tidal mark.
    with at(yaw=.062,roll=.083):
        box(0,0,0,.157,.076,.487,0x94785c,W,.019)
        for i in range(5):
            spot(i*.022-.046,.039,0,.009,u(.148,.358),bark)
        for i in range(3):
            ring(0,0,-.144+.018*i,.075,.007,rope,'z',12,4,stretch=.59)
        fray((.071,.023,-.13),(.416,.08,.722))
    end(1189,(3.416,-1.068,-4.47),W)


def tide_finds():
    # The four finds sit in different cuts below the quay. They are not actions.
    for i in range(5):
        a=i*tau/5
        x,z=.22*cos(a),.239*sin(a)
        orb(x,-.052,z,.28,.234,.266,fade(0x6c645a,.17),8,5,G,.24)
        for j in range(5):
            orb(x+u(-.093,.088),u(.119,.181),z+u(-.081,.09),.059,.014,.044,
                pick([moss,kelp,weed]),5,3,G,.22)
    end(1640,(3.791,-1.07,7.226),G)
    # Three alternate links penetrate the soft sand while the others lie flat.
    for i in range(7):
        dz=.154*i-.462
        dx=.096*sin(i*.83)
        x,z=3.807+dx,9.118+dz
        y=-.661-(x-3)*.134+.041*sin(z*2.422)+.066*sin(x*2.18+z*.417)-.65*(1-(z-7.049)/6.951)**8
        with at((dx,y+.846,dz),yaw=.476*cos(.831*i),roll=.894*(i%2)):
            ring(0,0,0,.061,.016,fade(rust,.23),n=13,q=5,stretch=1.689)
            for j in range(4):
                a=.641*j
                spot(.061*cos(a),.014,.104*sin(a),.014,.022,fade(worn),B,'y',5)
    end(1690,(3.807,-.841,9.118),S)
    lathe(0,0,0,[(-.48,.156,kelp),(-.202,.143,0x504331),(.029,.121,bark),
          (.174,.134,wood),(.294,.126,wood),(.356,.113,oak),(.379,.094,pine)],wood,W,14)
    for j in range(3):
        ring(0,.128+j*.023,0,.133,.007,0x62452c,n=14,q=4)
        ring(0,.38,0,.021+j*.027,.002,0x865939,n=14,q=4)
    for i in range(18):
        a=u(0,6.28)
        orb(.137*cos(a),u(-.072,.044),.137*sin(a),.038,.028,.031,
            pick([kelp,moss,weed]),5,3,G,.36)
    end(1740,(3.452,-.724,12.452),W)
    rod((-.34,.014,0),(-.131,.046,0),.051,darkrust,8)
    with at(roll=.178,pitch=.751):
        ring(0,0,0,.143,.024,0x80462d,n=20,q=6)
        for j in range(11):
            a=j*.566
            orb(.142*cos(a),.017,.142*sin(a),.016,.011,.02,fade(rust,.34),5,3)
    end(1790,(3.399,-.667,13.338),S)


def build_finds():
    rng.seed(1590)
    wall_eyes()
    hanging_floats(744,1.136)
    hanging_floats(894,7.467)
    nail_coils()
    ferry_piles()
    splinters()
    tide_finds()

