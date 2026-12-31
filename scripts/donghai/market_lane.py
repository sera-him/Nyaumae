"""Architecture, street utilities and portico joinery, all authored in local metres."""
from market_mesh import *

KERB=.115
WALL=4.35
STORES=(6.7,2.5,-1.7,-5.9,-10.1)

def facade(side,row,front=0):
    return local(side*(WALL-front),KERB,STORES[row],yaw=-side*pi/2)

def crack(x,y,z,extent,angle=0):
    with local(x,y,z,yaw=angle):
        p=[(0,0,0)]
        for i in range(1,6):
            a,b,c=p[-1]
            p.append((a+uniform(.11,.24)*extent,0,c+uniform(-.15,.15)*extent))
        cord(p,[.006,.003,.005,.004,.002,.001],0x4d4a45,n=3,cap=False)

def puddle(x,y,z,w,d,index):
    vertices=[]
    for i in range(19):
        t=tau*i/19
        k=1+.07*sin(4*t)+.15*cos(5*t)+.045*sin(8*t)
        vertices.append((x+w*k*cos(t),y,z-d*k*sin(t)))
    with part('Residual',mat='Damp'):
        geom(vertices,[tuple(range(19))],0x727774)
    with part('Puddle'+str(index),(x,y,z),'Rain'):
        geom([(x+(a-x)*.95,b+.002,z+(c-z)*.92) for a,b,c in vertices],
             [tuple(range(19))],0x8caaaf)

def manhole(x,y,z,r,stamp=True):
    with local(x,y,z,yaw=.22):
        lathe(0,0,0,[(-.02,r+.062),(.002,r+.03),(.006,r+.016),(.009,r)],0x515752,24)
        lathe(0,.008,0,[(.001,r),(.008,r-.004)],0x815d49,24,6)
        for rr in [r-.018,r-.052,r*.51]:
            hoop(0,.016,0,rr,.006,0x503936,24,sides=4)
        for i in range(22):
            with local(yaw=tau*i/22):
                block(0,.018,r*.71,.014,.008,r*.29,0x564237)
        if stamp:
            slab(0,.018,0,r*.81,r*.38,0xfffff5,62)
            for s in [-1,1]:
                for k in range(3):
                    block(.043*(k-1),.018,s*.108,.014,.008,.039,0x655344)
        else:
            for j in [-1,1]:
                block(.058*j,.018,0,.018,.009,.125,0x604534)
        for i in [.45,2.4,4.76]:
            crack(sin(i)*r,.006,cos(i)*r,.29,i)

def grass(x,y,z,mag=1,n=12):
    for _ in range(n):
        a,b=x+uniform(-.046,.046),z+uniform(-.032,.032)
        r=uniform(.035,.119)*mag
        dx=uniform(-.086,.086)*mag
        c=choice([olive,moss,celery,leaf])
        geom([(a-.006,y,b),(a+.006,y,b),(a+dx*.5,y+r*.68,b+.012),(a+dx,y+r,b+.02),(a+dx*.5-.009,y+r*.64,b+.014)],
             [(0,1,2,4),(2,3,4)],[shade(c,.61),shade(c,.65),c,shade(c,1.3),c])

def maple(x,y,z,w,c):
    # Seven lobes and a folded midrib.
    shape=[(-.09,-.46),(-.48,-.32),(-.29,-.23),(-.55,.18),(-.18,.12),(-.23,.34),(0,.57),
           (.24,.33),(.18,.11),(.54,.23),(.29,-.24),(.46,-.33),(.08,-.46)]
    v=[(x,y,z)]+[(x+w*a,y+w*(.11*abs(a)+.18*b*b),z-w*b) for a,b in shape]
    geom(v,[(0,j+1,j) for j in range(1,len(shape))],[c]+[shade(c,uniform(.68,1.04)) for _ in shape],smooth=True)

def ground():
    with part('StreetBed',mat='Cobble',group='01 · 街巷铺装'):
        block(0,.018,-2.11,30,.148,23.98,0x827b70,3)
        for row in range(78):
            z=9.57-row*.3
            for j in range(-15,16):
                x=j*.3+(row%2)*.15
                if row==17 and j==1:continue  # wg2b-1486 is sculpted separately
                if z>8.8 or abs(x)<4.42:
                    base=choice([0xc0bbae,0xb3afa5,0xbfb9ae,0xb9b7af,0xc4bcae,0xbdb3a4])
                    k=1-.19*max(0,abs(x)/4.35)**3 if abs(x)<=4.4 else .84
                    if abs(abs(x)-2.16)<.76 and -3.4<z<3.4:k*=.83
                    color=shade(base,k*uniform(.93,1.04))
                    slab(x,KERB+uniform(-.0002,.0002),z,uniform(.293,.296),.295,color,3)
        for s in [-1,1]:
            slab(9.6*s,KERB,9.15,10.9,1.67,0xbeb9ab,3)
            for k in range(25):
                a=s*(.3+k*.58)
                bevel(a,.04,9.8,.575,.154,.163,choice([0xaaa99c,0xbebbb2,0xa4a499]),.012,3)
        # Raised tactile strip lines the store frontage and leaves the entrance free.
        for k in range(-14,15):
            x=k*.3
            slab(x,.118,9.28,.295,.294,shade(0xdfb567,uniform(.86,1.1)),3)
            for j in range(4):
                b=9.28+(j-1.5)*.064
                block(x,.122,b,.224,.011,.028,0xf1ce75)
        for x,z in [(-3.45,7.17),(.45,5.37),(3.15,-3.93),(-2.55,8.67)]:
            with local(x,.116,z,pitch=-.052):
                block(0,.007,0,.292,.022,.292,0xc6c3b2,3)
                crack(-.11,.02,0,.25)
            grass(x+.15,.117,z,.4)
        for x,z in [(-1.9,6.8),(3.7,5.4),(-3,-4),(2.2,-4.5),(-.35,-6.91),(-3.96,2.2)]:
            crack(x,.117,z,uniform(.37,.88),uniform(.2,6))
        manhole(.71,.115,5.16,.265,False)
        puddle(3.15,.118,5.33,.88,.32,0)
        puddle(-2.03,.119,-6.42,.42,.84,1)
        puddle(-2.93,.118,8.15,.67,.36,2)
        puddle(-3.73,.117,.46,.31,.71,3)
        # Two real grates and several short drainage covers.
        for s in [-1,1]:
            for z in (6.92,-5.06):
                with local(3.05*s,.116,z):
                    slab(0,0,0,.307,.649,0x2b312f)
                    for j in range(13):
                        block(0,.005,(j-6)*.05,.281,.012,.019,0x725249,6)
                    for j in [-1,0,1]:
                        block(j*.142,.006,0,.017,.013,.632,0x514b40)
                    for i in range(12):
                        maple(uniform(-.13,.13),.013,uniform(-.27,.27),.037,choice([tea,olive]))
                    grass(.15,.008,-.17,.54,7)
    with part('Asphalt',mat='Road',group='01 · 街巷铺装'):
        for j in range(-3,4):
            slab(j*4.3,0,13.1,4.3,6.45,shade(0x60656a,uniform(.92,1.03)),7)
        for x,z,w,d in [(-2,11.2,1.7,.67),(2.6,12.47,1.4,1.95),(-.31,13.62,1.83,.56)]:
            slab(x,.001,z,w,d,choice([0x54575d,0x656867,0x717172]),7)
            crack(x,.002,z,.61)
        for j in range(4):
            slab(-1.35+j,.003,12.76,.4,5.51,shade(0xe7e5d2,uniform(.79,.95)),3)
            for k in range(16):
                a=-1.35+j+uniform(-.17,.17)
                b=uniform(10.1,13.83)
                slab(a,.004,b,uniform(.019,.067),uniform(.02,.19),0x5b5c62)
        slab(-2.85,.003,11.59,.3,3.19,0xd9d6c4,3)
        manhole(3,.002,10.65,.35)
        puddle(-4.16,.004,10.18,.95,.22,4)
        puddle(3.16,.004,10.22,.93,.28,5)
        for x in (-3.4,4.64):
            slab(x,.003,10.08,.73,.298,0x262d32)
            for j in range(13):
                block(x+(j-6)*.054,.006,10.08,.018,.014,.283,0x665242)
            for i in range(9):maple(x+uniform(-.25,.25),.014,10.08+uniform(-.1,.1),.052,choice([olive,tea]))
    # Dull tree roots and tubs stand on a slightly sunken strip.
    with part('ThresholdLitter',group='01 · 街巷铺装'):
        for x,z in [(-4.04,5.18),(4.06,-4.35),(3.87,7.8),(-3.74,-8.54)]:
            for _ in range(28):
                maple(x+uniform(-.23,.23),.12+uniform(0,.035),z+uniform(-.42,.42),uniform(.062,.165),choice([0x97593a,0xb78b4b,0xbd7932,0x8d8b34]))
            grass(x,.115,z)
        for i in range(46):
            maple(uniform(-3.9,3.9),.117,uniform(-10.5,8.83),uniform(.047,.112),choice([olive,clay,tea,straw]))


def potted(x,y,z,r=.19,h=.31,dye=clay,live=True):
    with local(x,y,z,scale=(r/.2,h/.32,r/.2)):
        lathe(0,0,0,[(0,.116),(.012,.143),(.041,.141),(.28,.193),(.28,.206),(.317,.206),(.32,.178),(.275,.177)],dye,10,6)
        lathe(0,.29,0,[(0,.169),(.005,.16)],0x5c412f,10)
        if not live:
            for k in range(8):maple(uniform(-.1,.1),.299,uniform(-.1,.1),.069,choice([tea,olive]))
            return
        for j in range(15):
            with local(yaw=j*2.4):
                l,w=uniform(.18,.47),uniform(.026,.087)
                c=choice([moss,olive,celery,leaf])
                geom([(0,.292,.01),(-w,.3+l*.72,l*.41),(0,.34+l*.74,l*.4),(w,.3+l*.72,l*.41),(0,.29+l*.95,l*.78)],
                    [(0,1,2),(2,1,4),(0,2,3),(3,2,4)], [shade(c,.67),c,shade(c,1.16),shade(c,.9),shade(c,1.08)])

def window(x,y,z,w,h,color,open_=False,tex=12):
    with local(x,y,z):
        block(0,0,0,w+.09,h+.1,.064,shade(color,.58))
        for s in [-1,1]:
            block(s*w/2,0,.06,.082,h+.09,.087,color,2)
            block(0,s*h/2,.063,w,.079,.092,shade(color,1.1))
        block(0,0,.075,.06,h,.092,color)
        block(0,h*.25,.067,w,.055,.067,color)
        with finish('Windows'):
            label(0,0,.046,w-.04,h-.04,tex,choice([0xbacdd6,0xc7dadd,0x86a1aa,0xffedc9,0xb6c5cb]))
        if open_:
            with local(-w/2,.0,.139,yaw=-.52):
                block(w*.19,0,0,w*.38,h*.97,.044,shade(color,1.15))
                label(w*.19,0,.026,w*.33,h*.88,13,color)
        block(0,-h/2-.067,.076,w+.24,.104,.252,sand,3)


def ac(x,y,z,rusty=False):
    # Offset radial condenser, punched grille and wall triangles.
    with local(x,y,z):
        for s in [-1,1]:
            rod((s*.309,-.6,.012),(s*.309,-.296,.36),.024,rust,5)
            block(s*.31,-.294,.18,.042,.039,.4,rust,6)
            wheel(s*.309,-.595,.037,.031,.029,metal,6)
        bevel(0,0,.185,.824,.55,.31,0xd4d1bf,.021,6)
        wheel(-.118,0,.35,.227,.018,0x2d454d,16)
        for k in range(4):
            with local(-.118,0,.363,roll=k*pi/2):
                geom([(0,0,0),(-.092,.117,0),(-.054,.196,0),(.09,.169,0),(.049,.062,0)],
                     [(0,1,2,3,4)],slate)
        for k in range(9):
            h=(k-4)*.051
            length=sqrt(.221**2-h*h)
            block(-.118,h,.377,length*2,.014,.018,0xcbcbbd)
        for k in [-1,0,1]:
            block(-.118+k*.112,0,.386,.015,.37,.016,0xb4bbaf)
        for k in range(10):
            block(.292,.208-k*.046,.346,.126,.023,.01,slate)
        block(.169,0,.348,.016,.452,.023,0x797e78)
        cord([(.402,.004,.2),(.455,-.011,.245),(.485,-.145,.19),(.51,-.34,.14)],.024,metal)
        if rusty:flecks(.18,-.22,.358,.31,.065,rust,19,.014)
        if rusty:
            for j in range(7):
                block(0,.245-j*.082,.431,.864,.025,.067,0xbdbeb1)
            for s in [-1,1]:block(s*.434,0,.357,.031,.567,.208,0xb6b9a3)


def pipe(x,h):
    with local(x):
        label(0,1.09,.016,.32,2.18,14,0xd4c8ab)
        cord([(0,.042,.28),(0,.084,.22),(0,.127,.13),(0,.208,.077),(0,h-.19,.077),(0,h,.22)],
             .051,0xc4c7b6,8)
        for i in range(int(h)):
            y=.54+i
            block(0,y,.038,.188,.075,.062,brown)
            rod((0,y-.037,.077),(0,y+.037,.077),.061,0x85553e,8)
            block(0,y,.101,.144,.047,.04,0x8f7760)
            wheel(.06,y,.133,.011,.019,metal,6)
        for y in [.21,3.41,6.32]:
            rod((0,y-.053,.077),(0,y+.053,.077),.055,0xb5b69d,9)
        slab(0,.003,.261,.355,.31,0x353a38)
        for i in range(8):
            block((i-3.5)*.04,.009,.26,.016,.015,.29,0x804d39)


def junction(x,y,z):
    with local(x,y,z):
        block(0,0,0,.305,.247,.101,0xa8a398,6)
        block(0,0,.053,.279,.214,.01,0x3d3f40)
        for i in [-1,0,1]:
            cord([(-.098,.081+i*.01,.074),(-.064,-.015+i*.042,.089),(.048,.008+i*.036,.079),(.12,-.086+i*.016,.087)],
                 .011, [deep,coral,straw][i+1],5)
        with local(-.149,0,.064,yaw=-.77):
            block(.145,0,0,.292,.251,.017,0xad9e80,6)
            for i in range(3):block(.092,.076-i*.024,.011,.106,.009,.008,rust)
            wheel(.25,0,.021,.018,.023,metal,7)
        cord([(0,.11,.02),(.018,.46,.04),(.22,.58,.04),(.28,1.45,.04)],.013,ink,5)
        for j in range(2):block(.03,.25+j*.19,.034,.084,.023,.048,slate)


def steps(x,w=1.27):
    with local(x):
        bevel(0,.067,.29,w,.13,.54,0xaba393,.023,3)
        bevel(0,.197,.158,w-.02,.13,.302,0xc4bcaa,.021,3)
        for y,z in [(.134,.491),(.263,.249)]:
            slab(0,y,z,w-.062,.038,0x595d5c,7)
            for _ in range(6):slab(uniform(-.52,.52),y+.002,z,uniform(.01,.052),.021,metal)
        slab(0,.135,.398,.703,.125,0x977a52,10)
        for s in [-1,1]:
            block(s*(w/2-.023),.098,.291,.056,.195,.54,0x836246,2)
            block(s*(w/2-.023),.228,.166,.056,.113,.29,0x9e7547,2)
            for y,z in [(.136,.561),(.249,.312)]:
                wheel(s*(w/2-.023),y,z,.012,.011,rust,6)
        bevel(0,.283,.092,.96,.058,.14,0x865c42,.011,2)
        grass(-w/2,.01,.59,.47)
        flecks(-.16,.057,.562,.58,.08,0x76695a,19,.023)

def painted_sign(index,base):
    # Painted sign, removable screw caps and a tiny lip of flaking enamel.
    bevel(0,2.674,.152,3.91,.746,.191,shade(base,.74),.034,2)
    label(0,2.679,.255,3.75,.652,16+index)
    for x in [-1.837,1.834]:
        for y in [2.42,2.933]:wheel(x,y,.265,.018,.021,metal,7)
    block(0,3.047,.177,4.04,.031,.312,0xebc98b,6)


def balcony(row,h,paint):
    floor=h-.77
    block(0,floor,.374,3.64,.135,.873,shade(paint,.94),3)
    block(0,floor-.089,.804,3.7,.059,.064,0x7c5d45)
    for k in range(16):
        a=-1.7+k*.227
        block(a,floor+.49,.787,.029,.84,.035,0x405c5f)
    for y in [.16,.93]:block(0,floor+y,.786,3.52,.042,.054,0x334e53)
    for s in [-1,1]:
        for y in [.16,.93]:block(1.758*s,floor+y,.412,.038,.046,.76,0x344d55)
        if row%2==0 or s==-1:potted(1.31*s,floor+.071,.52,.184,.248,choice([tea,clay,deep,white]))
    # A roof rail and lines of drying hand towels.
    if row%2:
        rod((-1.76,floor+1.98,.57),(1.76,floor+1.98,.57),.021,brown)
        for j in range(3):
            color=choice([coral,white,lake,warm,0xdee5d2])
            plane(3,6,lambda u,v:(-.92+j*.55+u*.416,floor+1.11+v*.862,.58+.06*sin(2*u*pi)+.081*(1-v)**2),
                  color,4)
            for k in [0,1]:block(-.87+j*.55+.306*k,floor+1.983,.598,.032,.071,.033,tea)


def building(s,row):
    index=row+(0 if s<0 else 4)
    pal=[0xf8d7a2,0xd1d3ba,0xd9ba92,0xf3dfb8,0xc7d3bb,0xf3cf98,0xdec9a6,0xc7caba]
    fascia=[0x225452,coral,0x1c4a5a,sand,lake,0x824f36,amber,0x1c5c57]
    wall=pal[index]
    band=fascia[index]
    height=[9.42,7.06,10.14,8.89,7.46,9.36,6.83,9.53][index]
    with facade(s,row):
        with part('HousePair'+str(index//2),group='02 · 沿街住宅'): 
            if row==0:
                block(0,(height+3.12)/2,-4.05,4.197,height-3.12,8.1,wall,1)
                block(0,1.58,-5.916,4.197,3.16,4.368,wall,1)
                block(0,2.699,.018,4.18,.919,.123,wall,1)
            else:block(0,height/2,-4.05,4.197,height,8.1,wall,1)
            for y in [3.28,height-.15]:
                block(0,y,.071,4.19,.112,.214,0xa88666,3)
                block(0,y+.081,.091,4.21,.057,.252,shade(wall,1.04))
            # Raised parapets and a receding cap, no angular skyline cutouts.
            block(0,height+.073,-.1,4.199,.261,.282,wall,11)
            block(0,height+.226,-.1,4.21,.067,.38,0x6d6864,3)
            for i in range(2 if height>8.1 else 1):
                yy=4.65+i*2.56
                for x in [-.966,.86]:
                    window(x,yy,0,1.29,1.387,choice([blue,deep,0x567e76,brown]),(index+i)%3==0 and x<0)
                if (i+index)%3!=2:balcony(index+i,yy,wall)
                if i>0:
                    block(0,yy-1.29,.021,4.15,.17,.069,shade(wall,.78),11)
            for side_ in [-1,1]:
                block(side_*1.921,1.56,.043,.31,3.12,.194,wall,1)
                block(side_*1.918,.35,.085,.329,.702,.15,shade(band,.73),8)
            x=-.997 if row!=3 else .997
            if row==0:
                for i in (-1.714,-.289,.743,1.73):
                    block(i,1.221,.015,.115,2.157,.143,band,2)
                for i in [.664,1.91,2.198]:
                    block(.737,i,.039,2.069,.074,.136,band,2)
                block(.733,.318,.036,2.113,.64,.106,band,11)
                with finish('Glazing'):
                    label(.724,1.411,.021,1.975,1.534,9,0xbddcdc)
                # The folded door is inside the clear opening, against its jamb.
                for j in range(2):
                    block(-1.625+j*.068,1.275,-.32,.049,1.94,.623,band,2)
                    block(-1.6+j*.068,1.273,-.32,.02,1.715,.536,0x9eb8b6)
                rod((-1.522,1.13,-.067),(-1.522,1.403,-.067),.019,sand)
            else:
                window(-.83 if x>0 else .83,1.355,.032,1.509,1.439,shade(band,.91),False,[25,24,26,55,12,24,26,55][index])
                block(-.828 if x>0 else .829,.302,.058,1.762,.592,.143,shade(band,.84),11)
                block(x,1.197,.036,1.295,2.25,.087,shade(band,.75),2)
                for k in [-1,1]:
                    a=x+.286*k
                    label(a,1.51,.083,.489,1.19,[55,24,12,26][row],0x9aa8aa)
                    block(a,.591,.086,.482,.43,.034,band,2)
                    block(x+.049*k,1.18,.146,.025,.305,.049,0xa68859)
            if row==0 or row==2:steps(x)
            else:bevel(x,.048,.159,1.23,.096,.319,0xc2ac84,.016,3)
            if row in (1,3):potted(1.581 if x<0 else -1.558,0,.31,.216,.31,choice([clay,tea]))
            painted_sign(index,band)
            if index in [0,3,4,6]:
                potted(.15,.01,.256,.164,.261,choice([clay,tea,deep]))
            if row in [1,3]:
                ac(1.252,5.97,.01,row==3)
                if row==1 and s>0:ac(1.25,8.434,.012)
                cord([(1.76,5.64,.159),(1.736,5.208,.144),(1.692,3.24,.119),(1.711,.264,.166)],.016,0xdddbce)
                label(1.695,1.104,.128,.185,2.18,14,0xe1cbaa)
            if row in [0,1,3]:pipe(-1.847,height)
            if row in [0,2]:junction(1.856,1.896,.189)
            # Glazing strips under the sign introduce warmer interior light.
            with finish('Shop'):
                block(0,2.24,.165,3.44,.081,.062,0xffdf99)
        if row==0:
            with part('HousePair'+str(index//2),group='02 · 沿街住宅'): 
                with local(-s*2.105,0,-3.8,yaw=-s*pi/2):
                    block(0,1.66,0,7.54,3.32,.064,shade(wall,.94),1)
                    for x in [-2.47,-.33,1.79]:
                        window(x,1.56,.038,1.443,1.523,band)
                        window(x,4.74,.032,1.408,1.35,brown)
                    block(0,.369,.051,7.5,.735,.094,shade(band,.81),8)
                    pipe(-3.43,6.83)

def endwall():
    with part('Laneway',group='02 · 沿街住宅'):
        for side in [-1,1]:
            with facade(side,4):
                block(0,1.42,-.095,4.22,2.84,.19,0xe7d7b2,1)
                block(0,.32,.015,4.19,.64,.061,0x6f7e79,8)
                bevel(0,2.85,.002,4.24,.129,.368,0x777870,.026,3)
                for n in range(12):grass(uniform(-2,2),0,.093,uniform(.48,1.26),8)
                potted(1.27,0,.25,.18,.254,clay,False)
                potted(1.603,0,.22,.134,.199,tea,False)
                for i in range(6):block(1.46+uniform(-.22,.34),.012,.47+uniform(-.093,.063),.058,.024,.039,tea)
                for n in range(8):
                    a=uniform(-1.88,1.88)
                    rr=uniform(.08,.37)
                    label(a,rr*.53,.051+n*.0003,.201,rr,15,0x9fb37c)
                if side==1:
                    for j in range(11):rod((-1.77+j*.27,.11,.11),(-1.77+j*.27,2.04,.11),.017,rust,5)
                    for j in range(8):rod((-1.79,.19+j*.264,.11),(.94,.19+j*.264,.11),.016,brown,5)
                    for j in range(5):
                        a=-1.65+j*.54
                        cord([(a+.177*sin(k*2),k*.273,.13) for k in range(10)],.017,moss,4)
                        for k in range(25):
                            with local(a+.16*sin(.753*k),k*.096,.182+uniform(-.023,.036),roll=uniform(-.4,.4),pitch=pi/2):
                                maple(0,0,0,uniform(.13,.272),choice([celery,leaf,moss,olive]))
        with local(0,KERB,-12.33):
            block(0,1.39,-.133,28,2.78,.26,0xd9bb94,11)
            block(0,2.827,-.067,28,.174,.411,0x726957,3)
            block(0,.252,.027,8.73,.503,.108,slate,8)
            for s in [-1,1]:
                block(s*1.583,1.86,.13,.342,3.72,.457,0x975b3c,2)
                bevel(s*1.583,.22,.183,.47,.451,.521,0x8b8980,.027,3)
                block(s*.672,1.516,.077,1.311,3.031,.175,0x244a50,2)
                for i in range(5):
                    block(s*(.114+i*.267),1.571,.186,.044,2.817,.081,0x456660,2)
                for i in range(3):
                    block(s*.677,.447+i*1.031,.221,1.328,.126,.078,0x2d4f4c,2)
                hoop(s*.204,1.36,.294,.092,.019,0xbe8e54,12,'z')
                potted(s*2.113,.002,.376,.328,.463,clay)
            block(0,3.358,.132,3.57,.727,.386,0x814c36,2)
            block(0,3.417,.367,1.523,.538,.127,0x203d43,2)
            label(0,3.415,.435,1.421,.469,27)
            # The projecting tile roof sits on a continuous lintel and bracket arms.
            block(0,3.804,.051,3.645,.376,.706,0x703d30,2)
            block(0,3.922,.198,4.209,.157,1.045,0x58392c,2)
            for side in [-1,1]:
                with local(1.57*side,3.57,.16):
                    block(0,.105,.152,.53,.166,.703,0x6d412b,2)
                    block(0,.23,.242,.763,.118,.816,0xa05e3d,2)
                    rod((0,-.13,.17),(0,.249,.643),.069,0x835036,7)
            for k in range(33):
                x=(k-16)*.138
                lift=.263*abs(x/2.23)**3
                if k%3==1:
                    rod((x,3.974+lift*.54,-.245),(x,3.746+lift,.955),.052,0x694336,6)
                cord([(x,lift+4.15,-.49),(x,lift+4.19,-.1),(x,lift+3.913,.47),(x,lift+3.827,.96)],.082,choice([0x465360,0x53656b,0x525a61]),7)
            for s in [-1,1]:
                block(4.96*s,3.71,-1.194,4.69,7.409,1.43,0xc9b892,1)
                window(3.74*s,5.394,-.45,1.654,1.78,slate)

def build():
    ground()
    for s in [-1,1]:
        for row in range(4):building(s,row)
    endwall()
    overhead()



def tree(x,z,seed,scale=1):
    """Mature plane tree with a forked leader, a dappled crown and rooting bed."""
    with local(x,KERB,z,scale=scale):
        with part('PlaneTree'+str(seed),group='08 · 树荫'):
            block(0,.006,0,1.208,.036,1.203,0x624a39,3)
            for s in [-1,1]:
                bevel(s*.591,.039,.014,.131,.092,1.288,0xb7b5a8,.021,3)
                bevel(-.016,.04,s*.592,1.073,.096,.123,0xc3beb4,.016,3)
                for j in range(9):
                    a=(j-4)*.123
                    block(.386*s,.055,a,.241,.023,.022,0x694e3f)
                    block(a,.054,.389*s,.021,.024,.251,0x695340)
                for j in range(3):
                    block((.29+.084*j)*s,.057,0,.023,.022,1.03,0x755445,6)
                    block(0,.057,(.29+.084*j)*s,1.034,.025,.018,0x725446,6)
            for _ in range(11):
                grass(uniform(-.505,.505),.039,uniform(-.515,.515),.71,7)
            for _ in range(37):
                maple(uniform(-.49,.489),.065,uniform(-.51,.516),uniform(.061,.139),choice([tea,clay,olive]))
            for j in range(6):
                with local(yaw=j*1.047):
                    cord([(0,.336,0),(.043,.093,.18),(.036,.031,.347)],[.12,.074,.028],0x75644c,6)
            cord([(0,.0,0),(.027,.47,-.012),(-.073,1.69,.036),(.051,2.537,.131),(.229,3.19,.036),
                  (.159,4.81,.187),(-.023,6.9,.3)],[.247,.157,.143,.134,.113,.094,.036],0x726849,10)
            for i in range(39):
                y=uniform(.27,2.61)
                with local(.047*cos(y*2.46),y,.076*cos(y*2.18+1.604),yaw=uniform(-pi,pi)):
                    geom([(-.035,-.047,.148),(.024,-.034,.147),(.043,.085,.143),(.011,.151,.148),(-.023,.136,.147)],
                         [(0,1,2,3,4)],choice([0xa19170,0x676345,0xb0aa82]))
            nodes=[]
            for j in range(12):
                with local(yaw=j*2.39+.265*seed):
                    h=2.83+j*.277
                    span=uniform(1.52,2.49)
                    tip=h+uniform(1.2,1.93)
                    if j==2:tip=2.674;span=1.433
                    cord([(.122,h,.0),(.248,h+.26,.53),(.112,h+.524,span*.63),(-.13,tip,span)],
                         [.089,.063,.041,.018],0x686548,7)
                    for s in [-1,1]:
                        cord([(.112,h+.524,span*.63),(.345*s,tip-.126,span*.792),(.681*s,tip+.134,span*.964)],
                             [.038,.021,.011],0x70573c,5)
                        nodes.append(at(.59*s,tip+.165,span))
                    for t in [-1,1]:
                        a=t*.29
                        cord([(0,tip,span),(a*.49,tip-.21,span+.088),(a,tip-.33,span+.157)],.011,brown,4)
                        ball(a,tip-.33,span+.157,.043,.051,.048,tea,5,3)
    with part('PlaneLeaves'+str(seed),(x,KERB+2.41,z),'Green','08 · 树荫'):
        for node in nodes:
            with local(*node,scale=scale):
                # Layered folded blades with broad, irregular canopy shading.
                tint=choice([0x7aa054,0x6b914a,0x4c7549,0x88a956,0x568757])
                for j in range(22):
                    a=j*2.4
                    r=sqrt((j+1)/23)*.85
                    b=.407*cos(j*1.31)
                    with local(r*sin(a),b,r*cos(a),yaw=a,pitch=uniform(-1.2,1.2),roll=uniform(-1,1)):
                        maple(0,0,0,uniform(.264,.625),shade(tint,uniform(.81,1.24)+b*.27))

def overhead():
    with part('Wiring',group='06 · 照明与线路'):
        for z in [-9.325,8.229]:
            with local(-3.884,KERB,z):
                lathe(0,0,0,[(0,.163),(.241,.144),(7.913,.087),(8.041,.082)],0xb7b4a2,10,3)
                for j in range(2):
                    t=6.891+j*.602
                    block(0,t,0,1.491,.067,.068,0x6c5143,6)
                    for s in [-1,1]:
                        rod((0,t-.497,0),(.577*s,t,0),.027,rust,5)
                        for j in range(2):
                            a=(.302+j*.301)*s
                            lathe(a,t,0,[(.042,.036),(.101,.066),(.148,.041),(.189,.057),(.215,.036)],0xcbd4be,7)
                for t in [.41,1.717,3.364,5.458]:
                    hoop(0,t,0,.143-.005*t,.017,slate,10)
                block(0,2.311,.192,.396,.609,.219,0x767766,6)
                block(0,2.341,.316,.341,.478,.071,0x8b8b79,6)
                for i in range(4):block(0,2.481-i*.046,.355,.211,.022,.009,0x3e4844)
                cord([(.12,2.062,.254),(.221,1.81,.227),(.13,1.727,.128),(.128,.473,.126)],.019,ink,5)
        for h in [7.221,7.819]:
            for a in [-.603,-.302,.302,.603]:
                cord([(-3.884+a+.056*sin(pi*k/16),h-(.64+.21*a)*sin(pi*k/16),-9.325+17.554*k/16) for k in range(17)],.014,0x242f38,4)
    tree(-5.807,9.13,1)
    tree(5.913,9.08,2,.94)
    tree(-2.593,-11.197,3,.82)


