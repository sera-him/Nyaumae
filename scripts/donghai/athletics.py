"""School gym. The aisle in front of the benches is continuous with the entrance."""
from studio import *
from interiors import window,cushion

def ball(m,x,y,z,r):
    m.orb(x,y,z,r,r,r,0xcd6634,'fabric',14,9)
    for plane in ['xy','xz','yz']:m.ring(x,y,z,r,.0028,0x513b2d,'matte',plane,20,4)
    for side in [-1,1]:
        m.sweep([(x+r*cos(a)*.77,y+side*r*.64,z+r*sin(a)*.77) for a in [k*pi/10 for k in range(20)]],.0025,ink,'matte',4,False,True,True)
def bag(m,x,y,z,s=1):
    with m.transform((x,y,z),yaw=-.216):
        # Panels taper towards the zip and a pair of webbing loops hang free.
        m.turn(0,0,0,[(0,.194*s),(.014,.254*s),(.047,.27*s),(.157,.243*s),(.205,.198*s),(.219,.006)],0x215767,'fabric',18,.525)
        for sign in [-1,1]:
            m.box(0,.109,sign*.115,.318,.129,.03,0x296f77,'fabric',.012)
            for x0 in [-.117,.117]:m.box(x0,.114,sign*.137,.023,.172,.009,ivory,'fabric',.003)
            m.sweep([(.117*cos(pi*i/12),.183+.097*sin(pi*i/12),sign*(.128-.066*sin(pi*i/12))) for i in range(13)],.007,ivory,'fabric',5)
        m.sweep([(-.226,.171,0),(-.16,.212,0),(0,.221,0),(.17,.211,0),(.232,.156,0)],.0038,brass,'metal',5)
        m.box(0,.106,.134,.129,.019,.003,clay,'fabric')
def gym():
    m=Mesh('SportHall')
    b=m.box
    b(6.36,-.058,-4.47,10.887,.127,9.18,0x467f7b,'stone')
    b(6.36,2.91,-9.013,10.926,5.825,.2,0xf3d9a9,'wall')
    b(6.36,1.005,-8.916,10.921,2.014,.042,0x377f77,'paint')
    for x in [.948,11.795]:
        b(x,1.551,-4.508,.196,3.12,9.023,0xecdaaf,'wall')
        b(x,.825,-4.504,.235,1.651,9.013,0x679688,'paint')
        b(x,5.281,-4.504,.19,1.136,9.041,0xf8d8aa,'wall')
        with m.transform((x,0,-4.501),yaw=pi/2 if x<2 else -pi/2):
            window(m,0,3.907,0,8.948,1.69,12)
    for x,w in [(2.266,2.666),(9.076,5.501)]:
        b(x,2.911,0,w,5.815,.196,0xdfc493,'wall')
        b(x,.818,0,w,1.638,.233,0x458585,'wall')
    b(4.955,4.273,0,2.819,3.094,.196,0xe8cfa1,'wall')
    for j in [-1,1]:
        b(4.958+j*1.333,1.338,0,.163,2.713,.36,0x365a5c,'metal',.013)
    b(4.958,2.742,0,3.102,.182,.456,0x366264,'metal',.019)
    b(4.958,2.953,.581,3.677,.113,1.412,0x367873,'metal',.017)
    for x in [3.61,6.327]:
        m.rod((x,3.873,.122),(x,2.991,1.116),.026,iron)
    # Exposed trusses and standing-seam pitched roof.
    for side in [-1,1]:
        with m.transform((6.38+side*2.87,6.363,-4.551),roll=-side*.216):
            b(0,0,0,5.951,.157,9.728,0x477c78,'metal',.022)
            for j in range(12):b(-2.71+j*.494,.099,0,.035,.064,9.746,0x749889,'metal')
    for z in [-.22,-2.419,-4.531,-6.67,-8.78]:
        b(6.357,5.472,z,10.711,.168,.195,0x2e575a,'metal')
        for side in [-1,1]:
            for i in range(4):
                x=6.351+side*i*1.29
                m.rod((x,5.555,z),(x+side*1.29,6.529-i*.274,z),.053,iron,'metal',7)
                m.rod((x,5.555,z),(x,6.784-i*.274,z),.046,iron,'metal',7)
            x=6.383+side*2.644
            b(x,5.291,z,1.356,.092,.458,ivory,'light:school',.023)
            b(x,5.37,z,1.392,.111,.498,slate,'metal')
    for k,x in enumerate([1.197,3.252,7.037,9.618,11.41]):
        b(x,2.88,-8.751,.186,5.701,.25,0x608479,'paint')
    # Inlaid lines and rubber flecks on a multi-use court.
    b(6.73,.01,-3.892,8.887,.005,4.803,0xba6a4d,'stone')
    for i in [-1,1]:
        b(6.716,.016,-3.89+2.236*i,8.326,.004,.038,ivory,'paint')
        b(6.716+4.15*i,.016,-3.89,.038,.004,4.497,ivory,'paint')
    b(6.716,.016,-3.89,.042,.004,4.47,ivory,'paint')
    m.ring(6.716,.019,-3.89,.914,.014,ivory,'paint','xz',56,4)
    for j in range(489):
        x,z=U(1.29,11.557),U(-8.36,-.395)
        m.shape([(x,.02,z),(x-.01,.02,z+.006),(x+.008,.02,z+.01)],[(0,1,2)],choose([0x436b60,0xbd8366,0xcfa074]),'matte')
    for j in range(3):
        y=j*.283;z=-6.891-j*.732
        b(5.327,y-.133,z,5.789,.28,.742,0x9a927a,'stone',.012)
        b(5.321,y+.012,z+.333,5.785,.025,.077,ivory,'paint',.004)
        for i in range(7):
            x=2.734+i*.839
            m.sweep([(x,.02+y,z+.14),(x,y+.358,z+.105),(x,y+.39,z-.095),(x,.022+y,z-.149)],.029,0x325760,'metal',7)
        for i in [-1,0,1]:
            b(5.327,.419+y,z+.136*i,5.709,.063,.128,tint(0xc57940,U(.91,1.11)),'wood',.012)
    bag(m,4.082,.452,-6.89)
    bag(m,6.833,.735,-7.631)
    for i in range(2):
        x=5.431+i*.016
        cushion(m,x,.487+.061*i,-6.879,.447,.081,.31,0xefe4b7 if i else 0xab533b,.04)
    m.grid(20,16,lambda u,v:(5.507+.49*(u-.5),.478+.053*sin(pi*v)-.284*v**4+.011*cos(26*u),-6.879+.268*sin(v*1.51)),
           lambda u,v:0xeae5d5 if v>.893 else 0xbd5949,'fabric')
    m.finish()
    board()
    gear()

def board():
    m=Mesh('ScoreFrame')
    b=m.box
    x,y,z=9.61,1.239,-7.56
    b(x,y,z,1.886,1.249,.115,walnut,'wood',.031)
    b(x,y,z+.065,1.768,1.14,.023,0x285351,'paint')
    for s in [-1,1]:
        for d in [-1,1]:
            m.rod((x+s*.813,.065,z+d*.312),(x+s*.763,1.841,z),.037,walnut,'wood',8)
            m.orb(x+s*.813,.035,z+d*.312,.047,.039,.039,ink,'paint')
        m.ring(x+s*.554,1.801,z+.094,.081,.008,brass,'metal','yz',16)
    b(x,.654,z+.148,1.731,.036,.163,honey,'wood',.006)
    b(x+.511,.694,z+.154,.195,.056,.083,0xb17547,'wood')
    for i in range(4):m.rod((x-.589+i*.074,.687,z+.142),(x-.53+i*.074,.687,z+.147),.007,paper,'matte',7)
    m.finish()
    for i in [0,1]:
        m=Mesh('ScorePage'+str(i),(x,1.801,z+.103))
        m.box(x,1.252,z+.099,1.549,1.044,.013,ivory,'paper')
        m.stamp(x,1.252,z+.111,1.525,1.027,(512+i*512,1184,512,352),bend=.031)
        ob=m.finish()
        if i:ob.location.y+=.061;ob.hide_render=True

def gear():
    m=Mesh('Register')
    b=m.box
    b(2.159,.769,-1.122,1.739,.062,.737,honey,'wood',.015)
    for s in [-1,1]:
        b(2.159+s*.751,.375,-1.122,.092,.748,.619,walnut,'wood',.007)
    b(2.159,.492,-.841,1.546,.536,.039,0x9b6041,'wood')
    b(2.129,.811,-1.112,.587,.024,.354,0x914b37,'paint',.007)
    for i in [-1,1]:
        b(2.129+i*.142,.831,-1.112,.276,.023,.338,paper,'paper',.002)
        for j in range(9):
            b(2.129+i*.142,.844,-1.222+j*.031,.246,.001,.0013,0x7d8e79,'paper')
        for j in range(4):b(2.129+i*.142+(j-1.5)*.069,.844,-1.102,.0013,.001,.279,0x7d8e79,'paper')
    m.rod((2.472,.809,-1.219),(2.487,.81,-1.061),.006,navy)
    m.ring(1.697,.807,-.99,.029,.003,brass,'metal','xz')
    for j in [-1,1]:
        m.rod((1.69,.807,-.97),(1.679+j*.029,.807,-.932),.004,brass)
    for i in range(3):
        x=7.449+i*.689
        b(x,.862,-.177,.683,1.718,.089,0x2f504f,'metal')
        b(x-.328,.875,-.381,.033,1.728,.44,jade,'metal')
        for j in range(4):
            b(x,.067+.546*j,-.374,.678,.028,.456,0x77a497,'paint')
        if i==0:
            ball(m,x-.132,.223,-.355,.122);ball(m,x+.144,.223,-.355,.122)
            ball(m,x,.756,-.355,.122)
            for j in range(5):
                m.ring(x,.659+j*.021,-.341,.138,.008,clay,'fabric','xz',14)
            for j in range(2):
                b(x,1.234+j*.134,-.326,.286,.116,.268,navy,'fabric',.028)
        else:
            b(x,.863,-.616,.644,1.611,.043,tint(jade,1.14-.13*i),'paint',.007)
            for k in range(4):b(x,1.453+.031*k,-.643,.321,.009,.008,ink,'metal')
            b(x+.219,.833,-.654,.036,.183,.038,brass,'metal',.008)
    b(9.174,.859,-.391,.041,1.727,.468,jade,'metal')
    m.turn(10.784,0,-.731,[(0,.121),(.28,.161),(.293,.16),(.291,.14),(.068,.112),(.068,.004)],blue,'paint',14)
    m.rod((10.78,.112,-.722),(11.181,1.292,-.322),.017,honey,'wood')
    m.finish()
    m=Mesh('GearDoor',(7.117,.861,-.624))
    m.box(7.451,.863,-.62,.644,1.611,.043,0x467b78,'paint',.009)
    for i in range(5):m.box(7.449,1.452+i*.026,-.643,.351,.013,.008,ink,'metal')
    m.box(7.693,.833,-.658,.04,.182,.037,brass,'metal',.008)
    m.finish()
