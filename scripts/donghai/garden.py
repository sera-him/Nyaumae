"""Street-side planting, stonework and fixtures. Metres, Y up, front = +Z."""
from studio import *

def tree(m,x,y,z,height,r=.18,leaves=12):
    """A pollarded street tree. The boughs taper into a torn, split canopy."""
    ph=U(-2,2)
    t=height
    a=Vector((x,y,z))
    q=a+Vector((.12,t*.48,-.11))
    m.sweep([a+Vector((0,-.08,0)),a+Vector((.028,.32,0)),a+Vector((-.055,t*.32,.06)),q],
            [r*1.54,r,r*.83,r*.80],[0x554438,0x876e56,0x9f9274,0x8e7759],'bark',10)
    label='Plane_%d_%d'%(round(100*x),round(100*z))
    near=Mesh('LodNear_'+label,(x,y,z))
    far=Mesh('LodFar_'+label,(x,y,z))
    def clump(p,d,e,r,count):
        # An asymmetric crown with indented sides and clusters of three folded palmate leaves.
        forest=choose([0x60935a,0x688d49,0x55865c,0x86a250,0x548367,0x789a4e])
        phase=U(0,tau)
        hue=U(.92,1.07)
        profile=[(-.50,.08),(-.34,.63),(-.09,.91),(.31,.84),(.58,.47),(.71,.046)]
        for batch,n,outline in [(near,11,profile),(far,7,[profile[i] for i in (0,2,3,5)])]:
            points=[];cols=[];faces=[]
            for k,(h,w) in enumerate(outline):
                for j in range(n):
                    a=tau*j/n+.124*k+phase
                    radius=r*w*(1+.158*sin(a*3+phase)+.115*cos(5*a-k)+U(-.107,.122))
                    height=r*(h+.16*w*sin(2*a+phase)+U(-.056,.051))
                    points.append(p+e*(radius*sin(a)*.86)+d*(radius*cos(a)+h*.167*r)+Vector((0,height,0)))
                    cols.append(tint(forest,(.745+.62*h)*hue*U(.86,1.136)))
                    if k:
                        v=k*n+j;u=k*n+(j+1)%n
                        faces.append((v-n,v,u,u-n))
            faces.extend([tuple(range(n)),tuple(range(len(points)-1,len(points)-n-1,-1))])
            batch.shape(points,faces,cols,'matte:crown',True)
        for k in range(count+4):
            a=k*2.4+phase
            radial=e*sin(a)+d*cos(a)
            ctr=p+radial*U(.72,1.025)*r+Vector((0,U(-.32,.31)*r,0))
            for blade in [-1,0,1]:
                w=r*U(.102,.217)
                ang=-atan2(radial.z,radial.x)+blade*.736
                with near.transform(ctr,yaw=ang,roll=U(-.67,.51),tilt=U(-.69,.66)):
                    colors=[tint(forest,t) for t in [.61,.91,1.06,1.22,1.32,1.13,1.25,1.08,.92,.87]]
                    pts=[(0,0,0),(.33,.072,-.52),(.49,.052,-.26),(.87,.058,-.56),(.76,.055,-.154),(1.33,-.046,0),(.76,.078,.171),(.78,.073,.53),(.29,.081,.43),(.58,.159,0)]
                    near.shape([tuple(f*w for f in pt) for pt in pts],[(0,9,2,1),(2,9,4,3),(4,9,6,5),(6,9,8,7),(9,0,8)],colors,'matte:crown',False)
    # Exfoliating bark scales follow the taper along the lower trunk.
    for k in range(45):
        azimuth=U(0,tau);b=U(.41,t*.315)
        rr=r*(1-(b-.32)/(t*.32-.32)*.17)
        v=(b-.32)/(t*.32-.32)
        x0=x+.028*(1-v)-.055*v
        z0=z+.06*v
        with m.transform((x0,b,z0),yaw=azimuth):
            w=U(.062,.258)
            h=U(.043,.181)
            m.grid(4,2,lambda u,v:((rr+.003)*sin((u-.5)*w*2),v*h+.023*cos(6*u), (rr+.003)*cos((u-.5)*w*2)),choose([0xc3a477,0xbdb488,0x79664b,0xa39666]),'bark')
    for i in range(7):
        w=tau*i/7+ph
        d=Vector((cos(w),0,sin(w)))
        m.sweep([a+d*r*.69+Vector((0,.51,0)),a+d*r*1.28+Vector((0,.079,0)),a+d*r*2.77],
                [r*.39,r*.42,.007],0x806048,'bark',6)
    for i in range(7):
        w=ph+i*2.399
        d=Vector((cos(w),0,sin(w)))
        e=Vector((-sin(w),0,cos(w)))
        s=q+Vector((0,U(-.45,.26),0))
        b=s+d*(t*U(.093,.15))+Vector((0,t*.134,0))
        c=b+d*(t*.082)+Vector((0,t*U(.054,.19),0))+e*U(-.26,.26)
        m.sweep([s,b,c],[r*.62,r*.4,r*.21],0x8f785b,'bark',7)
        for j in range(3):
            p=c+e*((j-1)*t*.115)+d*U(0,.68)+Vector((0,U(.25,.74),0))
            m.rod(c,p,.039,0x7e694c,'bark',5,.009)
            clump(p,d,e,t*U(.118,.173),leaves)
    full=near.finish();full['distance']=15.5
    coarse=far.finish();coarse.hide_render=True
    coarse.hide_set(True)
def shrub(m,x,y,z,size,qty=15):
    for i in range(qty):
        a=i*2.399
        w=U(.14,.28)*size
        h=U(.5,1.2)*size
        with m.transform((x,y,z),yaw=a,roll=U(-.2,.18)):
            col=choose([0x71934c,0x458256,0x558860,0x8fa24c,0x35705a])
            m.grid(2,4,lambda s,t:(t*t*h*.84, h*(1.54*t-t*t)-abs(s-.5)*w*.31*sin(t*pi), (s-.5)*w*sin(t*pi*.96)),
                   lambda s,t:tint(col,.47+.74*t+(.1 if s==.5 else 0)),'matte')
def planter(m,x,y,z,s=1,dark=False):
    with m.transform((x,y,z)):
        c=0x536a6a if dark else choose([clay,0xc97750,0xbd7044,0xe0b990])
        m.turn(0,0,0,[(v*s,r*s) for v,r in [(0,.085),(.019,.09),(.028,.104),(.181,.137),(.192,.151),(.212,.15),(.213,.128),(.175,.126)]],c,'stone',16)
        m.ring(0,.184*s,0,.139*s,.003*s,ivory,'paint','xz',16,4)
        m.rod((0,.16*s,0),(0,.186*s,0),.13*s,0x493729,'stone',14)
        shrub(m,0,.181*s,0,.31*s,14)
def seat(x,z,name,length,style=0):
    """Two weathered benches with independent top nodes for contact animation."""
    base=node(name,(x,0,z))
    m=Mesh(name+'Feet',parent=base)
    for side in (-1,1):
        a=side*(length*.5-.24)
        m.box(a,.058,0,.32,.115,.46,0x8e8a7a,'stone',.027)
        if style==0:
            m.box(a,.233,0,.195,.31,.35,stone,'stone',.024)
            m.box(a,.347,0,.241,.071,.386,0x8b877c,'stone',.014)
        else:
            for d in (-.13,.13):
                m.rod((a,.098,d),(a,.349,d*.81),.041,0x405757,'metal')
                m.ring(a,.14,d,.041,.006,rust,'paint','xz',12)
            m.box(a,.352,0,.126,.044,.358,iron,'metal',.009)
            for j in (-.126,.126):
                m.box(a,.122,j,.132,.018,.08,0x945536,'metal',.004)
    m.finish()
    m=Mesh(name+'Seat',(0,.425,0),base)
    m.box(0,.425,0,length,.108,.455,0xc5b79b if style else 0xabab9d,'stone',.029)
    # Thin worn patches following the high spots of the slab.
    for j in (-1,1):
        m.grid(9,5,lambda u,v:(length*.213*j+(u-.5)*.51,.4795,(v-.5)*.315*(.23+.77*sin(pi*u)**.54)),
               lambda u,v:tint(0xc5b79b if style else 0xabab9d,1+.095*sin(u*pi)*sin(v*pi)),'polish',False,True)
    for j in range(34):
        x1,z1=U(.08,.95),U(.1,.91)
        xx,zz=(x1-.5)*length,(z1-.5)*.422
        m.shape([(xx,.4801,zz),(xx+.017,.4801,zz+.005),(xx+.009,.4801,zz-.0015)],[(0,1,2)],choose([0x918675,0xd1c9b9]),'stone')
    m.finish()
    if not style:
        m=Mesh('StoneDrums',parent=base)
        for side in (-1,1):
            m.turn(side*1.6,0,0,[(0,.242),(.05,.255),(.095,.221),(.26,.188),(.37,.236),(.421,.253),(.452,.216),(.452,.0001)],0xbdb8a4,'stone',18)
            m.ring(side*1.6,.32,0,.214,.009,0x908779,'polish','xz',18)
        m.finish()

def gutter(m,x,z,height):
    m.sweep([(x,.096,z+.15),(x,.118,z+.045),(x,.231,z),(x,height-.45,z),(x,height-.21,z+.17),(x,height,z+.17)],.046,0x827869,'metal',10)
    for y in [.28,1.85,height-.65]:
        m.ring(x,y,z,.047,.009,0x705447,'metal','xz',12)
        m.box(x,y,z-.054,.158,.027,.024,iron,'metal')
def lightpost(m,x,z,h=3.85):
    m.turn(x,0,z,[(0,.157),(.062,.155),(.092,.125),(.241,.089),(.313,.068),(h,.043),(h+.039,.01)],0x315859,'metal',14)
    for y in [.14,.24,h-.48,h-.36]:
        m.ring(x,y,z,.069 if y<1 else .054,.012,brass,'metal','xz',14)
    m.sweep([(x,h-.42,z),(x+.124,h-.164,z),(x+.451,h+.02,z),(x+.668,h+.034,z),(x+.77,h-.01,z),(x+.79,h-.128,z)],.035,iron,'metal')
    m.turn(x+.79,h-.318,z,[(0,.269),(.043,.27),(.079,.183),(.154,.112),(.172,.061),(.198,.032)],0x397675,'paint')
    m.orb(x+.79,h-.337,z,.185,.089,.185,ivory,'light:lane',16,7)
    m.ring(x+.79,h-.293,z,.264,.018,brass,'metal','xz',24)
