"""Restore the original 24-place exhibit to shore work scale, preserving all pivots.

The original Chinese-named project is opened as a read-only input. Only the
separate port-legacy.blend and port-legacy.glb are saved.
"""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from port_mesh import *
from port_shop import shuttle, ball
from port_boats import planking, pilothouse, rubbing_strips, side_pocket

def mug(x,y,z):
    lathe(x,y,z,[(0,.046),(.015,.052),(.105,.057),(.114,.056,navy),
          (.115,.047,navy),(.087,.046,bark),(.086,.002,bark)],linen,B,12)
    ring(x+.065,y+.062,z,.031,.007,navy,'z',11,4)

def thermos(x,y,z):
    lathe(x,y,z,[(0,.082,ink),(.034,.094,iron),(.044,.094,jade),(.259,.092,sea),
          (.311,.061,jade),(.322,.049,iron),(.357,.046,wood),(.378,.043,oak)],sea,B,12)
    for yy in (.081,.236):ring(x,y+yy,z,.092,.006,linen,n=12,q=4)
    tube([(x+.074,y+.281,z),(x+.154,y+.26,z),(x+.142,y+.094,z),(x+.09,y+.081,z)],.013,iron,5)

def manifest(x,y,z):
    with at((x,y,z),yaw=.19):
        box(0,.011,0,.267,.022,.203,bark,W)
        for i in (-1,1):
            box(i*.066,.024,0,.126,.011,.19,linen,B)
            for j in range(7):box(i*.066,.03,-.069+.018*j,.089-.017*(j%3),.001,.003,ash)
        rod((-.084,.034,.081),(.103,.035,.069),.005,navy,6)

def hat(x,y,z):
    lathe(x,y,z,[(0,.134),(.021,.147),(.071,.135),(.128,.097),(.144,.054)],gold,P,14)
    box(0,.018,.09,.231,.028,.135,ochre,P,.012)
    tube([(x,y+.039,z-.132),(x,y+.141,z-.061),(x,y+.146,z+.065),(x,y+.042,z+.127)],.009,ochre,6)
    ring(x,y+.034,z,.13,.005,linen,n=15)

def oilskin(x,y,z,c=gold):
    """Hanging oilskin with open cuffs, reflective tapes and a puckered hem."""
    with at((x,y,z)):
        rows=[]
        for level,(h,r,color) in enumerate([(0,.294,c),(.043,.296,c),(.26,.26,c),
             (.279,.26,linen),(.328,.257,linen),(.347,.261,c),(.699,.268,c),
             (.856,.248,c),(.935,.104,c),(.987,.099,ochre)]):
            row=[]
            for k in range(22):
                a=k*tau/22
                l=r+.016*sin(7*a+.38*level)
                row.append(s.vert((l*cos(a),h+.017*sin(4*a),l*.431*sin(a)),fade(color,.042)))
            rows.append(row)
        bands(rows,F,True,True,True)
        for sign in (-1,1):
            tube([(sign*.194,.83,0),(sign*.294,.769,0),(sign*.331,.493,.056),
                  (sign*.352,.372,.095),(sign*.361,.312,.098),(sign*.37,.242,.105)],
                 [.082,.103,.089,.082,.078,.071],[c,c,c,linen,linen,c],10,F)
            box(sign*.176,.553,.091,.044,.49,.015,linen)
            box(sign*.134,.168,.111,.183,.132,.016,tint(c,.878),F,.012)
        tube([(0,.064,.131),(0,.427,.125),(0,.824,.119),(0,.93,.056)],.008,darkrust,5)
        ring(0,1.022,0,.051,.009,iron,'z',10,4)
        flecks(0,.093,.13,.382,.155,26,linen,size=.013)

def boots(x,y,z):
    for sign in (-1,1):
        with at((x+.139*sign,y,z),yaw=.081*sign):
            lathe(0,0,0,[(0,.091),(.07,.084),(.138,.083),(.269,.089),(.391,.111),
                  (.411,.113,ochre),(.415,.097,ochre),(.304,.091,tar)],rubber,B,12)
            orb(0,.073,.093,.099,.071,.161,ink,9,5)
            box(0,.021,.054,.198,.041,.339,tar,B,.019)

def gloves(x,y,z):
    for j in (-1,1):
        with at((x+j*.094,y,z),yaw=j*.231):
            box(0,.03,0,.129,.046,.145,sand,F,.016)
            box(0,.031,-.085,.14,.049,.044,ochre,F,.013)
            for i in range(4):orb((i-1.5)*.032,.027,.083,.018,.019,.072-.009*abs(i-1),linen,6,4)
            rod((.047*j,.017,-.026),(.096*j,.019,.038),.023,linen,7)
            flecks(0,.055,0,.116,.123,7,salt,size=.013,axis='y')

def basket(x,y,z,r=.286):
    """Cane basket. The curved lattice is open through to the planked bottom."""
    with at((x,y,z)):
        lathe(0,0,0,[(0,r*.723),(.034,r*.767)],wood,W,14)
        for i in range(6):
            ring(0,.021+i*r*.181,0,r*(.731+.048*i),r*.039,fade(pine),n=15,q=4)
        for k in range(14):
            a=k*tau/14
            rod((r*.723*cos(a),0,r*.723*sin(a)),(r*cos(a),r,r*sin(a)),r*.026,fade(oak),4)
        ring(0,r,0,r,.014,bark,n=15,q=5)
        for j in (-1,1):
            tube([(j*r*.94,r,-.086),(j*r*1.047,r+.076,-.052),
                 (j*r*1.047,r+.076,.052),(j*r*.94,r,.086)],.012,rope,5)

def catch_crate(x,y,z):
    with at((x,y,z)):
        box(0,.042,0,.603,.083,.403,linen)
        for sign in (-1,1):
            box(sign*.282,.173,0,.044,.346,.411,0xecebd7,B,.011)
            box(0,.173,sign*.184,.532,.346,.041,0xecebd7,B,.011)
        box(0,.246,0,.526,.102,.327,0xaac6c5,B)
        for j in range(32):
            orb(u(-.22,.221),u(.29,.333),u(-.132,.132),.033,.023,.027,
                pick([linen,glass,ash,salt]),5,3,B,.206)
        for j in range(3):
            with at((0,.347,-.112+j*.108),yaw=.1-.13*j):
                orb(.016,0,0,.173,.043,.052,[ash,blue,0x789eaa][j],10,5)
                orb(.135,.026,.02,.013,.012,.012,ink,6,4)
                poly([(-.128,.021,0),(-.241,.024,-.061),(-.222,.024,0),(-.241,.024,.062)],navy)
                for k in range(3):
                    spot(.02-.041*k,.044,0,.009,.042,linen,B,'y',4)
        with at((0,.365,-.186),pitch=-1.241):
            box(0,0,.201,.62,.041,.414,linen,B,.018)
            box(0,-.024,.201,.543,.02,.342,0xd0d8ce)
        flecks(0,.063,.207,.482,.056,12,0xb67964,size=.012)

def damage_board(x,y,z,w,d):
    box(x,y,z,w,.08,d,fade(0xb6825a),W,.009)
    flecks(x,y+.041,z,w*.88,d*.91,6,linen,axis='y',size=.027)
    for i in (-1,1):
        pole(x+i*w*.381,z,y+.041,.006,.013,darkrust,5)

def booth(cold=False):
    # Shared shell only. One is a glazed office with a ledger, the other a
    # heavily insulated freezer with frost, thermometer and padded curtain.
    box(0,.109,0,2.716,.21,2.192,navy,G,.035)
    box(0,1.302,-.994,2.55,2.407,.112,ash,P)
    for j in (-1,1):
        box(j*1.229,1.292,0,.107,2.425,2.071,0xa7bdbe,P)
        for i in range(8):
            box(j*1.303,1.329,-.941+i*.264,.061,2.269,.052,fade(ash),P)
        for k in (-1,1):
            box(j*1.233,1.311,k*1.016,.102,2.477,.093,sea,P)
    box(0,2.523,0,2.917,.14,2.432,navy,P,.026)
    for j in range(14):box((j-6.5)*.211,2.614,0,.172,.068,2.417,fade(blue if cold else sea),P)
    if cold:
        box(0,1.31,1.,2.485,2.412,.119,0xb7c8c3,P)
        box(-.227,1.084,1.085,1.36,1.916,.106,iron,S)
        box(-.226,1.068,1.145,1.21,1.807,.109,linen,P,.024)
        for j in range(5):
            x=-.782+j*.236
            def panel(a,b):
                return (x+.251*a,.181+1.79*b+.013*cos(a*6),1.216+.031*sin(a*pi)+.016*cos(12*b))
            cloth(panel,5,7,[0x9bada5,0xabbbb6,0xb4c4bc,0xaab5aa,0xa2aca7][j])
            tube([panel(.46,t/8) for t in range(9)],.011,salt,4)
        box(-.196,2.045,1.17,1.464,.132,.221,navy,P,.016)
        box(.876,1.676,1.102,.223,.546,.064,linen,P,.013)
        box(.876,1.691,1.137,.021,.413,.019,red)
        for j in range(12):
            box(.92,1.512+.031*j,1.136,.054 if j%4==0 else .031,.012,.016,worn)
        for j in range(2):
            box(.981,.187+.344*j,1.451,.637,.341,.432,0xdddedd,B,.027)
            box(.981,.345+.344*j,1.451,.671,.052,.467,ash)
        spot(.071,.008,1.5,1.621,.687,0x6e8d94,H)
        for _ in range(25):
            orb(u(-1.25,.66),.03,u(1.081,1.748),u(.017,.083),u(.022,.057),u(.022,.069),
                pick([salt,glass,linen]),5,3,B,.32)
        return
    box(0,.601,1.,2.446,1.048,.131,0xabc3bf,P)
    box(0,2.34,1.,2.446,.288,.131,0xabc3bf,P)
    for x in (-1.126,-.386,.386,1.126):
        box(x,1.64,1.069,.057,1.116,.068,navy,P)
    for x in (-.753,.753):
        box(x,1.653,1.033,.707,.991,.014,glass,L)
        box(x,1.493,1.092,.746,.043,.049,navy)
    box(0,1.093,.893,2.519,.094,.792,wood,W,.016)
    mug(.293,1.149,1.002)
    thermos(-.658,1.145,.825)
    manifest(-.124,1.144,1.116)
    for i in (-1,1):
        ring(.704+i*.044,1.154,1.143,.037,.004,iron,n=9,q=4)
        rod((.704+i*.073,1.155,1.149),(.704+i*.085,1.155,1.042),.003,darkrust,5)
    rod((.694,1.155,1.139),(.715,1.155,1.139),.005,iron,5)
    for j in range(2):
        box(-.796+j*1.552,1.85,1.078,.369,.266,.012,linen)
        for i in range(5):
            box(-.796+j*1.552,1.91-i*.037,1.086,.281-.018*(i%3),.009,.004,ash)
    stencil('629',.754,1.421,1.082,.059,ink)
    pole(-.651,.034,2.624,.256,.076,worn)
    ring(-.651,2.941,.081,.311,.023,iron,'z',16,5)
    for j in range(6):
        with at((-.651,2.941,.081),roll=j*tau/6):
            orb(0,.147,0,.044,.125,.016,ash,7,4)
            rod((0,0,.03),(0,.303,.03),.009,navy,4)
    rod((-.651,2.941,.026),(-.651,2.941,.143),.053,ink)
    box(1.014,.813,1.136,.279,.349,.048,bark,W)
    box(1.014,.813,1.168,.218,.292,.024,salt)
    for i in range(7):box(1.014,.907-i*.029,1.185,.159,.008,.004,ash)
    flecks(-.043,.532,1.068,2.254,.547,31,rust,size=.047)

def seating(n):
    if n==537:
        for x in (-.886,.886):
            for z in (-1.21,-.75):box(x,.371,z,.086,.742,.091,iron)
        for z in (-1.239,-1.031,-.823):damage_board(0,.762,z,2.193,.202)
        def unstitched(a,b):
            return (-.874+.992*a,.842+.02*sin(10*a)+.016*cos(8*b),-1.314+.564*b)
        woven(unstitched,14,8,.007,mint)
        for i in range(5):
            x,y,z=unstitched(i*.25,1)
            orb(x,y+.022,z,.051,.054,.052,orange if i%2 else salt,7,5)
        shuttle(.363,.821,-.896,.052)
        ball(.683,.806,-1.051,.139,sand)
        basket(1.238,.003,-.98)
        for sign in (-1,1):
            for k in (-1,1):rod((sign*.227,.012,k*.192),(.161*sign,.448,.133*k),.047,rust,6)
        box(0,.447,0,.498,.064,.431,wood,W,.026)
        return
    for sign in (-1,1):
        for z in (-.267,.247):
            rod((.917*sign,.007,z),(.872*sign,.396,.77*z),.057,darkrust if n==2138 else iron,6)
            pole(.917*sign,z,.008,.076,.078,ash,6)
        box(sign*.876,.389,-.011,.102,.09,.646,sea,P)
        if n not in (285,2138):
            rod((.889*sign,.31,-.273),(.889*sign,1.016,-.361),.046,iron,6)
    for i in range(4):
        damage_board(0,.432,(i-1.5)*.157,2.256,.149)
    if n not in (285,2138):
        for j in range(3):
            box(0,.618+j*.151,-.301-j*.024,2.199,.133,.062,fade(oak),W,.01)
            for x in (-.89,.89):rod((x,.618+j*.151,-.294-j*.024),(x,.618+j*.151,-.251-j*.024),.014,rust,6,S)
    if n in (285,2138,2284,2583):
        for x in (-1.426,1.426):
            box(x,1.294,-.726,.089,2.588,.12,navy,P)
            box(x,.138,-.726,.201,.274,.196,ash,G,.02)
            rod((x,1.886,-.713),(x,2.37,.633),.042,iron,6)
        for i in range(11):
            box(0,.115+.216*i,-.847,2.926,.208,.063,
                fade(0x587985 if n==2583 else 0x59928a),W)
        with at((0,2.493,-.093),pitch=.099):
            box(0,0,0,3.273,.105,2.342,navy,P)
            for i in range(18):
                box((i-8.5)*.181,.069,0,.156,.04,2.39,fade(sea if n!=2583 else blue),P)
        if n==285:
            oilskin(.893,.927,-.619,0xe6a639)
            rod((.881,1.942,-.826),(.881,1.942,-.556),.021,iron)
            for x in (-1.106,-.64):
                for z in (.569,1.05):
                    box(x,.374,z,.051,.748,.051,bark,W)
            box(-.883,.769,.818,.672,.074,.63,oak,W,.014)
            hat(-.967,.811,.823)
            spot(-.701,.81,.981,.141,.112,bark)
        if n==2138:
            mug(-.833,.478,.115)
            box(.827,.498,.011,.283,.043,.314,salt,F,.017)
            box(.823,.527,.056,.261,.023,.234,ash,F,.01)
        if n==2284:
            box(1.299,.279,.414,.426,.558,.284,bark,F,.046)
            ring(1.299,.569,.414,.088,.019,iron,'z',10,5)
            for x in (1.173,1.439):box(x,.278,.414,.044,.567,.294,rope,F,.01)
        if n==2583:
            mug(.866,.476,.136)
            manifest(-.798,.476,.011)
    if n==731:
        thermos(1.245,.014,.124)
        for x in (-.91,.91):
            spot(x,.008,.244,.29,.103,0x495863)

def wharf(n):
    if n==31:
        box(0,.277,0,3.952,.552,4.1,0xaab1ae,G,.049)
        for j in range(35):
            box(0,.556,-1.952+j*.116,3.86,.008,.019,fade(ash))
        for i in range(33):
            orb(u(-1.931,1.933),u(.056,.376),2.057,.055,.046,.029,
                pick([salt,linen,muddy]),6,3,B,.231)
        for x in (-.54,-.358,.429):
            spot(x,.565,u(-.2,.51),.043,1.53,0x646961,H)
    elif n==87:
        for j in range(5):
            with at((0,.49,1.664-.832*j),pitch=-.044 if j<2 else .044):
                box(0,0,0,1.138,.124,.831,fade(wood),W)
        for j in (-1,1):
            box(j*.568,.593,0,.078,.158,4.151,iron)
            for z in (-1.721,1.71):pole(j*.51,z,.001,.455,.069,bark)
        basket(-.991,0,.351)
        basket(-1.013,.227,.394,.265)
        basket(.989,.002,-.691)
        for j in range(41):
            spot(u(-.476,.476),.561,u(-1.861,1.831),.042,.026,salt)
        for j in range(6):
            spot(.879+j%2*.238,.009,-.312+j*.321,.121,.236,fade(0x414e58),H)
    else:
        for i in range(18):
            damage_board(0,.516,-1.965+i*.231,1.449,.223)
        for sign in (-1,1):
            box(.495*sign,.313,0,.12,.328,4.097,bark,W)
            for z in (-1.887,0,1.887):
                pole(.654*sign,z,.001,1.271,.085,wood,10,m=W)
                pole(.654*sign,z,.011,.152,.089,kelp)
                pole(.654*sign,z,1.196,.075,.089,linen)
            for j in (-1,1):
                line((.654*sign,1.149,0),(.654*sign,1.149,1.887*j),.018,rope)
        coil(.384,.559,.329,.107,.023,sand,2)
    if n!=133:
        for side in (-1,1):
            for z in (-1.917,1.917):
                pole(side*.653,z,.024,1.13,.052,iron)
                pole(side*.653,z,1.049,.134,.059,gold)
            line((side*.653,1.103,-1.917),(side*.653,1.103,1.917),.021,rope,.182)


def scrap(n):
    aboard=n in (1232,1282)
    if aboard:
        for j in range(6):damage_board(0,.056,-.618+j*.236,1.98,.227)
        box(0,.127,-.691,1.98,.207,.061,bark,W)
        coil(.554,.101,-.183,.216,.032,rope,3)
        spot(-.277,.104,.033,.8,.478,0x5f4738,H)
    else:
        spot(-.02,.009,.035,2.484,1.967,0x826a50,G,n=21,rough=.111)
        spot(-.044,.012,.181,1.791,1.387,0x4e4840,G,n=16)
        for j in range(6):
            orb(.548+.284*cos(j*1.22),.113,.397*sin(j*.84),.226,.168,.16,fade(muddy),7,4,G,.231)
        for j in range(11):
            x,z=u(-.781,.804),u(-.508,.571)
            orb(x,.034,z,.066,.021,.034,pick([linen,sand,shell]),5,3,B,.218)
    def rag(a,b):
        return (-.639+.804*a+.089*sin(3*b),(.168 if aboard else .074)+.023*cos(17*a)+.031*sin(12*b),
                -.321+.743*b+.042*cos(12*a))
    cloth(rag,16,12,0xc4a27d if n in (1232,1286) else 0x988361,F,True)
    for j in range(22):
        p=V(rag(j/21,1))
        tube([p,p+V((.014,.009,.046)),p+V((u(-.032,.061),-.014,u(.063,.157)))],
             [.006,.004,.001],fade(sand),4)
    for i in range(33):
        p=V(rag(u(.09,.86),u(.033,.923)))
        spot(p.x,p.y+.005,p.z,.042,.021,fade(salt if aboard else kelp))
    for i in range(3):
        p=V(rag(.14+i*.307,.02))
        tube([p,p+V((.018,.033,.044)),p+V((.07,.047,.187))],.017,fade(rope if aboard else weed),5)

def kit(n):
    if n==33:
        box(0,.045,0,.87,.09,.438,iron,S,.018)
        for j in (-1,1):
            lathe(j*.227,.09,0,[(0,.122,rust),(.069,.099,iron),(.281,.086,darkrust),
                    (.301,.133,worn),(.341,.138,iron),(.373,.112,worn)],iron,S,12)
            for k in (-1,1):pole(j*.356,k*.141,.091,.038,.031,rust,6,m=S)
        tube([(.331*cos(k*.366),.153+.011*k,.117*sin(k*.366)) for k in range(19)],.018,rope,6)
        tube([(.267,.33,-.069),(.44,.018,-.095),(.626,.022,.126),(.439,.017,.477),(.121,.016,.494)],
            .017,rope,5)
        coil(-.596,.009,.383,.213,.022,rope,4)
    elif n==34:
        for x in (-.815,.815):
            pole(x,-.127,.007,1.928,.047,iron)
            box(x,.041,-.127,.419,.082,.541,navy,P,.017)
        rod((-.915,1.836,-.127),(.914,1.836,-.127),.038,rust)
        for x,c in ((-.372,gold),(.39,orange)):
            oilskin(x,.771,-.086,c)
            boots(x,.014,.108)
        box(0,1.933,-.116,1.81,.062,.436,bark,W)
        hat(-.397,1.972,-.076)
        gloves(.314,1.972,-.103)
    elif n==35:
        for x in (-.596,.596):
            for z in (-.308,.308):
                tire_col=ink
                rod((x,.159,z-.043),(x,.159,z+.043),.15,tire_col,12)
                rod((x,.159,z-.053),(x,.159,z+.057),.071,worn,10,S)
            box(x,.402,0,.063,.537,.596,iron)
        box(0,.661,0,1.721,.09,.932,navy,P,.025)
        box(0,.72,0,1.683,.046,.907,ash,S,.019)
        catch_crate(-.374,.746,.128)
        catch_crate(.373,.746,.063)
        for i in range(15):
            orb(u(-.767,.77),.773,.361,.029,.025,.021,fade(glass),5,3,B,.29)
        spot(.277,.007,.253,1.695,.879,0x406072,H)
        for i in range(4):spot(.18*i,.008,.736+.253*i,.12,.207,0x394958,H)
    elif n==36:
        for j in range(5):
            ring(0,.111+j*.114,0,.469-.032*j,.076,fade(jade),n=14,q=5)
        def bundled(a,b):
            r=.632-.208*b+.036*sin(16*pi*a)
            return r*cos(tau*a),.031+b*.614+.037*sin(8*pi*a),.81*r*sin(tau*a)
        woven(bundled,36,12,.012,0x80ad9a)
        for i in range(15):
            x,y,z=bundled(i/15,.969)
            orb(x,y,z,.056,.059,.059,salt if i%2 else orange,7,4)
        ball(.719,.004,.216,.101,sand)
        shuttle(.784,.024,.422)
        spot(-.106,.006,.088,1.57,1.383,0x354d53,H)
    elif n==86:
        pole(0,0,.002,1.759,.061,navy)
        pole(0,0,0,.077,.287,ink)
        ring(0,1.31,.176,.246,.062,coral,'z',28,8)
        ring(0,1.31,.179,.338,.012,rope,'z',24,5)
        for j in range(4):
            with at((0,1.31,.179),roll=j*pi/2):
                box(0,.247,0,.1,.131,.132,linen,B,.019)
                box(0,.31,0,.024,.075,.045,rope,B,.01)
        box(0,1.588,.114,.148,.099,.178,worn,S,.019)
        stencil('76',.187,1.471,.245,.032,linen)
        for i in range(21):
            a=u(0,tau)
            spot(.251*cos(a),1.31+.251*sin(a),.239,.014,.009,fade(salt),B,'z',5)
        coil(.134,.012,.362,.149,.014,rope,4)
    elif n==237:
        box(0,1.228,0,2.558,2.456,2.211,0xad4930,P,.029)
        box(0,.104,0,2.716,.207,2.331,navy,P)
        for sign in (-1,1):
            box(.589*sign,1.286,1.102,1.174,2.061,.084,rubber)
            box(.589*sign,1.286,1.149,1.092,1.996,.068,0xc35a3f,P,.016)
            for j in range(5):
                box(.589*sign,.524+.36*j,1.189,1.031,.133,.048,fade(coral),P,.017)
                box(1.093*sign,.511+.353*j,1.211,.218,.081,.074,fade(darkrust),S,.013)
                pole(1.172*sign,1.236,.459+.353*j,.151,.031,ash,7,m=S)
            for k in (.224,.91):
                pole(k*sign,1.251,.269,2.031,.031,ash,8,m=S)
                box(k*sign-.119*sign,1.081,1.29,.314,.063,.079,ochre,S,.011)
                for y in (.342,.975,2.197):box(k*sign,y,1.245,.134,.076,.102,iron,S)
            for j in range(8):
                box(sign*1.292,1.286,-.919+j*.261,.052,2.169,.096,fade(rust),P)
            for j in range(5):
                tube([(sign*.028,.452+j*.35,1.149),(.048*sign,.539+j*.35,1.205),
                    (.066*sign,.574+j*.35,1.194)],.012,rubber,5)
            stencil('04' if sign<0 else '68',sign*.551,1.787,1.218,.106,linen)
            flecks(sign*.519,1.292,1.187,.943,1.783,31,rust,size=.036)
            flecks(sign*.019,1.099,1.156,.028,1.299,27,salt,size=.011)
    elif n in (1232,1236,1282,1286):
        scrap(n)

def gate_extras():
    # Boom, dock and bollards in the source use the same physical pivot as before.
    for i in range(11):
        box((i-5)*.282,.067,.958,.278,.097,.231,gold if i%2 else ink,B,.024)
    for j in (-1,1):
        for i in range(6):
            box(.97*j,.028,.312+i*.336,.173,.027,.165,0x40525e)
    # Weigh counter beside the boom, facing the incoming visitor.
    with at((-2.553,0,-.227)):
        box(0,.498,0,1.032,.993,.812,0x879c9d,P,.036)
        box(0,1.029,.124,1.232,.096,1.17,wood,W,.013)
        for x in (-.471,.471):
            for z in (-.38,.38):
                box(x,1.539,z,.069,1.047,.074,navy)
        box(0,1.532,-.387,.931,1.021,.068,linen,P)
        box(0,2.101,0,1.338,.123,1.142,jade,P,.019)
        manifest(-.138,1.082,.498)
        mug(.307,1.083,.473)
        box(.021,1.612,-.312,.543,.402,.036,salt)
        for j in range(5):box(0,1.727-j*.051,-.29,.361-.039*(j%3),.014,.006,worn)
    finish('WeighStation',parent=bpy.data.objects['Port_0090'])

def refresh():
    original=ROOT/'world/东海市港口.blend'
    bpy.ops.wm.open_mainfile(filepath=str(original),load_ui=False)
    bpy.context.preferences.filepaths.save_version=0
    scene=bpy.context.scene
    scene.name='东海市 · 旧港与候工棚'
    scene.render.threads_mode='FIXED'
    scene.render.threads=1
    scene.cycles.samples=3
    scene.cycles.max_bounces=3
    scene.cycles.use_denoising=True
    scene.render.resolution_percentage=100
    # Keep all valid authored roots, the pier underlay, old tender, lights and pivot.
    for obj in list(scene.objects):
        if obj.name.startswith('Detail_') or obj.name in ('Studio','FishingBoat') or obj.type in ('LIGHT','CAMERA'):
            bpy.data.objects.remove(obj,do_unlink=True)
    materials()
    roots={int(obj.name[5:]):obj for obj in scene.objects if obj.name.startswith('Port_')}
    assert len(roots)==24
    for n,parent in roots.items():
        if n==90:
            gate_extras()
            colors=bpy.data.objects['Boom'].data.color_attributes['Tint']
            for color in colors.data:
                r,g,b,a=color.color
                if r>.6:color.color=linear(gold if g>.31 else ink)
            boat=group('FishingBoat',(.6,.05,-23.4),parent)
            planking(1)
            pilothouse(1)
            rubbing_strips(1)
            side_pocket()
            finish('WorkingBoat',parent=boat)
            continue
        if n in (139,390):
            if n==139:
                for j in (-2,2):pole(j,0,.136,.186,.096,rust,8)
                for j in (-6,-2,2,6):
                    x=j*.25
                    ring(x,3.02+.46*(j/8)**2-.214,0,.124,.009,iron,n=12)
            else:
                for j in range(20):
                    a=u(0,tau)
                    with at(yaw=a):
                        spot(0,u(.344,.606),.464,.037,.024,rust,B,'z')
                ring(0,2.93,0,.486,.031,rust,n=20)
            finish('FixturePatina'+str(n),parent=parent)
            continue
        if n in (31,87,133):wharf(n)
        elif n in (285,537,731,2138,2284,2583):seating(n)
        elif n in (39,88):booth(n==88)
        else:kit(n)
        assert s.verts,n
        finish('Detail_%04d'%n,parent=parent)
    export('port-legacy')
    scene.world.use_nodes=True
    scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.27,.42,.69,1.)
    studio(scene,(8,11,7))
    box(0,-.191,0,74,.346,74,0x27384d)
    finish('Studio')
    save(scene,'port-legacy',{
        'dock':((12,25,38),(0,.3,-2.4),40,1024,720,43),
        'office':((-10.59,2.157,15.49),(-13.71,1.244,10.563),40,884,636),
        'workers':((6.198,2.664,9.976),(2.764,1.019,5.012),46,874,622),
        'fish':((-.596,1.938,7.787),(-2.747,.826,5.026),49,908,644),
        'repair':((10.507,2.121,7.279),(8.314,.55,4.391),44,898,624)
    })

if __name__=='__main__':refresh()

