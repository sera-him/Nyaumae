"""Street wear and hand-operated objects in the old shops."""
from market_mesh import *
from market_lane import KERB, facade, grass, maple
from market_trade import basket

HARDWARE='11 · 摊铺器用'
PAVING='01 · 街巷铺装'


def rubbed_tile():
    # WG2b 1486, batch 030, lines 402-409. The candidate location is a real
    # old paver. Indecipherable fragments only, without a letter, date or name.
    with part('OldPaver',group=PAVING):
        with local(.45,KERB,4.47):
            cuts=[(-.083,-.047,-.056,-.034),(-.047,-.028,-.023,-.017),
                  (-.059,.034,-.042,.004),(-.038,-.006,-.025,-.034),
                  (-.031,-.065,-.032,-.044),(-.019,.026,.012,.033),
                  (.015,-.066,.029,-.026),(.025,-.01,.029,.009),
                  (.017,.031,.062,.046),(.064,.045,.068,.059),
                  (.093,-.021,.078,-.052),(.059,-.011,.048,.013)]
            def sample(x,z):
                d2=.04
                for ax,az,bx,bz in cuts:
                    dx,dz=bx-ax,bz-az
                    u=max(0,min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)))
                    d2=min(d2,(x-ax-u*dx)**2+(z-az-u*dz)**2)
                return max(0,1-d2/.000041)**1.3
            # Sub-millimetre tone differences and physically recessed cuts.
            def pos(u,v):
                x,z=.295*(u-.5),.295*(.5-v)
                depth=sample(x,z)*(.0021+.00035*sin(u*93+v*41))
                return x,.00037-depth-.001*max(0,1-16*min(u,v,1-u,1-v)),z
            def color(u,v):
                wear=sample(.295*(u-.5),.295*(.5-v))
                return blend(0xb7b5aa,0x7c796f,wear*(.73+.19*sin(67*u)))
            plane(44,44,pos,color,3)
            for i in range(4):
                with local(yaw=i*pi/2):
                    quad((-.1475,-.026,.1475),(.1475,-.026,.1475),(.1475,-.00063,.1475),(-.1475,-.00063,.1475),0x8d8879,3)


def bamboo():
    # The curtain hangs outside the dry goods shop, not across either open entrance.
    with facade(-1,2):
        with local(-.973,2.193,.397):
            with part('BlindFrame',group=HARDWARE):
                rod((-.684,0,0),(.692,0,0),.037,0x704527,8)
                for s in [-1,1]:
                    block(s*.664,0,-.131,.054,.076,.308,rust,6)
                    rod((s*.663,-.248,-.187),(s*.663,0,-.013),.014,rust)
                cord([(.765,-.734,-.218),(.765,-.734,.018),(.765,-.676,.05),(.765,-.633,.023)],.009,0x6f5b40)
            with part('BlindSlats',(0,0,0),group=HARDWARE):
                for j in range(23):
                    block(0,-.028-j*.043,0,1.22,.041,.027,shade(0xd6ac6d,uniform(.75,1.13)),2)
                for s in [-1,1]:rod((.477*s,0,.019),(.477*s,-1.003,.019),.005,deep,4)
            with part('BlindReel',(0,-.99,0),group=HARDWARE):
                rod((-.634,-.991,0),(.637,-.991,0),.047,0xb27b39,9)
                for s in [-1,1]:
                    hoop(.481*s,-.991,0,.049,.006,brown,10,'x')
            with part('BlindCord',(.755,0,0),group=HARDWARE):
                cord([(.627,0,.032),(.742,-.018,.043),(.775,-.13,.046),(.762,-.645,.043),(.751,-.714,.033)],
                     .006,straw,5)
                hoop(.765,-.722,.041,.022,.005,0x986f3a,9,'z')


def keys():
    with facade(-1,0):
        with local(1.806,1.793,-2.362,yaw=-pi/2):
            with part('KeyRail',group=HARDWARE):
                block(0,0,0,.639,.122,.034,0xa37245,2)
                for i in range(4):
                    x=(i-1.5)*.142
                    h=.022*sin(i*3.7)
                    wheel(x,h,.019,.023,.031,0x684732,7)
                    cord([(x,h,.03),(x,h-.048,.081),(x,h+.011,.096)],.007,rust,5)
            for i in range(4):
                x=(i-1.5)*.142
                h=.022*sin(i*3.7)
                with part('SpareKey'+str(i),(x,h-.03,.084),group=HARDWARE):
                    hoop(x,h-.072,.084,.031,.004,0xb8a773,10,'z')
                    cord([(x,h-.09,.081),(x+.009,h-.124,.078),(x-.012,h-.147,.089)],.004,straw,4)
                    for k in range(2):
                        dye=sand if k else 0x9d9168
                        with local(x,h-.145,.088+k*.009,roll=.291 if k else -.269):
                            hoop(0,0,0,.016,.005,dye,9,'z')
                            block(0,-.042,0,.012,.067,.009,dye,6)
                            for j in range(3):
                                block(.009,-.067+j*.011,0,.021,.006,.007,dye)


def sieves():
    with facade(1,3):
        with local(.023,0,.528):
            with part('SievesRack',group=HARDWARE):
                for s in [-1,1]:
                    block(.822*s,.689,0,.057,1.398,.101,0x82553a,2)
                    block(.822*s,.062,.222,.11,.127,.517,tea,2)
                    rod((.822*s,.348,.393),(.822*s,1.289,.026),.015,rust,6)
                for y in [.479,.845,1.223]:
                    block(0,y,.076,1.713,.046,.351,tea,2)
            for j in range(2):
                with local(-.375+j*.753,.804,.168,pitch=1.21):
                    for k in range(2):
                        with part('MovingSieve' if k==1 and j==0 else 'SievesRack',
                                  (0,.06*k,0) if k==1 and j==0 else None,group=HARDWARE):
                            with local(0,.06*k,0):
                                basket(0,0,0,.327,.121,0xd4aa6b)
                                lathe(0,.032,0,[(0,.255),(.009,.256)],0xcea369,15,10)
                                for s in [-1,1]:
                                    cord([(.087*s,.073,.226),(.193*s,.109,.233),(.223*s,.139,.21)],.006,straw,4)
                                for i in range(9):
                                    x=(i-4)*.053
                                    w=sqrt(.247*.247-x*x)
                                    rod((x,.048,w),(x,.048,-w),.005,0x956837,4)


def trim():
    with part('StreetTraces',group=PAVING):
        # Striations and a chipped ochre trace at the pavement edge.
        for x in [-3.581,-1.817,.914,2.246]:
            for k in range(7):
                a=x+uniform(-.134,.136)
                label(a,uniform(.048,.094),9.884,uniform(.027,.081),uniform(.009,.021),6,0xe9bd67)
            grass(x,0,9.923,.36,6)
        for s in [-1,1]:
            for i in range(3):
                a=s*(4.513+i*.298)
                slab(a,.118,9.28,.293,.297,0xd9ab58,3)
                for j in range(4):
                    for k in range(4):
                        lathe(a+(j-1.5)*.063,.119,9.28+.063*(k-1.5),[(0,.017),(.012,.013)],0xedc674,6)
        # On the kerb grates, old scrape marks and trapped grains.
        for a in [-3.4,4.64]:
            for k in range(15):
                x=a+uniform(-.272,.264)
                z=10.08+uniform(-.112,.124)
                slab(x,.017,z,.017,.006,choice([sand,clay,moss]))
        for s in [-1,1]:
            # Distinct tread scars on each threshold. The last stair has a fractured sidegrain.
            with facade(s,0):
                with local(-.997):
                    for j in [-1,1]:
                        for k in range(3):
                            wheel(.609*j,.058+.036*k,.565,.007,.006,rust,6)
                        label(.605*j,.073,.566,.034,.09,15,0xada77e)
                        cord([(.603*j,.076,.576),(.612*j,.131,.574),(.601*j,.168,.577)],.0025,0x504136,3)
                    for i in range(6):
                        a=-.219+i*.074
                        slab(a,.143,.378,.024,.061,0x968061)
        # Front gully collects sand and leaves separately from the two other drains.
        for j in range(9):
            maple(-3.003+uniform(-.062,.069),.133,6.705+uniform(-.089,.119),.046,choice([olive,tea]))


def message_wall():
    with facade(-1,1):
        with part('ShopMessages',group=HARDWARE):
            with local(1.121,1.557,.175):
                block(0,0,0,.976,.669,.037,0xd0ae7f,2)
                for i in range(12):
                    with local((i%4-1.5)*.224,(1-i//4)*.192,.028+.002*i,roll=.12*sin(i*2.23)):
                        plane(4,5,lambda u,v:((u-.5)*.196,(v-.5)*.179,.053*(1-u)**4*(1-v)**3),white,28+(3*i)%8)
                        label(0,.083,.006,.08,.031,9,0xdfc695)
                # Blanched and dusty outlines of removed notes, on a separate strip.
                block(0,-.424,.003,.879,.182,.023,0xad8566,2)
                for j in range(5):
                    with local((j-2)*.145,-.43,.03,roll=uniform(-.36,.236)):
                        label(0,0,0,.115,.056,9,0xdfc99b)
                        flecks(0,0,.003,.098,.044,0xab855c,12,.008)


def build():
    rubbed_tile()
    bamboo()
    keys()
    sieves()
    trim()
    message_wall()

