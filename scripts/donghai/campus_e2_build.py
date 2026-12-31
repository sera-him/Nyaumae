"""Blender 4.3+ original specific campus component geometry, using E1 as pinned helper dependency.
blender -b -t 2 -P source/build.py -- E1/source/build.py output/assets graphics
"""
import sys,pathlib,math,os
from math import sin,cos,pi
from mathutils import Vector
import bpy
args=sys.argv[sys.argv.index('--')+1:];E1=pathlib.Path(args[0]);OUT=pathlib.Path(args[1]);ART=pathlib.Path(args[2])
# Pull only the tested mesh/parts helpers from E1, never execute its products or change them.
src=E1.read_text();exec(src[src.index('import bpy'):src.index("for id,fn in [('0062',desk)")].replace("OUT=Path(sys.argv[sys.argv.index('--')+1]).resolve()","OUT=Path(sys.argv[sys.argv.index('--')+2]).resolve()"));OUT=pathlib.Path(args[1]);OUT.mkdir(parents=True,exist_ok=True)
def extras():
    global mats
    for k,c,r,m in [('cork','967453',.95,0),('mint','C7D8CD',.6,0),('darkred','8B332F',.48,0),('silver','ADC0BC',.31,.63),('tire','343A39',.91,0),('tread','60605B',.85,0),('mesh','BEC5A8',.9,0),('rust','895C47',.7,.4),('white','EBEBDD',.42,0),('flow','86C8D3',.23,.1),('shade','D7D5BD',.54,0),('warm','FFF0BD',.32,0)]:
        mats[k]=mat(k,c,r,m)
    glow=mats['warm'].node_tree.nodes.get('Principled BSDF');glow.inputs['Emission Color'].default_value=(.95,.71,.32,1);glow.inputs['Emission Strength'].default_value=0
    m=mats['glass']=mat('glass','CDE2DF',.17,0);m.node_tree.nodes.get('Principled BSDF').inputs['Alpha'].default_value=.25;m.surface_render_method='DITHERED'
def root(name,ids):
    a=empty(name);a['sourceIds']=','.join('wg2b-'+i for i in ids);a['canon']='candidate';return a
def sign(parent,name,tex,x,y,z,w,h):
    mesh=bpy.data.meshes.new(name);mesh.from_pydata([(x-w/2,y,z-h/2),(x+w/2,y,z-h/2),(x+w/2,y,z+h/2),(x-w/2,y,z+h/2)],[],[(0,1,2,3)]);mesh.update()
    uv=mesh.uv_layers.new();uvs=[(0,0),(1,0),(1,1),(0,1)]
    for li in mesh.polygons[0].loop_indices:uv.data[li].uv=uvs[mesh.loops[li].vertex_index]
    ob=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(ob);ob.parent=parent
    m=bpy.data.materials.get('Print_'+tex)
    if not m:
        m=bpy.data.materials.new('Print_'+tex);m.use_nodes=True;n=m.node_tree.nodes.new('ShaderNodeTexImage');n.image=bpy.data.images.load(str((ART/(tex+'.png')).resolve()),check_existing=True);n.image.pack()
        q=m.node_tree.nodes.get('Principled BSDF');q.inputs['Roughness'].default_value=.84;m.node_tree.links.new(n.outputs['Color'],q.inputs['Base Color'])
    mesh.materials.append(m);return ob
def wheel(m,x,y,z,r,rotate=0):
    # wheel lies in XZ plane; tread, rims and individual spokes.
    def rr(rad,c,th):m.path([(x+rad*cos(i*2*pi/32),y,z+rad*sin(i*2*pi/32)) for i in range(33)],th,c,6)
    rr(r,'tire',.021);rr(r-.034,'silver',.006)
    for i in range(14):
        a=2*pi*i/14;m.rod((x,y,z),(x+(r-.03)*cos(a),y,z+(r-.03)*sin(a)),.0016,'silver',5)
    m.rod((x,y-.051,z),(x,y+.051,z),.012,'deep')
def bicycle(p,x,y,z,col):
    # local wheels side-on along X. Full realistic mechanical silhouette.
    a=(x-.48,y,z+.30);b=(x+.48,y,z+.30);bb=(x-.06,y,z+.36);seat=(x-.19,y,z+.76);head=(x+.33,y,z+.76)
    for o in [a,b]:wheel(p,*o,.30)
    for u,v in [(a,seat),(a,bb),(bb,seat),(seat,head),(head,bb),(head,b)]:p.rod(u,v,.016,col,8)
    p.rod(seat,(seat[0],y,z+.88),.016,'silver');p.box(seat[0]-.036,y,z+.91,.188,.112,.055,'tire')
    p.rod(head,(x+.36,y,z+.94),.014,'silver');p.path([(x+.36,y-.21,z+.96),(x+.36,y-.13,z+.94),(x+.36,y+.13,z+.94),(x+.36,y+.21,z+.96)],.016,'deep')
    p.rod((bb[0],y-.08,bb[2]),(bb[0],y+.08,bb[2]),.009,'iron')
    for q in [-1,1]:p.rod((bb[0],y+q*.068,bb[2]),(bb[0]+q*.105,y+q*.068,bb[2]+q*.028),.008,'iron');p.box(bb[0]+q*.105,y+q*.10,bb[2]+q*.028,.12,.045,.022,'tire')
    p.path([(x-.49+.29*cos(i*pi/18),y,z+.31+.30*sin(i*pi/18)) for i in range(19)],.017,'jade')
    for s in [-1,1]:p.rod((x-.75,y+s*.068,z+.54),(x-.43,y+s*.068,z+.84),.005,'silver')
    p.box(x-.50,y,z+.664,.36,.144,.032,'silver');p.box(x-.54,y,z+.74,.22,.135,.105,'red' if col=='teal' else 'blue')
    p.path([(x-.17,y-.026,z+.78),(x-.25,y-.10,z+.64),(x-.08,y-.10,z+.61),(x-.08,y-.03,z+.70)],.008,'darkred')
def bulletin():
    r=root('Bulletin',['0013']);p=Part('BulletinFrame',r)
    p.box(0,.025,1.26,2.02,.071,1.20,'oak_edge',.013);p.box(0,-.016,1.26,1.93,.02,1.11,'cork')
    for x in [-.96,.96]:
        p.box(x,0,.83,.055,.082,1.66,'teal');p.box(x,.02,.032,.19,.42,.062,'iron')
    p.box(0,.007,1.88,2.11,.18,.060,'teal')
    for k,(name,x,z,h) in enumerate([('art',-.68,1.53,.38),('music',-.15,1.52,.39),('sports',.41,1.52,.36),('reading',-.46,1.02,.34),('craft',.49,1.015,.38)]):
        # Real paper layers behind each independently focusable image.
        p.box(x+.019,-.031,z-.021,.46,.013,h+.02,'paper_edge')
        p.box(x,-.04,z,.43,.007,h,'paper')
        p.box(x+.206,-.045,z-h*.48,.021,.012,.026,'paper_edge')
        for s in [-1,1]:p.rod((x+s*.11,-.053,z+h*.45),(x+s*.11,-.06,z+h*.45),.007,'red' if k%2 else 'brass',8)
        sign(r,'Poster_'+name,name,x,-.046,z,.416,h-.008)
    p.build()
def directional():
    r=root('ClassDirection',['0459']);p=Part('DirectionRail',r)
    for z in [-.15,.15]:
        p.box(0,0,1.48+z,.70,.038,.265,'jade',.008)
        for x in [-.324,.324]:p.rod((x,-.019,1.48+z),(x,-.024,1.48+z),.008,'nickel')
    sign(r,'DirectionClass','arrow_class',0,-.021,1.63,.62,.235);sign(r,'DirectionGym','arrow_gym',0,-.021,1.33,.62,.235);p.build()
def slogan():
    r=root('QuietCorridor',['0309']);p=Part('QuietBoard',r);p.box(0,0,1.86,1.05,.036,.41,'oak_edge');p.box(0,-.018,1.86,.998,.009,.365,'cream')
    sign(r,'QuietPrint','duty',0,-.025,1.86,.965,.34);p.build()
def fixture(p,x,y,z,r=.071):
    p.box(x,y,z+.02,.31,.15,.043,'teal',.006);p.turn(x,y,[(z-.073,r*.95),(z-.022,r),(z,r*.76)],'nickel',20)
def grade():
    r=root('GradePlateLamp',['1206']);p=Part('LampHousing',r)
    p.box(0,0,0,.34,.09,.068,'teal');p.path([(-.113,-.012,0),(-.113,-.125,.018),(.113,-.125,.018),(.113,-.012,0)],.012,'iron')
    p.box(0,-.118,-.007,.27,.082,.04,'nickel',.006);p.build()
    p=Part('GradeGlow',r);p.box(0,-.127,-.035,.236,.069,.019,'warm',.006);p.build()
def fire():
    r=root('FireBox',['1008']);p=Part('RedRecessInsert',r)
    for x in [-.30,.30]:p.box(x,0,.48,.035,.22,.96,'darkred')
    for z in [.015,.945]:p.box(0,0,z,.61,.22,.030,'darkred')
    p.box(0,.105,.48,.58,.016,.91,'red');p.box(0,-.120,.019,.654,.027,.040,'darkred');p.box(0,-.120,.948,.654,.027,.040,'darkred')
    for x in [-.310,.310]:p.box(x,-.120,.48,.041,.027,.995,'darkred')
    # Real frame aperture, not slab of red. Opening sight panel.
    p.box(0,-.14,.822,.55,.015,.25,'darkred');p.box(0,-.144,.19,.55,.016,.245,'darkred')
    for x in [-.27,.27]:p.box(x,-.14,.505,.023,.025,.42,'darkred')
    p.box(.23,-.164,.35,.08,.025,.026,'silver')
    # hose coil on shelf behind closed glass, only observation
    for k in range(4):
        rr=.15-.023*k;p.path([(rr*cos(2*pi*j/36),.028,.52+rr*sin(2*pi*j/36)) for j in range(37)],.012,'linen',6)
    p.rod((-.13,-.02,.28),(.13,-.02,.28),.018,'brass')
    p.box(0,-.15,.503,.50,.009,.42,'glass');sign(r,'FirePrint','fire',0,-.154,.828,.47,.30*.64);p.build()
def medical():
    r=root('MedicalBox',['0813']);p=Part('ClosedAidBox',r)
    p.box(0,0,.214,.48,.172,.428,'jade',.009);p.box(0,-.089,.214,.461,.025,.408,'cream',.012)
    p.box(.208,-.114,.214,.018,.021,.078,'iron')
    for z in [.07,.36]:p.rod((-.236,-.096,z),(-.236,-.096,z+.05),.006,'iron')
    sign(r,'AidPrint','firstaid',0,-.106,.24,.38,.202);p.build()
def escape():
    r=root('EscapeSign',['0214']);p=Part('GreenEscapeSign',r)
    p.box(0,0,.14,.63,.052,.285,'teal',.010);p.box(0,-.033,.14,.59,.014,.24,'mint')
    sign(r,'EscapeSample','out',0,-.042,.14,.57,.222);p.build()
def shoes(p,x,y,z,c):
    for dx in [-.057,.057]:
        xx=x+dx;p.box(xx,y,z+.018,.095,.181,.028,'tread',.012)
        p.turn(xx,y+.038,[(z+.032,.043),(z+.058,.043),(z+.085,.032)],c,12)
        p.box(xx,y-.033,z+.045,.078,.095,.043,c,.012)
        p.box(xx,y+.035,z+.087,.057,.037,.011,'deep')
        for k in range(3):p.rod((xx-.026,y-.041+k*.023,z+.067),(xx+.026,y-.041+k*.023,z+.067),.002,'cream')
def bench(p,x,y,w=1.72,cloth=False,h=.43):
    for dx in [-w*.43,w*.43]:
        for dy in [-.14,.14]:p.box(x+dx,y+dy,h*.48,.055,.055,h*.96,'teal',.006)
        p.box(x+dx,y,h*.40,.042,.35,.04,'deep')
    p.box(x,y,h-.045,w,.389,.064,'oak_edge')
    if cloth:
        p.box(x,y,h,w-.05,.363,.062,'blue',.014)
        for dx in [-.41,.0,.41]:p.box(x+dx,y,h+.032,.001,.31,.001,'linen',0)
    else:
        for iy in [-.128,0,.128]:p.box(x,y+iy,h,w,.118,.051,'oak',.008)
def change():
    r=root('ChangingBench',['0761','0861','0961']);p=Part('EntryShoeBench',r);bench(p,-.42,-.03,1.62,True)
    p.box(-.42,-.03,.119,1.54,.34,.037,'oak_edge')
    for x in [-.91,-.58,-.26,.07]:shoes(p,x,-.032,.141,'jade' if x<-.4 else 'blue')
    p.box(.77,.05,.598,.72,.433,1.196,'teal',.008)
    for k in range(4):p.box(.77,-.178,.162+k*.292,.66,.021,.26,'jade');p.box(.96,-.197,.162+k*.292,.123,.022,.028,'iron')
    for i in range(5):p.box(-.42,-.229,.46,1.33,.006,.006,'edge_wear',0)
    p.build()
def rest():
    r=root('GymWallRest',['0911']);p=Part('RestBench',r);bench(p,0,0,1.83,True)
    p.box(0,0,.14,1.73,.337,.028,'oak_edge')
    for x,c in [(-.51,'blue'),(.51,'red')]:
        shoes(p,x,0,.16,c);p.box(x,.07,.30,.201,.118,.11,'deep',.01)
        for s in [-1,1]:p.path([(x+s*.067,.005,.30),(x+s*.088,.09,.30),(x+s*.062,.138,.31)],.006,'linen')
    p.build()
def goal():
    r=root('PracticeGoal',['0913']);p=Part('GoalFrame',r)
    # Open mouth front -Y; actual sagged net behind, no solid wall.
    for x in [-1.50,1.50]:
        p.rod((x,0,0),(x,0,1.98),.034,'white',12);p.rod((x,0,1.98),(x,.94,1.64),.027,'silver');p.rod((x,.94,0),(x,.94,1.64),.027,'silver')
        p.rod((x,0,.039),(x,.94,.039),.027,'silver');p.box(x,0,.025,.19,.19,.05,'iron')
    p.rod((-1.50,0,1.98),(1.50,0,1.98),.034,'white',12)
    p.rod((-1.50,.94,1.64),(1.50,.94,1.64),.026,'silver')
    for k in range(11):
        z=k*.161
        p.path([(x,.94+.05*sin(pi*(x+1.50)/3)*sin(pi*z/1.64),z-.025*sin(pi*(x+1.50)/3)) for x in [-1.50+j*.30 for j in range(11)]],.003,'mesh',5)
        for x in [-1.50,1.50]:p.path([(x,j/5*.94,z+.04*sin(j/5*pi)) for j in range(6)],.003,'mesh',5)
    for k in range(21):
        x=-1.50+.15*k;p.path([(x,.94+.04*sin(pi*k/20)*sin(pi*j/10),j*.164) for j in range(11)],.003,'mesh',5)
        p.path([(x,.94*j/6,1.98-.34*j/6-.055*sin(j*pi/6)) for j in range(7)],.003,'mesh',5)
    for k in range(9):
        y=.94*k/8;p.path([(x,y,1.98-.34*y/.94-.035*sin((x+1.5)*pi/3)) for x in [-1.5+.3*i for i in range(11)]],.003,'mesh',5)
        for x in [-1.50,1.50]:p.rod((x,y,.04),(x,y,1.98-.34*y/.94),.003,'mesh',5)
    p.build()
    # Two separate stitched footballs behind mouth.
    q=Part('SpareBalls',r)
    for x in [-1.29,1.24]:
        q.turn(x,.68,[(.003,.024),(.027,.069),(.091,.09),(.151,.065),(.178,.012)],'white',24)
        for i in range(8):
            a=i*pi/4;q.path([(x+rad*cos(a+.12*sin(j)),.68+rad*sin(a+.12*sin(j)),z) for j,(z,rad) in enumerate([(.044,.078),(.086,.091),(.131,.075)])],.004,'deep',5)
    q.build()
def drinking():
    r=root('TrackRestAndWater',['0065']);p=Part('TrackBenchAndFountain',r)
    for x in [-1.72,0,1.72]:
        bench(p,x,0,1.42)
        for dx in [-.55,.55]:p.box(x+dx,0,.06,.22,.44,.11,'cream')
    thermos(p,-1.95,0,.457,.033,.15);thermos(p,1.89,.056,.457,.032,.13)
    p.box(3.0,0,.43,.47,.44,.863,'teal',.009)
    p.box(3,0,.89,.55,.50,.048,'nickel',.012)
    p.turn(3,0,[(.917,.16),(.927,.171),(.93,.153),(.901,.10),(.897,.035)],'silver',24)
    p.path([(3,.175,.923),(3,.175,1.096),(3,.10,1.16),(3,.035,1.126)],.015,'silver')
    p.box(3.15,-.242,.78,.13,.021,.064,'jade');p.build()
    h=empty('WaterFlowPivot',(3,.035,1.126),r);m=Part('WaterStream',h)
    m.path([(0,0,-.022),(0,-.005,-.083),(0,-.018,-.158),(0,-.033,-.211)],.006,'flow',8);m.build()
def shed():
    r=root('BikeShelter',['0064','0211','0866','0966']);p=Part('PostsRoofDrain',r)
    for x in [-1.98,0,1.98]:
        for y in [-.88,.88]:
            z=2.21-y*.10;p.box(x,y,z/2,.086,.086,z,'iron');p.box(x,y,.067,.21,.21,.134,'cream')
    for x in [-2.03,2.03,0]:
        p.rod((x,-1.04,2.39),(x,1.04,2.18),.037,'deep')
    for i in range(16):
        x=-2.05+i*.273;corners=[(x-.145,-1.08,2.385),(x+.145,-1.08,2.385),(x+.145,1.08,2.17),(x-.145,1.08,2.17)]
        p.poly([corners,[(a,b,c+.027) for a,b,c in corners]],'teal')
        p.rod((x,-1.08,2.435),(x,1.08,2.22),.012,'jade',8)
    p.rod((-2.17,1.1,2.16),(2.17,1.1,2.16),.034,'nickel');p.path([(2.06,1.1,2.16),(2.06,1.02,2.06),(2.06,1.02,.23),(2.02,1.30,.09)],.03,'silver')
    for i in range(7):
        x=-1.78+i*.58;p.path([(x,-.31,.02),(x,-.31,.72),(x,-.13,.81),(x,.13,.81),(x,.31,.72),(x,.31,.02)],.026,'iron')
        p.box(x,0,.04,.12,.72,.054,'cream')
    for i in range(13):
        for j in range(6):
            x=-2.12+i*.328;y=-1.07+j*.36;p.box(x,y,.004,.314,.344,.012,'cream' if (i+j)%3 else 'paper_edge',.002)
    for k in range(3):
        x=-1.62+1.62*k
        p.box(x,.87,1.09,.19,.10,.29,'deep');p.box(x,.80,1.06,.165,.04,.118,'cream')
        for s in [-1,1]:p.box(x+s*.033,.776,1.06,.009,.005,.026,'deep')
        sign(r,'ChargeNumber_'+str(k+1),'charge'+str(k+1),x,.808,1.205,.13,.113)
    p.build()
    q=Part('ParkedBikes',r)
    # park in rows visually in shelter, electronics not active. each locked stationary.
    for x,y,col in [(-1.28,-.45,'teal'),(.03,.23,'red'),(1.30,-.32,'blue')]:bicycle(q,x,y,.018,col)
    q.build()
def lamp(r,name,x,y,z):
    p=Part(name+'_Body',r);p.turn(x,y,[(z,.08),(z+.014,.10),(z+.024,.087)],'deep')
    p.path([(x,y,z+.02),(x,y,z+.16),(x+.025,y,z+.268),(x+.115,y,z+.305)],.013,'nickel');p.build()
    h=empty(name+'_Pivot',(x+.116,y,z+.306),r)
    m=Part(name+'_Shade',h);m.turn(0,0,[(-.081,.109),(-.06,.104),(-.019,.065),(.011,.024)],'jade',24,False);m.build()
    m=Part(name+'_Glow',h);m.turn(0,0,[(-.076,.079),(-.073,.08)],'warm',24);m.build();return h
def reading():
    r=root('ReadingTable',['0111','0762']);p=Part('ReadingSharedTable',r)
    p.box(0,0,.749,2.55,.86,.047,'oak',.009)
    for x in [-1.16,1.16]:
        for y in [-.35,.35]:p.box(x,y,.36,.067,.065,.72,'teal')
        p.box(x,0,.46,.06,.78,.055,'iron')
    for y in [-.81,.81]:bench(p,0,y,2.45)
    for i,x in enumerate([-0.83,0,.83]):
        book(p,x-.16,-.16,.775,.23,.177,.02,'blue' if i%2 else 'red')
        p.box(x-.16,.15,.782,.285,.207,.013,'paper');p.box(x-.16,.15,.792,.008,.207,.006,'paper_edge')
        for j in range(6):p.box(x-.16+.065,.087+j*.024,.79,.099,.001,.001,'ink',0)
        lamp(r,'SeatLamp'+str(i+1),x+.22,-.31,.775);lamp(r,'SeatLamp'+str(i+4),x+.22,.31,.775)
    p.build()
def returns():
    r=root('ReturnDeskLamp',['1258']);p=Part('ReturnDesk',r)
    p.box(0,0,.79,1.17,.58,.045,'oak',.008)
    for x in [-.54,.54]:p.box(x,0,.39,.037,.52,.77,'teal')
    p.box(0,.24,.45,1.02,.029,.45,'jade')
    book(p,-.28,0,.815,.28,.19,.022,'blue');book(p,-.19,-.17,.815,.192,.145,.012,'red')
    h=lamp(r,'ReturnLamp',.23,.06,.815);anim(h,1,-22,32,'AdjustReturnLampHead')
    p.build()
def student():
    r=root('AnonymousDutyStudent',['1672'])
    mats['skin']=mat('skin','CAA385',.77);mats['shadowSkin']=mat('shadowSkin','B38B70',.77);mats['hair']=mat('hair','423C39',.89)
    def ball(p,x,y,z,rx,ry,rz,mt):
        p.poly([[(x+rx*sin(t)*cos(2*pi*j/16),y+ry*sin(t)*sin(2*pi*j/16),z-rz*cos(t)) for j in range(16)] for t in [.08]+[k*pi/12 for k in range(1,12)]+[pi-.08]],mt)
    p=Part('DutyBody',r)
    # Small, neutral fictional school-uniform candidate, no existing named child.
    p.box(0,0,.92,.322,.185,.41,'mint',.035)
    for x in [-.085,.085]:
        p.path([(x,.01,.77),(x,0,.46),(x,.007,.107)],.061,'blue',12)
        p.box(x,-.046,.063,.126,.218,.107,'deep',.029)
        p.box(x,-.052,.015,.129,.221,.034,'tread',.008)
    p.box(0,-.047,.785,.311,.136,.047,'blue',.012)
    for x in [-.043,.043]:p.rod((x,-.091,1.079),(x*.65,-.092,.996),.004,'white')
    p.box(0,-.099,.93,.024,.003,.116,'white')
    ball(p,0,0,1.157,.066,.061,.075,'skin');ball(p,0,-.003,1.29,.129,.116,.153,'skin')
    ball(p,0,.033,1.355,.135,.114,.096,'hair')
    p.turn(0,.028,[(1.26,.126),(1.315,.133),(1.39,.113)],'hair',24,False)
    # front face is clear of the hair; small matte eyes only.
    for x in [-.043,.043]:ball(p,x,-.112,1.30,.01,.005,.013,'deep')
    ball(p,0,-.122,1.267,.012,.009,.021,'shadowSkin')
    p.rod((-.017,-.109,1.237),(.017,-.109,1.237),.002,'shadowSkin')
    for x in [-.128,.128]:ball(p,x,0,1.285,.025,.025,.04,'skin')
    p.path([(-.162,0,1.072),(-.218,-.013,.816),(-.213,-.026,.586)],.041,'mint',12);ball(p,-.213,-.026,.565,.041,.030,.050,'skin')
    p.build()
    a=empty('DutyShoulder',(.162,-.002,1.08),r);m=Part('DutyUpperArm',a);m.rod((0,0,-.013),(0,0,-.254),.043,'mint',14);ball(m,0,0,-.239,.043,.04,.04,'mint');m.build()
    b=empty('DutyElbow',(0,0,-.265),a);m=Part('DutyForearm',b);m.rod((0,0,.002),(0,0,-.198),.031,'mint',12);m.rod((0,0,-.18),(0,0,-.245),.028,'skin',12);ball(m,0,0,-.255,.032,.028,.048,'skin');m.build()
    m=Part('DutyEraser',r);m.box(0,0,0,.116,.055,.045,'oak_edge');m.box(0,-.032,0,.114,.014,.046,'linen');obj=m.build();obj.location=(.16,-.10,.57)
CASES=[('0013',bulletin),('0309',slogan),('0459',directional),('1206',grade),('1008',fire),('0813',medical),('0214',escape),('0761',change),('0911',rest),('0913',goal),('0065',drinking),('0064',shed),('0111',reading),('1258',returns),('1672',student)]
for id,func in CASES:
    reset();extras();func();scene=bpy.context.scene;scene.frame_set(1)
    path=OUT/('E2-'+id);bpy.ops.wm.save_as_mainfile(filepath=str(path)+'.blend',compress=True)
    bpy.ops.export_scene.gltf(filepath=str(path)+'.glb',export_format='GLB',export_extras=True,export_yup=True,export_animation_mode='ACTIVE_ACTIONS')

