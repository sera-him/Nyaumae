"""The newspaper pockets, brass catches, janitor's window and bulletin board."""
from studio import *

def chip(m,x,y,z,w,h,c):
    # Thin irregular islands of exposed undercoat, on the front of sheet steel.
    p=[(x+w*u,y+h*v,z) for u,v in [(-.51,0),(-.29,-.5),(.19,-.37),(.53,-.21),(.39,.19),(.08,.41),(-.3,.32)]]
    m.shape(p,[tuple(range(7))],c,'paint')

def cabletag(m,x,y,z,number=False):
    m.rod((x,y,z-.039),(x,y,z+.009),.006,brass)
    m.orb(x,y,z+.011,.01,.01,.005,brass,'metal',10,5)
    for s in [-1,1]:
        m.sweep([(x,y+.005,z),(x+s*.016,y-.007,z+.006),(x+s*.019,y-.036,z+.022),
                 (x+s*.008,y-.08,z+.027),(x,y-.093,z+.032)],.0028,0xd3af70,'fabric',5)
    for i in range(4):
        m.ring(x,y-.075-i*.005,z+.026,.009,.0027,walnut,'fabric','xz',9,4)
    for j in range(6):
        m.rod((x-.008,y-.075-j*.003,z+.026),(x-.016-U(0,.009),y-.08-j*.004,z+.03),.0007,0xe2ba76,'fabric',4)
    if number:
        m.ring(x,y-.11,z+.031,.021,.0026,brass,'metal')
        m.rod((x,y-.131,z+.032),(x,y-.184,z+.032),.005,brass)
        m.box(x+.005,y-.173,z+.032,.016,.013,.006,brass,'metal',.001)
        with m.transform((x,y-.132,z+.04),roll=.313):
            m.box(0,-.009,0,.064,.038,.007,0xc4904e,'metal',.004)
            m.stamp(0,-.009,.004,.055,.028,(192,96,192,96))
    else:
        m.box(x,y-.166,z+.024,.11,.152,.007,brass,'metal',.003)
        m.stamp(x,y-.17,z+.029,.099,.135,(768,288,384,512))
        m.ring(x,y-.097,z+.03,.007,.0022,brass,'metal','xy',12)
def newspaper(m,x,y,z,wide=.172,high=.226):
    # The lips of the graphite rollers and folded newsprint are separate surfaces.
    for i in range(3):
        m.box(x+.002*i,y+.002*i,z-i*.002,wide,high,.0021,ivory,'paper')
    m.stamp(x,y+.002,z+.002,wide,high,(0,288,384,round(512*high/.226)),bend=.006)

def mail():
    root=node('UnitHall',(2.68,0,.148))
    m=Mesh('OldEnamel',parent=root)
    b=m.box
    for side in [-1,1]:
        b(.775*side,.307,.082,.059,.615,.104,iron,'metal',.007)
        b(.775*side,.047,.082,.161,.074,.242,0x89826d,'stone',.014)
    b(0,1.136,.085,1.745,1.33,.214,0x365756,'paint',.024)
    b(0,1.827,.117,1.802,.049,.31,0x558178,'paint',.012)
    for i in range(5):
        b(-.841+i*.421,1.133,.218,.018,1.306,.047,0x88a99a,'paint',.002)
    for k in range(5):
        b(0,.5+k*.32,.217,1.702,.018,.061,0x66867b,'paint',.002)
    for j in range(16):
        k,l=j%4,j//4
        x,y=(k-1.5)*.421,1.62-l*.32
        col=choose([0x447474,0x52736d,0x537e76,0x417170])
        b(x,y-.033,.209,.394,.224,.033,col,'paint',.005)
        b(x,y+.115,.21,.39,.058,.028,0x233637,'matte')
        b(x,y-.043,.23,.17,.083,.009,0xc99c56,'metal',.004)
        m.stamp(x,y-.043,.235,.155,.075,(j%8*192,j//8*96,192,96),tint(0xfff8ee,U(.82,1)))
        for sign in [-1,1]:m.rod((x+sign*.08,y-.043,.233),(x+sign*.08,y-.043,.239),.0032,brass,n=6)
        b(x,y-.112,.229,.19,.027,.005,0x8ca69b,'metal')
        b(x,y-.111,.232,.164,.017,.002,0xead7b5,'paper')
        # The cylinder lock remains fixed, separate from the moving flap.
        m.rod((x+.141,y-.051,.219),(x+.141,y-.051,.248),.019,brass,'metal',12)
        b(x+.141,y-.051,.249,.004,.022,.002,ink)
        if j in [1,6,8,11,15]:
            with m.transform((x-.014,y+.104,.232),tilt=U(.04,.16),roll=U(-.052,.051)):
                if j in [1,8,11]:newspaper(m,0,-.002,0,.181,.075)
                else:
                    b(0,-.004,0,.213,.088,.008,paper,'paper')
                    m.sweep([(-.105,.04,.006),(0,-.009,.007),(.105,.04,.006)],.0017,0xb69b6b,'paper',4)
                    b(.079,.023,.006,.024,.022,.002,clay)
        if j not in [1,6,8,11,15]:
            b(x,y+.115,.241,.352,.028,.021,tint(col,1.27),'paint')
        for i in range(7):
            chip(m,x+U(-.175,.161),y+choose([-.136,.065])+U(-.007,.007),.226,U(.01,.042),U(.003,.013),choose([0x8b624a,0xabc1ab,0x67847a]))
        # Each working door is its own pivot, without splitting the static case.
        panel=m if j not in (1,5,6,8) else Mesh('MailFlap'+str(j),(x,y+.073,.246),root)
        panel.box(x,y+.047,.246,.378,.058,.009,tint(col,1.17),'paint',.003)
        panel.box(x,y+.022,.253,.357,.009,.012,0xc6aa73,'metal' if panel!=m else 'paint',.002)
        if panel!=m:
            m.rod((x-.177,y+.076,.249),(x+.177,y+.076,.249),.0047,brass,n=8)
            panel.finish()
            if j in [5,6]:
                latch=Mesh('Catch'+str(j),(x+.142,y+.014,.259),root)
                latch.box(x+.142,y+.011,.259,.024,.041,.009,brass,'metal',.004)
                latch.rod((x+.142,y+.011,.261),(x+.142,y+.011,.278),.007,brass)
                latch.finish()
    cabletag(m,-.066,1.287,.255,True)
    for q in [-1,1]:
        for i in range(12):
            chip(m,.853*q,U(.519,1.76),.193,U(.003,.012),U(.01,.048),rust)
    # Lower left corner, old crushed reinforcement and trapped scraps.
    for n in range(4):
        with m.transform((-.82+n*.036,.514,.243),roll=U(-.38,.2)):
            b(0,0,0,.051,.024,.009,choose([rust,0x588678,iron]),'metal',.003)
    m.finish()

def booth():
    base=node('KeeperWindow',(6.85,0,2.12))
    m=Mesh('Booth',parent=base)
    b=m.box
    b(0,.495,0,2.78,.99,1.986,0xb4ac91,'wall',.021)
    b(0,.076,0,2.9,.15,2.093,0x888979,'stone',.027)
    b(0,.764,0,2.83,.119,2.01,jade,'paint',.008)
    b(0,1.018,.982,2.902,.094,.51,0xb17543,'wood',.012)
    for i in (-1,1):
        b(1.346*i,1.736,0,.089,1.542,1.974,0x9fb8ae,'glass')
        for z in [-.951,0,.948]:
            b(1.355*i,1.77,z,.102,1.61,.093,0x47716a,'paint',.006)
    b(0,1.715,-.961,2.705,1.532,.075,0xd5caac,'wall')
    for x in [-.669,.668]:
        b(x,1.736,.998,.062,1.358,.087,jade,'paint',.004)
        b(x*1.5,1.756,.979,.606,1.341,.028,sky,'glass')
    b(0,2.253,.977,2.689,.064,.093,jade,'paint')
    b(0,2.424,0,2.85,.149,2.08,0xf0d3a2,'wall',.014)
    b(0,2.567,0,3.283,.168,2.492,0x326364,'paint',.021)
    for j in range(19):
        b(-1.567+j*.174,2.66,0,.027,.033,2.501,0x477672,'paint',.006)
    b(.99,1.75,1.018,.598,.958,.07,0x805636,'wood',.016)
    b(.993,1.75,1.056,.532,.897,.03,0xbb8d52,'wood',.005)
    for x in [.864,1.12]:
        for y in [1.72,2.051]:
            m.sweep([(x,y,1.069),(x,y-.007,1.141),(x,y+.023,1.147)],.0068,brass,'metal',7)
    cabletag(m,.864,2.05,1.123)
    m.stamp(1.126,1.53,1.076,.209,.291,(384,288,384,512),bend=.009)
    # Glass mug, tinted lip, scattered newspaper rolls in bent iron baskets.
    m.turn(-.344,1.065,1.147,[(0,.036),(.017,.044),(.126,.048),(.128,.044),(.013,.041),(.011,.001)],ivory,'glaze',22)
    m.ring(-.344,1.192,1.147,.047,.003,blue,'glaze','xz')
    m.ring(-.399,1.133,1.147,.034,.006,ivory,'glaze')
    for j in [-1,1]:
        x=-.943+.26*j
        m.sweep([(x,1.073,.954),(x,1.43,.981),(x,1.441,1.015),(x,1.091,1.102),(x,1.098,1.233),(x,1.309,1.225)],.008,iron,'metal')
        b(x,1.071,1.141,.069,.017,.159,rust,'metal',.005)
    for y in [1.101,1.163,1.259,1.31]:
        m.rod((-1.21,y,1.225),(-.68,y,1.225),.0052,iron,'metal',6)
    for j in range(8):m.rod((-1.18+j*.067,1.107,1.226),(-1.18+j*.067,1.313,1.226),.003,0x774933,'metal',5)
    for i in range(6):
        with m.transform((-1.086+(i%3)*.134,1.252+.042*(i%2),1.071+.02*i),tilt=-.185,roll=U(-.2,.15)):
            newspaper(m,0,0,0)
    b(.06,1.074,1.091,.346,.018,.221,0x824332,'wood')
    b(.062,1.086,1.091,.327,.009,.207,ivory,'paper')
    m.rod((.168,1.096,1.011),(.107,1.096,1.157),.006,navy)
    m.finish()
def board():
    m=Mesh('Notice',(-2.808,1.48,.158))
    b=m.box
    with m.transform((-2.808,1.48,.158)):
        b(0,0,0,1.84,1.127,.083,0xa48860,'wood',.02)
        for i in [-1,1]:
            b(.911*i,0,.058,.076,1.189,.087,walnut,'wood',.009)
            b(0,.556*i,.056,1.79,.083,.079,0x90623b,'wood',.005)
        for j in range(18):
            x,y=U(-.727,.701),U(-.38,.346)
            with m.transform((x,y,.046+j*.0017),roll=U(-.12,.12)):
                m.grid(4,3,lambda u,v:((u-.5)*.192,(v-.5)*.239,.005*(u+v)**2),choose([paper,0xbac5a9,0xe6c887,0xd7a779]),'paper')
                for i in range(4):b(0,.051-i*.023,.01,U(.101,.15),.005,.001,0x97866c,'paper')
        m.stamp(.192,.024,.087,.33,.443,(384,288,384,512),bend=.014)
        for j in range(20):chip(m,U(-.79,.79),.554+U(-.023,.024),.096,U(.012,.055),.012,choose([0x9c785e,0xe1b077,0x5a3829]))
        b(0,0,.107,1.737,1.015,.006,0xe3e4c7,'glass')
    m.finish()
