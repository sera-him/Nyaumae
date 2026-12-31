"""Coastal route low-floor coach. Real openings, wheel arches, boardable interior.
The dimensions are in Donghai street-local metres, in the same frame as the stop.
"""
import transit_mesh as workshop
from transit_mesh import *
from transit_stop import lamp,grime

COACH='03 · 06 沿海线 • 车身'
CAB='04 · 车厢 • 乘客与驾驶区'
KIT='05 · 车厢 • 陈设及可动物件'
FRONT, REAR, AXIS, SIDE, FLOOR = 1.,11.60,2.6,1.247,.372
DOORS=(2.258,7.817)
WHEELS=(3.566,9.56)
def wheel(x,z,side):
    n='front' if side==1 else 'back'
    p=x,.432,z
    # The lathe section runs from inner bead to outer sidewall. A separate
    # shoulder ring and circular ventilated rim give the wheels a real recess.
    profile(p,[(.234,-.153),(.367,-.153),(.415,-.128),(.433,-.08),(.433,.086),(.424,.135),(.392,.158),(.33,.162),(.255,.148),(.239,.123)],RUBBER,n,'matte',32)
    for r in (.27,.337,.359,.389):
        ring(shifted(p,z=.161 if r>=.31 else .151,n=n),r,.004,0x3A3D3D,n,'m',32,4)
    for u in (-.064,.036):
        ring(shifted(p,z=u,n=n),.433,.005,0x343A3B,n,'m',26,4)
    disk(shifted(p,z=.076,n=n),.254,.254,0x657470,n,'trim',28)
    profile(p,[(.245,.087),(.252,.14),(.245,.157),(.224,.161),(.207,.124),(.185,.107),(.126,.111),(.106,.139),(.088,.156)],0xABB1A8,n,'trim',28)
    disk(shifted(p,z=.155,n=n),.093,.093,0x7B847B,n,'trim',20)
    disk(shifted(p,z=.156,n=n),.061,.061,0x49565B,n,'m',14)
    for k in range(10):
        a=tau*k/10
        disk(shifted(p,.17*cos(a),.17*sin(a),.113,n),.023,.026,0x243139,n,'m',9)
        bolt(shifted(p,.086*cos(a),.086*sin(a),.159,n),.012,n,BRASS)
    for k in range(22):
        a=(k+.25)*tau/22
        face([shifted(p,r*cos(a+b),r*sin(a+b),.161,n) for r,b in ((.367,-.022),(.401,-.006),(.401,.033),(.367,.018))],0x434441)
def skirt(x0,x1,z,side):
    """Inverse circular cut-out in the painted lower apron, no tyre clipping."""
    cuts=[x for x in WHEELS if x0<x<x1]
    outline=[(x0,.227)]
    for wx in cuts:
        outline.extend([(wx-.52,.227),(wx-.52,.438)])
        outline.extend((wx-.521*cos(pi*j/16),.438+.521*sin(pi*j/16)) for j in range(1,17))
        outline.append((wx+.521,.227))
        arch=[(wx-.51*cos(pi*j/16),.438+.511*sin(pi*j/16),z+side*.058) for j in range(17)]
        pipe([(wx-.51,.232,z+side*.058)]+arch+[(wx+.51,.232,z+side*.058)],.043,0x2D4041,'m',7)
        pipe([(wx-.545*cos(pi*j/16),.438+.545*sin(pi*j/16),z+side*.07) for j in range(17)],.011,SILVER,'trim',5)
    outline.extend([(x1,.227),(x1,1.016),(x0,1.016)])
    prism((0,0,z),outline,.095,TEAL)
    for a,b in zip([x0]+[x+.54 for x in cuts],[x-.54 for x in cuts]+[x1]):
        w=b-a
        if w<.055:continue
        box((a+b)/2,.255,z+side*.048,w,.093,.021,INK)
        box((a+b)/2,.315,z+side*.048,w,.026,.02,0xC3A36D)
        if w<.56:continue
        frame(((a+b)*.5,.599,z+side*.056),w-.138,.451,.008,.011,0x25615D,rr=.043)
        panel(((a+b)*.5,.735,z+side*.067),.116,.042,.02,0x92A39B,.015,'trim')
        for t in (-1,1):
            panel(((a+b)*.5+t*(w/2-.14),.423,z+side*.067),.093,.048,.026,0xDA8440,.016)
    box((x0+x1)*.5,1.021,z,x1-x0,.174,.095,CREAM)
    box((x0+x1)*.5,.961,z+side*.05,x1-x0,.032,.015,AMBER)
    box((x0+x1)*.5,1.108,z+side*.019,x1-x0,.076,.091,INK)
    # Interior kickboard layer is its own colour, inset from the opening.
    box((x0+x1)*.5,.742,z-side*.059,x1-x0,.747,.037,0xCCCEBF)
    box((x0+x1)*.5,.441,z-side*.083,x1-x0,.114,.03,0x50605E)
def chassis():
    with part(COACH,'CoachHull',tags=['wg2b-0003','wg2b-0604','wg2b-0803','wg2b-1054']):
        # Curved nose and stern bands, sculpted along the perimeter of the bus.
        panel((6.3,.302,AXIS),10.505,2.422,.124,0x2D4144,.257,'matte','top',5)
        panel((6.3,.367,AXIS),10.425,2.375,.01,0x7A8080,.195,'matte','top',4)
        for k in range(11):
            x=1.59+k*.953
            for t in (-1,1):
                sheet((x,.3727,AXIS+t*.552),.951,1.094,'rubber',0x828D89,'top','road')
        panel((6.30,.203,AXIS),9.607,1.955,.102,0x1E2F36,.21,'matte','top',3)
        for wx in WHEELS:
            rod((wx,.405,1.491),(wx,.405,3.707),.115,INK)
            for s in (-1,1):
                wheel(wx,AXIS+s*1.059,s)
                # A real interior wheel well beneath two raised seats.
                panel((wx,.661,AXIS+s*.974),1.106,.625,.422,0xABB5AB,.205,'m','front',4)
                box(wx,.376,AXIS+s*.989,1.09,.087,.39,0x62736C)
        for s in (-1,1):
            n='front' if s==1 else 'back'
            z=AXIS+s*1.188
            if s<0:
                for l,r in ((1.138,1.579),(2.937,7.129),(8.505,11.455)):skirt(l,r,z,s)
            else:
                skirt(1.138,11.455,z,s)
                sheet((6.18,.582,z+.085),1.218,.493,'fleet')
            for x in (1.3,3.956,6.696,8.791,11.157):
                if s<0 and x<1.4:continue
                patch((x,1.038,z+s*.057),.181,.04,0xD99642,n,'m',.01)
            for i in range(12):
                x=4.34+i*.188
                t=.513+sin(i*.62)*.042
                if s<0:
                    disk((x,t,z-.069),.064,.033,0x8CC5A7,'back','m',10)
                    disk((x,t+.019,z-.071),.062,.032,TEAL,'back','m',10)
            for j in range(7):
                box(10.889,.429+j*.046,z+s*.072,.59,.021,.024,0x2D5450)
            peel((6.061,.305,z+s*.061),2.522,.026,n,22,(0x687C66,0x547570,0x879485))
        for x in (FRONT+.114,REAR-.114):
            a=-1 if x<6 else 1
            n='left' if a<0 else 'right'
            panel((x,.616,AXIS),2.479,.804,.203,TEAL,.141,'m',n,5)
            panel((x+a*.07,.289,AXIS),2.482,.196,.166,INK,.085,'m',n,4)
            panel((x+a*.078,.417,AXIS),2.403,.054,.087,SILVER,.021,'trim',n)
            panel((x+a*.081,.976,AXIS),2.445,.144,.09,CREAM,.052,'m',n)
            panel((x+a*.094,.38,AXIS),.494,.18,.101,0xDFC382,.022,'m',n)
            sheet((x+a*.147,.38,AXIS),.417,.149,'fleet',n=n)
            for i in (-1,1):
                z=AXIS+i*.923
                if a<0:
                    panel((x-.108,.682,z),.513,.234,.078,0x314849,.101,'m',n,5)
                    for j,r in ((1,.078),(-1,.064)):
                        p=(x-.154,.675,z+i*j*.118)
                        ring(p,r+.011,.012,SILVER,n,'trim',18,5)
                        disk((p[0]-.003,p[1],p[2]),r,r,0xFFEAB6 if j>0 else AMBER,n,'glow',18)
                else:
                    panel((x+.112,.674,z),.203,.464,.062,OIL,.056,'m',n)
                    for k,c in enumerate((RED,AMBER,0xEBDAC0)):
                        panel((x+.14,.543+k*.129,z),.169,.112,.033,c,.025,'glow',n)
            if a<0:
                for j in range(5):panel((x-.107,.535+j*.056,AXIS),1.173-j*.037,.033,.03,0x27434B,.015,'m',n)
                # Inset rising-wave medallion.
                ring((x-.14,.843,AXIS),.094,.011,SILVER,n,'trim',18,5)
                pipe([(x-.141,.834,AXIS-.082),(x-.14,.867,AXIS-.024),(x-.14,.835,AXIS+.023),(x-.14,.869,AXIS+.083)],.01,CREAM,'trim',5)
        # Upper brow with the route destination, seam runs, softly radiused roof.
        panel((6.30,2.649,AXIS),10.507,2.489,.134,0xDBD9BE,.253,'m','top',5)
        panel((6.30,2.719,AXIS),10.603,2.512,.165,0xEDE2C4,.287,'m','top',6)
        panel((6.30,2.813,AXIS),10.526,2.481,.071,TEAL,.262,'m','top',5)
        panel((6.30,2.848,AXIS),10.43,2.392,.061,0xDADBC6,.272,'m','top',5)
        # Roof intake, separate fan grilles, inspection hatch.
        panel((6.912,2.955,AXIS),3.732,1.704,.192,0xE6DFC5,.146,'m','top',4)
        for k in range(15):
            box(5.31+k*.071,3.057,AXIS,.036,.014,1.346,0x5B7474)
        for x in (7.07,8.04):
            disk((x,3.057,AXIS),.416,.416,OIL,'top','m',24)
            for k in range(6):ring((x,3.069,AXIS),.099+.062*k,.011,0x7B8F8A,'top','trim',20,3)
            for j in (-1,1):
                rod((x-.291,3.081,AXIS+j*.291),(x+.291,3.081,AXIS-j*.291),.014,0x7B8F8A)
        for x in (3.343,9.704):
            panel((x,2.913,AXIS),.797,1.151,.079,0x456264,.075,'m','top')
            panel((x,2.954,AXIS),.692,1.042,.047,0x849C91,.053,'m','top')
        for s in (-1,1):
            z=AXIS+s*1.205
            box(6.3,2.443,z,10.222,.417,.068,0xE5DABB)
            box(6.3,2.551,z+s*.03,10.216,.062,.021,AMBER)
            box(6.3,2.625,z+s*.032,10.233,.064,.026,0x126B6E)
            box(6.3,2.298,z+s*.046,10.196,.124,.017,0x27383D)
            for ix in range(6):
                panel((1.573+ix*1.846,2.7,z+s*.052),.139,.055,.019,AMBER,.019,'glow','front' if s>0 else 'back')
            for x in (1.182,11.426):
                panel((x,1.651,z-s*.049),.237,.21,1.353,INK,.072,'m','top',4)
            # Cabin service duct under the roof.
            panel((6.35,2.477,z-s*.13),10.05,.244,.256,0xCCCBB3,.067)
        panel((1.143,2.421,AXIS),2.39,.428,.163,0x21373B,.078,'m','left')
        sheet((1.057,2.417,AXIS),2.105,.317,'dest',n='left',ma='night')
        panel((11.451,2.381,AXIS),2.379,.463,.18,0xEFE2BF,.096,'m','right')
        sheet((11.543,2.403,AXIS),1.737,.293,'dest',n='right',ma='night')
        for s in (-1,1):
            z=AXIS+s*1.228
            frame((3.472,2.45,z+s*.018),1.344,.187,.018,.024,0x364D4E,rr=.035)
            sheet((3.472,2.45,z+s*.032),1.292,.148,'dest',n='front' if s>0 else 'back',ma='night')
        for i,x in enumerate(DOORS):
            # Board at street height and step up into the low floor.
            panel((x,.125,1.429),1.354,.408,.258,0x415459,.019,'m','top')
            panel((x,.304,1.542),1.343,.278,.127,0x64706C,.019,'m','top')
            for z,y in ((1.204,.254),(1.40,.373)):
                box(x,y,z,1.285,.032,.066,AMBER)
                box(x,y+.014,z+.039,1.303,.017,.017,SILVER,'trim')
                for j in range(5):box(x,y+.008,z+.062+j*.029,1.30,.016,.014,0x31383B)
                for t in (-1,1):
                    x1=x+t*.332
                    face([(x1-.044,y+.019,z+.064),(x1,y+.019,z+.156),(x1+.044,y+.019,z+.064)],0xFADB83)
            box(x,2.321,1.436,1.402,.194,.181,0x2B4646)
            panel((x,2.278,1.335),.79,.047,.026,0xFFE29D,.017,'lamp')
            # Split/sliding leaves are already open in the break at this stop.
            for t in (-1,1):
                dx=x+t*.674
                panel((dx,1.297,1.415),.093,.117,1.979,0x2C4242,.027,'m','top')
                panel((dx-t*.039,1.278,1.405),.047,.096,1.927,RUBBER,.019,'m','top')
                panel((dx,1.566,1.486),.114,.373,.047,0xD1C8A4,.018)
                for q in (-1,1):bolt((dx,1.565+q*.14,1.513),.009,'front',0x8E9E95,True)
                for hy in (.616,1.801):
                    panel((dx,hy,1.343),.113,.21,.038,SILVER,.016,'trim','back')
                    for q in (-1,1):bolt((dx,hy+.066*q,1.322),.008,'back',0x7C7763)
                leaf=dx+t*.306
                frame((leaf,1.253,1.286),.59,1.91,.044,.064,0x234449,'m',rr=.056)
                patch((leaf,1.397,1.289),.505,1.484,0x7DAEA9,'back','glass',.018)
                frame((leaf,.52,1.286),.557,.414,.03,.056,0x232F30,'m',rr=.045)
                box(leaf,.523,1.291,.508,.362,.038,0x50857D)
                box(leaf,1.143,1.287,.541,.081,.069,0x2B5555)
                patch((leaf,.574,1.264),.426,.035,AMBER,'back')
                for sx in (-1,1):box(leaf+sx*.22,.771,1.289,.019,.264,.029,OIL)
                grime((leaf,1.453,1.249),.441,1.165,'back',7)
            # Door inspection mirror on the street side.
            rod((x+.619,2.228,1.339),(x+.625,2.109,1.119),.018,SILVER,'trim')
            ring((x+.625,2.109,1.105),.086,.018,OIL,'back','m',15,5)
            disk((x+.625,2.109,1.098),.086,.086,0xA3C3B9,'back','trim')

def glazing():
    with part(COACH,'CoachGlazing',tags=['wg2b-0352','wg2b-0553','wg2b-1002','wg2b-1204','wg2b-1605']):
        for n,x,a in (('left',1.093,-1),('right',11.51,1)):
            frame((x,1.61,AXIS),2.396,1.313,.081,.128,0x223C42,'m',n,.172,4)
            frame((x+a*.057,1.61,AXIS),2.264,1.178,.024,.035,0x697F7F,'trim',n,.107,4)
            patch((x,1.614,AXIS),2.217,1.161,0x73AEA7,n,'glass',.08,6)
            grime((x+a*.015,1.616,AXIS),2.158,1.131,n,18)
            if n=='left':
                for j in (-1,1):
                    z0=AXIS+j*.562
                    rod((x-.075,1.002,z0+.146),(x-.092,1.167,z0-.328),.014,OIL,'trim')
                    rod((x-.09,1.12,z0-.444),(x-.095,1.22,z0+.408),.018,OIL)
                    disk((x-.096,1.03,z0+.146),.032,.032,SILVER,'left','trim')
                for s in (-1,1):
                    zs=AXIS+s*1.202
                    pipe([(1.35,2.36,zs),(1.265,2.376,zs+s*.343),(.876,2.378,zs+s*.367),(.837,2.281,zs+s*.366),(.858,1.854,zs+s*.357)],.028,0x30444B,'m',8)
                    panel((.868,1.87,zs+s*.361),.23,.524,.102,0x233D43,.082,'m','right',4)
                    patch((.924,1.892,zs+s*.361),.192,.448,0x85AAA9,'right','trim',.061)
            else:
                rod((11.342,1.091,1.496),(11.342,1.091,3.701),.023,SILVER,'trim')
        for side in (1,-1):
            z=AXIS+side*1.201
            intervals=[(1.19,2.91),(2.91,4.24),(4.24,5.635),(5.635,7.14),(7.14,8.49),(8.49,10.026),(10.026,11.437)]
            for ix,(l,r) in enumerate(intervals):
                x,w=(l+r)*.5,r-l
                if side==-1 and ix in (0,4):continue
                frame((x,1.684,z),w,1.254,.071,.089,0x253C44,'m','front',.108,3)
                frame((x,1.685,z+side*.039),w-.093,1.15,.025,.018,0x4C6969,'trim','front',.057,3)
                if ix==2 and side==-1:
                    patch((x,1.461,z),w-.138,.688,0x71ACAD,'front','glass',.031)
                    box(x,1.817,z,w-.113,.043,.076,0x4E6762)
                else:
                    patch((x,1.683,z),w-.13,1.117,0x6CAFB1,'front','glass',.039,4)
                    box(x,2.026,z,w-.124,.041,.052,0x40575C)
                    box(x,2.147,z,.029,.231,.052,0x40575C)
                for dx in (-.265,.265):
                    panel((x+dx,2.024,z-side*.029),.118,.064,.044,OIL,.013)
                    box(x+dx,2.024,z-side*.054,.071,.016,.012,SILVER)
                box(x,1.089,z-side*.047,w-.082,.095,.086,0x607470)
                box(x,1.14,z-side*.047,w-.112,.014,.091,0x91AAA1)
                grime((x,1.653,z-side*.009),w-.184,.959,'front' if side==-1 else 'back',11)
                if side==1 and ix==3:continue
                for i in range(3):
                    k=RNG(-.29,.29)
                    disk((x+k,1.148,z-side*.058),RNG(.008,.032),.006,0x9F917A,'top','m',9)
        # A fleeting gesture on cold glass from the novel, independent of WG2 counts.
        # 《大人国的小女孩》, 咪呀乘车经过滨海公园, 车窗上的圆、两条腿与芝麻。
        x,y,z=6.122,1.576,3.775
        disk((x,y,z),.285,.234,0x99CDC4,'back','haze',25)
        for i in range(42):
            a=RNG(0,tau);k=RNG(.31,.88)
            disk((x+.295*k*cos(a),y+.24*k*sin(a),z-.001),RNG(.001,.007),RNG(.003,.015),0xD5E8D8,'back','glass',7)
        # From inside, local -X lies to the right while facing the side window.
        pipe([(x+.125*cos(i*tau/28),y+.121*sin(i*tau/28),z-.007) for i in range(28)],.006,0xBEDACA,'haze',5,True)
        for dy in (-.052,.052):
            pipe([(x-.113,y+dy,z-.007),(x-.159,y+dy*.85,z-.007),(x-.213,y+dy*1.28,z-.007)],.006,0xDFF0DD,'haze',5)
        disk((x+.189,y-.006,z-.007),.009,.016,0x575C4C,'back','m',11)
    with part(KIT,'VentWindow',(4.94,1.828,1.442),['wg2b-0352']):
        frame((4.938,2.031,1.42),1.298,.454,.032,.041,0x425958,rr=.046)
        patch((4.938,2.031,1.42),1.236,.392,0x7FACAD,'front','glass',.016)
        panel((4.938,1.842,1.457),.217,.067,.086,0x394846,.024)
        for dx in (-.087,.087):bolt((4.938+dx,1.842,1.504),.009,'front',SILVER)
    # Recover the two distinct original designs which had shared a static vent assembly.
    # Keep the historical latch rod exactly; give both pieces editable hinge/slide pivots.
    with part(KIT,'VentLatch',(4.755,1.873,1.505),['wg2b-1041']):
        rod((4.755,1.873,1.505),(4.948,1.873,1.505),.019,0xB5A376,'trim')
        disk((4.755,1.873,1.507),.024,.025,0x777A70,'front','trim',14)
    with part(KIT,'VentPinSeat',(5.083,1.851,1.495),['wg2b-1141']):
        panel((5.083,1.851,1.495),.082,.061,.045,0x566861,.01,'trim')
        for yy in (1.83,1.877):bolt((5.083,yy,1.52),.006,'front',BRASS)
    with part(KIT,'VentPin',(5.124,1.852,1.526),['wg2b-1141']):
        rod((5.094,1.852,1.526),(5.163,1.852,1.526),.0095,SILVER,'trim',12)
        rod((5.144,1.852,1.526),(5.144,1.882,1.526),.0078,0xB5A376,'trim',10)
        box(5.144,1.887,1.526,.024,.013,.022,0xB5A376,'m')
    bpy.context.view_layer.update()
    # The hinge, pin and pin seat travel along with the ventilating sash in Blender and glTF.
    for name in ('VentLatch','VentPinSeat','VentPin'):
        c=bpy.data.objects[name];mw=c.matrix_world.copy();c.parent=bpy.data.objects['VentWindow'];c.matrix_world=mw
    bpy.context.view_layer.update()
    with part(KIT,'WindowCrank',(4.983,1.019,1.557),['wg2b-0902']):
        rod((4.983,1.019,1.471),(4.983,1.019,1.567),.033,SILVER,'trim')
        rod((4.983,1.019,1.566),(5.061,.938,1.566),.015,0xA29879,'trim')
        rod((5.061,.938,1.543),(5.061,.938,1.601),.019,OIL)
def shell_seat(p,n='front',color=0x367BA2,cloth=False,priority=False):
    # Bent injection shell. The curved section is swept laterally with a slight
    # dip in the sitting area and a flared rim. No cuboid seat approximations.
    profile_pts=[(.21,.022),(.234,.054),(.229,.093),(.203,.104),(.13,.096),(.05,.077),(-.075,.07),(-.139,.083),(-.163,.119),(-.181,.237),(-.194,.433),(-.211,.601),(-.229,.638),(-.257,.634),(-.267,.581),(-.253,.337),(-.239,.135),(-.227,.071),(-.185,.041),(-.143,.031),(.094,.029)]
    def pt(x,y,z):return shifted(p,x,y,z,n)
    a=[]
    for i in range(7):
        u=i/3-1
        row=[]
        for j,(z,y) in enumerate(profile_pts):
            x=u*(.211-.025*max(0,y-.334))
            yy=y+.019*u*u*(1 if y<.13 else -.52)
            zz=z+u*u*.029*max(0,y-.102)*2
            row.append(workshop.piece.vert(pt(x,yy,zz)))
        if i==0:workshop.piece.face(row,shade(color,.82))
        if i==6:workshop.piece.face(row[::-1],shade(color,.82))
        if a:
            for j in range(len(row)):
                col=shade(color,.86 if j==0 or j>14 else (1.24 if i in (1,6) else 1))
                workshop.piece.face((a[j-1],row[j-1],row[j],a[j]),col,'m',smooth=True)
        a=row
    pipe([pt(-.171,.562,-.221),pt(-.157,.657,-.242),pt(-.101,.689,-.245),pt(.103,.689,-.245),pt(.157,.656,-.241),pt(.174,.562,-.222)],.018,0x516E7A,'trim',6)
    if cloth:
        sheet(pt(0,.379,-.165),.356,.419,'fabric',0x6797AF,n,'print',5,6,bend=lambda u,v:(0.,0.,.014*sin(pi*u)+.021*(1-v)-.03*v))
        for t in (-1,1):
            pipe([pt(t*.172,.175,-.142),pt(t*.174,.428,-.167),pt(t*.167,.566,-.195)],.004,0xB4BCAD,'m',4)
    if priority:
        sheet(pt(0,.419,-.14),.142,.142,'priority',n=n)
def cabin():
    with part(CAB,'SeatsAndCab',tags=['wg2b-0603','wg2b-0808','wg2b-1001','wg2b-1701']):
        # Driver alcove. Separated from passengers by a safety grille, not
        # an opaque panel. Pedal levers and the fare console are visible.
        shell_seat((1.929,.716,3.24),'left',0x34505B)
        post(1.929,3.24,FLOOR,.411,.109,INK)
        panel((1.349,.773,3.187),1.025,.451,.425,0x445859,.087,'m','left')
        panel((1.342,.979,3.193),1.077,.421,.108,0x34494D,.057,'m','top')
        rod((1.37,.724,3.215),(1.654,1.141,3.215),.04,OIL)
        pts=[(1.654+.151*cos(k*tau/19),1.141-.107*cos(k*tau/19),3.215+.19*sin(k*tau/19)) for k in range(19)]
        pipe(pts,.018,0x212F38,'m',7,True)
        for i in (0,6,12):rod((1.654,1.141,3.215),pts[i],.016,OIL)
        for k in range(5):
            disk((1.574,.936,2.819+k*.157),.042,.042,0x8FACA6,'right','m',12)
        for x in (1.372,1.817,2.388):post(x,2.757,.385,1.58,.026,0x68847D,'trim')
        for j in range(7):post(2.391,2.772+.124*j,.411,1.526,.014,0x3B615F)
        for y in (.489,1.035,1.926):
            pipe([(1.244,y,2.747),(2.315,y,2.747),(2.391,y,2.817),(2.391,y,3.721)],.024,0x52726E,'trim')
        # Inward-facing priority seats and low-floor rear bench.
        for s in (-1,1):
            z=2.6+s*.824
            n='back' if s==1 else 'front'
            for k,x in enumerate((3.33,3.797,4.27,4.742,5.216,5.69,6.163,6.636,7.109,7.582,8.055,8.528,9.001,9.474,9.947)):
                if s<0 and 6.79<x<8.778:continue
                if s>0 and 5.19<x<6.872:continue
                on_wheel=(x<4.025 or 8.93<x<10.1)
                if on_wheel:
                    # Turn raised seats to face down the coach, clearing the wheelwell.
                    if k in (1,13):continue
                    shell_seat((x+.15,.963,2.6+s*.817),'left' if x<5 else 'right',0x36769B)
                    continue
                shell_seat((x,.719,z),n,0xBE683F if k in (2,3) else 0x307A9D,priority=(k==2))
                if k%2==0:post(x,z,FLOOR,.364,.044,SILVER,'trim')
                rod((x-.229,.692,z),(x+.23,.692,z),.042,INK)
        for k in range(5):
            shell_seat((10.823,.756,1.676+k*.458),'left',0x326687,cloth=True)
        panel((10.93,.565,AXIS),.529,2.20,.386,0x798E83,.038,'m','top')
        sheet((4.668,1.023,1.507),.397,.105,'seat')
        # Fare instructions, yellow queue boundary, bill acceptor.
        panel((2.51,.734,2.821),.32,.881,.236,TEAL,.049)
        panel((2.512,1.163,2.812),.324,.067,.264,0x405452,.026)
        patch((2.514,1.198,2.832),.176,.022,OIL,'top')
        sheet((2.503,.952,2.697),.286,.154,'tap',n='back')
        for j in range(6):
            box(1.792+j*.181,.3751,1.986,.137,.002,.044,YELLOW)
        panel((2.583,1.449,2.767),.242,.162,.026,CREAM,.014,'m','back')
        sheet((2.583,1.449,2.752),.234,.126,'tap',n='back')
    with part(CAB,'Handrails',tags=['wg2b-0153','wg2b-0402','wg2b-0653','wg2b-0702','wg2b-1051','wg2b-1151','wg2b-1201','wg2b-1254','wg2b-1304','wg2b-1354','wg2b-1401']):
        for s in (-1,1):
            z=AXIS+s*.422
            rod((2.54,2.359,z),(10.486,2.359,z),.016,0xAAB4AD,'trim',10)
            for x in (2.693,4.381,6.163,8.46,10.228):
                post(x,z,2.36,.24,.019,SILVER,'trim')
                post(x,z,2.55,.025,.048,0x486B69)
                for dz in (-.028,.028):bolt((x,2.549,z+dz),.006,'down',BRASS)
            for x in (2.956,5.301,6.992,8.636,10.401):
                tx=x if s<0 else x+.001
                post(tx,z,FLOOR,1.992,.019,0xABBCB5,'trim')
                post(tx,z,FLOOR,.043,.064,RUBBER)
                post(tx,z,FLOOR+.042,.043,.046,SILVER,'trim',10,.026)
                for dx in (-.042,.042):bolt((tx+dx,FLOOR+.045,z),.007,'top',SILVER)
                post(tx,z,2.312,.076,.031,TEAL)
                post(tx,z,.924,.282,.026,0x4A5A53)
                for k in range(8):post(tx,z,.941+k*.033,.007,.027,0x737763,'m',7)
                if x in (2.956,6.992,8.636):
                    post(tx,z,1.24,.504,.025,0xD18B4C)
                    for k in range(9):
                        post(tx,z,1.25+k*.055,.01,.027,0xAC7141,'m',7)
        for x in DOORS:
            rod((x-.627,2.333,1.679),(x+.638,2.333,1.679),.019,SILVER,'trim',9)
            for t in (-1,1):
                a=x+t*.601
                pipe([(a,.36,1.563),(a,.773,1.583),(a,1.123,1.826),(a,1.196,1.835),(a,2.325,1.835),(a,2.333,1.676)],.024,SILVER,'trim',8)
                post(a,1.835,1.252,.44,.031,AMBER)
                for j in range(9):post(a,1.835,1.281+j*.044,.008,.032,0xA65A36,'m',7)
        rod((7.823,2.401,1.625),(7.823,2.401,3.553),.017,SILVER,'trim',8)
        # Straps are attached to the overhead rail rather than hanging in mid-air.
        for k in range(16):
            x=3.071+k*.45
            for s in (-1,1):
                ring((x,2.359,2.60+s*.422),.027,.008,0x97674A,'right','m',8,4)
        for x in (2.258,7.601,8.028):
            ring((x,2.332,1.68),.027,.007,0x989A83,'right','m',9,4)
    # Retain the original source strap geometry; split only five actually graspable members at their own true ceiling pivots.
    # The original 1291 grip previously swayed an entire unrelated group. It now moves its real selected ring.
    grasp={(0,1):'0153',(4,-1):'1441',(8,1):'1651',(13,-1):'1751',(7,1):'1291'}
    for idx in range(4):
        with part(KIT,'Straps'+str(idx),(0,2.345,0),['wg2b-0252','wg2b-1291','wg2b-1441','wg2b-1651','wg2b-1751']):
            for k in range(16):
                for s in (-1,1):
                    if (k+(s+1))%4!=idx or (k,s) in grasp:continue
                    strap(3.071+k*.45,2.345,2.6+s*.422,AMBER if (k+s)%3 else YELLOW)
            if idx==2:
                for x in (2.258,7.601,8.028):strap(x,2.332,1.68,AMBER)
    for (k,s),source in grasp.items():
        x,z=3.071+k*.45,2.6+s*.422
        with part(KIT,'Strap_'+source,(x,2.345,z),['wg2b-'+source]):
            strap(x,2.345,z,AMBER if (k+s)%3 else YELLOW)
def strap(x,y,z,color):
    # D-shaped moulded handle below a two-layer, worn woven sling.
    for t in (-1,1):
        box(x+t*.005,y-.074,z,.006,.147,.033,0xAD845F)
    box(x,y-.144,z,.041,.023,.056,0x686D62)
    pts=[(x,y+v,z+u) for u,v in ((-.013,-.153),(-.044,-.198),(-.072,-.241),(-.07,-.271),(-.052,-.278),(.055,-.278),(.069,-.268),(.071,-.239),(.018,-.153))]
    pipe(pts,.0118,color,'m',6,True)
    rod((x,y-.278,z-.049),(x,y-.278,z+.049),.0125,blend(color,CREAM,.32),'m',7)
    pipe([(x+.009,y-.114,z+.012),(x+.014,y-.126,z+.015),(x+.014,y-.143,z+.018)],.0015,RAG,'m',3)

def net(point,cols,rows,cord,material=0xD6BE84):
    """Opposing diagonal courses change in depth as a loaded hammock sags."""
    for sign in (-1,1):
        for start in range(-rows,cols+rows+1,2):
            pts=[]
            for j in range(rows+1):
                i=start+j*sign
                if not 0<=i<=cols:continue
                x,y,z=point(i/cols,j/rows)
                pts.append((x,y+cord*sign*.39,z+cord*sign*.4))
            if len(pts)>1:pipe(pts,cord,material,'m',4)
def baggage():
    with part(KIT,'Hammock',tags=['wg2b-1154','wg2b-1301']):
        def top(u,v):
            return (4.035+1.503*u,2.075-.054*min(1,sin(pi*u)*1.35)*min(1,sin(pi*v)*2.65),3.085+.565*v)
        def front(u,v):
            return (4.035+1.503*u,2.075+v*.187+.019*sin(pi*u)-.05*v*sin(pi*u),3.085-.04*sin(pi*u)*sin(pi*v))
        net(top,24,9,.0042)
        net(front,24,3,.0042,0xCAAF7A)
        for z in (3.077,3.653):
            rope=[(4.036+i*.075,2.079+.018*sin(i*pi/20),z) for i in range(21)]
            pipe(rope,.012,0x926F43,'m',7)
            for x in (4.033,5.54):
                post(x,z,2.061,.512,.012,0x907756)
                post(x,z,2.55,.023,.04,SILVER,'trim')
                ring((x,2.09,z),.032,.008,BRASS,'front','trim',9,5)
                for k in range(3):post(x,z,2.113+.014*k,.013,.022,RAG)
        pipe([front(i/15,1) for i in range(16)],.013,0xB09563)
        for x in (4.035,5.538):
            rod((x,2.076,3.076),(x,2.076,3.654),.019,SILVER,'trim')
        for j in range(5):
            p=top(.155+j*.164,.02)
            pipe([p,add(p,(.022,-.04,-.016)),add(p,(.037,-.058,-.07)),add(p,(.035,-.085,-.083))],.002,0xC5A465,'m',4)
    with part(KIT,'OverheadCase',(4.78,2.032,3.367)):
        panel((4.783,2.147,3.378),.637,.264,.337,RED,.063)
        frame((4.783,2.147,3.201),.594,.226,.014,.026,0xBE4736,rr=.034)
        panel((4.784,2.145,3.182),.215,.128,.04,0xC76C42,.02)
        sheet((4.784,2.145,3.156),.183,.106,'card',n='back')
        for side in (-1,1):
            x=4.783+side*.207
            panel((x,2.149,3.378),.039,.302,.359,0x713F30,.01)
            panel((x,2.207,3.189),.062,.044,.023,0xCDA776,.01)
        pipe([(4.713,2.271,3.378),(4.72,2.325,3.378),(4.867,2.325,3.378),(4.878,2.273,3.378)],.014,INK)
    parts[-1].location.z+=.024
    with part(KIT,'SidePocket',tags=['wg2b-1551']):
        # Clear wheelchair bay under the rail, with bundled handles and loose cord.
        panel((6.105,.82,3.695),1.448,.544,.07,0xBAC6BA,.046)
        rod((5.461,1.052,3.517),(6.775,1.052,3.517),.026,SILVER,'trim')
        for x in (5.489,6.747):
            rod((x,1.054,3.511),(x,1.054,3.714),.032,0x677F79)
        def pocket(u,v):
            t=sin(pi*u)
            return (5.686+.821*u,.57+.389*v+.069*(1-v)*(1-t)-.034*v*t,3.642-.197*t*(.45+.55*sin(pi*v*.779)))
        net(pocket,18,9,.0048,0xAD875B)
        for s in (0,1):
            pipe([pocket(s,j/9) for j in range(10)],.015,0xA5774F)
            pipe([pocket(j/18,s) for j in range(19)],.013,0x73583F)
            p=pocket(s,1)
            pipe([p,(p[0],1.063,3.551),(p[0],1.081,3.511),(p[0],1.039,3.469),p],.009,0xA5845D)
            for i in range(3):rod((p[0],.97+i*.014,3.611),(p[0]+.017,.97+i*.014,3.623),.008,RAG)
        pipe([pocket(.995,.98),pocket(.954,.933),(6.422,.839,3.512),(6.38,.813,3.492),(6.391,.787,3.492)],.008,RAG)
    with part(KIT,'PocketGoods',(6.132,.809,3.564)):
        panel((6.046,.815,3.569),.261,.362,.037,0xAD8650,.024)
        sheet((6.046,.819,3.547),.237,.32,'paper',n='back')
        post(6.265,3.582,.661,.267,.051,0x5C968D,'m',11)
        post(6.265,3.582,.928,.037,.051,0x85B59E,'m',11,.021)
        post(6.265,3.582,.965,.028,.025,RED)
        post(6.265,3.582,.781,.064,.052,0xE0C897,'m',11)
def appliances():
    with part(CAB,'CoachTrim',tags=['wg2b-0501','wg2b-0952','wg2b-0552','wg2b-0554','wg2b-1655','wg2b-0202']):
        for s in (-1,1):
            for k in range(4):
                x=3.317+k*2.108;z=AXIS+s*.756
                lamp(x,2.538,z,1.582)
                # Original grilles at y=2.545 intersect the existing service duct (bottom y=2.355).
                # Recover only the intended adjustable bank, mounting its unchanged housing shape
                # and fasteners to the *underside* of the original duct instead of concealing it.
                if s==1 and k==1:
                    panel((x,2.345,AXIS+1.04),1.813,.151,.042,0x758078,.024,'m','down')
                    for b in (-1,1):bolt((x+.868*b,2.322,AXIS+1.04),.012,'down',BRASS)
                else:
                    panel((x,2.545,AXIS+s*.952),1.813,.151,.042,0x758078,.024,'m','down')
                    for j in range(4):box(x,2.518,AXIS+s*(.91+j*.028),1.692,.026,.015,0xA4B2A1)
                    for b in (-1,1):bolt((x+.868*b,2.522,AXIS+s*.949),.012,'down',BRASS)
        # Recessed paired speakers, cable shoulders, circular baffles and perforations.
        for s in (-1,1):
            x,z=2.651,AXIS+s*.349
            post(x,z,2.511,.061,.131,0x4A6364,'m',18)
            ring((x,2.509,z),.113,.011,0x92A69D,'down','trim',19,6)
            for j in range(-4,5):
                for k in range(-4,5):
                    if j*j+k*k<17:disk((x+j*.021,2.509,z+k*.021),.006,.006,0x14242B,'down','m',6)
        panel((2.465,2.308,AXIS),1.094,.281,.142,0x23393F,.049,'m','right',4)
        frame((2.537,2.308,AXIS),1.013,.231,.019,.013,0x788C84,'trim','right',.038)
        patch((2.551,2.308,AXIS),.961,.193,0x83A69C,'right','glass',.011)
        for s in (-1,1):
            post(2.46,AXIS+s*.391,2.425,.151,.019,0x354D53)
            bolt((2.541,2.312,AXIS+s*.524),.009,'right',BRASS)
        panel((2.465,2.061,AXIS),1.058,.211,.053,CREAM,.021,'m','right')
        sheet((2.493,2.061,AXIS),1.036,.183,'line',n='right',ma='foil')
        panel((2.218,2.427,1.694),.515,.297,.02,0xCCC9B4,.026)
        sheet((2.218,2.427,1.707),.431,.259,'map',ma='foil')
        sheet((6.129,2.572,2.599),1.519,.291,'line',n='down',ma='foil',cols=8,rows=3,
              bend=lambda u,v:(0,0,.02*max(0,(u-v-.79)/.21)**2))
        frame((6.143,.82,3.64),.907,.515,.021,.016,0x81938E,'trim','back',.033)
        sheet((6.143,.82,3.644),.862,.477,'map',n='back',ma='foil')
        # A second map at eye level, outside the net's silhouette.
        frame((8.465,1.686,3.728),.601,.376,.018,.031,0x82988E,'trim','back',.021)
        sheet((8.465,1.686,3.712),.569,.34,'map',n='back')
        patch((8.465,1.686,3.705),.57,.341,0xA9C5B5,'back','glass')
        for s in (-1,1):
            for t in (-1,1):bolt((8.465+s*.285,1.686+t*.17,3.711),.008,'back',RUST)
        # Passenger stop request and fare reader.
        panel((6.992,1.469,2.199),.108,.193,.088,0xE7B554,.029)
        sheet((6.992,1.422,2.245),.093,.063,'button')
        ring((6.992,1.502,2.246),.037,.006,INK)
        panel((2.835,1.248,1.877),.164,.213,.075,0x293D45,.031,'m','back')
        frame((2.835,1.248,1.839),.162,.214,.014,.013,0x617671,'trim','back',.031)
        rod((2.835,1.245,1.916),(2.854,1.24,1.838),.031,SILVER)
    for j in range(4):
        x,z=3.317+2.108,AXIS+.998+j*.028
        with part(KIT,'AirLouver'+str(j),(x,2.314,z),['wg2b-0552']):
            box(x,2.314,z,1.692,.026,.015,0xA4B2A1)
    with part(KIT,'Announcer',(2.539,2.308,AXIS)):
        sheet((2.539,2.308,AXIS),.945,.185,'inside',n='right',ma='screenA')
    with part(KIT,'RouteLight',(2.497,2.089,2.848)):
        disk((2.497,2.089,2.848),.014,.014,RED,'right','glow',13)
    with part(KIT,'RequestBell',(6.992,1.502,2.25),['wg2b-0551']):
        rod((6.992,1.502,2.246),(6.992,1.502,2.274),.033,RED)
    with part(KIT,'Validator',(2.835,1.248,1.834),['wg2b-0004']):
        sheet((2.835,1.248,1.834),.133,.188,'reader',n='back',ma='screenC')
    with part(KIT,'TransitCard',(2.837,1.154,1.635)):
        panel((2.837,1.154,1.635),.0856,.054,.002,CREAM,.004,'m','back')
        sheet((2.837,1.154,1.633),.084,.052,'card',n='back')
        sheet((2.837,1.154,1.637),.084,.052,'card')
    parts[-1].hide_render=True
    with part(KIT,'Curtain',(10.017,1.668,3.698),['wg2b-1755']):
        rod((10.019,2.248,3.683),(11.312,2.248,3.683),.013,SILVER,'trim')
    with part(KIT,'Pleats',(10.046,1.638,3.671)):
        for i in range(9):
            ring((10.124+i*.144,2.251,3.683),.023,.004,0xBD935C,'right','m',10,4)
        for s in (-1,1):
            sheet((10.696,1.707,3.659),1.301,1.073,'fabric',0xBC7F48,'back','print',36,4,
                  bend=lambda u,v:(0.,.009*sin(u*9*pi)*(1-v),.033*sin(u*17*pi)+s*.001),reverse=s==-1)
def build():
    chassis()
    glazing()
    cabin()
    appliances()
    baggage()
