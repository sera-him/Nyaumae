"""Second-wave harbour details, v12 + first A candidate. Real geometry in metres.
No changes to other districts and no writer on import."""
from port_mesh import *
from port_shop import shuttle,ball
from port_parallel_a import cane,crate,scales,fish
from math import sin,cos,tau,pi

def obj(n): return finish('PortA2_'+n)
def stain(x,y,z,w,d): spot(x,y,z,w,d,0x726252,H,'y',11)
def casting_hollow(x,y,z,yaw=0):
    # Corner casting with actual through-hole, not a painted-on black ellipse.
    with at((x,y,z),yaw=yaw):
        w,d,h=.151,.182,.126
        for sx in (-1,1):box(sx*.058,0,0,.039,h,d,fade(iron,.17),S,.009)
        for sz in (-1,1):box(0,0,sz*.069,.087,h,.045,fade(rust,.16),S,.007)
        for i in (-1,1):box(0,.051,i*.047,.087,.024,.031,darkrust,S,.006)
        for j in range(8):
            spot(u(-.073,.073),.064,u(-.08,.08),.023,.013,fade(rust),B,n=5)
        flecks(0,.009,.092,.115,.105,12,ash,size=.01)
def lock(x,y,z,angle=0):
    with at((x,y,z),yaw=angle):
        box(0,.019,0,.178,.038,.115,darkrust,S,.011)
        pole(0,0,.031,.112,.024,iron,10,m=S)
        for yy in (.079,.154):
            with at((.0,yy,0),yaw=(.75 if yy>.1 else .09)):
                box(0,0,0,.11,.044,.042,worn if yy>.1 else rust,S,.018)
        rod((0,.054,.01),(.122,.047,.057),.014,worn,7,S)
        orb(.136,.046,.061,.028,.018,.027,darkrust,8,5,S)
def plank(x,y,z,w,d,h=.065,yaw=0):
    with at((x,y,z),yaw=yaw):
        box(0,h/2,0,w,h,d,fade(wood,.13),W,.009)
        for i in range(6):
            xx,z0=u(-.36,.36)*w,u(-.43,.43)*d
            spot(xx,h+.001,z0,u(.02,.025)*w,.11*d,fade(bark,.15),B,'y',5)
        for sx in (-1,1):
            pole(sx*.388*w,.39*d,h+.0006,.003,.008,darkrust,6,m=S)
def tire_flat(x,y,z,r=.222):
    ring(x,y+.078,z,r,.074,rubber,'y',18,6)
    for j in range(12):
        a=j*tau/12
        with at((x,y+.105,z),yaw=a):
            box(r+.067,0,0,.025,.052,.063,0x4b4f4d,B,.009)
    ring(x,y+.133,z,r*.85,.008,0x60686a,n=18,q=4)
def wedge(x,y,z,yaw):
    with at((x,y,z),yaw=yaw):
        # Real rising triangular solid with the weathered split grain.
        q=[(-.139,0,-.165),(.139,0,-.165),(.139,0,.165),(-.139,0,.165),
           (-.139,.137,-.165),(.139,.137,-.165),(.139,.019,.165),(-.139,.019,.165)]
        for f in [(0,3,2,1),(0,1,5,4),(3,7,6,2),(0,4,7,3),(1,2,6,5),(4,5,6,7)]:poly([q[i]for i in f],fade(wood,.13),W)
        for k in range(3):
            xx=-.09+k*.09
            tube([(xx,.128,-.139),(xx-.02,.094,-.05),(xx+.007,.069,.018)],.002,bark,4)
def rusty_plate(x,y,z,variant,yaw):
    with at((x,y,z),yaw=yaw):
        # Bent edge profile extruded across local x, perforations via separate leaves.
        def plate(a,b,d,h):
            box(a,h,0,b,.019,d,fade(rust,.17),S,.004)
        if variant=='corner':
            plate(-.11,.134,.29,.023)
            with at((.037,.034,0),roll=.28):box(0,0,0,.183,.018,.29,darkrust,S)
            tube([(.115,.06,-.121),(.144,.078,-.147),(.169,.087,-.10)],.013,rust,6,S)
        if variant=='hasp':
            plate(-.09,.085,.24,.018);plate(.09,.085,.24,.021)
            tube([(-.055,.02,-.12),(-.068,.068,-.096),(-.07,.07,.083),(.057,.077,.098),(.071,.019,.125)],.018,iron,8,S)
        if variant=='hinge':
            for k in (-1,1):
                with at((k*.056,.023,0),roll=.12*k):box(0,0,0,.103,.018,.26,fade(rust,.14),S,.011)
            for j in (-1,0,1):
                rod((0,.047,j*.078-.035),(0,.047,j*.078+.035),.025,worn if j==0 else darkrust,9,S)
            rod((0,.047,-.149),(0,.047,.139),.01,iron,8,S)
        for i in range(12):spot(u(-.11,.11),.035,u(-.115,.115),.015,.011,fade(darkrust),B,n=5)
def salvage_yard():
    # Full size weathered empty stack, 20-ft ISO proportion; visible gap and actual interior.
    x,z=-11.40,5.78
    for k,c in enumerate((0x657c79,0xa46b4b)):
        with at((x,2.58*k+.11,z)):
            # Long corrugated walls with an enclosed back but open front.
            box(0,.12,-3.03,2.346,.24,6.03,darkrust,S,.028)
            for side in (-1,1):
                for j in range(21):
                    zz=-.16-j*.282
                    box(side*1.17,1.324,zz,.045,2.39,.275,c,P)
                    box(side*1.201,1.324,zz,.058,2.37,.112,tint(c,.76),P,.009)
                for y in (.135,2.526):box(side*1.162,y,-3.026,.15,.123,6.052,tint(c,.78),P,.014)
                for end in (0,-5.993):
                    box(side*1.162,1.321,end,.14,2.51,.17,c,P,.019)
                    casting_hollow(side*1.125,.175,end,yaw=pi/2)
                    casting_hollow(side*1.125,2.47,end,yaw=pi/2)
            box(0,1.349,-5.992,2.33,2.361,.093,c,P)
            for j in range(12):box(-1.10+j*.20,1.322,-6.056,.092,2.31,.048,tint(c,.81),P)
            box(0,2.559,-3.005,2.416,.12,6.08,tint(c,1.03),P)
            for j in range(26):plank(0,.242,-.115-j*.224,2.15,.218,.03)
            # Two partly open doors, physically offset rather than a decal.
            for side in (-1,1):
                with at((side*1.14,1.33,-.01),yaw=side*(.18 if not k else .071)):
                    sx=-side*.548
                    box(sx,0,0,1.078,2.337,.064,c,P,.018)
                    for i in range(6):box(sx,-.94+i*.36,.049,1.017,.123,.04,tint(c,.78+i*.036),P,.014)
                    for off in (-.22,.24):
                        xx=sx+off;rod((xx,-1.09,.102),(xx,1.09,.102),.024,iron,8,S)
                        for yy in (-.89,-.2,.62,.97):box(xx,yy,.082,.124,.071,.054,worn,S,.008)
                    stencil('721' if k else '418',sx,.74,.074,.16,linen)
                    for i in range(46):spot(sx+u(-.43,.43),u(-1.1,1.1),.075,u(.011,.047),u(.009,.062),fade(rust,.21),B,'z',5)
                    for yy in (-.91,-.28,.41,.96):
                        box(-side*.041,yy,.053,.153,.113,.064,darkrust,S,.008)
                        rod((0,yy-.074,.081),(0,yy+.073,.081),.028,rust,8,S)
    obj('EmptyStack_0733')
    # Three physically separate support components, deliberately not repeated anchors on one block.
    plank(x-1.07,.011,z-.057,.36,.68,.106,.022)
    tire_flat(x-1.62,.013,z+.248,.213);wedge(x-1.38,.013,z-.03,.16)
    stain(x-1.43,.007,z+.11,.63,.31)
    obj('TimberSupport_0637')
    wedge(x+1.07,.009,z+.347,0.02);box(x+1.28,.028,z+.16,.15,.055,.11,iron,S,.005)
    tire_flat(x+1.57,.009,z+.48,.196);stain(x+1.3,.009,z+.06,.45,.31)
    obj('WedgeSet_0737')
    for i in range(3):plank(x-1.085+(i-1)*.12,.009,z-1.19,.146,.92,.056,.016)
    wedge(x-1.39,.009,z-1.193,.88);tire_flat(x-1.65,.009,z-1.43,.193)
    obj('DunnagePlank_0787')
    # Separate old parts removed from the empty stack, with their distorted forms and shared chain.
    for dx,kind,n in [(-.72,'corner','1683'),(.03,'hasp','1733'),(.76,'hinge','1983')]:
        with at((x+dx,.013,z+.72),yaw=.22 if dx<0 else -.13):
            rusty_plate(0,.0,0,kind,.04)
            chain((-.12,.02,.241),(.137,.024,.186),4,.026,.007,darkrust,.006)
            for j in range(6):orb(u(-.17,.17),.019,u(-.2,.2),.012,.008,.016,fade(sand),5,3,G,.25)
        obj('SalvagePlate_'+n)
    # Sorted spare castings, separated from the deliberately loose worn hardware.
    x,z=-10.24,-1.24
    with at((x,0,z)):
        for i in range(4):plank((i-1.5)*.161,.014,0,.148,.61,.044,.025)
        for xx,zz,yy,a in [(-.205,-.115,.143,.23),(-.014,-.147,.143,-.21),(.176,.077,.143,.08),(-.116,-.065,.275,.2),(.144,-.166,.275,.51)]:
            casting_hollow(xx,yy,zz,a)
        lock(.254,.066,.217,-.28)
        for i in range(3):ring(-.24+i*.042,.067,.193,.047,.008,rust,n=12,q=5,m=S)
        stain(0,.008,.228,.64,.182)
    obj('Castings_0336')
    with at((x-.98,.013,z-.01)):
        plank(0,0,-.12,.4,.49,.052,.26)
        for i,(xx,zz,rr) in enumerate([(-.23,.13,.25),(.188,.154,-.33),(.05,-.086,.67)]):
            casting_hollow(xx,.091,zz,rr)
            for j in range(5):orb(xx+u(-.05,.05),.035,zz+u(-.055,.055),.015,.011,.015,fade(sand),5,3,G,.3)
        rusty_plate(.32,0,-.175,'corner',.2)
    obj('LooseCastings_0486')
    with at((x+.83,.02,z+.16)):
        lock(0,.015,0,.34);stain(.02,.001,.026,.31,.282)
        for i in range(4):spot(u(-.09,.09),.012,u(-.09,.09),.02,.008,iron,B)
    obj('Twistlock_2285')
def fence():
    # West perimeter from z=2 to 8, x=-14.52. Wire diamonds are actual cutout spaces.
    x=-14.53
    for i in range(4):
        z=1.6+i*2.16
        pole(x,z,.015,2.064,.045,iron,10,m=S)
        pole(x,z,.012,.096,.102,ash,8,m=S)
        pole(x,z,2.04,.11,.052,rust,7,m=S)
    for k in range(3):
        z0=1.6+k*2.16
        for yy in (.097,1.99):rod((x,yy,z0),(x,yy,z0+2.16),.025,worn,7,S)
        def net(a,b):
            y=.112+b*1.85
            z=z0+a*2.16+.035*sin(a*pi)*sin(b*8)*sin(k+1)
            return x+.023*sin(12*a+7*b),y,z
        # Continuous zigzag hoops, open 10cm cells. No texture mesh shortcuts.
        for j in range(18):
            for sg in (-1,1):
                pts=[(x+.024*sin((i+j)*.56),.108+i*.104,z0+.064+j*.12+sg*(i%2)*.052) for i in range(19)]
                if min(v[2]for v in pts)>z0 and max(v[2] for v in pts)<z0+2.16:tube(pts,.0057,fade(worn,.25),4,S)
        for j in range(21):
            z=z0+u(.04,2.10)
            tube([(x,.01,z),(x+.04,.116,z+.018),(x+.07,.16,z+.026)],[.008,.013,.001],weed,4)
    # Old weathered notice with genuine torn sheet edges.
    with at((x+.08,1.15,3.25)):
        poly([(0,-.11,-.17),(0,.13,-.14),(0,.15,.14),(0,.047,.155),(0,-.02,.101),(0,-.09,.147),(0,-.124,-.1)],0xc7b891,B)
        for i in range(5):box(.002,.091-i*.036,0,.006,.009,.201-i*.017,worn)
    obj('ChainFence_0188')
def oil_and_cargo():
    with at((-8.88,0,8.62)):
        box(0,.033,0,1.61,.066,1.29,iron,S,.024)
        for sg in (-1,1):
            box(sg*.786,.115,0,.033,.12,1.27,rust,S,.011)
            box(0,.115,sg*.626,1.54,.12,.043,rust,S,.012)
        # Two capped drums sit in a lined containment tray, visual residue only.
        for j,(xx,zz,c) in enumerate([(-.397,-.12,0x3f655a),(.358,-.05,0x6a6860),(.037,.33,0x5d5953)]):
            h=.84 if j!=2 else .55
            with at((xx,.069,zz)):
                lathe(0,0,0,[(0,.257),( .04,.271),(.09,.263),(h*.34,.263),(h*.35,.279),(h*.39,.279),(h*.4,.262),(h*.72,.265),(h*.74,.278),(h*.78,.278),(h*.8,.264),(h-.02,.274),(h,.26)],c,P,18)
                ring(0,h+.005,0,.257,.012,darkrust,n=18,q=4,m=S)
                pole(.107,0,h,.017,.059,iron,10,m=S);ring(.107,h+.016,0,.047,.005,muddy,n=10)
                spot(.103,h+.002,.005,.11,.13,tar,H,n=10)
                for i in range(19):
                    with at(yaw=u(0,tau)):spot(0,u(.11,h-.075),.265,u(.019,.048),u(.02,.077),fade(rust),P,'z',5)
                with at((0,h*.62,.265)):
                    poly([(-.123,-.04,0),(.128,-.051,0),(.107,.064,0),(.036,.058,0),(-.014,.041,0),(-.12,.069,0)],sand,B)
                    for i in range(3):box(-.019,.031-i*.02,.002,.134,.006,.002,tint(iron,1.1))
            stain(xx,.069,zz,.559,.552)
        def rag(a,b):return (.47+.39*a,.074+.011*sin(11*a+8*b),.29+.25*b+.023*sin(a*14))
        cloth(rag,8,6,0x786d58,F,True)
    obj('CappedOilDrums_0535')
    with at((-9.25,.009,10.12)):
        plank(0,0,0,.53,.47,.036,.12)
        for j in range(39):
            x,z=u(-.20,.20),u(-.15,.16)
            orb(x,.049+u(.003,.014),z,u(.008,.024),u(.006,.014),u(.01,.027),pick([iron,worn,darkrust,wood]),5,3,S,.38)
        for i in range(6):
            with at((u(-.175,.175),.062,u(-.131,.138)),yaw=u(0,pi),pitch=.16):
                rod((-.032,0,0),(.039,0,0),.007,rust,7,S)
                for k in range(4):ring(-.006+k*.012,0,0,.009,.0025,worn,'x',7,4,S)
                rod((-.038,0,0),(-.027,0,0),.014,iron,6,S)
        box(.5,.045,.15,.25,.064,.124,wood,W,.013)
        for j in range(42):rod((.39+j*.005,.025,.12),(.39+j*.005+.011,.011,.28+u(-.013,.02)),.0029,sand,4)
        rod((.52,.08,.108),(.71,.79,-.12),.02,bark,8,W)
    obj('SweptMetal_0584')
    # Wrapped, stepped, taut fabric form, tied down through actual rope loops; spare covered roll.
    with at((-12.15,0,-2.15),yaw=-.06):
        for i in range(5):plank((i-2)*.208,.067,0,.198,1.02,.041)
        for j,(w,d,h,y) in enumerate([(1.61,1.02,.49,.138),(1.48,.93,.47,.63),(1.18,.83,.324,1.10)]):
            box(0,y+h/2,0,w,h,d,0x927f59 if not j else 0x7e7867,W,.045)
        def tarp(a,b):
            # Rows of bent cloth go from bottom on near face to crown and down rear.
            t=b*2-1
            z=.55*t +.014*sin(9*a+3*b)
            y=.14+1.35*max(0,1-abs(t)**5) +.026*sin(16*a+7*b)-.044*abs(a-.5)
            x=(a-.5)*(1.66+.036*sin(6*b))
            return (x,y,z)
        cloth(tarp,30,20,0x657b72,F,True)
        for a in (.09,.47,.89):
            line((1.1*(a-.5),.08,-.58),(1.1*(a-.5),.08,.58),.012,rope,.0)
            tube([tarp(a,j/16) for j in range(17)],.022,rope,6)
            ring(tarp(a,1)[0],.095,.54,.051,.011,worn,'z',10,4,S)
        for q in (-1,1):
            def end(a,b):return ((.829+u(0,.007))*q,.145+1.32*a,.54*(b*2-1)*(1-.28*a))
            cloth(end,12,14,0x5e726b,F,True)
        rod((.56,.12,1.0),(-.48,.12,1.0),.106,0x829287,14,F)
        for i in (-1,1):ring(i*.38,.12,1.0,.112,.01,rope,'x',12,5)
    obj('TarpCargo_0585')
def sorting_canopy():
    # Exact footprint above FIRST WAVE working island. Posts outside all old viewpoints.
    cx,cz=-.25,2.54
    for sx in (-1,1):
        if sx<0:
            for sz in (-1,1):
                x=cx-1.72;z=(cz-.29 if sz<0 else cz+1.26)
                pole(x,z,.011,2.68,.056,worn,8,m=S);box(x,.026,z,.16,.052,.16,iron,S,.011)
                rod((x,2.00,z),(cx+.40,2.61,z),.041,rust,7,S)
        rod((cx+sx*1.52,2.61,cz-1.36),(cx+sx*1.52,2.61,cz+1.36),.029,worn,7,S)
    for sz in (-1,1):
        rod((cx-1.52,2.61,cz+sz*1.36),(cx+1.52,2.61,cz+sz*1.36),.028,iron,7,S)
    for j in range(3):rod((cx-1.52,2.98-abs(j-1)*.16,cz+(j-1)*.79),(cx+1.52,2.98-abs(j-1)*.16,cz+(j-1)*.79),.024,iron,7,S)
    def roof(a,b):
        xx=cx+(a-.5)*3.26;zz=cz+(b-.5)*2.92
        yy=2.67+.30*sin(pi*b)+.035*sin(15*a+2*b)*sin(pi*b)
        return xx,yy,zz
    # Cut-out thin tear; actual open seam at one end.
    for j in range(4):
        def strip(a,b,j=j):
            A=(j+.009+.982*a)/4
            if j==3:A+=(.009*sin(b*9) if .09<b<.26 else 0)
            return roof(A,b)
        cloth(strip,11,24,0xbca575 if j%2 else 0xc9b18a,F,True)
    for a in (0,.25,.5,.75,1):tube([roof(a,i/24) for i in range(25)],.013,0x958164,5,F)
    for s in (0,1):
        def edge(a,b,s=s):
            x,y,z=roof(a,s);return (x,y-(.18+.024*sin(a*18))*b,z+.015*b*sin(16*a))
        cloth(edge,32,4,0xb5a17b,F,True)
    obj('SortingCanvas_0531')
def frayed_rope():
    x,z=2.18,-.62
    # Dedicated leftover source: tied loop descends from the adjacent working bollard.
    for a,b in [((2.583,.34,-.014),(x,.11,z+.18)),((x,.11,z+.18),(x-.17,.041,z-.13))]:
        line(a,b,.021,rope,.045,8,B)
    path=[(x-.13+.074*cos(i*tau/18),.053+.025*sin(i*tau/18),z-.11+.058*sin(i*tau/18)) for i in range(19)]
    tube(path,.020,rope,6)
    for sg in (-1,1):tube([(x-.07,.07,z-.11),(x-.145,.025,z-.221),(x-.2+sg*.034,.027,z-.24)],.015,fade(rope),5)
    for j in range(18):
        a=j*tau/18;x0=x-.199+.008*cos(a);y0=.032+.008*sin(a)
        tube([(x0,y0,z-.24),(x0+u(-.015,.014),y0+.012,z-.275),(x0+u(-.03,.026),.025,z-.31)],[.003,.0025,.0004],pick([sand,linen,rope]),4)
    coil(x-.49,.018,z+.078,.101,.012,fade(rope),3)
    obj('FrayedKnot_0331')
def flotsam():
    # Each floating subject has its own pivot. Static beached subjects do not bob.
    for j,n in enumerate(('FloatTimber_0339','FloatingScraps_0389')):
        if j==0:
            with at((0,.012,0),yaw=.23):box(0,0,0,.77,.089,.136,0x765d43,W,.011)
            with at((.28,.006,.2),yaw=.78):rod((-.33,0,0),(.33,0,0),.052,0x594b39,10,W)
            for i in range(6):tube([(-.21+i*.067,.055,-.062),(-.189+i*.067,.025,-.098),(-.178+i*.067,-.023,-.13)],.012,kelp,5)
            pos=(4.0,-1.053,-.68)
        else:
            for i,(x,z,c) in enumerate([(-.21,-.10,0xbcbeb1),(.16,.115,0x819d98),(.01,.25,wood),(.21,-.18,0xb4a476)]):
                with at((x,.015,z),yaw=i*.73,roll=.031):
                    box(0,0,0,.147,.018,.098,c,B,.013)
                    spot(0,.012,0,.075,.036,0x666f66,B)
            pos=(3.68,-1.053,-7.82)
        finish('PortA2_'+n,pos)
    with at((4.18,-.757,13.19),yaw=.27):
        box(0,.035,0,.88,.091,.175,0x9f8b6e,W,.025)
        for i in range(6):spot(-.34+i*.127,.084,.029,.09,.018,linen,B,n=5)
        for sg in (-1,1):box(sg*.318,.10,.018,.082,.029,.193,bark,W,.009)
        for i in range(6):orb(u(-.4,.4),.01,u(-.27,.29),.028,.016,.024,pick([shell,sand,linen]),6,3,B,.22)
        tube([(-.351,.05,.05),(-.38,.01,.12),(-.44,-.023,.155)],.011,kelp,5)
    obj('StrandedWood_0689')
    # Following the coastal grain, not a planar painted label: woven reeds and burst burlap.
    with at((3.92,-.906,8.44),yaw=.20):
        mat=[]
        def pt(a,b):return (-.20+a*.4,.056+.013*sin(12*a+5*b)+.025*a*a,-.19+.38*b+.024*sin(4*a))
        for j in range(19):tube([pt(j/18,i/12) for i in range(13)],.007,fade(0xb8a17f,.18),5)
        for k in range(13):tube([pt(i/18,k/12) for i in range(19)],.0049,fade(0x816b52,.18),4)
        for i in range(8):
            a=i/8;b=pt(a,1)
            tube([b,(b[0]+u(-.01,.01),b[1]+.008,b[2]+u(.02,.075))],[.004,.002],sand,4)
    obj('ReedMat_2186')
    with at((4.25,-.879,8.80),yaw=-.27):
        def torn(a,b):
            return (-.23+.46*a+.044*sin(7*b+2*a),.049+.024*sin(11*a+7*b)+.025*(b**3),-.16+.34*b+.017*sin(a*12))
        cloth(torn,24,15,0x8f795c,F,True)
        for j in range(23):
            p0=torn(j/22,1)
            tube([p0,(p0[0]+u(-.016,.016),p0[1]+.018,p0[2]+.056),(p0[0]+u(-.025,.025),p0[1],p0[2]+.077)],[.0024,.0017,.0005],pick([bark,rope,sand]),4)
        for i in range(6):orb(u(-.2,.2),.053,u(-.16,.17),.021,.013,.024,fade(shell),6,3,B,.21)
    obj('FrayedBurlap_2236')
def repair_bench():
    # Uses the inherited real workshop shuttle and skein generators. Separate functional workstation,
    # not copying the 24 old harbor anchors or the already-inspected floor net.
    x,z=-2.36,10.74
    with at((x,0,z)):
        for i in (-1,1):
            for j in (-1,1):box(i*.59,.363,j*.235,.076,.725,.076,wood,W,.015)
        for j in range(4):plank(0,.723,(j-1.5)*.155,1.42,.15,.064,.0)
        box(.0,.158,0,1.20,.05,.065,iron,S)
        def net(a,b):return (-.66+.78*a,.803+.019*sin(15*a+8*b),-.267+.55*b+.016*sin(a*8))
        woven(net,12,8,.0046,mint,{(9,4),(10,4)})
        for j in range(5):
            p=net(.04+j*.2,1);orb(*p,.041,.045,.041,fade(ochre),8,5)
        shuttle(.31,.817,.075,.13)
        ball(.513,.786,-.105,.108,sand)
        tube([(.513,.84,-.04),(.39,.807,-.018),(.27,.813,.073),(.22,.846,.106)],.0036,rope,5)
    obj('RepairBench_2336')
def shelter():
    # A new actual waiting shelter away from the passenger transfer approach.
    x,z=-5.20,10.58
    with at((x,0,z)):
        for sx in (-1,1):
            for sz in (-1,1):
                pole(sx*1.16,sz*.6,.015,2.37,.044,rust,9,m=S)
                box(sx*1.16,.052,sz*.6,.19,.10,.22,ash,G,.018)
        for sz in (-1,1):rod((-1.16,2.37,sz*.60),(1.16,2.37,sz*.60),.038,iron,8,S)
        def roof(a,b):return (-1.32+2.64*a,2.39+.24*sin(pi*b)+.034*sin(a*11+5*b),-.75+1.5*b)
        for j in range(3):
            def f(a,b,j=j):return roof((j+.009+.982*a)/3,b)
            cloth(f,12,16,0x83a09a,F,True)
        for a in (0,.333,.666,1):tube([roof(a,j/15)for j in range(16)],.012,0x486b67,5,F)
        for i in range(9):
            x0,y0,z0=roof(i/10,1)
            with at((x0,y0,z0)):box(0,-.073,.004,.153,.146,.014,0x688985,F)
    obj('WaitingCanopy_0633')
    with at((x,0,z-.27)):
        for sx in (-1,1):
            for sz in (-1,1):
                rod((sx*.728,.014,sz*.176),(sx*.684,.407,sz*.138),.041,fade(rust),7,S)
                box(sx*.728,.018,sz*.176,.135,.035,.128,worn,S,.012)
        for j in range(3):plank(0,.408,(j-1)*.168,1.94,.165,.053)
        for sx in (-1,1):
            rod((sx*.714,.36,-.139),(sx*.742,.947,-.265),.038,darkrust,7,S)
        for j in range(3):box(0,.646+j*.122,-.245,1.86,.104,.056,fade(wood,.075),W,.016)
        lathe(.78,.469,-.023,[(0,.073),(.14,.073),(.175,.055),(.20,.049)],0x497776,P,12)
        pole(.78,-.023,.669,.022,.052,ash,10,m=S)
        spot(-.24,.464,.112,.235,.062,0x896344,H)
    obj('WaitingBench_0485')
def build():
    state=rng.getstate()
    try:
        rng.seed(2026122802)
        salvage_yard();fence();oil_and_cargo();sorting_canopy();frayed_rope();flotsam();repair_bench();shelter()
    finally:rng.setstate(state)
