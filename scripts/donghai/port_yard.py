"""Quayside cargo shed and rolling gantry. The seals hang on separate locks."""
from port_mesh import *

BAYS=[(-10.64,0,-7.216),(-7.92,0,-7.216),(-5.2,0,-7.216)]

def seal(number):
    m=W if number==2233 else S
    color={1283:0xa95d39,2083:0x823e26,2233:0xbe8854}[number]
    w,h={1283:(.197,.109),2083:(.088,.193),2233:(.209,.089)}[number]
    # Wire loop emerges from a punched steel eyelet in the hinged hasp.
    length=.15 if number!=2083 else .085
    tube([(-.015,.026,-.025),(-.024,0,.013),(-.011,-length,.049),(.018,-length,.044),
          (.021,0,.012),(.011,.026,-.022)],.0038,iron if m==S else rope,5)
    with at((0,-length-h*.36,.041),roll={1283:-.09,2083:.086,2233:.061}[number]):
        box(0,0,0,w,h,.012,color,m,.005)
        for sign in (-1,1):
            box(0,sign*(h/2-.006),.0067,w*.926,.004,.002,tint(color,1.5),m)
            if m==W:
                for j in range(3):
                    x=sign*(.068+.008*j)
                    spot(x,u(-.022,.028),.007,.042,.0017,fade(bark),B,'z')
        if number==2083:
            stencil('3-0',0,.019,.008,.024,linen)
            stencil('76',0,-.024,.008,.026,ash)
            spot(.014,.011,.0083,.022,.009,darkrust,B,'z')
            box(0,-.073,.006,.051,.014,.004,iron,S)
        else:
            stencil('82-47' if m==S else '3-972',0,-.006,.008,.037,linen if m==S else bark)
            spot(-.032,-.014,.0085,.023,.019,tint(color,.92),B,'z')
        ring(0,h*.36,.007,.009,.0025,tin,'z',11,4,S)
        spot(0,h*.36,.007,.015,.014,tar,B,'z',10,.02)
        flecks(0,0,.009,w*.95,h*.86,27,0x70412b if m==S else sand,size=.006)
        for k in range(8):
            spot(u(-.08,.08)*w*5,u(-.37,.37)*h,.0093,.004,.002,salt,B,'z',4)

def waybill(x,y,z,number,variant):
    """Sun-bleached folded paper, a distinct print and fold for each cargo slip."""
    w,h=[(.184,.119),(.126,.179),(.177,.096),(.221,.082)][variant%4]
    with at((x,y,z),roll=.026*((variant%5)-2)):
        def paper(a,b):
            lev=(a*(1-b))**4
            return (w*(a-.5)-.021*lev,h*(b-.5)+.011*lev,.041*lev)
        cloth(paper,5,4,[sand,linen,shell,0xf4d293][variant%4],F)
        box(-w*.314,h*.232,.002,w*.236,h*.164,.002,red if variant%2 else navy)
        stencil(str(number)[-3:],w*.094,h*.2,.004,h*.224,worn)
        for i in range(3):
            box(-w*.129,-h*(.042+.097*i),.002,.618*w-.009*(i%2),.003,.001,iron)
        flecks(-w*.119,.0,.003,w*.683,h*.726,14,muddy,size=.007)
        spot(-w*.34,h*.434,.0034,w*.2,h*.066,linen,B,'z')

def casting(x,y,z,top=False,mud=False):
    box(x,y,z,.154,.134,.196,fade(darkrust if mud else iron,.18),S,.019)
    if z>-.5:
        spot(x,y,z+.099,.094,.051,tar,B,'z',10,.05)
        spot(x-.014,y+.017,z+.1,.069,.012,muddy if mud else worn,B,'z',6)
    if top:
        spot(x,y+.068,z,.06,.126,tar,B,'y',10,.046)

def container(index,c,upper=False):
    # Sidewall 42 mm trapezoidal corrugations and stiffened door ribs.
    box(0,1.319,-3.036,2.356,2.422,6.012,c,P)
    for sign in (-1,1):
        face=[]
        for i in range(19):
            z=-.115-i*.305
            for k,x in ((0,1.18),(.063,1.221),(.222,1.221),(.282,1.18)):
                ci=fade(c,.04)
                face.append([s.vert((sign*x,y,z-k),tint(ci,a)) for y,a in [(.167,.62),(2.432,1.08)]])
        bands(face,P)
        for y in (.104,2.515):
            box(1.169*sign,y,-3.028,.136,.14,6.074,blend(c,iron,.22),P,.014)
        for j in (0,-5.951):
            box(sign*1.151,1.318,j,.106,2.52,.139,tint(c,.86),P)
            for y in (.155,2.497):
                casting(sign*1.143,y,j,top=True)
        box(sign*.558,1.32,.023,1.109,2.335,.077,tar,P)
        box(sign*.56,1.32,.069,1.052,2.243,.065,fade(c),P,.013)
        for i in range(6):
            y=.392+i*.372
            box(sign*.55,y,.105,.954,.126,.04,fade(c,.105),P,.017)
            box(sign*.55,y-.061,.122,.94,.019,.016,tint(c,.721))
        if not upper:
            for k in range(3):
                x=sign*(1.089+.002*k)
                y=.414+k*.766
                tube([(x,y,.065),(x-.021*sign,y+.074,.079),
                      (x-.046*sign,y+.102,.091),(x-.046*sign,y+.141,.098)],.009,rubber,5)
                spot(x-.021*sign,y,.101,.074,.009,tar,B,'z',5)
        for j in range(2):
            x=sign*(.224+.637*j)
            pole(x,.174,.169,2.275,.026,fade(ash,.186),8,m=S)
            for y in (.229,.841,1.628,2.374):
                box(x,y,.153,.127,.071,.063,worn,S)
                box(x,y,.197,.074,.055,.045,fade(iron),S)
            pole(x,.174,.984,.108,.038,rust,8,m=S)
            box(x-.122*sign,1.012,.207,.306,.041,.052,ash,S,.009)
            box(x-.172*sign,1.009,.215,.041,.118,.063,iron,S,.01)
            if not upper:
                ring(x-.17*sign,.984,.248,.022,.007,rust,'z',9,4,S)
                for off in (-.049,.049):
                    rod((x+off,.23,.18),(x+off,.23,.211),.011,rust,5,S)
        for j in range(4):
            y=.358+.614*j
            x=sign*1.05
            box(x,y,.12,.246,.107,.068,fade(rust),S,.009)
            pole(x+sign*.055,.155,y-.095,.19,.037,darkrust,8,m=S)
            for h in (-.084,.084):
                pole(x+sign*.055,.155,y+h,.024,.043,worn,8,m=S)
                rod((x-sign*.068,y+h*.36,.148),(x-sign*.068,y+h*.36,.17),.015,worn,6,S)
            if not upper:
                for k in range(3):
                    spot(x-.056*sign+u(-.028,.028),y-.116,.106,.017,u(.081,.214),fade(rust,.14),P,'z')
                flecks(x,y,.156,.184,.086,7,salt,size=.009)
        stencil(str(241+index*17+sign*35),sign*.562,2.254,.105,.17,0xefe0b7)
        for k in range(36 if not upper else 8):
            x=u(.065,1.046)*sign
            y=u(.211,2.369)
            depth=.126 if (y-.323)%.372<.141 else .103
            spot(x,y,depth,u(.009,.072),u(.008,.086),fade(pick([rust,0xbda688,darkrust]),.19),B,'z',6)
        if not upper:
            for j in range(9):
                y=u(.314,2.402)
                spot(sign*1.223,y,-u(.11,5.7),u(.021,.254),u(.016,.197),fade(rust),P,'x',5)
    for y in (.134,2.516):
        box(0,y,.048,2.181,.112,.092,tint(c,.745),P)
        for i in range(10):
            spot(u(-1,1),y,.095,.137,.025,fade(rust,.17),P,'z')
    if upper: return
    # Uneven crushed gravel, shims, sand drift and old cargo clips.
    for x in (-1.,1.):
        box(x,.052,-.066,.297,.091,.841,bark,W,.012)
        spot(x,.011,.24,.791,.457,sand,G)
        for i in range(13):
            orb(x+u(-.266,.237),.026,u(.203,.453),u(.029,.078),u(.012,.041),u(.028,.063),
                fade(pick([muddy,ash,sand])),6,3,G,.26)
        for j in (-1,1):
            box(x+j*.069,.042,.548,.141,.034,.078,worn if j<0 else rust,S,.008)
            ring(x+j*.069,.066,.548,.028,.008,iron,n=8,q=4,m=S)
    chain((-.981,.072,.451),(-.411,.068,.692),10,.029,.009,rust,.016)
    chain((-.411,.065,.692),(-.637,.071,.862),5,.031,.008,iron,.009)
    for a in (-1,1):
        x=1.091*a
        for k in range(7):
            i=x+u(-.078,.086)
            tube([(i,.016,.512),(i+u(-.064,.071),.079,.48),(i+u(-.084,.136),u(.111,.277),.533)],
                 [.004,.014,.001],pick([moss,kelp,sand]),4)

def slips(index):
    # Separate seal remnants on different containers. The years and marks are fictional.
    records=[
       [(1233,-.527,1.602),(1333,-.527,1.274),(1383,.491,.624),(1433,.595,1.63)],
       [(1483,-.572,.574),(1533,-.494,1.659),(1583,.645,1.606),(1633,.603,.541)],
       [(1933,-.561,1.606),(1183,-.572,.61),(1083,.511,1.676),(1133,.567,.536)]]
    for variant,(number,x,y) in enumerate(records[index]):
        waybill(x,y,.109,number,variant+index)
    if index==0:
        tube([(-.86,.973,.199),(-.856,.893,.227),(-.794,.831,.198),
              (-.724,.927,.207),(-.709,.994,.18)],.008,rope,5)
        waybill(-.823,.862,.228,536,2)

def gantry():
    with at((-7.92,0,-9.8)):
        for side in (-1,1):
            x=5.391*side
            # Rails continue through the yard. The crane remains stationary.
            for j in range(26):
                z=-3.884+.524*j
                box(x,.013,z,.55,.035,.163,fade(bark),W)
                for k in (-1,1):
                    box(x+.103*k,.037,z,.073,.034,.087,iron,S)
            box(x,.048,2.882,.138,.091,13.85,rust,S)
            box(x,.103,2.882,.118,.028,13.85,worn,S)
            for j in range(14):
                spot(x+.14,.012,u(-3.,9.),u(.064,.232),u(.319,.718),fade(0x655647),G)
            box(x,.692,0,.814,.83,6.594,ochre,P,.046)
            for k in (-1,1):
                box(x,1.069,k*2.186,.923,.556,1.518,gold,P,.031)
                for dz in (-.53,.53):
                    rod((x-.384,.427,k*2.456+dz),(x+.384,.427,k*2.456+dz),.341,iron,14,S)
                    rod((x-.424,.427,k*2.456+dz),(x+.424,.427,k*2.456+dz),.141,ash,12,S)
                with at((x,7.194,k*1.807),pitch=-.061*k,roll=.024*side):
                    box(0,0,0,.781,12.266,.761,gold,P,.049)
                    for yy in (-5.84,-1.094,4.827):
                        box(0,yy,0,.819,.136,.803,ochre,P)
                    for yy in (-5.906,-5.556,-5.206):
                        box(0,yy,0,.8,.186,.79,ink,P)
                    for _ in range(27):
                        spot(u(-.34,.34),u(-5.,5.8),.383,u(.019,.131),u(.054,.28),rust,P,'z')
                rod((x,1.43,2.164*k),(x,4.72,-1.939*k),.116,ochre,7)
                rod((x,8.196,1.889*k),(x,11.962,-1.491*k),.118,ochre,7)
                rod((x,10.106,1.688*k),(x-2.526*side,13.341,1.491*k),.184,ochre,7)
            for yy in (4.71,8.276,12.722):
                box(x,yy,0,.632,.37,3.941,ochre,P)
            if side<0:
                for j in (-1,1):
                    pole(x+.471,j*.31,.917,12.361,.043,ink)
                for j in range(34):
                    rod((x+.471,1.124+.348*j,-.31),(x+.471,1.124+.348*j,.31),.035,tin,6)
        for side in (-1,1):
            z=1.512*side
            for yy in (13.231,15.106):
                box(0,yy,z,14.02,.388,.566,gold,P)
            for k in range(14):
                x=-6.5+k
                rod((x-.5,13.399,z),(x+.5,14.963,z),.102,ochre)
                rod((x+.5,13.399,z),(x-.5,14.963,z),.069,gold)
                pole(x,z,15.254,1.068,.026,iron)
            for yy in (15.77,16.262):
                rod((-6.57,yy,z),(6.57,yy,z),.031,iron,7)
        for x in (-6.38,-5.151,0,5.151,6.38):
            box(x,15.13,0,.442,.32,3.582,ochre,P)
        # Projecting glass-sided cab and overhead trolley.
        box(4.111,12.539,2.137,1.65,1.52,1.73,navy,P,.071)
        for y in (11.905,13.131):
            box(4.111,y,2.137,1.761,.227,1.846,ochre,P,.028)
        for j in (-1,1):
            box(4.111+.396*j,12.544,3.009,.725,.819,.051,0x70a2ab,L)
        box(0,14.787,0,2.734,1.311,2.541,ochre,P,.054)
        for k in (-1,1):
            for side in (-1,1):
                rod((k*1.064,14.219,side*1.008),(k*2.294,8.293,side*.879),.022,iron,7)
                rod((k*1.174,14.219,side*1.121),(k*2.407,8.293,side*.993),.022,worn,7)
            box(0,8.146,k*.931,5.719,.346,.286,gold,P)
            box(k*2.651,8.076,0,.391,.352,2.387,ochre,P)
            for side in (-1,1):
                box(k*2.653,7.796,side*.965,.274,.292,.273,iron,S)
                rod((k*1.684,8.214,side),(k*2.43,8.618,side),.103,iron)
    finish('RailGantry_0037_0238')

def build_yard():
    for i,pos in enumerate(BAYS):
        with at(pos):
            container(i,[0x356777,0xb45236,0x337e72][i])
            if i!=2:
                with at((0,2.553,0)):
                    container(i+4,0xc4bda6 if i==1 else 0x894936,True)
        finish('FreightBay'+str(i))
        with at(pos):
            slips(i)
        finish('Near_FreightPaper'+str(i))
        num=[1283,2083,2233][i]
        seal(num)
        finish('Seal'+str(num),(pos[0]+.054,.967,pos[2]+.258))
    gantry()
    for j in range(4):
        x=-11.996+2.72*j
        for i in range(8):
            box(x,.003,-12.663+.819*i,.081,.007,.771,fade(gold,.18))
        box(x+.169,.003,-6.656,.411,.007,.09,gold)
    for j in range(2):
        z=-5.831+3.692*j
        for i in range(11):
            box(-13.92+i*1.27,.005,z,1.202,.009,.088,fade(0xd5b36d,.11))
        for x in (-13.961,-1.298):
            pole(x,z,.009,.813,.071,ink)
            for i in range(3):
                pole(x,z,.188+.206*i,.088,.073,gold)
    for i in range(3):
        with at((-10.64+i*2.72,.011,-6.103),pitch=-pi/2):
            stencil('0'+str(i+1),0,0,0,.306,0xe3b86e)
    for j in (-1,1):
        z=-3.953+j*.889
        for i in range(51):
            x=-14.719+.268*i
            with at((x,.008,z-.151*cos(x*.44)),yaw=.061*sin(x*.44)):
                box(0,0,0,.266,.007,.242,fade(0x7d7166,.061))
                if i%3:
                    for sign in (-1,1):
                        with at((0,.006,sign*.068),yaw=.49*sign):
                            box(0,0,0,.029,.003,.151,0x68635f)
    for k in range(136):
        x,z=u(-13.41,-2.19),u(-6.913,-2.464)
        orb(x,.018,z,u(.016,.077),u(.01,.027),u(.017,.052),fade(pick([muddy,ash,sand])),5,3,G,.31)
    for i in range(7):
        spot(u(-11.,-3.),.015,u(-4.8,-3.71),u(.19,.56),u(.13,.263),fade(0x5e554b),H)
    finish('FreightApron_0187_0287_0487')

