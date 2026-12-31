"""Tide edge, worn beacons, mooring bolts and shallow water. SG coordinates in metres."""
from port_mesh import *

def light(index):
    tall=index==2340
    base=.89 if tall else .44
    top=2.47 if tall else 1.76
    # Poured pier / timber pile. Cable turns sit on the skirt.
    if tall:
        box(0,.18,0,1.324,.36,1.324,0x998f80,G,.064)
        lathe(0,.341,0,[(0,.58),(.09,.59),(.467,.514),(.56,.463)],0xb5ac99,G,15,sm=False)
    else:
        pole(0,0,.001,.49,.266,wood,12,.233,W)
        pole(0,0,.066,.087,.269,iron,12,m=S)
    r=.218 if tall else .162
    lathe(0,base,0,[(0,.441 if tall else .286,iron),(.039,.444 if tall else .29,darkrust),
           (.116,r*1.331,rust),(.16,r*1.3,coral),(.191,r,coral)],rust,P,18)
    for i in range(8):
        a=tau*i/8
        d=.394 if tall else .251
        pole(d*sin(a),d*cos(a),base+.047,.056,.024,rust,6,m=S)
    body=top-base-.12
    for j in range(4):
        d=body/4
        pole(0,0,base+.124+j*d,d+.002,r,linen if j%2 else 0xc54d36,18,m=P)
    for j in range(65):
        a=u(0,tau)
        with at(yaw=a):
            spot(0,u(base+.21,top-.01),r+.002,u(.015,.07),u(.013,.107),fade(rust,.21),P,'z',5)
    coil(0,base+.17,0,r+.037,.025,rope,4)
    ring(0,base+.39,-r,.076,.015,rust,'x',10)
    if tall:
        for t in (-1,1):
            pole(.192*t,.302,.423,2.081,.032,rust,7,m=S)
        for j in range(8):
            rod((-.192,.502+j*.27,.303),(.192,.502+j*.27,.303),.024,worn,7,S)
            rod((-.196,.502+j*.27,.303),(-.135,.502+j*.27,.303),.026,rust,7,S)
    with at((0,top,0)):
        lathe(0,0,0,[(-.133,r,rust),(-.059,.421,red),(-.006,.43,rust),
            (.025,.414,iron),(.087,.376,darkrust),(.12,.326,worn)],rust,S,22)
        lathe(0,.122,0,[(0,.16),(.062,.224),(.316,.224),(.428,.157),(.458,.061)],linen,E,18)
        for j in range(5):
            ring(0,.193+.068*j,0,.228,.009,0xffce71,n=18,q=5,m=E)
        # Frost bloom is stronger at the bottom of the salt glass. Rusted
        # cage and cap stay opaque while the lens uses a translucent pass.
        lathe(0,.113,0,[(0,.291,mint),(.122,.302,linen),(.426,.302,glass),(.498,.289,chalk)],
               glass,L,24,False)
        for i in range(9):
            a=i*tau/9
            x,z=.341*sin(a),.341*cos(a)
            pole(x,z,.036,.634,.018,fade(rust,.17),7,m=S)
            pole(x,z,.078,.061,.029,worn,7,m=S)
            if i%2==0:
                pole(x,z,.152,.223,.019,ash,7)
        ring(0,.569,0,.338,.018,iron,n=22,q=5,m=S)
        lathe(0,.603,0,[(0,.384,darkrust),(.044,.429,iron),(.068,.424,red),
                       (.149,.27,red),(.189,.174,coral),(.257,.095,rust),(.266,.074,iron)],
                       rust,P,24,sm=False)
        pole(0,0,.862,.263,.018,iron,8,m=S)
        orb(0,1.139,0,.032,.042,.032,ash)
        for i in range(62):
            a=u(0,tau)
            with at(yaw=a):
                spot(0,u(.122,.552),.3028,u(.007,.027),u(.006,.034),fade(salt,.06),B,'z',6)
                if i%2==0:
                    with at((0,.728,.319),pitch=-1.086):
                        spot(0,0,0,.046,u(.011,.049),pick([darkrust,rust,ash]),P,'z')
        for k in range(9):
            a=k*tau/9
            pole(.363*sin(a),.363*cos(a),.633,.036,.022,iron,6)
    # Separate light paint chips visible from the ladder.
    if tall:
        flecks(0,.175,.663,1.039,.263,29,muddy,size=.057)
        tube([(.101,.92,.46),(.14,.836,.49),(.14,.698,.518),(.23,.631,.504)],.005,darkrust,4)
        spot(.446,.22,.664,.219,.141,0x6c675d,G,'z',8)
        for i in range(7):
            orb(.456+u(-.16,.16),.031,u(.691,.847),.042,.035,.039,ash,6,3,G,.38)
    finish('Beacon'+str(index),(2.061,0,-5.751) if tall else (2.28,0,8.363))

def strand():
    def mud(x,z):
        return -.661-(x-3)*.134+.041*sin(z*2.422)+.066*sin(x*2.18+z*.417)
    def beach(a,b):
        x,z=2.987+4.98*a,7.049+6.951*b
        return x,mud(x,z)-.65*(1-b)**8,z
    cloth(beach,21,25,0x92775a,G,True)
    for i in range(35):
        x,z=u(3.31,7.18),u(7.639,13.937)
        y=mud(x,z)
        if x<6.025 and 9.767<z<11.903: continue
        # Keep the linked chain at low water clear of the rockfall.
        if x<4.51 and 8.452<z<9.766:
            x+=1.42
            y=mud(x,z)
        radius=u(.084,.519)
        c=pick([0x786c60,0x585447,0x716f65,0x756858])
        orb(x,y-.024,z,radius,radius*u(.35,.75),radius*.741,c,8,4,G,.34)
        for j in range(4):
            orb(x+u(-.09,.09),y+radius*.432,z+u(-.052,.052),.031,.022,.037,fade(shell),6,3,B,.21)
    # Broken net, tied kelp and split plastic floats, draped on the wet bank.
    def net(a,b):
        x=3.624+1.997*a+.113*cos(8*b+2*a)
        z=9.999+1.626*b+.121*sin(8*a)+.056*cos(13*b)
        return x,mud(x,z)+.065+.022*sin(15*b+2*a)+.048*cos(7*a),z
    holes={(7,7),(8,6),(9,5),(10,6),(12,8),(13,9),(14,10),(15,11),(16,12),(17,13),(18,14)}
    woven(net,18,14,.0092,0x928168,holes)
    for i in range(6):
        x,y,z=net(i/5,1)
        orb(x,y+.041,z,.071,.059,.068,fade([0xc16444,0xc09662,0xbaba9b][i%3]),10,5)
        ring(x,y+.041,z,.071,.009,ash,'y',10,4)
    for j in range(13):
        x,y,z=net(rng.randrange(14)/18,rng.randrange(13)/14)
        ring(x,y,z,.032,.009,rope,n=8,q=4)
        orb(x-.047,y+.014,z,.064,.027,.043,pick([shell,salt,sand]),7,3,B,.18)
        for k in range(2):
            tube([(x,y,z),(x-.069,y+.026,z+.046),(x-.13,y-.018,z+u(.056,.173))],
                 [.006,.005,.001],sand,4)
    for i in range(32):
        x,z=u(3.271,6.188),u(8.442,13.751)
        y=mud(x,z)+.061
        for j in range(2):
            tube([(x+.039*sin(k+j)+k*.038,y+.015*cos(k*.84)-.005*k,z+k*.016) for k in range(8)],
                [.006,.019,.014,.023,.019,.014,.008,.001],pick([weed,kelp,moss]),4)
    for i in range(60):
        z=u(9.424,13.68)
        x=u(5.49,6.071)+.25*sin(z*2.4)
        orb(x,mud(x,z)+.037,z,.043,.017,.03,fade(pick([shell,linen,salt,bark])),6,3,B,.38)
    finish('TideNet_2136')

def bollard(x,z):
    with at((x,0,z)):
        box(0,.049,0,.589,.099,.591,0x938474,G,.018)
        box(0,.113,0,.419,.052,.383,iron,S,.011)
        for i in (-1,1):
            for j in (-1,1):
                pole(i*.154,j*.134,.139,.029,.026,rust,6,m=S)
        lathe(0,.141,0,[(0,.138,rust),(.044,.134,iron),(.077,.092,darkrust),(.213,.093,worn),
                        (.241,.136,iron),(.294,.145,iron),(.322,.114,worn)],iron,S,14)
        for j in range(3):
            ring(0,.229+j*.042,0,.123,.023,fade(rope),n=13,q=4)
        ring(-.229,.105,.0,.067,.014,worn,'z',10,4,S)
        tube([(-.113,.31,.028),(-.19,.263,.012),(-.226,.125,.011),
              (-.319,.041,-.026),(-.447,.037,-.13),(-.497,.036,-.119)],.018,rope,5)
        for i in range(4):
            spot(u(-.178,.213),.102,u(-.276,.232),u(.036,.158),.01,muddy,G)
        for j in range(2):
            tube([(-.286,.101,.124),(-.208,.101,.155),(-.177,.101,.202),(-.146,.101,.216+j*.07)],.005,darkrust,4)

def quay():
    # Land and weathered sea wall are distinct from the negative-height basin.
    box(-6,-.616,0,18,1.224,28,0x877768,G)
    for i in range(6):
        for j in range(10):
            box(-13.502+i*3,-.041,-12.6+j*2.8,2.986,.082,2.789,fade(0x92897b,.052),G)
    for i in range(14):
        z=-13+2*i
        box(3.018,-.669,z,.079,1.34,1.983,fade(0x807766),G)
        box(3.069,-.936,z,.056,.54,1.97,fade(0x42514c),P)
        box(2.926,.034 if i==9 else .059,z,.263,.068 if i==9 else .118,1.921,fade(0x88715a),W,.021)
        for j in (-1,1):
            pole(2.923,z+.612*j,.068 if i==9 else .119,.013,.036,iron,6,m=S)
            box(3.144,-.495,z+.792*j,.144,1.096,.173,fade(bark),W,.018)
            box(3.153,-.891,z+.792*j,.146,.279,.19,fade(kelp),P)
        for j in range(10):
            orb(3.113,u(-1.06,-.743),z+u(-.938,.964),.029,.033,.041,pick([ash,salt,muddy]),5,3,B,.32)
        if i not in (9,10):
            box(2.268,.006,z,.069,.014,1.641,fade(0xd7b466))
    for i in range(6):
        x=i*.99+3.148
        for z in (4.541,5.929):
            pole(x,z,-1.511,1.533,.119,wood,9,m=W)
            pole(x,z,-1.16,.32,.12,kelp,9)
            pole(x,z,-.835,.065,.128,ash,9,m=S)
            pole(x,z,-.131,.074,.123,iron,9,m=S)
            for j in range(3):
                orb(x-.094,-.926-.043*j,z+.099,.046,.076,.049,fade(moss),5,3)
    for j in range(28):
        x=2.854+.201*j
        box(x,-.033,5.237,.196,.123,1.73,fade(pick([wood,0xad8861,0xb38b63])),W,.009)
        for z in (4.58,5.896):
            pole(x,z,.03,.006,.016,darkrust,6)
    for z in (4.575,5.907):box(5.55,-.167,z,5.725,.192,.166,bark,W)
    for x,z in [(2.583,-2.137),(2.583,-.014),(2.583,1.288),(2.583,3.481),(7.825,4.695)]:
        bollard(x,z)
    finish('Jetty_0281_0231_0240')
    # Curves are pivoted at fixed bollards, animated toward each floating cleat.
    for i,(a,b) in enumerate([
        ((2.583,.301,3.481),(4.575,.014,3.166)),
        ((2.583,.295,1.288),(4.575,.014,1.534)),
        ((2.583,.273,-.014),(4.679,.014,.016)),
        ((2.583,.307,-2.137),(4.679,.014,-1.616)),
        ((7.825,.281,4.695),(9.338,.377,3.51))]):
        line((0,0,0),V(b)-V(a),.019,rope,.159,17)
        finish('Mooring'+str(i),a)

def water():
    # Shared displacement mesh. Flatten x=15 edge so it meets the distant surface.
    rows=[]
    for j in range(76):
        z=-14+j*28/75
        row=[]
        for i in range(33):
            x=3+.375*i
            a=i/32
            c=blend(0x396b69,0x259895,min(1,a*2.41))
            c=blend(c,0x22657a,a*a)
            wave=.018*sin(4.341*z+.7*x)+.016*sin(x*2.419+z*1.64)
            row.append(s.vert((x,-1.1+wave*(1-a),z),tint(c,1.+wave*2.74)))
        rows.append(row)
    bands(rows,H,False,True,True)
    finish('Inlet')
    for j in range(3):
        for i in range(9):
            x,z=u(-.418,.438),u(-.39,.396)
            spot(x,.026+i*.001,z,u(.13,.437),u(.085,.22),pick([0x66998e,0x3d807e,0x73938a,0x6c8290]),H)
        for i in range(12):
            x,z=u(-.577,.587),u(-.477,.484)
            box(x,.042,z,u(.04,.181),.014,u(.023,.044),pick([wood,ash,kelp,linen]))
        finish('Flotsam'+str(j),[(3.948,-1.1,2.624),(5.615,-1.1,6.914),(4.056,-1.1,-3.49)][j])
    for j in range(3):
        if not j:
            lathe(0,0,0,[(-.181,.201,rust),(-.061,.241,kelp),(.065,.245,coral),
                          (.15,.245,linen),(.295,.238,coral),(.33,.188,rust)],coral,P,14)
            chain((0,-.075,.143),(.011,-.532,.207),7,.03,.01,iron)
        else:
            orb(0,.039,0,.154,.149,.154,coral,12,7)
            ring(0,.072,0,.144,.021,linen,n=15,q=6)
        ring(0,.339 if not j else .181,0,.046,.011,rust,'z',10,5,S)
        tube([(0,.342 if not j else .192,0),(-.113,.174,.061),(-.19,.034,.109),(-.424,-.041,.196)],.011,rope,5)
        finish('MoorBuoy'+str(j),[(5.828,-1.1,-5.221),(6.116,-1.1,7.531),(8.677,-1.1,-3.541)][j])

def build_water():
    quay()
    strand()
    water()
    light(2340)
    light(2490)

