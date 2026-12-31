"""Working fixtures and street stories. Part names are the mount points in market.ts."""
from market_mesh import *
from market_lane import facade, KERB, maple, grass, potted

FRONT='03 · 老店门口'
WARES='04 · 档口与货品'
PROMO='05 · 纸张与广告'
POWER='06 · 照明与线路'


def thread(a,b,r=.003,c=straw,n=4):
    a,b=V(a),V(b)
    mid=(a+b)*.5
    mid.y-=(a-b).length*.24
    cord([a,mid,b],r,c,n)


def globe(x,y,z,on=True,mat='Bulb'):
    rod((x,y+.016,z),(x,y+.082,z),.023,brown,7)
    rod((x,y+.027,z),(x,y+.046,z),.025,amber,6)
    with finish(mat if on else 'Paint'):
        lathe(x,y,z,[(-.073,.014),(-.068,.031),(-.044,.047),(-.021,.042),(.015,.022),(.021,.02)],
              0xffdf8e if on else 0x908061,8)

def festival(x0,x1,z,top,sag,n,mat='Bulb'):
    def curve(u):return top-sag*(1-4*(u-.5)**2)
    pts=[(x0+(x1-x0)*k/20,curve(k/20),z+.016*sin(k*2.6)) for k in range(21)]
    cord(pts,.009,black,5)
    for j in range(n):
        u=(j+.5)/n
        x=x0+(x1-x0)*u
        y=curve(u)
        drop=.107+.033*(j%3)
        rod((x,y,z),(x,y-drop+.064,z),.008,deep,4)
        globe(x,y-drop,z,j!=2,mat)
        if j in [1,3]:
            rod((x,y+.003,z),(x+.061,y-.009,z),.014,slate,5)
            cord([(x+.017*j,y+.012,z),(x+.025*j,y-.018,z+.016),(x+.035*j,y-.097,z-.021)],.004,sand,4)
            for k in range(3):rod((x-.047+.012*k,y-.013,z),(x-.044+.012*k,y+.005,z+.01),.005,0x806752,4)

def barber():
    with facade(-1,0):
        with part('Barber',group=FRONT):
            for s in [-1,1]:
                block(1.61*s,2.216,.361,.051,.064,.688,rust,6)
                rod((1.61*s,1.889,.17),(1.61*s,2.177,.599),.019,rust)
            festival(-1.61,1.61,.653,2.222,.206,10,'Shop')
            cord([(-1.618,2.216,.644),(-1.76,2.136,.354),(-1.77,1.79,.21)],.011,brown)
            # A faded strip of the cloth that originally surrounded the shop sign.
            plane(4,9,lambda u,v:(-1.58+u*.529,1.897+v*.31+.02*cos(3*pi*u),.596+.04*(1-v)*sin(u*9)),0xa94336,5)
            with local(-.314,.0,.711):
                bevel(0,.081,0,.451,.164,.451,0x6d4835,.024,2)
                bevel(0,.183,0,.392,.065,.392,brown,.014,2)
                lathe(0,0,0,[(.215,.168),(.259,.187),(.302,.163),(.36,.129),(.439,.11),(.462,.159),(.521,.157)],rust,16,6)
                lathe(0,0,0,[(1.692,.154),(1.728,.169),(1.798,.148),(1.84,.113),(1.868,.041)],0x714534,16,6)
                for h,r in [(.287,.176),(.49,.164),(.525,.151),(1.687,.155),(1.756,.162)]:
                    hoop(0,h,0,r,.009,0xb08951,18)
                # Spiral is cut into the curved drum. A separate glass catchlight
                # and grime stay fixed while the red and blue drum turns.
                with part('BarberSpiral',(0,1.106,0),'Enamel'):
                    palette=[coral,white,blue,white]
                    def spiral(u,v):
                        a=u*tau+v*3.2*pi
                        return (.138*sin(a),.524+v*1.159,.138*cos(a))
                    for j in range(8):
                        plane(20,3,lambda u,v:spiral((u+j)/8,v),palette[j%4],9)
                for a,h,w in [(.16,1.12,.016),(.29,1.44,.005),(-1.24,.65,.012)]:
                    aa=a
                    cord([(.141*sin(aa),h-.135,.141*cos(aa)),(.141*sin(aa),h+.19,.141*cos(aa))],w*.29,0xb7c8c4,4)
                for i in range(31):
                    a=uniform(-pi,pi)
                    with local(yaw=a):
                        label(0,uniform(.543,.58),.139,uniform(.003,.016),uniform(.004,.017),6,metal)
                wheel(0,.114,.233,.026,.019,rust,7)


def hanging_banner():
    with facade(1,0):
        with part('DraperyBracket',group=FRONT):
            block(-1.453,2.01,.221,.106,.34,.063,0x924b37,6)
            rod((-1.453,2.136,.21),(-1.453,2.136,1.167),.026,brown,8)
            rod((-1.453,1.891,.186),(-1.453,2.133,.532),.018,rust,6)
            for i in range(5):
                a=.296+i*.197
                hoop(-1.453,2.137,a,.031,.007,0xad7456,9,'z')
        with part('LaundryFlag',(-1.453,2.121,.714),'Fabric',FRONT):
            with local(-1.453,2.104,.714,yaw=-pi/2):
                def cloth(u,v):
                    return ((u-.5)*.821,-(1-v)*.723+.009*cos(4*u*pi),
                             (.05*sin(u*tau)+.014*sin(u*tau*3))*(1-v*.9))
                plane(8,20,cloth,0xb94532,5)
                plane(8,14,lambda u,v:(lambda p:(p[0],p[1],p[2]-.008))(cloth(.792-.579*u,.127+.686*v)),
                      0xf9e5aa,45)
                for v in [.012,.061]:
                    cord([cloth(j/18,v) for j in range(19)],.005,0xe8ac73,4)
                for j in range(34):
                    xx,yy,zz=cloth(j/33,.002)
                    cord([(xx,yy,zz),(xx+uniform(-.013,.013),yy-uniform(.012,.052),zz+.012)],.002,choice([clay,warm,coral]),3)

def rain_awning():
    with facade(1,0):
        with part('TinAwning',group=FRONT):
            for x in [-1.848,-.248,1.847]:
                block(x,2.286,.187,.062,.693,.073,rust,6)
                rod((x,2.471,.209),(x,2.179,1.233),.024,0x684331,6)
                rod((x,2.003,.194),(x,2.227,1.02),.021,rust,6)
                for y in [2.011,2.404]:
                    wheel(x,y,.234,.027,.024,0x8c7153,6)
            for i in range(3):
                def sheet(u,v):
                    return (-1.96+i*1.285+u*1.322,2.519-v*.267+.018*sin(22*pi*u)+i*.008,.131+v*1.21)
                plane(3,46,sheet,choice([0x70a5a1,0x8bada4,0x699797]),6,False,True)
                edge=[sheet(j/44,1) for j in range(45)]
                cord(edge,.015,rust,4)
                for j in range(8):
                    a,b,c=sheet(uniform(.11,.89),uniform(.39,.95))
                    maple(a,b+.023,c,uniform(.068,.142),choice([tea,clay,olive]))
            a=-.629
            for i in range(3):
                aa=a+i*.039
                wheel(aa,2.25,1.33,.023,.035,rust,6)
            # Gutter profile and its scale-encrusted spout.
            lathe_profile=[(-.072,.041),(-.06,-.016),(-.027,-.041),(.021,-.046),(.061,-.023),(.079,.037)]
            plane(5,5,lambda u,v:(-1.938+u*3.868,2.221+lathe_profile[round(v*5)][1],1.345+lathe_profile[round(v*5)][0]),
                  0x8c8276,6)
            cord([(-1.864,2.215,1.324),(-1.904,2.139,1.339),(-1.966,2.117,1.472)],.041,0x826752,8)
            hoop(-1.96,2.117,1.47,.044,.007,0xd8bd90,12,'z')
            with part('GutterDrips',(-1.96,2.117,1.47),'Water'):
                for i in range(5):
                    ball(-1.96+.014*sin(i),2.088-i*.342,1.482,.012,.038,.011,0x9bc9d1,5,3)
            with part('RustDrips',(-.623,2.219,1.335),'Water'):
                for i in range(4):
                    ball(-.623+.016*sin(3*i),2.202-i*.412,1.339,.008,.034,.011,0xafc9d2,5,3)

def shirt(ox,oy,oz,base):
    with local(ox,oy,oz):
        # Bent wire, curved shoulders and the hanging body of a button shirt.
        cord([(0,-.127,0),(0,-.031,0),(-.033,.011,0),(-.021,.047,0),(.021,.057,0),(.056,.021,0),(.049,-.014,0)],.007,metal,5)
        cord([(0,-.117,0),(-.197,-.192,0),(-.225,-.221,0),(.218,-.218,0),(.211,-.197,0),(0,-.117,0)],.011,tea,6)
        profile(0,0,0,[(-.777,.206,.079),(-.746,.199,.076),(-.61,.194,.069),(-.36,.178,.075),
                       (-.22,.201,.056),(-.181,.172,.052),(-.139,.089,.043)],base,13,4,True,False)
        for s in [-1,1]:
            with local(s*.164,-.2,0,roll=s*.243):
                profile(0,0,0,[(-.401,.061,.053),(-.317,.062,.056),(-.166,.064,.05),(-.057,.063,.048),(.024,.041,.036)],base,8,4)
                hoop(0,-.371,0,.061,.006,shade(base,.82),9)
            quad((s*.018,-.215,.076),(s*.076,-.257,.068),(s*.102,-.153,.043),(s*.046,-.133,.055),shade(base,.89),4)
        rod((.008,-.757,.078),(.008,-.23,.063),.009,shade(base,.82),5)
        for j in range(6):wheel(.003,-.271-j*.077,.083,.008,.012,0xe5dcc7,6)
        for j in range(4):
            a=-.17+j*.101
            cord([(a,-.656,.058),(a+.014,-.73,.064),(a-.012,-.776,.046)],.004,shade(base,.79),4)


def laundry():
    with facade(1,0):
        with part('LaundryRack',group=FRONT):
            for x in [.109,1.685]:
                bevel(x,.028,.687,.217,.057,.576,0x7b5b3d,.011,2)
                rod((x,.028,.694),(x,1.937,.694),.022,slate,7)
                knot(x,1.844,.694,.027,tea)
            rod((-.02,1.87,.694),(1.805,1.87,.694),.023,0xa19d8d,9)
            for j,dye in enumerate([0xbac9be,0xabc9d3,0xeee7d0]):
                with local(.398+j*.479,1.87,.701,yaw=-.297+j*.216):
                    shirt(0,0,0,dye)
            # Yarn wraps twice around the hook and comes down to a bevelled tag.
            with local(1.095,1.87,.707):
                cord([(0,0,-.025),(-.014,.037,0),(-.031,.01,.033),(-.023,-.125,.143),
                      (.005,-.24,.186),(.014,-.36,.191),(.021,-.181,.168),(.026,0,.028)],.005,straw,5)
                knot(.004,-.34,.189,.008,brown)
                with local(.014,-.416,.201,roll=-.153):
                    bevel(0,0,0,.134,.109,.017,0xd9ad80,.006,6)
                    label(0,-.008,.011,.114,.069,46)
                    wheel(0,.041,.013,.009,.007,rust,7)
                    flecks(.012,-.041,.014,.103,.021,0xf0dfca,8,.007)
                label(-1.228,1.558,.146,.286,.46,53)

def neon():
    # One double-sided projecting light. The spare anchors carry worn insulation.
    with facade(1,1):
        with part('NoodleSign',group=POWER):
            with local(1.582,2.823,.966,yaw=-pi/2):
                for s in [-1,1]:
                    block(0,s*.586,0,1.115,.036,.091,ink,6)
                    block(s*.545,0,0,.048,1.162,.092,ink,6)
                    rod((-.554,s*.536,0),(-.899,s*.536,0),.031,slate)
                    for k in [-1,1]:
                        wheel(.467*s,.506*k,0,.024,.134,shade(rust,1.3),6)
                for y in [-.356,0,.284]:block(0,y,0,1.039,.016,.064,0x967a55)
                for x in [-.192,.199]:block(x,0,0,.024,1.139,.073,slate)
                # Bent neon glyph 面 in one older roadside fixture.
                strokes=[
                  [(-.443,.412),(.443,.412)],[(.038,.387),(-.076,.219)],
                  [(-.383,-.419),(-.383,.187),(-.361,.211),(.358,.211),(.381,.19),(.381,-.419)],
                  [(-.134,.177),(-.134,-.382)],[(.133,.177),(.133,-.382)],
                  [(-.105,.031),(.105,.031)],[(-.105,-.163),(.105,-.163)],[(-.381,-.381),(.381,-.381)]]
                for i,line in enumerate(strokes):
                    with finish('FaultyTube' if i==5 else 'Tube'):
                        cord([(x,y,-.073) for x,y in line],.021,0xff7e4f if i not in [1,5,6] else 0xffe4b6,8)
                with finish('Tube'):
                    cord([(-.49,-.47,-.073),(.47,-.47,-.073),(.49,-.447,-.073),(.49,.477,-.073),(-.474,.477,-.073),(-.49,.454,-.073)],
                         .012,0xffd5a6,7)
                cord([(-.517,-.545,0),(-.644,-.699,0),(-.857,-.577,0),(-.963,-.442,0)],.014,black,5)



def streetlamp():
    with local(-3.017,KERB,8.273):
        with part('StreetLamp',group=POWER):
            bevel(0,.057,0,.468,.114,.42,0x968d74,.022,3)
            lathe(0,0,0,[(.069,.174),(.147,.169),(.157,.142),(.26,.152),(.34,.127),(.66,.124),(.742,.092),
                           (.806,.079),(3.832,.055),(3.884,.081),(4.024,.077),(4.109,.047)],0x466765,12,6)
            for h,r in [(.276,.149),(.714,.107),(.759,.096),(3.843,.075),(3.989,.079)]:
                hoop(0,h,0,r,.011,0xd3a859,14)
            for x in [-.149,.149]:
                for z in [-.149,.149]:
                    rod((x,.116,z),(x,.154,z),.016,rust)
            with local(0,.49,.126):
                bevel(0,0,0,.154,.247,.026,0x426462,.009,6)
                rod((-.076,-.086,.024),(-.076,.084,.024),.009,0x9f7652)
                wheel(.049,0,.023,.014,.022,rust,7)
                wheel(.049,0,.038,.005,.013,black,7)
                flecks(0,.114,.017,.118,.02,0x917052,11,.008)
            cord([(0,3.937,0),(.183,3.958,0),(.395,4.063,0),(.605,4.113,0),(.946,4.111,0),(1.049,4.061,0),(1.068,3.892,0)],.037,0x465554,8)
            cord([(.026,3.367,0),(.169,3.734,0),(.411,3.926,0),(.692,4.077,0)],.021,0x937348,6)
            with local(1.065,3.69,0):
                lathe(0,0,0,[(.048,.328),(.091,.318),(.119,.242),(.172,.18),(.214,.061),(.263,.052)],0x456362,18,6)
                hoop(0,.048,0,.324,.014,0x946341,18)
                with finish('Lamp'):
                    lathe(0,0,0,[(-.15,.048),(-.107,.189),(-.022,.283),(.042,.298)],0xffd28c,18,9)
                for i in range(10):
                    with local(yaw=i*tau/10):
                        rod((0,.027,.309),(0,.088,.309),.019,rust,6)
                        if i%3:
                            cord([(0,.025,.308),(.012,0,.301),(.033,-.033,.284)],.006,0x978f7c,4)
                for i in range(26):
                    with local(yaw=uniform(0,tau)):
                        label(0,uniform(.032,.095),.331,.014,.024,6,0xbe976d)
            with local(0,1.038,.082):
                label(0,0,0,.111,.161,38)
                flecks(0,-.068,.003,.134,.06,0x53726e,11)

    with local(3.081,0,10.196,yaw=-.297):
        with part('UnlitWarning',group=POWER):
            bevel(0,.048,0,.441,.099,.423,slate,.02,6)
            lathe(0,.097,0,[(0,.156),(.056,.157),(.068,.116),(.151,.091),(.185,.14),(.212,.134)],0x956143,12,6)
            lathe(0,.3,0,[(0,.141),(.039,.17),(.204,.166),(.26,.143),(.281,.112)],0xf1a56a,12,9)
            lathe(0,.572,0,[(0,.149),(.027,.161),(.053,.148),(.071,.07)],0xd5c1a4,12,6)
            for i in range(6):
                with local(yaw=i*tau/6):
                    rod((0,.31,.162),(0,.592,.152),.012,0xa7835c)
            label(.025,.423,.179,.133,.163,51)
            flecks(.023,.39,.181,.117,.061,0xcfb288,13,.017)
            for dx,dz,s in [(.357,.146,.195),(.568,.043,.344),(.429,-.112,.249)]:
                profile(dx,0,dz,[(0,s),(.17*s,s*.87),(.37*s,s*.6),(.57*s,s*.197)],0xb28b5f,8,3,False)
            for i in range(36):
                r=uniform(.011,.038)
                ball(uniform(.146,.829),.016,uniform(-.237,.437),r,r*.51,r*.83,choice([brown,slate,sand]),5,2)


def board(notice=False):
    # A small corkboard with pinned readable notes, and an unrelated weathered wall.
    with facade(-1 if notice else 1,4 if notice else 2):
        with local(.174 if notice else -.432,1.464,.18 if notice else .321):
            with part('TornNotices' if notice else 'CorkBoard',group=PROMO):
                w,h=(2.237,1.241) if notice else (1.091,.812)
                block(0,0,0,w,.013+h,.061,0xa17a54,3)
                for s in [-1,1]:
                    block(s*w*.5,0,.029,.055,h,.053,0x775038,2)
                    block(0,s*h*.5,.031,w+.054,.062,.061,0x875333,2)
                    flecks(0,s*h*.5,.064,w,.046,0xc49468,43,.024)
                if not notice:
                    for i in range(8):
                        with local((i%4-1.5)*.239,(.5-i//4)*.299,.046+i*.0012,roll=uniform(-.118,.117)):
                            plane(5,6,lambda u,v:((u-.5)*.224,(v-.5)*.227,.064*u**4*(1-v)**5+.007*(1-v)),white,28+i)
                            wheel(0,.087,.009,.014,.015,0x853e2a,8)
                            ball(0,.087,.018,.012,.012,.014,choice([coral,lake,amber]),6,3)
                else:
                    for i in range(25):
                        with local(uniform(-.822,.841),uniform(-.338,.317),.035+.0027*i,roll=uniform(-.29,.29)):
                            w1,h1=uniform(.234,.377),uniform(.274,.479)
                            plane(5,5,lambda u,v:((u-.5)*w1,(v-.5)*h1+(.061*sin(u*33+i)*max(0,1-v*5)),
                                .052*u**4*(1-v)**4+.003*sin(4*u)),0xe9d8bc,36+i%4)
                            flecks(0,-h1*.43,.007,w1,.087,0xe9cc9a,5,.022)
                            if i%3==0:label(-w1*.391,h1*.438,.009,.118,.047,4,0xaa996c)


def promo():
    with facade(-1,1):
        with part('CornerPromo',group=PROMO):
            # Braced retractable banner anchored with a brick on the foot.
            with local(-1.24,.0,.694,yaw=-.203):
                for a in [-.235,.235]:
                    bevel(a,.028,0,.081,.055,.472,0xa9a796,.011,6)
                rod((-.411,.093,0),(.411,.093,0),.051,0xa8a99b,10)
                rod((0,.093,-.047),(0,1.712,-.047),.018,metal,6)
                rod((-.393,1.727,0),(.393,1.727,0),.019,slate)
                plane(11,8,lambda u,v:((u-.5)*.734,.097+v*1.611,
                    .046+.011*cos(9*v)+.031*(2*u-1)**8+.061*u**3*(1-v)**5),white,40)
                bevel(.23,.088,.124,.214,.104,.13,0xc0724b,.012,11)
            with local(-.258,0,.698):
                for k in range(2):
                    bevel(0,.126+k*.264,0,.912,.259,.492,shade(0xc49364,.95+.08*k),.014,2)
                    block(0,.122+k*.264,.248,.107,.253,.007,0xe0b97d,4)
                    label(.267,.131+k*.258,.251,.159,.119,50)
                for k in range(6):
                    for j in range(2):
                        x,z=(k-2.5)*.141,(j-.5)*.212
                        block(x,.658,z,.127,.247,.149,choice([warm,0xe59d68,lake]),3)
                        label(x,.657,z+.076,.119,.189,56+k)
                        block(x,.775,z,.127,.018,.168,brown)
                for i in range(12):
                    with local(uniform(-.577,.639),.006,uniform(.264,.596),yaw=uniform(0,pi)):
                        slab(0,0,0,uniform(.047,.16),uniform(.03,.123),choice([tea,warm,sand]),2)
                cord([(-.471,.015,.342),(-.386,.039,.394),(-.306,.021,.463),(-.281,.007,.489)],.012,0xf3cd85,4)
                ball(.467,.032,.369,.032,.037,.045,0xf0ca94,5,3)

def cardboard():
    with facade(-1,4):
        with local(1.083,0,.57,yaw=.083):
            with part('WasteBoard',group=PROMO):
                for j in range(2):
                    plane(5,8,lambda u,v:((u-.5)*(1.31-.12*j),.027+.009*j+.016*sin(12*u+5*v),(.5-v)*.899),
                          0xbeaf86,10)
                for k in range(9):
                    with local(.057*cos(k),.059+.038*k,.027*sin(k*.76),yaw=uniform(-.122,.122)):
                        w,d=uniform(.861,1.104),uniform(.531,.734)
                        for j in range(2):
                            plane(4,6,lambda u,v:((u-.5)*w,j*.023+.037*u**5*v**5+.015*cos(u*5),(.5-v)*d),
                                  choice([tea,0xdba871,0xa5764e,0xd99f60]),2)
                        quad((-w*.49,.014,d*.5),(w*.49,.003,d*.5),(w*.49,.031,d*.5),(-w*.49,.038,d*.5),0xb7865c,10)
                        if k%2:
                            slab(.198,.032,d*.46,.289,.127,0xe9d9b6,5)
                slab(.145,.411,.13,.214,.135,white,52)
                for s in [-1,1]:
                    cord([(s*.244,.033,-.373),(s*.251,.396,-.367),(s*.261,.419,-.224),(s*.246,.4,.362),
                          (s*.244,.083,.374),(s*.253,.042,.223)],.007,straw,5)
                for i in range(14):
                    with local(uniform(-.597,.603),.009,uniform(.391,.709),yaw=uniform(-1,1)):
                        slab(0,0,0,.062,.103,choice([white,tea,straw]),5)



def fish(x,y,z,scale=.2,live=False):
    with local(x,y,z,scale=scale):
        profile(0,0,0,[(-.087,.16,.018),(-.042,.37,.088),(.016,.412,.093),(.062,.356,.075),(.104,.122,.021)],
                0x76afaf,8,9)
        geom([(-.276,-.004,.0),(-.611,.122,.0),(-.579,-.104,0),(-.196,.014,.005)],[(0,1,2),(0,2,3)],0x548592)
        for s in [-1,1]:
            ball(.29,.038,s*.06,.025,.025,.019,ink,5,3)
            cord([(.15,.071,s*.068),(.107,.0,s*.089),(.171,-.051,s*.057)],.009,blue,4)
        if not live:
            for i in range(4):
                slab(-.24+i*.11,.096,.01,.051,.037,0xf0efc6)


def net(x,y,z,hoisted):
    # The actual diamond mesh curves inward, ending in a loose knot below the rim.
    with local(x,y,z,yaw=.17 if hoisted else -.16,roll=.341 if hoisted else -.564):
        rim=tea if hoisted else rust
        rod((0,.181,0),(0,.943,0),.023,rim,8)
        hoop(0,0,0,.215,.013,rim,22,'z')
        for s in [-1,1]:rod((s*.138,.159,0),(0,.281,0),.008,rim)
        for j in range(7):
            hoop(0,.25+j*.012,0,.024,.005,warm if hoisted else brown,8,sides=4)
        def point(i,t):
            a=tau*i/18
            r=.211*(1-t)**.39
            return (r*sin(a),r*cos(a)-.271*t,.183*sin(2.19*t))
        for i in range(18):
            for s in [-1,1]:
                cord([point(i+s*k*.5,k/9) for k in range(10)],.0028,0x38574f if hoisted else 0x5a8081,3,cap=False)
            if i%3==0:
                for t in [.11,.44,.66]:
                    a,b,d=point(i,t)
                    label(a,b,d+.002,.014,.009,9,0xece8ce)
        if hoisted:
            a,b,d=point(0,1)
            with part('FishingDrops',(a,b,d),'Water'):
                for j in range(3):
                    ball(a-.078*j,b-.22*j,d,.009,.023,.009,0xa5e5e2,5,3)
                ball(a,b-.09,d,.006,.013,.006,0xd5e5d5,5,3)
        else:
            knot(0,.925,0,.024,0x484e41)


def basin(x,y,z,dye):
    with local(x,y,z):
        lathe(0,0,0,[(.012,.294),(.026,.315),(.313,.419),(.314,.446),(.349,.446),(.359,.406),(.065,.294)],dye,19)
        hoop(0,.328,0,.444,.009,shade(dye,1.32),18)
        with finish('Water'):
            lathe(0,.254,0,[(0,.363),(.007,.372)],0x77beba,18)
        for k in range(3):
            with local(yaw=k*2.12):fish(.046,.25,.171,.257,True)
        for i in range(19):
            a=uniform(-.145,.112);b=uniform(-.23,-.113)
            ball(a,.269,b,.012,.009,.011,0xc4ece2,4,2)
        cord([(-.108,.255,-.183),(-.16,.348,-.306),(-.187,.402,-.428),(-.215,.395,-.529),(-.232,.309,-.592)],.009,metal)
        bevel(-.219,.194,-.624,.173,.365,.162,slate,.014,6)
        for k in range(5):block(-.205,.139+.031*k,-.536,.117,.014,.008,ink)

def crate(x,y,z,dye):
    with local(x,y,z):
        bevel(0,.035,0,.592,.043,.419,dye,.008)
        for j in range(6):
            h=.07+.04*j
            for s in [-1,1]:
                block(0,h,s*.217,.587,.024,.018,dye)
                block(s*.292,h,0,.021,.024,.435,dye)
        for s in [-1,1]:
            for j in range(9):block((j-4)*.071,.174,s*.217,.021,.293,.018,shade(dye,1.1))
            for j in range(6):block(s*.292,.173,(j-2.5)*.081,.017,.294,.022,dye)
            block(0,.317,s*.214,.64,.044,.041,dye)
            block(s*.306,.317,0,.038,.044,.45,dye)

def fishmonger():
    with facade(-1,3):
        with part('FishStand',group=WARES):
            # Shallow, muddy patches with scattered scales from the ice drain.
            for j in range(11):
                x=uniform(-1.837,1.77);z=uniform(.792,2.211)
                with finish('Water'):
                    lathe(x,.002,z,[(0,.031),(.002,.183)],0x829b9c,9)
                for i in range(7):
                    with local(x+uniform(-.211,.212),.009,z+uniform(-.136,.24),yaw=uniform(-pi,pi)):
                        slab(0,0,0,.013,.021,choice([white,metal,zinc]),9)
            basin(-.156,.008,1.502,0x497e95)
            crate(-.813,.003,1.342,0xc97940)
            for i in range(4):fish(-.84,.169+.023*i,1.207+.086*i,.29)
            crate(1.369,.009,.981,0x508876)
            for j in [-1,1]:
                rod((j*1.35,.011,.65),(j*1.35,2.082,.65),.026,slate)
                block(j*1.351,.041,.65,.188,.089,.19,0x9b9d89,3)
            rod((-1.377,2.083,.65),(1.377,2.083,.65),.032,0x795840)
            # Iron mesh propped against the round bucket and a second bamboo net on a hook.
            net(-.566,.501,1.696,False)
            net(.818,.968,1.292,True)
            cord([(.711,2.078,.653),(.619,2.019,1.173),(.51,1.901,1.25),(.513,1.838,1.312),(.522,1.895,1.341)],.012,rust,6)
            block(0,1.016,.516,1.966,.094,.539,brown,2)
            for s in [-1,1]:
                block(.94*s,.51,.489,.053,1.016,.091,0x875431)
            for j in range(3):fish(-.567+j*.527,1.11,.616,.411)
            # Chipped expanded foam, recessed cavity and propped lid.
            with local(-1.471,0,1.223,yaw=.153):
                bevel(0,.061,0,.784,.071,.533,0xece8db,.016,3)
                for s in [-1,1]:
                    if s==1:block(0,.215,-.238,.78,.296,.051,white,3)
                    block(.365*s,.219,0,.052,.283,.443,white,3)
                face=[(-.39,.064,.266),(.39,.064,.266),(.39,.31,.266),(.348,.308,.266),(.332,.343,.266),
                      (.303,.316,.266),(.268,.361,.266),(-.39,.361,.266)]
                geom(face,[tuple(range(8))],0xefefdf,3,[(a/.78+.5,b/.39) for a,b,c in face])
                for a,b in zip(face[2:],face[3:]):
                    quad(a,b,(b[0],b[1],.215),(a[0],a[1],.215),0xf9efda,3)
                label(-.127,.207,.268,.271,.192,50)
                for i in range(3):label(.184,.167+i*.043,.268,.251,.014,3,0xcccbbc)
                with local(0,.376,-.286,pitch=-.32):
                    bevel(0,0,0,.791,.517,.051,white,.016,3)
                    block(0,0,.024,.682,.421,.048,0xebe9d9,3)
                for i in range(29):
                    a=uniform(-.289,.282);b=uniform(-.156,.181)
                    with local(a,uniform(.19,.261),b,yaw=uniform(-1,1)):
                        block(0,0,0,.098,.09,.102,choice([0xb1d0d3,0xcbdedc,0xdfe6df]),9)
                for i in range(23):
                    r=uniform(.003,.021)
                    ball(uniform(.22,.534),.012,uniform(.26,.557),r,r*.64,r,white,5,2)

def stall(s,z):
    return local(1.811*s,KERB,z,yaw=-s*pi/2)

def table(name,cloth,dyed=False,night=False):
    with part(name,group=WARES):
        for s in [-1,1]:
            for k in [-1,1]:
                # Folding table with crossed struts and hinge plates.
                rod((.67*s,.041,.342*k),(.67*s,.738,-.319*k),.019,slate,6)
                rod((.67*s,.019,.342*k),(.67*s,.066,.302*k),.025,black)
                zz=-.979 if night and k<0 else .663*k
                rod((.79*s,.015,zz),(.79*s,2.322,zz),.021,0x557473,6)
                rod((.79*s,.007,zz),(.79*s,.158,zz),.028,rust)
                knot(.79*s,2.217,zz,.023,straw)
            rod((.62*s,.382,0),(.711*s,.382,0),.037,0xc0a37e,7)
            rod((.79*s,2.312,-.979 if night else -.67),(.79*s,2.312,.672),.023,0x806044)
            zz=-.979 if night and s<0 else .663*s
            rod((-.798,2.273,zz),(.788,2.273,zz),.022,brown)
            rod((-.677,.151,.234*s),(.673,.151,.234*s),.014,slate)
        bevel(0,.754,0,1.521,.075,.787,0xbe9165,.011,2)
        slab(0,.794,0,1.481,.749,0xd0a87a,2)
        for i in range(4):wheel((i-1.5)*.438,.759,.4,.011,.011,rust,6)
        if night:
            festival(-.786,.785,.671,2.293,.237,8)
        def cloth_surface(u,v):
            x=(u-.5)*1.679
            z=(.5-v)*1.478-(.306*v if night else 0)
            return (x,2.35+.149*cos(z*2.3)+.017*sin(u*37.699)+.033*x*x,z)
        with finish('Fabric'):
            plane(8,20,cloth_surface,cloth,5 if night else 4)
            if dyed:
                for i in range(4):
                    plane(6,2,lambda u,v:(lambda p:(p[0],p[1]+.008,p[2]))(cloth_surface((2*i+u)/8,v)),warm,5)
            for s in [-1,1]:
                for j in range(8):
                    def scallop(u,v):
                        return (-.84+(j+u)*.21,2.35-(1-v)*(.169+.044*sin(u*pi)),s*(.738+.024*sin(u*pi))+(-.306 if night and s<0 else 0))
                    plane(2,5,scallop,warm if dyed and j%2==0 else cloth,5)
        if night:
            # A tied oil-streaked side canvas winds onto a spindle when the stall closes.
            with part('NightCanvas',(0,2.279,-.979),'Fabric',WARES):
                plane(10,20,lambda u,v:((u-.5)*1.557,.978+v*1.304,-.979-.045*sin(tau*u*3)*(1-v)),0xc48242,5)
                for j in range(43):
                    a=-.763+j*.036
                    rod((a,.982,-.978),(a+.013,.983-uniform(.019,.091),-.967),.003,choice([tea,straw]),3)
                for y in [1.04,2.249]:rod((-.79,y,-.979),(.79,y,-.979),.006,sand,4)
            with part('NightRoll',(0,.986,-.979),'Fabric',WARES):
                rod((-.789,.986,-.979),(.789,.986,-.979),.048,0xac7044,10)
                for s in [-1,1]:hoop(.702*s,.986,-.979,.051,.009,straw,8,'x')
            with part('Supper',group=WARES):
                for s in [-1,1]:
                    bevel(.371*s,.859,0,.603,.116,.49,slate,.017,6)
                    lathe(.372*s,.911,0,[(0,.155),(.036,.184),(.226,.211),(.239,.221),(.239,.195),(.197,.192)],0xa7a8a4,12,9)
                    hoop(.372*s,1.146,0,.217,.014,zinc,15)
                    for j in range(15):
                        x=.371*s+uniform(-.118,.12)
                        z=uniform(-.12,.119)
                        rod((x,1.119,z),(x+uniform(-.076,.08),1.387,z+.058),.005,straw,4)
                        ball(x,1.142,z,.03,.032,.027,choice([clay,warm,amber]),6,3)

def basket(x,y,z,r,h,dye=tea):
    with local(x,y,z,scale=(r,h,r)):
        lathe(0,0,0,[(0,.74),(.14,.777),(.97,1.01),(.964,.948),(.201,.698)],dye,12,10)
        hoop(0,.989,0,.983,.052,shade(dye,1.17),13,sides=4)
        for j in range(13):
            with local(yaw=tau*j/13):
                rod((0,.027,.738),(0,.993,1.004),.021,shade(dye,1.08),3)

def produce():
    with part('VegetableTrays',group=WARES):
        for j in range(3):
            x=(j-1)*.484
            basket(x,.796,.051,.23,.131,[0xc29a62,0xd8a56a,0xb7884d][j])
            for i in range(10):
                a=x+.144*cos(i*2.4) if i<7 else x+cos(i*2.4)*.041
                b=.056+.132*sin(i*2.4) if i<7 else .048+.052*sin(i*2.4)
                h=.954+uniform(-.041,.016) if i<7 else 1.006
                if j==1:
                    for k in range(7):
                        with local(a,h-.085,b,yaw=k*2.399,roll=.277*(1-k*.11)):
                            c=choice([leaf,moss,celery,olive])
                            geom([(0,0,0),(-.036,.084,.019),(-.032,.148,.034),(.004,.186,.061),(.049,.138,.056),
                                  (.027,.079,.024),(.002,.112,.03)],
                                 [(0,1,6),(6,1,2,3),(0,6,5),(5,6,3,4)],
                                 [0xe2e7b4,celery,c,shade(c,1.32),c,celery,leaf])
                else:
                    ball(a,h,b,.061,.059 if j==0 else .069,.059,
                         choice([coral,clay,0xe95538]) if j==0 else choice([0xf3bc4b,0xe89033,0xd6532f]),8,5)
                    rod((a,h+.05,b),(a+.013,h+.074,b+.005),.006,moss,4)
        rod((-.092,.808,.352),(-.092,1.268,.337),.009,tea)
        with local(-.092,1.196,.358,yaw=.061,roll=.043):
            block(0,0,-.011,.294,.18,.013,0xc93622,5)
            plane(4,6,lambda u,v:((u-.5)*.26,(v-.5)*.154,.014*abs(u-.5)+.012*u**3*(1-v)**3),white,41)
            rod((0,-.077,.008),(0,.077,.008),.0016,tea,3)

def merchandise():
    with stall(-1,.0):
        table('VegetableStall',0x3a988c,True)
        produce()
    with stall(-1,-1.722):
        table('DriedStall',0xd28741,False)
        with part('DryGoods',group=WARES):
            for i in range(3):
                x=(i-1)*.474
                basket(x,.806,.021,.229,.142,0xc39454)
                for j in range(23):
                    a=x+uniform(-.14,.14);z=uniform(-.124,.159)
                    with local(a,.939+uniform(-.034,.046),z,yaw=uniform(-2,2)):
                        if i==1:
                            rod((-.07,.019,0),(.071,.015,.018),.021,choice([brown,clay,tea]),5)
                        elif i==2:
                            ball(0,0,0,.04,.039,.031,choice([brown,0x854536,tea]),5,2)
                        else:
                            geom([(-.074,0,0),(-.063,.014,-.033),(-.081,.017,.032),(-.041,.019,0),(0,.018,-.022),(.073,.011,0),(0,.033,.023)],
                                [(0,1,3),(3,2,0),(3,4,5,6)],0xd8c89c)
            rod((0,.853,.321),(0,1.198,.321),.008,tea)
            label(0,1.142,.343,.25,.137,43)
    with stall(1,-1.722):
        table('HandworkStall',0xd96043,True)
        with part('ThreadSpools',group=WARES):
            for i in range(3):
                x=(i-1)*.484
                basket(x,.799,0,.231,.167)
                for j in range(7):
                    a=x+.142*sin(2.4*j) if j!=6 else x
                    b=.127*cos(2.4*j) if j!=6 else .007
                    dye=choice([blue,lake,deep,coral,warm,amber,clay])
                    lathe(a,.881,b,[(0,.052),(.021,.058),(.023,.048),(.129,.048),(.133,.057),(.151,.055)],dye,8,4)
                    rod((a,1.029,b),(a,1.047,b),.017,tea,7)
                    hoop(a,.991,b,.051,.004,shade(dye,1.35),8,sides=3)
                for j in range(4):
                    rod((x+.04*j,.937,.084),(x+.052*j,1.089,.1),.002,zinc,4)
            rod((.047,.826,.321),(.047,1.215,.32),.011,tea)
            label(.048,1.165,.329,.234,.121,44)
    with stall(1,.0):
        table('CeramicStall',0x3d7594,False)
        with part('Pottery',group=WARES):
            for j in range(6):
                x,z=(j%3-1)*.46,(j//3-.5)*.337
                if j<3:
                    lathe(x,.799,z,[(0,.083),(.027,.099),(.181,.149),(.241,.139),(.282,.079),(.377,.065),(.383,.086),(.407,.087),(.409,.058),(.381,.051)],
                          choice([lake,clay,amber]),12)
                    hoop(x,1.062,z,.111,.009,warm)
                else:
                    for i in range(3):
                        lathe(x,.798+i*.047,z,[(0,.051),(.027,.062),(.129,.148),(.133,.137),(.039,.049)],warm,12,9)
                        hoop(x,.924+i*.047,z,.148,.006,blue,12,sides=4)
    with stall(1,2.523):
        table('NoodleCart',0xb74b32,True,True)
        # Switch box lives on the near post, separate from the aged bulb itself.
        with part('BulbSwitch',group=POWER):
            bevel(.792,1.384,.664,.118,.181,.084,0x60736a,.01,6)
            block(.792,1.384,.715,.073,.092,.034,0xe4d8aa)
            cord([(.792,1.456,.674),(.796,1.688,.68),(.789,2.211,.677),(.76,2.276,.667)],.009,ink,4)

def build():
    barber()
    hanging_banner()
    rain_awning()
    laundry()
    neon()
    streetlamp()
    board()
    board(True)
    promo()
    cardboard()
    fishmonger()
    merchandise()

