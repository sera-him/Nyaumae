"""Walk-in barber and laundry interiors, with their original, individually modelled fittings."""
from market_mesh import *
from market_lane import facade, KERB, grass, maple, potted
from market_trade import shirt, crate, fish, stall, basket, WARES

SALON='09 · 老街理发'
WASH='10 · 衣物洗护'

def room(side):
    western=side==-1
    wall=0xf0d5a9 if western else 0xc1d7cd
    trim=0x638779 if western else 0x55798b
    with part('SalonRoom' if western else 'LaundryRoom',group=SALON if western else WASH):
        block(0,-.163,-1.834,4.135,.307,3.697,0x96826c,3)
        for i in range(11):
            for j in range(10):
                shade_=(0xc7b093 if (i+j)%2 else 0xe5cfae) if western else (0xc1c8c4 if (i+j)%2 else 0xdce1d5)
                slab((i-5)*.367,-.001,-.18-.367*j,.362,.362,shade_,3)
        for k in [-1,1]:
            block(k*2.003,1.366,-1.799,.217,2.755,3.712,wall,1)
            block(k*1.893,.502,-1.824,.044,1.017,3.641,trim,11)
            block(k*1.867,1.027,-1.823,.054,.057,3.641,shade(trim,.7),2)
            block(k*1.861,.061,-1.834,.053,.125,3.644,shade(trim,.62),2)
            block(k*1.83,2.682,-1.79,.119,.158,3.67,trim)
        block(0,1.369,-3.666,4.02,2.763,.135,wall,1)
        block(0,.528,-3.59,3.803,1.061,.087,trim,11)
        block(0,1.052,-3.531,3.811,.078,.076,shade(trim,.7),2)
        block(0,.076,-3.537,3.796,.147,.064,shade(trim,.65),2)
        block(0,2.739,-1.822,4.106,.138,3.646,0xe7decf,1)
        for z in [-.98,-2.33]:
            bevel(0,2.603,z,1.384,.104,.289,0xaaad9c,.014,6)
            for x in [-.561,.561]:
                for k in [-1,1]:rod((x,2.527,z+k*.063),(x,2.572,z+k*.063),.029,slate)
            with finish('Fluorescent'):
                for k in [-1,1]:rod((-.551,2.524,z+.063*k),(.551,2.524,z+.063*k),.025,white,7)
        for s in [-1,1]:
            block(-.971+s*.635,1.07,-.071,.085,2.076,.142,shade(trim,.78),2)
        block(-.972,2.026,-.081,1.454,.119,.142,shade(trim,.71),2)
        # Every door leads onto a doormat, and from there to a tiled floor.
        slab(-.937,.004,-.37,.987,.624,0x897050 if western else 0x6a8785,10)
        for k in [-1,1]:slab(-.937,.006,-.37+.265*k,.984,.03,0x4a4c43)
        for i in range(5):
            a=-1.269+i*.138
            with local(a,.007,-.392+sin(i*.826)*.154,yaw=uniform(-.19,.19)):
                slab(0,0,0,.043,.086,0x766a56,4)
        for s in [-1,1]:
            with local(s*1.699,0,-3.428):
                rod((0,.043,0),(0,2.668,0),.023,shade(trim,1.08),6)
                for j in range(4):hoop(0,.638*j+.316,0,.024,.007,rust,7,sides=3)

def clippings(x,y,z,w,d,n):
    for _ in range(n):
        a=x+uniform(-w/2,w/2)
        b=z+uniform(-d/2,d/2)
        c=choice([0x53382c,0x2e3031,0x846448])
        cord([(a,y,b),(a+.005,y+.001,b+.008),(a+.016,y,b+uniform(.006,.026))],.00085,c,3,cap=False)

def shears(x,y,z):
    with local(x,y,z,yaw=-.21):
        for s in [-1,1]:
            hoop(s*.018,.008,.059,.014,.0031,slate,9,sides=4)
            rod((s*.017,.008,.047),(0,.009,0),.004,0xa39b87)
            quad((0,.009,.007),(-.009*s,.009,.002),(-.021*s,.009,-.087),(-.013*s,.009,-.083),0xd9cfbc)
        rod((0,.004,0),(0,.014,0),.006,0xb99355)
        rod((.028,.008,.068),(.044,.008,.088),.002,slate,4)

def comb(x,y,z,tint):
    with local(x,y,z,yaw=.104):
        block(0,.005,0,.168,.011,.011,tint)
        block(.068,.005,.009,.053,.012,.019,shade(tint,.91))
        for j in range(22):
            block(-.079+j*.0055,.006,.02,.0021,.008,.034,shade(tint,1.07))
        clippings(-.017,.012,.018,.092,.034,7)

def clipper(x,y,z):
    with local(x,y,z,yaw=-.23,pitch=-pi/2):
        profile(0,0,0,[(-.093,.017,.013),(-.079,.027,.018),(-.007,.023,.019),
            (.049,.032,.021),(.072,.029,.024),(.083,.026,.017)],0x47706b,9,6)
        block(0,.072,.019,.052,.039,.019,0xa6a698,6)
        block(0,-.006,.019,.018,.032,.012,black)
        for j in range(11):block((j-5)*.004,.096,.022,.0021,.014,.005,0xe4ddbb)
        flecks(.002,.084,.03,.045,.036,0x5c4635,9,.004)

def amber_bottle(x,y,z,c):
    with local(x,y,z):
        lathe(0,0,0,[(0,.027),(.007,.035),(.118,.035),(.131,.021),(.148,.016),(.151,.018)],c,9)
        lathe(0,.149,0,[(0,.017),(.029,.016)],0x33393a,8)
        block(.009,.189,0,.075,.017,.015,0xe1d5b7)
        label(0,.067,.036,.038,.057,5,0xf7e6be)

def lockplate(x,y,z):
    block(x,y,z,.092,.088,.021,0xa78655,6)
    wheel(x,y,z+.022,.016,.017,0x534836,7)

def chair(x,z,trim):
    # A low hydraulic pedestal, curved seat cushion, arm rests and a ribbed back.
    with local(x,0,z):
        lathe(0,0,0,[(0,.257),(.021,.263),(.043,.231),(.071,.109),(.127,.091),(.247,.074),(.26,.085),(.303,.068),(.451,.061)],0x89958d,14,6)
        hoop(0,.04,0,.23,.014,slate,14)
        cord([(.073,.118,0),(.254,.119,.006),(.279,.097,.057)],.013,slate,7)
        bevel(.286,.104,.116,.092,.026,.137,ink,.009)
        bevel(0,.417,0,.56,.095,.503,slate,.037,6)
        bevel(0,.51,0,.558,.117,.491,trim,.047,9)
        for i in range(7):
            x0=(i-3)*.067
            cord([(x0,.555,-.206),(x0,.57,-.117),(x0,.566,.125),(x0,.541,.217)],.006,shade(trim,1.34),4)
        with local(0,.722,.236,pitch=.104):
            bevel(0,0,0,.548,.546,.136,trim,.04,9)
            for s in [-1,1]:
                block(.184*s,-.123,.073,.041,.369,.036,slate,6)
                rod((.071*s,.251,0),(.071*s,.393,0),.012,metal)
            bevel(0,.398,0,.321,.137,.145,trim,.044,4)
            for j in range(5):
                block((j-2)*.098,.034,-.068,.006,.393,.011,shade(trim,1.29))
        for s in [-1,1]:
            cord([(.236*s,.42,-.126),(.315*s,.487,-.141),(.315*s,.696,-.128),(.318*s,.703,.166),(.242*s,.703,.218)],
                 .02,slate,6)
            bevel(.319*s,.735,.029,.111,.061,.396,0x88452e,.021,2)
            rod((.198*s,.409,-.197),(.198*s,.215,-.421),.021,slate,6)
        bevel(0,.193,-.429,.494,.053,.177,0x3f4645,.014,6)
        for j in range(6):block((j-2.5)*.073,.222,-.436,.029,.009,.134,metal)

def mirrors():
    with part('BarberCounter',group=SALON):
        for i,x in enumerate([-.818,.818]):
            with local(x,0,-3.299):
                for a in [-.581,.581]:
                    block(a,.426,0,.103,.852,.396,brown,2)
                bevel(0,.912,-.012,1.344,.104,.507,0xbb854e,.027,2)
                for a in [-.304,.304]:
                    block(a,.781,.017,.544,.167,.411,0x855637,2)
                    block(a,.789,.245,.457,.121,.023,0xb37944,2)
                    wheel(a,.789,.274,.028,.051,0xad874d,9)
                block(0,1.546,-.226,1.25,1.161,.071,brown,2)
                block(0,1.56,-.174,1.162,1.063,.041,0xdfbf8b,2)
                with finish('Mirror'):
                    label(0,1.555,-.149,1.109,1.012,9,0x93bbbc)
                # Faded glass spots and water marks sit proud of the reflecting surface.
                for j in range(16):
                    a=uniform(-.536,.52)
                    b=uniform(1.067,1.351)
                    hoop(a,b,-.145,uniform(.008,.037),.0012,0xc4d1bf,8,'z',3)
                for j in range(3):
                    wheel((j-1)*.462,2.096,-.106,.052,.089,0xc49358,9)
                    with finish('Fluorescent'):
                        ball((j-1)*.462,2.103,-.052,.041,.042,.044,warm,7,4)
                clippings(0,.968,.01,1.23,.354,31)
                clippings(.146,.004,.441,.974,.298,24)
                for j in range(3):amber_bottle(-.481+j*.089,.969,-.019,choice([0x8c6f38,0x9fad87,0x85522c]))
                lathe(.467,.964,.114,[(0,.051),(.068,.055),(.081,.057)],0xc7a25b,9)
                if i==0:
                    # A wooden tray with separate wells for the clipper, scissors and comb.
                    bevel(.078,.988,.068,.451,.038,.249,tea,.009,2)
                    for s in [-1,1]:
                        block(.078,.994,.068+s*.127,.448,.053,.013,brown,2)
                        block(.078+.218*s,.994,.068,.016,.051,.246,brown)
                    block(.158,1.0,.068,.008,.039,.245,brown)
                    clipper(.23,1.026,.071)
                    comb(-.035,1.008,.103,0xb96b3e)
                    shears(-.089,1.011,.048)
                    clippings(.013,1.009,.051,.311,.184,16)
                else:
                    clipper(.136,.993,.083)
                    comb(-.119,.965,.096,0xb94e36)
                    shears(.321,.968,.031)
                    lathe(.252,.964,-.063,[(0,.024),(.073,.029),(.091,.021),(.102,.007),(.146,.003)],0x9b6131,8,6)
                    knot(.252,1.058,-.063,.01,sand)
                    for x1 in [-.626,.609]:rod((x1,.959,.197),(x1,.967,.197),.011,rust,6)
            chair(x,-2.236,0x27736e if i==0 else 0x8b493a)
    with part('SalonFabric',group=SALON):
        # An old collar and a separate striped shoulder wrap over the other chair.
        for i,x in enumerate([-1.137,1.137]):
            def cloth(u,v):
                p=(u-.5)*pi
                return (x+.081*sin(p),.778-.167*(2*u-1)**2+.014*sin(v*17),-2.218+(v-.5)*(.187 if i==0 else .335))
            plane(9,10,cloth,0xe4d1a5 if i==0 else 0xb1bab1,5)
            for j in range(8):
                a,b,c=cloth(.2+.081*j,.99)
                rod((a,b,c),(a+.011,b-.017,c+.018),.0017,straw,3)
            for j in range(2):
                a,b,c=cloth(.49,.223+j*.487)
                rod((a,b+.003,c),(a,b+.012,c),.009,brown,6)
            clippings(x,.792,-2.203,.059,.161,7)

def sink():
    with part('SalonSink',group=SALON):
        with local(1.535,0,-.851,yaw=-pi/2):
            profile(0,0,0,[(.01,.23,.207),(.09,.211,.184),(.56,.176,.157),(.721,.23,.182)],0xe3e1d2,11,3)
            # Sloping basin has a genuine rim and well, with drain and neck notch.
            def bowl(u,v):
                a=u*tau
                h,r=[(.708,.58),(.768,.86),(.932,1),(.976,.997),(.976,.873),(.813,.478),(.8,.091)][round(v*6)]
                return (.461*r*sin(a),h-.067*max(0,cos(a))**22*r,.321*r*cos(a))
            plane(6,26,bowl,0xf1e7c8,9)
            lathe(0,.8,0,[(0,.043),(.01,.042)],slate,9)
            for k in range(5):
                rod((.023*sin(tau*k/5),.808,.023*cos(tau*k/5)),(.023*sin(tau*k/5),.814,.023*cos(tau*k/5)),.004,black,5)
            cord([(-.108,.964,-.266),(-.103,1.178,-.236),(-.091,1.201,-.156),(-.085,1.17,-.107)],.022,0xb1b6ac,8)
            cord([(.132,.794,-.092),(.232,.416,.064),(.25,.139,-.098),(.188,.058,-.284)],.028,0x57626a,8)
            for j in range(7):hoop(.229,.126+.051*j,-.08+.023*j,.028,.004,metal,8,sides=3)
            block(0,1.526,-.297,.877,.867,.058,brown,2)
            label(0,1.524,-.265,.819,.82,9,0xa8c2be)
            block(.504,1.179,-.209,.453,.058,.206,tea,2)
            for k in range(3):
                amber_bottle(.356+k*.117,1.211,-.18,[0xd2a252,0x497f71,0xe5deca][k])
            rod((-.681,1.804,-.155),(-.681,1.884,-.265),.016,rust)
            rod((-.436,1.804,-.155),(-.436,1.884,-.265),.016,rust)
            rod((-.701,1.804,-.155),(-.43,1.804,-.155),.024,metal)
            plane(5,8,lambda u,v:(-.69+u*.241,1.231+.612*v,-.151+.017*sin(4*u*pi)),0xddc490,4)

def supplies():
    with part('BarberTools',group=SALON):
        with local(-1.81,0,-1.934,yaw=pi/2):
            # Individual hooks serve the separate cape, neck cloth, brushes and strop.
            block(0,1.771,-.022,2.316,.213,.065,0x996443,2)
            block(0,1.447,-.023,2.313,.401,.055,0x805335,2)
            for x in [-1.064,-.831,-.64,-.354,.049,.363,.719,1.068]:
                wheel(x,1.813,.031,.016,.04,rust,7)
                cord([(x,1.764,.02),(x,1.761,.124),(x,1.796,.147),(x,1.831,.131)],.011,0x876144,6)
            for i,x in enumerate([-.977,-.814,-.655]):
                with local(x,1.643,.086,roll=(i-1)*.053):
                    block(0,0,0,.044,.204,.032,shade(0x996446,.8+i*.15),2)
                    bevel(0,-.141,0,.086,.132,.039,tea,.009,2)
                    for j in range(19):
                        a=uniform(-.035,.036);b=uniform(-.193,-.086)
                        rod((a,b,.018),(a+.002,b+.003,.062),.005,0x503b2d,4)
                    for j in range(7):
                        a=uniform(-.034,.026)
                        cord([(a,-.14,.063),(a+.023,-.158,.067),(a-.003,-.176,.063)],.001,black,3)
            for i,x in enumerate([-.504,-.389,-.272]):
                block(x,1.613,.064,.019,.25,.013,choice([coral,blue,tea]))
                for j in range(19):
                    block(x+.026,1.495+j*.008,.064,.047,.003,.014,0xab6549)
                for j in range(7):
                    a=uniform(1.51,1.611)
                    cord([(x+.019,a,.072),(x+.047,a+.018,.071),(x+.026,a+.03,.076)],.001,black,3)
            for i,x in enumerate([.049,.363]):
                with local(x,1.773,.086):
                    hoop(0,0,0,.026,.006,0xa88548,9,'z')
                    block(0,-.079,.012,.081,.087,.027,0xb98b49,6)
                    plane(7,4,lambda u,v:((u-.5)*.086,-.81+v*.716,.019+.028*sin(v*5)),0x7e472e if i else 0x60372a,2)
                    block(0,-.806,.014,.093,.061,.034,0xc2985b,6)
                    for k in range(7):rod((.044,-.45+.036*k,.009),(.05,-.472+.036*k,.013),.0014,tea,3)
            for i,x in enumerate([.708,1.035]):
                with local(x,1.776,.115):
                    block(0,-.034,0,.046,.097,.028,0xc7b889,6)
                    wheel(0,-.045,.024,.012,.014,rust,6)
                    plane(9,10,lambda u,v:((u-.5)*(.303-.241*v),-.877+.811*v,.021+.037*sin(u*18)*(.88-.68*v)),0xb2d0cb if i==0 else 0xf5e6bc,5)
                    for k in range(17):
                        a=uniform(-.087,.084)
                        b=uniform(-.786,-.593)
                        rod((a,b,.052),(a+.01,b-.019,.057),.0012,black,3)
            # Wall rack for a worn dryer, with a taped nozzle and hanging cable.
            with local(-.769,1.164,.12):
                block(0,0,-.071,.354,.106,.079,rust,6)
                hoop(-.073,0,.053,.077,.009,slate,11,'z')
                rod((-.147,.041,.096),(.13,.041,.096),.066,0x486664,11)
                rod((-.205,.041,.096),(-.123,.041,.096),.041,brown,9)
                rod((.048,.005,.095),(.079,-.163,.095),.024,slate,7)
                for j in range(4):hoop(-.182+j*.012,.041,.096,.044,.005,sand,9,'x')
                cord([(.079,-.151,.095),(.084,-.323,.09),(-.016,-.559,.067),(-.138,-.457,.073),(-.176,-.238,.035)],.006,ink,4)



def drum(x,z,number):
    """Porthole, enamel housing, rubber gasket and a recessed perforated drum."""
    with local(x,0,z):
        bevel(0,.454,0,.768,.904,.696,0xd9d8c6,.027,6)
        bevel(0,.916,0,.781,.063,.716,0xb6c8c0,.018,9)
        block(0,.777,.352,.708,.139,.02,0x526970,6)
        block(-.192,.782,.367,.254,.073,.021,0xd4dbce)
        block(.116,.78,.365,.105,.067,.013,0x163f48)
        wheel(.267,.778,.385,.052,.049,0xcfd4c8,13)
        wheel(.267,.778,.416,.027,.024,0x7b8b82,10)
        for k in range(4):wheel(-.015+k*.028,.798,.383,.008,.012,0x9db796 if k==number else 0xe7ce95,6)
        wheel(0,.414,.347,.272,.047,0x52666b,24)
        wheel(0,.414,.376,.225,.016,0x27404d,24)
        hoop(0,.414,.377,.256,.026,0xb6c1b7,20,'z')
        hoop(0,.414,.391,.216,.016,0x213c43,20,'z')
        # Washer doors are closed. The load is visible behind the glass.
        for j in range(4):
            with local(0,.414,.39,roll=1.6*j):
                ball(.104,.036,.001,.082,.104,.009,choice([slate,deep,0x769a99,0xd4a475]),7,4)
        with finish('Glazing'):wheel(0,.414,.414,.209,.01,0x88acc3,18,9)
        for a in [.47,.72]:
            cord([(.176*sin(a+.118*k),.414+.176*cos(a+.118*k),.423) for k in range(6)],.004,0xc8d6ca,4)
        block(-.243,.415,.406,.044,.145,.051,0xadae9e)
        block(.244,.415,.407,.055,.098,.036,0x4a554b)
        label(.297,.089,.352,.084,.043,46+number)
        for s in [-1,1]:block(.286*s,.032,.246,.071,.064,.084,0x272f35)

def clothesline():
    with part('CleanRack',group=WASH):
        with local(1.49,0,-1.544,yaw=-pi/2):
            for s in [-1,1]:
                block(1.054*s,1.889,-.34,.066,.304,.055,rust,6)
                rod((1.05*s,1.942,-.343),(1.05*s,1.942,.028),.022,rust)
                rod((1.05*s,1.81,-.302),(1.05*s,1.942,-.065),.015,slate)
            rod((-1.134,1.942,.0),(1.134,1.942,0),.025,slate,9)
            for h in [-.711,-.124,.791]:rod((h,1.942,0),(h+.081,1.942,0),.026,rust,7)
            for j in range(4):
                with local((j-1.5)*.472,1.94,0,yaw=.354 if j%2 else .169):
                    tint=[0x24425c,0xa67d5a,0xeadebf,0x529086][j]
                    shirt(0,0,0,tint)
                    # Separate, hand-shaped lapels on the coats and a pair of plastic clips.
                    if j<2:
                        for s in [-1,1]:
                            quad((0,-.418,.108),(s*.156,-.245,.093),(s*.081,-.154,.081),(s*.037,-.197,.081),
                                 shade(tint,1.24),4)
                        profile(0,0,0,[(-.958,.215,.103),(-.692,.204,.084),(-.47,.194,.078)],tint,11,4,True,False)
                    for s in [-1,1]:
                        block(s*.154,-.208,.027,.041,.094,.019,0xcba96e,6)
                        rod((s*.185,-.198,.044),(s*.121,-.198,.044),.006,zinc,5)
                    if j in (0,3):
                        with finish('Glazing'):
                            profile(0,0,0,[(-1.026,.245,.123),(-.806,.241,.12),(-.318,.253,.124),(-.188,.216,.102),(-.094,.043,.035)],
                                    0xe2f2e8,10,9,True,False)
            crate(.287,.006,.024,0x5d9487)
            for j in range(4):
                bevel(.298,.153+j*.056,.022,.458,.063,.304,choice([white,lake,coral]),.02,4)
            for j in range(6):bevel(-.493,.062+j*.026,.022,.504,.026,.322,0xd1dad4,.011,9)
            # Twisted steel wire and independently curled collection numbers.
            cord([(-1.083,2.174,-.24),(0,2.11,-.203),(1.072,2.174,-.24)],.007,0x849296)
            for j in range(8):
                x=(j-3.5)*.244
                y=2.111+.059*abs(x)
                with local(x,y,-.209-.033*abs(x),roll=.071*sin(j*2.33)):
                    block(0,-.022,0,.036,.087,.032,0xa4916c,6)
                    wheel(0,0,.022,.014,.018,metal,7)
                    plane(4,4,lambda u,v:((u-.5)*.155,-.136+.089*v,.017+.04*(1-v)**3*u**4),white,46+j%4)
            # Unclipped spare hanger and towel rail.
            rod((-.925,.604,-.233),(-.925,.604,.026),.021,metal)
            rod((-.881,.623,.026),(-.881,.962,.026),.021,brown)
            for j in range(3):
                bevel(-.854,.372+j*.072,.021,.31,.074,.219,warm,.011,4)

def iron(x,y,z,colour):
    with local(x,y,z):
        # Hand-shaped pointed sole with a stepped heel and arched handle.
        outline=[(-.154,0),(-.087,.052),(.072,.079),(.137,.054),(.137,-.054),(.072,-.079),(-.087,-.052)]
        levels=[(0,.98),(.015,1),(.031,.98),(.069,.83),(.089,.66)]
        v=[(a*r+.023*(1-r),h,b*r) for h,r in levels for a,b in outline]
        geom(v,bridge(5,7)+[tuple(range(6,-1,-1)),tuple(range(28,35))],
             [slate]*7+[metal]*7+[colour]*14+[shade(colour,1.15)]*7)
        cord([(-.042,.081,0),(-.029,.136,0),(-.004,.151,0),(.093,.151,0),(.113,.139,0),(.112,.086,0)],
             .017,0x47362f,7)
        rod((-.036,.092,0),(-.036,.102,0),.022,brown,8)
        cord([(.118,.067,0),(.176,.089,.016),(.197,.04,.079),(.198,-.038,.139),(.238,-.192,.121),(.285,-.229,-.036)],
             .005,0x52463f,5)
        for j in range(3):rod((.126+j*.008,.07,.006),(.134+j*.008,.076,.009),.008,ink,5)

def ironwork():
    with part('IroningTable',group=WASH):
        with local(-1.525,0,-2.032,yaw=pi/2):
            for s in [-1,1]:
                for k in [-1,1]:
                    rod((-.522*s,.017,.139*k),(.449*s,.854,.139*k),.021,rust if k<0 else slate,7)
                rod((-.525*s,.023,-.194),(-.525*s,.023,.195),.022,slate)
                wheel(0,.449,.142*s,.033,.039,rust,8)
            bevel(0,.872,0,1.267,.083,.418,0xa1855e,.024,2)
            plane(7,19,lambda u,v:((u-.5)*1.311,.924+.004*sin(u*29),(.5-v)*.454),0xd5b88e,5)
            for s in [-1,1]:
                for j in range(13):
                    a=j*.096-.569
                    rod((a,.92,.224*s),(a+.011,.896,.236*s),.0016,warm,3)
            for j in range(4):
                with local(-.294,.94+j*.002,.0,yaw=.073*j):
                    hoop(0,0,0,.074+j*.007,.002,0x99602f,9,sides=3)
            for j in range(9):
                a=uniform(-.419,.126)
                cord([(a,.931,.088),(a+.012,.931,.093),(a+.038,.931,.074)],.0019,white,3)
            bevel(.231,.955,-.03,.515,.053,.312,0xb79a67,.013,2)
            slab(.231,.984,-.027,.507,.303,0xead1ac,5)
            for j in range(7):
                z=.094+(j%2)*.011
                block(.145+j*.024,.995,z,.029,.018,.026,0x9f783d)
            for j in range(13):
                block(.119+j*.016,1.006,.097,.003,.004,.019,black)
            iron(-.424,.946,.021,0x85624c)
            block(0,1.39,-.228,1.073,.053,.247,tea,2)
            slab(0,1.419,-.222,1.089,.246,0xdfcaaa,5)
            for s in [-1,1]:
                rod((.397*s,1.172,-.328),(.397*s,1.366,-.119),.014,rust)
                wheel(.392*s,1.389,-.099,.016,.018,rust,6)
                for j in range(12):
                    a=uniform(-.46,.47)
                    rod((a,1.419,-.101),(a+.012,1.393,-.093),.002,tea,3)
            iron(.115,1.422,-.229,0x5c7870)
            # A faded wall apron, a pen tucked into its pocket and towels.
            with local(-.987,1.736,-.229):
                cord([(-.143,-.129,0),(.012,.211,.012),(.147,-.127,0)],.017,0xa37055,6)
                wheel(.015,.177,.019,.027,.05,rust,6)
                plane(9,10,lambda u,v:((u-.5)*(.603-v*.264),-.94+.871*v,.019+.028*sin(4*pi*u)),0x6a9b88,5)
                plane(4,7,lambda u,v:((u-.5)*.289,-.671+.178*v,.067+.014*sin(u*5)),0x82b19e,4)
                rod((.047,-.521,.07),(.074,-.382,.074),.011,coral)
                for j in range(12):
                    a=uniform(-.256,.224)
                    rod((a,-.934,.011),(a-.012,-.984,.017),.0016,warm,3)
                for j in range(3):
                    bevel(.072,-1.121+j*.062,.092,.431,.061,.273,warm,.02,4)
                block(.067,-1.184,.038,.477,.081,.351,brown,2)

def laundryroom():
    with part('Washers',group=WASH):
        for j in range(3):drum((j-1)*.836,-3.144,j)
        block(0,1.012,-3.155,2.561,.081,.773,0xc39e6d,2)
        for s in [-1,1]:
            block(1.25*s,.492,-3.131,.069,.987,.642,brown,2)
            block(1.255*s,1.836,-3.367,.066,.451,.312,0x8c5f3e,2)
        block(0,1.724,-3.35,2.557,.042,.344,brown,2)
        for j in range(5):
            for k in range(2+j%3):
                bevel(-.963+j*.473,1.817+.115*k,-3.346,.373,.118,.262,
                      [0xb4c3b8,0xcb9966,0xe7cd91,0x92aab9][k],.028,4)
        bevel(.763,1.246,-3.223,.342,.389,.031,0x987345,.008,2)
        label(.76,1.25,-3.2,.293,.337,53)
        block(.758,1.241,-3.321,.068,.311,.055,brown)
        with local(.129,1.07,-2.98,yaw=.342):
            block(0,0,0,.313,.027,.214,0x7b5330,2)
            for k in range(4):slab(.001*k,.016+k*.003,0,.281,.194,white,50)
            rod((-.134,.031,-.078),(-.134,.031,.093),.011,metal)
        for j in range(3):
            bevel(-.708,1.115+j*.084,-3.051,.519,.094,.423,0xdebf97,.034,4)
        for j in range(4):
            amber_bottle(-1.209,j*.0+1.058,-2.91-j*.117,choice([0x8ca99a,0x54786e,0xc8a367]))
        # Another row of wooden drying rails with a tied end and a worn old hanger.
        with local(.711,0,-.198):
            rod((-.84,2.017,0),(.84,2.017,0),.023,0xc29b6a,9)
            for s in [-1,1]:
                rod((s*.786,2.014,0),(s*.786,2.644,0),.012,brown)
                for k in range(4):hoop(s*(.73+k*.023),2.017,0,.032,.006,straw,10,'x')
            for j in range(3):
                with local((j-1)*.49,2.014,0,yaw=.097*j):
                    if j!=1:shirt(0,0,0,0xe5e5d2 if j else 0x75a0a0)
                    else:
                        cord([(0,-.141,0),(0,-.051,0),(-.027,.014,0),(.001,.04,0),(.049,.02,0),(.03,-.012,0)],.006,rust)
                        cord([(-.234,-.201,0),(-.113,-.154,0),(0,-.119,0),(.13,-.158,0),(.221,-.206,0)],.016,0xbe965f)
                        rod((-.224,-.21,0),(.219,-.21,0),.011,0xc4a16d)
                        for s in [-1,1]:
                            rod((s*.105,-.152,.011),(s*.178,-.18,.018),.004,0xf0c488)
                            for k in range(4):rod((s*.218,-.206,.011),(s*.237,-.219+.006*k,.021),.0014,tea,3)
    clothesline()
    ironwork()

def produce_details():
    with stall(-1,0):
        with part('VegetableTrays',group=WARES):
            for j in range(4):
                with local(.448,.995+.022*j,.154-j*.084,pitch=.18,roll=-1.1):
                    lathe(0,0,0,[(-.122,.005),(-.091,.014),(.011,.048),(.066,.041),(.089,.017)],0xeae4c3,9)
                    for k in range(4):
                        a=tau*k/4
                        cord([(0,.077,0),(.034*sin(a),.124,.027*cos(a)),(.084*sin(a),.154,.063*cos(a))],
                             [.01,.017,.004],choice([celery,olive,leaf]),4)
            for i in range(10):
                with finish('Water'):
                    ball(uniform(-.169,.15),1.056,uniform(-.076,.14),.005,.006,.005,0xb0d6c6,5,3)
            for i in range(3):
                with local(-.527+i*.136,.004,.563+.096*i,yaw=i*.131):
                    lathe(0,0,0,[(0,.088),(.002,.069)],0x89745d,7)
                    for k in range(3):slab(.012,.005,.012*k,.105,.005,0x75664f)

def coldtray():
    with facade(-1,3):
        with part('IceTray',group=WARES):
            plane(7,16,lambda u,v:((u-.5)*1.486,1.068-.178*max(0,.18-v)*5.32,.475+(.5-v)*.847),
                  0x648594,5)
            for s in [-1,1]:
                block(.686*s,1.112,.565,.022,.076,.465,0x7b827c,6)
                block(0,1.115,.573+s*.218,1.386,.068,.024,0x7a8581,6)
                for i in range(21):
                    x=uniform(-.68,.683)
                    block(x,1.155,.574+s*.214,.028,.013,.022,0xe6eadd)
            slab(0,1.075,.564,1.378,.44,0x7d8985,9)
            for i in range(32):
                with local(uniform(-.618,.638),1.093,uniform(.39,.737),yaw=uniform(-pi,pi)):
                    block(0,0,0,.049,.043,.029,0xccdbd2)
            with local(.832,1.088,.584,yaw=-.35):
                rod((0,0,-.184),(0,0,.075),.016,brown,6)
                bevel(0,0,.106,.121,.021,.191,0x87918a,.009,6)
                for s in [-1,1]:block(.061*s,.014,.103,.011,.036,.189,0xa3a497)

def build():
    for side in [-1,1]:
        with facade(side,0):
            with local(0,.283,0):
                room(side)
                if side==-1:
                    mirrors()
                    sink()
                    supplies()
                else: laundryroom()
    coldtray()
    produce_details()

