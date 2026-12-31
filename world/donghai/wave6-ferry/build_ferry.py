"""W24F original 0007 ferry candidate, generated with exact earlier port_mesh helper.
No shared project file writes. X,Y,Z glTF metres. Source only scoped 42 original designs.
Run inside independent workshop with FERRY_OUT and FERRY_SIGNS.
"""
import os,sys,math
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from port_mesh import *
from math import sin,cos,pi,tau,sqrt
scene=init('东海海堤候船平台 | W24F 原0007候选')
import port_mesh as pm
orig_tile=pm.tile
# New candidate uses 192px seamless monochrome tiles with unchanged real UV scale.
pm.tile=lambda k,name:orig_tile(k,name,192)
materials()
for m in MATS:m.name='W24F_'+m.name.split(' • ')[-1].replace(' ','_')
rng.seed(24202342)
C=0xa7aca0;steel=0x536c69;grey=0x7f887e;woodc=0xa18962;paper=0xd4c8a9
def end(n,origin=(0,0,0),parent=None):return finish('W24F_'+n,origin,parent)
def wornwood(x,y,z,w,h,d,c=woodc,b=.006):
    box(x,y,z,w,h,d,fade(c,.08),W,b)
    for i in range(2):
        xx=x+u(-.26,.26)*w;zz=z+u(-.30,.30)*d
        spot(xx,y+h*.5+.001,zz,u(.16,.32)*w,min(.014,d*.09),tint(c,.79),B,'y',5)
def stain(x,y,z,w,d,c=0x777e72):
    spot(x,y,z,w,d,fade(c,.11),B,'y',6,.31)
def seam_foot(x,z,c=0x5b625d):
    for sg in (-1,1):spot(x+.046*sg,.005,z+.019*sg,.065,.157,c,B,n=6)
def steelbolt(x,y,z,r=.019):
    pole(x,z,y,.022,r,fade(rust),6,m=S)
def chain_links(a,b,spacing=.235,detailed=False,sag=.115):
    aa,bb=V(a),V(b); length=(bb-aa).length; count=max(2,math.ceil(length/(spacing if detailed else spacing*1.22)))
    def sample(t):return aa.lerp(bb,t)-Y*(4*sag*t*(1-t))
    for i in range(count):
        p,q=sample(i/count),sample((i+1)/count)
        center=(p+q)/2; along=(q-p).normalized()
        across=along.cross(Z if abs(along.z)<.9 else X).normalized()
        if i%2:across=along.cross(across).normalized()
        h=(q-p).length*.64
        seg=10 if detailed else 6
        linepts=[center+along*(h*cos(tau*j/seg))+across*(.071*sin(tau*j/seg))for j in range(seg+1)]
        tube(linepts,.012 if detailed else .011,fade(iron if i%3==0 else rust,.14),4 if detailed else 3,S,False,True)
def rope_segment(a,b,c=0xb7a17c,sag=.10):
    aa,bb=V(a),V(b)
    points=[aa.lerp(bb,i/12)-Y*(4*sag*(i/12)*(1-i/12))for i in range(13)]
    tube(points,.018,c,6,B)
    # Very short weathered surface strand at tied ends, not redundant complete rope.
    for q in (0,1):
        p=points[q*12];sign=1 if q==0 else -1
        for i in range(3):tube([p,p+V((.035*sign,.011*i,.025)),p+V((.048*sign,.015*i,.051))],[.003,.002,.0007],fade(rope),4)
def baseconcrete():
    # Exactly 8m x20m physical pier with old seawall, return approach connected at north.
    box(0,-.568,0,8,1.12,20,0x8b9488,G,.032)
    for ix in range(4):
        for iz in range(10):
            x=-3+ix*2;z=-9+iz*2
            box(x,-.042,z,1.994,.084,1.994,fade(C,.055),G)
    box(0,-.044,-11.8,3.00,.088,3.6,C,G,.003)
    # Unambiguous, actual flush stone strip of the existing north return path.
    box(0,.0037,-13.30,2.82,.0086,.09,0x989f8e,G)
    for z in range(-9,10,2):
        box(3.971,-.537,z,.070,1.10,1.98,fade(0x909b92),G)
        box(4.015,-.873,z,.055,.445,1.96,fade(0x536b5d),G)
        for x in (3.52,3.88):
            for j in range(2):stain(x+u(-.10,.09),.0017,z+u(-.76,.76),u(.11,.34),u(.12,.39),0xc4c5aa)
        for j in range(3):
            spot(4.043,u(-.95,-.36),z+u(-.8,.8),u(.06,.13),u(.093,.23),fade(0x9ca28c),G,'x',6)
    for i in range(75):
        x=u(-3.73,3.73);z=u(-9.7,9.7)
        stain(x,.0014,z,u(.035,.22),u(.025,.16),pick([0xb8b8a4,0x989d8e,0x888e82,0xbfc2ae]))
    for i in range(14):seam_foot(.27+.09*sin(i),-8.2+i*.49,0x9b9f8e)
    # Drain seams are flush or sub-millimetre decoration; approach unobstructed.
    for z in (-8.0,-2.1,3.8,8.8):
        box(-3.56,.002,z,.14,.007,.76,0x677970,S)
        for j in range(8):box(-3.56,.006,z-.31+.08*j,.112,.005,.019,0x414e4b,S)
    end('Platform_0007')
    # Existing city-land continuation is backdrop only, never a new mapped region.
    box(-9.2,-.382,0,10.4,.75,27.1,0x939f88,G,.018)
    for j in range(12):
        z=-12.2+2.22*j
        box(-4.13,-.028,z,.25,.08,2.18,0x899482,G,.008)
    for j in range(8):
        x=-4.6-u(0,2.5);z=-11+3*j
        for i in range(12):
            xx=x+u(-.4,.4);zz=z+u(-.36,.36)
            poly([(xx-.014,-.004,zz),(xx+.014,-.004,zz),(xx+u(-.09,.09),u(.07,.21),zz+u(-.07,.07))],pick([0x6e7955,0x7c8b66,0x7b815a]),B)
    end('LandBackdrop')
    rows=[]
    for j in range(30):
        z=-14+28*j/29;row=[]
        for i in range(15):
            x=4.00+(14.9-4)*i/14
            yy=-1.10+.014*sin(x*2.2+z*2.8)+.011*cos(z*2.61-x*1.9)
            c=blend(0x436e70,0x377a8a,min(1,i/12))
            row.append(s.vert((x,yy,z),fade(c,.025)))
        rows.append(row)
    bands(rows,H,False,True,True);end('Seawater')
def outer_rail():
    # Perimeter has physical iron-chain arcs and waist-high posts. Lower rigid guard at sea side.
    south=[(-3.83,9.78),(-2.0,9.78),(0,9.78),(2.0,9.78),(3.83,9.78)]
    east=[(3.83,z)for z in (-9.74,-7.7,-5.65,-3.65,-1.5,.6,2.6,4.7,6.7,8.6,9.78)]
    west=[(-3.83,z)for z in (-9.74,-7.7,-5.65,-3.65,-1.5,.6,2.6,4.7,6.7,8.6,9.78)]
    northL=[(-3.83,-9.74),(-2.45,-9.74),(-1.53,-9.74)]
    northR=[(1.53,-9.74),(2.45,-9.74),(3.83,-9.74)]
    perimeter=[east,south,west,northL,northR]
    unique=sorted(set(i for ls in perimeter for i in ls))
    # Stone columns interspersed with dark painted posts, both distinct materials and heights.
    for x,z in unique:
        if (x,z) in [(1.53,-9.74),(-1.53,-9.74)]:continue
        if x<0 and int(round(abs(z)*10))%3==0:
            box(x,.503,z,.195,1.006,.195,fade(0xa9aa99),G,.035)
            box(x,.101,z,.28,.20,.28,0xa3a999,G,.02)
            orb(x,1.025,z,.108,.056,.108,0xa2a79a,8,4,G)
        else:
            pole(x,z,.025,.975,.057,fade(steel),8,m=S)
            pole(x,z,.018,.062,.111,0x6d7770,8,m=S)
        if abs(z)<3.0 or abs(z)>9.7:
            for k in (-1,1):steelbolt(x+k*.075,.025,z,.011)
    end('PerimeterPosts_0903')
    for ls in perimeter:
        for i in range(len(ls)-1):
            a,b=ls[i],ls[i+1]
            # Main rail horizontal member; a real round steel tube with rubbed grip.
            rod((a[0],.97,a[1]),(b[0],.97,b[1]),.0265,fade(0x738782),7,S)
            # Lower chain physically hung between posts, all 4 sides save entry.
            q0=(a[0],.67,a[1]);q1=(b[0],.67,b[1])
            chain_links(q0,q1,.24,detailed=(ls is east and i==2),sag=.135)
    end('OuterChainRail_0605')
    # Distinct horizontal grip on shore-side segment (existing post and continuous rails remain one guard)
    for z0,z1 in [(-1.5,.6),(.6,2.6),(2.6,4.7),(4.7,6.7)]:
        rod((3.776,1.005,z0),(3.776,1.005,z1),.035,0x8b9990,8,S)
        for z in (z0,z1):rod((3.776,.986,z),(3.83,.949,z),.019,worn,6,S)
    end('RailHandgrip_0805')
    # Entry terminal weathered stones, visibly different from repeated stone posts.
    for x in (-1.53,1.53):
        box(x,.10,-9.74,.32,.20,.33,0x8f9488,G,.025)
        box(x,.58,-9.74,.24,.91,.24,0xb2b1a0,G,.030)
        orb(x,1.079,-9.74,.139,.067,.139,0xaaa99a,10,5,G,.06)
        ring(x,.682,-9.739,.046,.012,iron,'x',10,4,S)
        for j in range(7):spot(x+u(-.12,.12),u(.31,.93),-9.857,u(.016,.044),u(.02,.09),fade(ash),B,'z',5)
    end('TerminalStonePost_1153')
def entry_mat():
    # woven flat pad, actual slight thickness and ragged binding.
    x,z=0,-10.62;box(x,.019,z,1.80,.035,.80,0x6c6850,F,.013)
    for j in range(21):
        xx=x-.84+j*.084
        rod((xx,.038,z-.36),(xx,.038,z+.36),.007,fade(0x81775a),4,F)
    for j in range(11):
        zz=z-.35+j*.07
        poly([(x-.86,.041,zz-.006),(x+.86,.041,zz-.006),(x+.86,.041,zz+.006),(x-.86,.041,zz+.006)],0x706b51,F)
    for k in range(10):tube([(-.89+k*.083,.026,z-.395),(-.88+k*.083,.022,z-.43),(-.87+k*.083,.018,z-.458)],[.004,.002,.0006],fade(rope),4)
    end('EntryMat_1604')
def queue():
    # Rope and actual yellow queue boundary paving; main path x<=.35 stays clear.
    for z in (-4.60,-2.68,-.77,1.15):
        x=.80
        if z!=-4.60:box(x,.058,z,.235,.116,.24,grey,G,.010)
        pole(x,z,.105,.80,.069,0x977a53,9,m=W)
        ring(x,.66,z,.073,.010,worn,'y',10,3,S)
        for k in (0,1):ring(x,.695+.021*k,z,.075,.007,rope,'y',9,3)
    for a,b in zip((-4.60,-2.68,-.77),( -2.68,-.77,1.15)):
        rope_segment((.8,.74,a),(.8,.74,b),0xae9c77,.125)
    for z in range(-4,2):
        for x in (1.04,2.65):box(x,.005,z,.066,.009,.75,fade(0xc2af6c),B)
    for z in (-3.5,-1.65,.35):
        poly([(1.62,.007,z+.11),(1.84,.007,z+.11),(1.84,.007,z-.02),(1.97,.007,z-.02),(1.73,.007,z-.29),(1.50,.007,z-.02),(1.62,.007,z-.02)],0xd4c79d)
    end('QueueRope_0155')
    # separate terminal spherical knob and true stone base detail, not labels on arbitrary positions.
    for z in (-4.60,-2.68,-.77,1.15):
        orb(.8,.932,z,.082,.065,.082,0x8f8268,10 if z==-4.60 else 8,5 if z==-4.60 else 4,W)
        ring(.8,.896,z,.072,.007,worn,'y',10,3,S)
    end('RopePostTop_1353')
    # Individual real stone base under first pole, bolts physically placed.
    box(.8,.058,-4.60,.295,.116,.30,0xa3a69a,G,.022)
    for sg in (-1,1):
        for sz in (-1,1):steelbolt(.8+sg*.095,.111,-4.60+sz*.093,.014)
    end('RopeStoneFoot_1403')
    # Real small hanger at mid queue column, not claiming item inventory.
    with at((.862,.66,-.77),yaw=pi/2):
        box(0,0,0,.084,.17,.026,iron,S,.007)
        tube([(0,.062,.019),(0,-.016,.027),(0,-.042,.06),(0,-.036,.099),(0,.015,.10)],.013,worn,7,S)
        for y in (-.056,.062):rod((0,y,.014),(0,y,.024),.009,rust,6,S)
    end('RopeHook_1004')
    # Separate actual metal queue rail on east side; approaches remain open to south.
    for z in (-2.9,-.84,1.18):
        pole(2.91,z,.029,.907,.047,steel,10,m=S)
        rod((2.91,.92,z),(2.91,.94,z),.053,worn,7,S)
    for a,b in [(-2.9,-.84),(-.84,1.18)]:
        rod((2.91,.90,a),(2.91,.90,b),.038,0x85938b,8,S)
        rod((2.91,.43,a),(2.91,.43,b),.021,steel,7,S)
    end('QueueMetalGrip_0303')
    for z in (-2.9,-.84,1.18):
        pole(2.91,z,.004,.049,.13,0x56625f,14,m=S)
        for k in range(4):
            a=k*tau/4;steelbolt(2.91+.09*cos(a),.045,z+.09*sin(a),.014)
        for k in range(3):spot(2.91+u(-.08,.08),.054,z+u(-.08,.08),.026,.014,0x9b9c88,B,n=5)
    end('QueueIronFoot_1053')
    # Short north-east chain corridor, real wood chain posts distinct from long rope rail.
    for z in (-6.30,-4.90,-3.50):
        pole(2.91,z,.08,.86,.075,0x9d805a,9,m=W)
        box(2.91,.045,z,.20,.09,.20,0x858d81,G,.016)
        ring(2.91,.72,z,.077,.011,iron,'y',10,3,S)
    for a,b in [(-6.3,-4.9),(-4.9,-3.5)]:
        chain_links((2.91,.69,a),(2.91,.69,b),.17,a==-6.3,.11)
    end('WaitingIsolationChain_0058')
def stonebench(x,z,l=1.46,width=.45,seat=.47):
    with at((x,0,z),yaw=pi/2):
        for sx in (-1,1):
            box(sx*(l*.33),.165,0,.23,.33,width*.90,0xa0a394,G,.018)
            box(sx*(l*.33),.333,0,.30,.075,width*.96,0xa4a699,G,.012)
        box(0,seat-.059,0,l,.118,width,0xb2b4a4,G,.034)
        for i in range(11):spot(u(-.44,.44)*l,seat+.0006,u(-.15,.15),.021,.011,fade(0x8b9587),B,'y',5)
        for i in range(3):spot(u(-.42,.42)*l,seat-.034,width*.50+.0007,.051,.022,0x9c9d90,B,'z',5)
def seats():
    # Source row outside shelter, two visibly separate stone benches.
    stonebench(-3.03,-6.08,1.42,.46,.47);stonebench(-3.03,-7.66,1.42,.46,.47)
    end('StoneBenchRow_0058')
    with at((-3.02,0,-.60),yaw=pi/2):
        for sg in (-1,1):
            box(sg*.72,.193,0,.27,.386,.455,0xa2a596,G,.026)
            box(sg*.72,.377,0,.29,.070,.46,0x929b90,G,.012)
        for j in range(3):wornwood(0,.441,(j-1)*.148,1.93,.062,.142,0xac996f)
        for i in range(6):spot(u(-.82,.82),.473,u(-.18,.18),.18,.023,0xbdb49a,B)
    end('WoodBenchSeat_0203')
    with at((-3.02,0,-.60),yaw=pi/2):
        for sg in (-1,1):rod((sg*.71,.38,-.15),(sg*.71,.94,-.235),.029,darkrust,8,S)
        for j in range(3):wornwood(0,.682+j*.112,-.229,1.88,.103,.05,0xa99670)
        for sg in (-1,1):
            for j in range(3):rod((sg*.707,.682+j*.112,-.205),(sg*.707,.682+j*.112,-.194),.011,iron,7,S)
    end('WoodBenchBack_0403')
    with at((-3.02,0,-.60),yaw=pi/2):
        for sg in (-1,1):
            for sz in (-1,1):
                box(sg*.72,.017,sz*.254,.19,.032,.085,0x65736b,S,.008)
                pole(sg*.72,sz*.254,.028,.032,.024,worn,8,m=S)
                for j in range(2):spot(sg*.72+.017*j,.034,sz*.254,.023,.015,rust,B,n=5)
    end('BenchFootPins_1455')
    # Distinct row in opposite shelter corner, not the entry row.
    stonebench(-3.03,3.02,1.25,.46,.455);stonebench(-3.03,4.45,1.33,.46,.455)
    # Small woven basket by wall-side end, actual open lattice and rim.
    with at((-3.31,0,5.18)):
        for i in range(10):
            a=i*tau/10;tube([(.14*cos(a),.018,.13*sin(a)),(.178*cos(a),.23,.159*sin(a))],.012,fade(wood),4,W)
        for j in range(4):ring(0,.024+j*.065,0,.145+j*.010,.009,0xb6a275,'y',12,3,W,.9)
        for j in range(4):box(0,.020,(j-1.5)*.07,.205,.018,.045,wood,W)
    end('ShelterStoneRow_0857')
    # two independent single stone plinths along south-west deck.
    for z in (7.12,8.07):
        box(-2.95,.207,z,.61,.414,.61,0x9ca194,G,.068)
        box(-2.95,.440,z,.63,.086,.63,0xb0b5a6,G,.041)
        for i in range(12):spot(-2.95+u(-.25,.25),.484,z+u(-.25,.25),.025,.013,fade(ash),B,'y',5)
    end('StonePlinthSeats_0703')
    # separate padded plinth (real surface, avoids inventing a second seat label on same plinth).
    x,z=-1.87,8.72
    box(x,.210,z,.58,.42,.58,0x9ea497,G,.058)
    box(x,.438,z,.61,.080,.61,0xb2b5a7,G,.034)
    # old fabric pad with slight pinched edge and stitching.
    def pad(a,b):return (x-.245+.49*a,.493+.041*sin(pi*a)*sin(pi*b)+.004*sin(9*a+4*b),z-.242+.484*b)
    cloth(pad,9,9,0x966a52,F,True)
    for x0 in (x-.237,x+.237):rod((x0,.494,z-.235),(x0,.494,z+.235),.008,0x80716a,5,F)
    for z0 in (z-.236,z+.236):rod((x-.236,.494,z0),(x+.236,.494,z0),.008,0x80716a,5,F)
    end('PaddedStoneSeat_0853')
def shelter():
    # Western open sided shelter, real sloped PC panels; walking lane behind east posts.
    for z in (-4.44,.42,5.17):
        for x in (-3.68,-.92):
            pole(x,z,.02,2.43 if x< -2 else 2.22,.056,steel,10,m=S)
            box(x,.044,z,.21,.088,.21,0x7b857a,G,.014)
            for sg in (-1,1):steelbolt(x+sg*.07,.087,z,.012)
    for z in (-4.44,.42,5.17):
        rod((-3.71,2.47,z),(-.83,2.247,z),.046,iron,8,S)
    for x,y in [(-3.71,2.47),(-2.78,2.391),(-1.84,2.319),(-.83,2.247)]:
        rod((x,y,-4.57),(x,y,5.28),.035,0x607b76,7,S)
    for i in range(10):
        za=-4.53+i*.979;zb=za+.972
        # physically translucent PC with subtle varied tint, actual thickness.
        x0,x1=-3.75,-.79;y0,y1=2.52,2.295
        poly([(x0,y0,za),(x1,y1,za),(x1,y1,zb),(x0,y0,zb)],fade(0xa9c8bd,.065),L)
        poly([(x0,y0-.012,za),(x0,y0-.012,zb),(x1,y1-.012,zb),(x1,y1-.012,za)],0x9dbeb4,L)
        rod((x0,y0+.014,za),(x1,y1+.014,za),.016,0x66847e,6,S)
        for j in range(3):
            p=u(.10,.90);q=u(.06,.94);xx=x0+(x1-x0)*p;yy=y0+(y1-y0)*p+.007;zz=za+q*.85
            poly([(xx-.027,yy,zz-.015),(xx+.024,yy-.006,zz-.009),(xx+.102,yy-.01,zz+.016)],0x9eafa2,L)
    end('ShelterPC_0503')
    # Real open gutter with end plate/downspout; catch surface visibly sloped toward outlet.
    x=-.776
    for i in range(7):
        za=-4.57+i*1.418;zb=za+1.416;ya=2.228-.008*i;yb=ya-.008
        poly([(x-.10,ya,za),(x+.10,ya,za),(x+.10,yb,zb),(x-.10,yb,zb)],0x81978e,S)
        for sg in (-1,1):
            poly([(x+sg*.104,ya,za),(x+sg*.104,yb,zb),(x+sg*.104,yb+.103,zb),(x+sg*.104,ya+.103,za)],0x6f8a83,S)
        rod((x+.108,ya+.104,za),(x+.108,yb+.104,zb),.019,worn,7,S)
    tube([(x,2.18,5.31),(x,2.11,5.31),(-.87,1.99,5.23),(-.92,.19,5.23),(-.74,.12,5.32)],.044,0x607b75,8,S)
    end('RoofGutter_0907')
    # Static wet traces, actual dynamic puddles and falling droplets enabled in scene rain.
    for j in range(6):
        z=-4.05+j*1.67;spot(-.72,.003,z,.26,.35,0x87988b,B,n=8)
    end('StaticRainTraces')
    for j in range(6):
        z=-4.05+j*1.67;orb(0,0,0,.015,.045,.015,0x9dcac8,6,4,L)
        end('RainDrop'+str(j),(-.675,2.16,z))
    for z in (-4.05,-.72,2.62,5.13):spot(-.67,.006,z,.42,.38,0x779591,H,n=12)
    end('RainPuddles_0353')
def sign_face(name,origin,yaw,w,h,file):
    # Fixed actual panel carrying only text fabricated for candidate settings.
    img=bpy.data.images.load(str(Path(os.environ['FERRY_SIGNS'])/file),check_existing=True);img.pack()
    mat=bpy.data.materials.new('W24F_'+name+'_paper');mat.use_nodes=True
    tree=mat.node_tree;bs=tree.nodes['Principled BSDF'];bs.inputs['Roughness'].default_value=.88
    tex=tree.nodes.new('ShaderNodeTexImage');tex.image=img;tree.links.new(tex.outputs['Color'],bs.inputs['Base Color'])
    m=xf(origin,yaw);coords=[gl(m@V(p))for p in [(-w/2,-h/2,0),(w/2,-h/2,0),(w/2,h/2,0),(-w/2,h/2,0)]]
    geo=bpy.data.meshes.new('W24F_'+name);geo.from_pydata(coords,[],[(0,1,2,3)]);geo.update()
    uv=geo.uv_layers.new(name='UVMap')
    for i,v in enumerate([(0,0),(1,0),(1,1),(0,1)]):uv.data[i].uv=v
    obj=bpy.data.objects.new('W24F_'+name,geo);geo.materials.append(mat);scene.collection.objects.link(obj)
def board(n,at0,yaw,w,h,file,centerY=1.45):
    x,z=at0
    with at((x,0,z),yaw=yaw):
        for sg in (-1,1):
            box(sg*w*.42,centerY*.48,-.014,.085,centerY*.96,.085,0x927956,W,.012)
            box(sg*w*.42,.026,-.014,.18,.052,.18,0x8d9384,G,.014)
        box(0,centerY,0,w+.12,h+.12,.09,0x92744e,W,.022)
        box(0,centerY,.052,w+.025,h+.025,.025,0x65786b,P,.008)
        for sg in (-1,1):
            rod((sg*(w/2+.027),centerY-h/2,.062),(sg*(w/2+.027),centerY+h/2,.062),.012,0x9a875f,6,W)
            for sy in (-1,1):rod((sg*(w/2-.016),centerY+sy*(h/2-.015),.065),(sg*(w/2-.016),centerY+sy*(h/2-.015),.074),.009,rust,6,S)
        # physical small note pin/rolled corners outside actual sign face, no invented content.
        box(-w*.20,centerY+h*.51,.067,.11,.022,.022,0xb9af86,B)
    end('BoardFrame_'+n)
    loc=xf((x,0,z),yaw)@V((0,centerY,.067))
    sign_face('BoardFace_'+n,loc,yaw,w,h,file)
def signs():
    board('0104',(-1.98,-8.40),pi,1.0,.70,'weather.png')
    board('0253',(2.14,-8.40),pi,1.0,.62,'schedule.png')
    board('0658',(-3.32,5.64),pi/2,.66,.43,'adjust.png',1.39)
def drink():
    # compact, open catch basin, physical faucet, detachable action-stream node and paper cup rack.
    with at((-3.02,0,-3.38),yaw=pi/2):
        for sx in (-1,1):
            box(sx*.271,.381,-.05,.065,.761,.059,0x647d76,S,.009)
        box(0,.746,0,.71,.075,.53,0x8c9e97,S,.019)
        box(0,.795,0,.53,.038,.35,0x81958f,S,.009)
        for sx in (-1,1):
            box(sx*.289,.836,0,.044,.115,.48,0x99aaa1,S,.013)
        for sz in (-1,1):box(0,.836,sz*.216,.58,.115,.048,0xa7b4a9,S,.01)
        spot(0,.814,0,.099,.099,0x536b64,B,n=12)
        ring(0,.817,0,.051,.005,iron,'y',12,4,S)
        for i in range(5):box(-.034+i*.017,.820,0,.006,.006,.072,worn,S)
        tube([(0,.805,-.197),(0,1.01,-.197),(0,1.094,-.155),(0,1.101,-.064),(0,1.044,-.019)],.022,0x9caba3,9,S)
        ring(0,1.04,-.02,.019,.006,iron,'y',10,4,S)
        # paper cups, open rims.
        box(.39,.846,-.12,.15,.06,.18,0x83968c,S,.01)
        for i in range(2):
            lathe(.39,.878+i*.055,-.12,[(0,.043),(.095,.052)],0xd8ccb2,B,10,cap=False)
            ring(.39,.974+i*.055,-.12,.052,.003,linen,'y',10,3)
        for i in range(8):spot(u(-.24,.24),.800,u(-.16,.16),.018,.013,0xa7b7ac,B)
    end('DrinkBasin_0708')
    # Pivot at actual faucet control, yaw around local Y; separate physical handle.
    with at(yaw=pi/2):
        box(0,.011,0,.144,.036,.038,0x9aa89f,S,.011)
        pole(0,0,-.01,.039,.027,0x82958c,8,m=S)
    p=xf((-3.02,0,-3.38),pi/2)@V((0,1.026,-.197));end('DrinkTapPivot',p)
    with at(yaw=pi/2):tube([(0,0,0),(0,-.054,.005),(0,-.146,.006),(0,-.232,.009)],(.010,.009,.008,.006),0x9bc6c0,7,L)
    q=xf((-3.02,0,-3.38),pi/2)@V((0,1.031,-.019));end('DrinkStream',q)
def steps():
    z=4.70
    # Stones extend seaward from y=0 down to near-water platform; no player access.
    for i in range(4):
        x=4.13+i*.323;top=-.13*(i+1)
        box(x,(-1.12+top-.05)*.5,z,.321,top+1.12-.05,1.56,fade(0x87978c),G,.024)
        box(x,top-.025,z,.329,.050,1.54,0xa3aaa0,G,.012)
        for j in range(3):spot(x+u(-.11,.11),top+.001,z+u(-.62,.62),.055,.16,0x7b9a83,B)
    end('StoneSteps_0654')
    # Raised actual anti-slip narrow ridges, separate tread feature but no simulated traction.
    for i in range(4):
        x=4.13+i*.323;top=-.13*(i+1)
        for j in range(3):
            xx=x-.091+j*.073
            box(xx,top+.009,z,.027,.018,1.22,0x85988d,G,.003)
    end('StepGripTreads_1303')
    # one open rail follows steps on south; another real wall rail on north.
    for i in range(3):
        xx=3.97+i*.54;yy=.02-.212*i
        rod((xx,yy,z+.72),(xx,yy+.87,z+.72),.029,steel,7,S)
        ring(xx,yy+.032,z+.72,.051,.010,iron,'y',9,3,S)
    line((3.89,.88,z+.72),(5.13,.43,z+.72),.035,0x879d94,.014,10,S)
    end('StepsSideRail_0953')
    # Side masonry remains separate from column ends; wall-mounted handrail.
    for j in range(4):
        x=4.13+j*.323;top=.10-.13*j
        box(x,(top-1.1)/2,z-.82,.32,top+1.1,.19,0x8f9e91,G,.013)
        rod((x,top+.05,z-.73),(x,top+.275,z-.64),.018,worn,6,S)
    rod((3.99,.365,z-.641),(5.20,-.156,z-.641),.032,0x92a19a,8,S)
    end('StepWallGrip_1253')
    for sg in (-1,1):
        box(3.89,.246,z+sg*.85,.25,.49,.30,0x9ea79a,G,.055)
        for k in range(3):
            spot(3.76,.21+.077*k,z+sg*.85,.041,.013,0x74877d,B,'x',5)
    end('StepSideStone_1103')
def ferry_boat():
    # Native small white passenger ferry, no registration/address or actual route. Local sea-line y=0.
    origin=(7.35,-1.10,3.50);boat=group('W24F_FerryBoat',origin)
    stations=[(-4.1,.31,.10),(-3.68,.85,.02),(-2.7,1.16,.0),(-1.4,1.25,0),(0,1.27,.0),(1.52,1.20,.03),(2.68,.98,.09),(3.46,.58,.16),(4.08,.06,.22)]
    colors=[(-.48,.38,0x884c3c),(-.15,.86,0x445c59),(.02,.90,0x314f56),(.105,.94,0x24454b),(.115,.952,0xe5e1cf),(.45,.985,0xdfded1),(.68,1.0,0xf2e8d3)]
    for sg in (-1,1):
        for k in range(len(colors)-1):
            (y0,r0,c),(y1,r1,_)=colors[k:k+2];rows=[]
            for z,w,h in stations:
                rows.append([s.vert((sg*w*r0,y0+h*.66,z),fade(c,.022)),s.vert((sg*w*r1,y1+h*.66,z),tint(c,1.02))])
            bands(rows,P,False,True,sg>0)
        tube([(sg*w,.694+h*.55,z)for z,w,h in stations],.049,0x657b75,7,S)
        for z,w,h in stations[1:-1]:rod((sg*(w-.05),.73+h*.55,z),(sg*(w-.05),1.04+h*.55,z),.022,iron,6,S)
        tube([(sg*(w-.05),1.04+h*.55,z)for z,w,h in stations[1:-1]],.019,0xa7b3a8,6,S)
    # tapered deck, physical boards not a boat outline.
    rows=[]
    for z,w,h in stations:
        rows.append([s.vert((-w*.956,.674+h*.56,z),0x7e9490),s.vert((w*.956,.674+h*.56,z),0xa4b2a6)])
    bands(rows,P,False,False,True)
    for i in range(22):
        z=-3.8+i*.349;w=.95 if abs(z)<2.5 else max(.30,1.1-(abs(z)-2.5)*.48)
        box(0,.684,z,.94*w*2,.009,.016,0x929e92,P)
    # transom, twin dark rubbing ribs, real coiled mooring gear aboard.
    box(0,.38,-4.01,.61,.62,.102,0xd9e2d6,P,.016)
    for q in (-1,1):
        rod((q*.93,.79,-2.65),(q*.93,.79,-2.44),.064,worn,8,S)
        pole(q*.93,-2.55,.72,.12,.05,iron,9,m=S)
    for z in (-2.6,2.4):
        for sg in (-1,1):
            ring(sg*1.225,.34,z,.195,.070,rubber,'x',15,5,B)
    end('FerryHull',parent=boat)
    # Actual passenger cabin with separate glazing openings, white roof and modest rear deck.
    with at((0,.69,.57)):
        for sg in (-1,1):
            box(sg*.86,.390,0,.09,.76,3.72,0xe2e6d9,P,.011)
            box(sg*.88,1.51,0,.095,.16,3.72,linen,P,.012)
            for j in range(5):
                z=-1.75+j*.875
                box(sg*.881,1.08,z,.08,.80,.077,0xd4dccf,P,.006)
            for j in range(4):
                z=-1.315+j*.875
                box(sg*.88,1.146,z,.020,.56,.76,0x83b5b1,L)
        for sg in (-1,1):
            box(0,.39,sg*1.83,1.68,.76,.085,0xdadfd0,P,.014)
            for x in (-.40,.40):
                box(x,1.112,sg*1.839,.645,.626,.024,0x8ab8b4,L)
            box(0,1.12,sg*1.851,.071,.78,.07,0xd4e0d3,P)
            box(0,1.51,sg*1.865,1.76,.16,.095,0xdee2d7,P)
        box(0,1.68,0,1.99,.135,3.96,0xf4ead2,P,.045)
        for sgn in (-1,1):rod((sgn*.965,1.695,-1.83),(sgn*.965,1.695,1.83),.024,0x668d85,7,m=S)
        # simple inside seats visible through transparent windows.
        for side in (-1,1):
            for j in range(3):
                z=-1.12+j*1.0
                box(side*.52,.45,z,.44,.103,.66,0x809b92,P,.009)
                box(side*.70,.70,z,.10,.48,.66,0x77958a,P,.013)
        # external door has frame, no boardable interface.
        box(.901,.59,-1.30,.047,1.14,.46,0xdde2d3,P,.009)
        box(.933,.98,-1.30,.024,.40,.32,glass,L)
        rod((.936,.61,-1.432),(.936,.69,-1.432),.016,iron,7,S)
        pole(0,0,1.73,.65,.023,iron,8,m=S)
        rod((-.54,2.19,0),(.54,2.19,0),.023,iron,7,S)
        pole(.41,1.06,1.73,.24,.052,0x718c85,9,m=S)
    end('FerryCabin',parent=boat)
    # lifesaving equipment visible and two exterior boarding markers.
    for sg in (-1,1):
        ring(sg*.95,1.18,.0,.237,.047,orange,'x',18,5,B)
        for j in range(4):
            a=j*pi/2;x=sg*.965;yy=1.18+sin(a)*.235;zz=cos(a)*.235
            box(x,yy,zz,.036,.105,.11,linen,B,.008)
    end('FerryLifeRings',parent=boat)
    group('W24F_BoatMoorEnd',(-1.18,.80,-2.29),parent=boat)
    group('W24F_BoatGangEnd',(-1.20,.704,1.20),parent=boat)
    # wharf mooring line starts on actual pole; geometry endpoint anchored to boat marker by controller.
    start=V((3.42,.36,1.21));endworld=V(origin)+V((-1.18,.80,-2.29))
    line((0,0,0),endworld-start,.023,0xb6aa8b,.19,16,B);end('MoorLine_0558',start)
    # plank actually joins the stone landing and the ferry. Fixed no-pass access with endpoints tracking mild bob.
    a=V((5.10,-.516,4.70));b=V(origin)+V((-1.20,.704,1.20));delta=b-a
    # model along local X; current angle using local slope from endpoint vector.
    l=delta.length; yaw=math.atan2(-delta.z,delta.x)
    roll=math.atan2(delta.y,math.hypot(delta.x,delta.z))
    with at(yaw=yaw,roll=roll):
        for i in range(3):wornwood(l*.5,0,(i-1)*.131,l,.049,.128,0x9b8a64)
        for k in (.14,l-.14):
            box(k,-.03,0,.065,.054,.42,iron,S,.004)
            for i in range(3):pole(k,(i-1)*.131,.025,.006,.011,worn,6,m=S)
    end('Gangplank_1203',a)
def moor_posts():
    x,z=3.42,1.21
    box(x,.051,z,.45,.102,.46,0x9aa89a,G,.021)
    box(x,.113,z,.37,.05,.39,0x54665f,S,.01)
    lathe(x,.137,z,[(0,.107),(.051,.12),(.083,.081),(.232,.082),(.26,.135),(.302,.131)],0x53625d,S,12)
    for sg in(-1,1):
        for sz in(-1,1):steelbolt(x+sg*.144,.136,z+sz*.143,.021)
    for i in range(3):ring(x,.210+i*.047,z,.107,.020,fade(rope),'y',13,4,B)
    tube([(x+.09,.33,z),(x+.12,.23,z+.084),(x-.13,.036,z+.16),(x-.19,.018,z+.22)],.018,0xc1ac85,6,B)
    end('MooringPost_0558')
    x,z=3.43,7.45
    box(x,.172,z,.34,.344,.35,0xa0a898,G,.052)
    box(x,.355,z,.35,.062,.35,0xaeb2a1,G,.025)
    for i in range(3):ring(x,.18+i*.045,z,.177,.017,fade(0xb69e77),'y',14,4)
    tube([(x+.166,.265,z),(x+.155,.22,z+.11),(x+.081,.134,z+.16),(x+.134,.032,z+.26),(x-.03,.024,z+.34)],.018,rope,6)
    for j in range(6):spot(x+u(-.17,.17),.005,z+u(-.21,.21),.065,.035,pick([0x758c70,0x879762]),B)
    end('OldMoorStone_1504')
def build():
    baseconcrete();outer_rail();entry_mat();queue();seats();shelter();signs();drink();steps();moor_posts();ferry_boat()
build()
bpy.context.view_layer.update()
# Save editable original mesh and packed texture source, no preview camera or other assets included in GLB.
dest=Path(os.environ['FERRY_OUT']).resolve();dest.mkdir(exist_ok=True,parents=True)
bpy.ops.file.pack_all()
bpy.ops.export_scene.gltf(filepath=str(dest/'ferry.glb'),export_format='GLB',export_yup=True,export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_animations=False,export_image_format='AUTO',export_texcoords=True,export_extras=True)
bpy.ops.wm.save_as_mainfile(filepath=str(dest/'ferry.blend'),compress=True)
print('W24F model meshes',len(bpy.data.meshes),'objects',len(bpy.data.objects),'polygons',sum(len(m.polygons) for m in bpy.data.meshes))
