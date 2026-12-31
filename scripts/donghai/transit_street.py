"""Bus bay, curb cut, paving and the approach to Happiness Estate."""
import transit_mesh as workshop
from transit_mesh import *
ROAD='06 · 海边路面与候车区'
EDGE='07 · 沿街住宅与植物'
def surface():
    wear_tile=None
    with part(ROAD,'RoadAndPlatform',tags=['wg2b-0055','wg2b-0355','wg2b-0556','wg2b-0751','wg2a-0063']):
        box(0,-.055,0,30,.108,28,0x575D5C,'matte')
        for j in range(4):
            for i in range(5):
                sheet((-12+6*i,0,1.6375+j*1.875),5.999,1.874,'asphalt',rng.choice((0x686E70,0x666E71,0x696F72)),n='top',ma='road')
        for start,end in ((-14,.7),(8.2,14)):
            h=.059
            box(0,.008,(start+end)*.5,30,.098,end-start,0x8E8D82,'matte')
            dz=(end-start)/round((end-start)/.687)
            for r in range(round((end-start)/dz)):
                z=start+(r+.5)*dz
                for i in range(30):
                    x=i-14.5
                    col=shade(0xD5D0BF,RNG(.916,1.053))
                    if start<0 and -.4<z<.5 and -10.7<x<9.8:
                        col=shade(0xF6CA62,RNG(.912,1.021))
                    # Reuse the surveyed candidate pavement tile; its original RNG,
                    # exact footprint, base tint and atlas crop are preserved.
                    if start<0 and i==9 and r==18:
                        wear_tile=(x,h,z,dz,col,r)
                    else:
                        sheet((x,h,z),.986,dz-.014,'asphalt',col,'top','road',crop=(.07*r%1*.65,.0,.07*r%1*.65+.34,1))
            z=end if start<0 else start
            for i in range(30):
                x=i-14.5
                if -12<x<-8:
                    z0=z+(.081 if start<0 else -.081)
                    z1=z+(.677 if start<0 else -.677)
                    face([(x-.497,.066,z1),(x+.497,.066,z1),(x+.497,.059,z0),(x-.497,.059,z0)],0xBCBAA9,'matte',reverse=start>0)
                else:
                    box(x,.029,z,.988,.072,.173,shade(0xCBC1A8,RNG(.91,1.07)),'matte')
        for k in range(6):
            x=3.2+k*4.3-12.9
            if x<-8:continue
            patch((x,.003,4.87),2.437,.109,0xCEC7A5,'top','matte')
            for i in range(20):
                disk((x+RNG(-1.12,1.12),.004,4.87+RNG(-.056,.056)),RNG(.012,.055),.013,0x676B68,'top','matte',5)
        for i in range(7):
            z=1.565+i*.946
            patch((-10.1,.004,z),4.,.401,0xD3CCBB,'top','matte')
            for j in range(33):
                disk((RNG(-12.1,-8.1),.006,z+RNG(-.2,.2)),RNG(.008,.09),RNG(.006,.03),0x606A6B,'top','matte',6)
        for z in (2.631,3.517):
            for i in range(6):
                x=RNG(-11.9,-8.3)
                patch((x,.0061,z),.012,RNG(.13,.49),0x474E50,'top','shadow')
        for i in range(21):
            x=-11.02+i
            if i<2:
                for k in range(4):
                    for j in range(3):disk((x-.33+.22*k,.063,-.061+j*.18),.044,.041,0xDBA74B,'top','matte',8)
            elif -.1<x<1.13:continue
            else:
                for k in range(4):
                    patch((x,.061,-.079+k*.112),.84,.058,0xC99D52,'top','matte',.013,2)
        for x0,x1 in ((-7.904,-.125),(1.341,3.194),(6.744,8.799)):
            patch(((x0+x1)/2,.061,.488),x1-x0,.078,0xE6B35B,'top','matte')
            for a in (x0,x1):
                patch((a,.061,-.114),.056,1.221,CREAM,'top','matte')
            for i in range(27):
                disk((RNG(x0,x1),.062,.488+RNG(-.034,.034)),RNG(.004,.036),.009,0xAEA58D,'top','matte',5)
        for a in (2.265,7.798):
            sheet((a,.062,-.946),1.402,.448,'wait',0xE9E1C5,'top')
            for i in (-1,1):
                box(a+i*.83,.061,-1.338,.043,.004,1.103,CREAM)
        # Pedestrian paths, a continuous gutter and a damp area under the bus.
        for x in (-7.213,-.864,5.202,12.266):
            box(x,.003,.998,.63,.011,.243,0x38474C,'matte')
            for j in range(12):box(x-.274+j*.05,.012,.998,.027,.01,.244,0x617174,'trim')
        for x,z,w,h in ((5.895,2.684,4.717,1.054),(1.663,2.641,.856,.99),(10.87,2.61,.73,.95)):
            disk((x,.010,z),w,h,0x1D292C,'top','shadow',26)
        for x in (-5.405,-3.095):
            disk((x,.0601,-2.349),1.08,.31,0x444D49,'top','shadow',24)
        for x,z in ((-7.603,-1.996),(-.128,-2.978),(6.852,-3.964),(-8.907,.129)):
            for i in range(4):
                disk((x+RNG(-.24,.24),.0615,z+RNG(-.13,.13)),RNG(.045,.29),RNG(.031,.17),0x788888,'top','wet',13)
    assert wear_tile is not None
    x,h,z,dz,col,r=wear_tile
    with part(ROAD,'WornPaver',tags=['wg2b-0355']):
        w,d=.986,dz-.014
        u0=.07*r%1*.65;u1=u0+.34
        # Same original tile/texture UVs. Only a central zone has lower roughness,
        # with untouched textured edge areas and tiny settled dust at corners.
        for ax,bx in ((0,.23),(.23,.77),(.77,1)):
            for az,bz in ((0,.21),(.21,.79),(.79,1)):
                center=ax==.23 and az==.21
                sheet((x+(ax+bx-1)*w/2,h,z+(az+bz-1)*d/2),w*(bx-ax),d*(bz-az),
                      'asphalt',shade(col,1.035) if center else col,'top',
                      'pavingPolish' if center else 'road',
                      crop=(u0+(u1-u0)*ax,1-bz,u0+(u1-u0)*bx,1-az))
        for side in (-1,1):
            box(x+side*(w/2+.003),h-.001,z,.006,.002,d,0x50524E,'matte')
            box(x,h-.001,z+side*(d/2+.003),w,.002,.006,0x50524E,'matte')
            for step in (0,1,2):
                disk((x+side*(w/2-.021-step*.011),h+.0007,z+side*(d/2-.025-step*.007)),
                     .009+step*.003,.005+step*.002,0xB5AE9D,'top','matte',7)
def lamppost(x,z):
    panel((x,.134,z),.472,.472,.149,0xBAB9AC,.057,'matte','top')
    post(x,z,.185,.52,.161,TEAL,'m',12,.104)
    post(x,z,.702,4.453,.093,0x325557,'m',11,.056)
    for y in (.373,.635,3.31,4.982):post(x,z,y,.067,.136 if y<1 else .097,BRASS)
    pipe([(x,4.91,z),(x,5.173,z+.076),(x,5.42,z+.333),(x,5.484,z+1.237)],.052,0x47706D)
    panel((x,5.482,z+1.27),.442,.934,.16,0x2F535A,.20,'m','top',4)
    panel((x,5.397,z+1.27),.359,.808,.053,0xF5DBAD,.166,'lamp','down',4)
    for side in (-1,1):
        for t in (-1,1):bolt((x+side*.167,.215,z+t*.167),.021,'top',BRASS)
def plant(x,z,h=4.9):
    # Split trunks and asymmetrical lobed canopy with shadowed undersides.
    def crown(p,sz):
        rings=[]
        for j,(height,width) in enumerate(((-.53,.53),(-.24,.906),(.154,1.),(.48,.62))):
            ring=[]
            for k in range(10):
                a=k*tau/10+(j%2)*.24
                s=RNG(.84,1.073)
                ring.append(workshop.piece.vert(add(p,(sz*s*width*cos(a),sz*(height+RNG(-.08,.08)),sz*s*width*sin(a)))))
            rings.append(ring)
            if j:
                for i in range(10):
                    c=shade((0x375D47,0x41644C,0x65865B,0x87A066)[j],RNG(.88,1.08))
                    workshop.piece.face((rings[-2][i-1],rings[-1][i-1],rings[-1][i],rings[-2][i]),c,'matte')
        workshop.piece.face(rings[0],0x304F46,'matte')
        workshop.piece.face(rings[-1][::-1],0x87A16B,'matte')
    pipe([(x,.067,z),(x-.097,h*.43,z+.046),(x+.23,h*.847,z-.123)],(.182,.132,.069),0x7C6047,'matte',8)
    for i in range(6):
        a=i*tau/6;dx,dz=cos(a),sin(a)
        d=RNG(.716,1.324)
        q=(x+d*dx,h*RNG(.69,.96),z+d*dz)
        pipe([(x-.075,h*.413,z+.04),(x+dx*.533,h*.64,z+dz*.423),q],(.091,.072,.026),0x7C5B44,'matte',7)
        crown(q,RNG(.911,1.323))
    crown((x,h,z),1.35)
    for i in range(9):
        a=i*tau/9
        pipe([(x,.118,z),(x+.19*cos(a),.079,z+.19*sin(a)),(x+.362*cos(a),.062,z+.362*sin(a))],(.059,.047,.007),0x6B5140,'matte',5)
def skyline():
    with part(EDGE,'SeafrontHouses'):
        for i in range(6):
            x=-12.5+i*5
            h=(6.9,9.4,8.2,7.3,9.5,7.85)[i]
            z=(-10.68,-10.29,-10.48,-10.25,-10.69,-10.423)[i]
            walls=(0xD9BD8D,0xE9D5A7,0xCF9976,0xA5B8A4,0xDFBE98,0xF0DAB1)
            box(x,h/2,z-1.7,4.982,h,3.4,walls[i],'matte')
            box(x,.283,z,4.982,.517,.193,0x927D64,'matte')
            for e in (-1,1):
                box(x+e*2.381,h/2,z,.197,h,.196,shade(walls[i],.87),'matte')
            for y in (3.084,h-.19):
                box(x,y,z,4.989,.147,.46,shade(walls[i],.96),'matte')
                box(x,y+.109,z,4.998,.072,.503,0x446965)
            # Street-facing arcade below a striped awning, weathered open shutters above.
            panel((x,1.404,z+.098),3.598,2.648,.159,0x395B5B,.26,'m')
            for j in range(5):
                a=x+(j-2)*.672
                panel((a,1.511,z+.179),.605,1.819,.079,0x758984,.075)
                patch((a,1.633,z+.221),.544,1.411,0x465F60 if j%2 else 0x9FAD98)
                box(a,1.625,z+.227,.038,1.431,.019,INK)
            for j in range(12):
                c=CREAM if j%2 else (TEAL if i%2 else 0xBC6444)
                a=x-2.102+j*.35
                quad((a,2.512,z+.878),(a+.35,2.512,z+.878),(a+.35,2.976,z+.106),(a,2.976,z+.106),c)
                panel((a+.176,2.464,z+.872),.351,.218,.029,c,.084)
            for level in range(2 if h>8 else 1):
                y=4.6+2.341*level
                for side in (-1,1):
                    a=x+side*1.083
                    frame((a,y,z+.081),1.306,1.697,.079,.194,0xF4E3BC,rr=.041)
                    box(a,y,z+.093,1.165,1.551,.05,0x506B6C)
                    box(a,y,z+.153,.065,1.57,.083,0xE2D7B6)
                    box(a,y+.254,z+.153,1.138,.066,.078,0xE2D7B6)
                    box(a,y-.91,z+.159,1.506,.134,.498,0xE7D5B2)
                    for s in (-1,1):
                        panel((a+s*.807,y,z+.083),.273,1.63,.116,0x3A6C64,.028)
                        for j in range(8):
                            box(a+s*.807,y-.64+j*.177,z+.157,.223,.038,.046,0x54887A)
                    if (i+level)%2:
                        box(a,y-.877,z+.437,1.688,.102,.834,0xD4B78C)
                        for k in range(9):post(a-.74+k*.186,z+.808,y-.84,.746,.018,INK,'m',6)
                        rod((a-.793,y-.096,z+.808),(a+.793,y-.096,z+.808),.034,TEAL)
            for e in (-1,1):
                quad((x-2.497,h,z-1.64+e*1.964),(x+2.497,h,z-1.64+e*1.964),(x+2.497,h+.869,z-1.64),(x-2.497,h+.869,z-1.64),0xA55C44)
            for k in range(19):
                dx=x-2.382+k*.264
                rod((dx,h+.021,z+.325),(dx,h+.886,z-1.642),.048,0xA96249,'matte',5)
            rod((x-2.49,h+.909,z-1.64),(x+2.49,h+.909,z-1.64),.093,0x955539)
        for x,z in ((-8.65,-.21),(4.116,-.11),(12.822,-.072)):lamppost(x,z)
        for x,z in ((-13.362,-2.267),(-8.074,-6.226),(-1.83,-7.054),(4.65,-6.282),(10.046,-4.045),(13.217,10.662),(-13.168,10.78)):
            frame((x,.122,z),1.363,1.363,.087,.129,0x9E9B85,'matte','top',.11)
            patch((x,.116,z),1.244,1.242,0x755944,'top','matte')
            plant(x,z,RNG(4.33,5.227))
        for x in range(-14,15,2):
            post(x,13.596,.061,1.037,.056,TEAL)
            post(x,13.596,1.088,.082,.074,BRASS)
        for y in (.324,.683,1.077):rod((-14.96,y,13.594),(14.96,y,13.594),.035,0x5C7770)
def build():
    surface()
    skyline()
