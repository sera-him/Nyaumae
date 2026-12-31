"""Blender 4.3+; blender -b -t 2 -P source/build.py -- /absolute/output/assets. No deps; XY floor, Z up, front -Y."""
import bpy,sys,math,os
from pathlib import Path
from mathutils import Vector
from math import sin,cos,pi
OUT=Path(sys.argv[sys.argv.index('--')+1]).resolve()
OUT.mkdir(parents=True,exist_ok=True)
def lin(c):return c/12.92 if c<.04045 else ((c+.055)/1.055)**2.4
def mat(name,h,rough=.55,metal=0):
    s=tuple(lin(int(h[i:i+2],16)/255) for i in (0,2,4))+(1.,)
    m=bpy.data.materials.new(name);m.use_nodes=True;m.diffuse_color=s;p=m.node_tree.nodes.get('Principled BSDF')
    for n,v in [('Base Color',s),('Roughness',rough),('Metallic',metal)]:p.inputs[n].default_value=v
    return m
def reset():
    global mats
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mats={k:mat(k,*v) for k,v in {
        'oak':('B88861',.53),'grain':('AA7C56',.57),'edge_wear':('C49973',.54),'oak_edge':('765840',.47),'cream':('DDD9C8',.62),'teal':('557C78',.52),'deep':('354D4D',.68),
        'iron':('70756C',.45,.65),'nickel':('A8AEAA',.29,.74),'brass':('AE8D57',.42,.6),
        'paper':('EAE3C8',.89),'paper_edge':('CCBFA3',.9),'ink':('516A6D',.88),'red':('AE6556',.73),'jade':('709287',.78),
        'blue':('738DA1',.81),'linen':('A49D89',.99),'straw':('C99D60',.93),'water':('668E94',.22,.2),'rubber':('434949',.9)}.items()}
    s=bpy.context.scene;s.render.fps=24;s.frame_start=1;s.frame_end=25
    bpy.context.preferences.filepaths.save_version=0
class Part:
    def __init__(self,name,parent=None,origin=(0,0,0)):
        self.name=name;self.p=parent;self.origin=origin;self.v=[];self.fs=[];self.mm=[]
    def poly(self,rings,material,caps=True):
        n=len(rings[0]);base=len(self.v)
        for row in rings:self.v+=list(row)
        def face(f):self.fs.append(f);self.mm.append(material)
        if caps:face(tuple(base+i for i in range(n-1,-1,-1)))
        for k in range(len(rings)-1):
            for i in range(n):j=(i+1)%n;a=base+k*n;face((a+i,a+j,a+n+j,a+n+i))
        if caps:face(tuple(base+(len(rings)-1)*n+i for i in range(n)))
    def box(self,x,y,z,w,d,h,material,r=.002):
        r=min(r,w*.18,d*.18,h*.22);rings=[]
        for dz,dd in [(-h/2,r*.5),(-h/2+r*.52,0),(h/2-r*.52,0),(h/2,r*.5)]:
            a=w/2-dd;b=d/2-dd;t=r
            rings.append([(x+i,y+j,z+dz) for i,j in [(-a+t,-b),(a-t,-b),(a,-b+t),(a,b-t),(a-t,b),(-a+t,b),(-a,b-t),(-a,-b+t)]])
        self.poly(rings,material)
    def turn(self,x,y,rz,material,n=20,ends=True):
        self.poly([[(x+r*cos(2*pi*i/n),y+r*sin(2*pi*i/n),z) for i in range(n)] for z,r in rz],material,ends)
    def rod(self,a,b,rad,material,n=8):
        a,b=Vector(a),Vector(b);v=(b-a).normalized();u=v.cross(Vector((0,0,1)) if abs(v.z)<.8 else Vector((0,1,0))).normalized();w=v.cross(u)
        self.poly([[tuple(p+rad*(u*cos(2*pi*i/n)+w*sin(2*pi*i/n))) for i in range(n)] for p in [a,b]],material)
    def path(self,pts,r,material,n=7):
        for a,b in zip(pts,pts[1:]):self.rod(a,b,r,material,n)
    def build(self):
        mesh=bpy.data.meshes.new(self.name);mesh.from_pydata(self.v,[],self.fs);mesh.update();obj=bpy.data.objects.new(self.name,mesh)
        bpy.context.collection.objects.link(obj);obj.parent=self.p;obj.location=self.origin
        keys=list(dict.fromkeys(self.mm))
        for k in keys:mesh.materials.append(mats[k])
        for f,k in zip(mesh.polygons,self.mm):f.material_index=keys.index(k)
        return obj
def empty(name,origin=(0,0,0),parent=None):
    o=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(o);o.parent=parent;o.location=origin;return o
def anim(o,axis,start,end,name):
    for fr,a in [(1,start),(8,start+(end-start)*.2),(18,start+(end-start)*.8),(25,end)]:
        o.rotation_euler[axis]=math.radians(a);o.keyframe_insert(data_path="rotation_euler",frame=fr)
    o.animation_data.action.name=name;bpy.context.scene.frame_set(1)
def book(m,x,y,z,w,d,h,c):
    m.box(x,y,z+.0015,w,d,.003,c);m.box(x,y,z+h*.5,w-.005,d-.004,h-.003,'paper_edge')
    m.box(x,y,z+h-.001,w+.002,d+.001,.002,c);m.box(x-w*.47,y,z+h*.5,.009,d+.002,h,c)
def thermos(m,x,y,z,r,h,office=False):
    m.turn(x,y,[(z,r*.86),(z+h*.025,r),(z+h*.06,r),(z+h*.077,r*.96),(z+h*.70,r*.98),(z+h*.78,r*.88),(z+h*.80,r*.56),(z+h*.85,r*.56)],'teal' if office else 'nickel')
    m.turn(x,y,[(z+h*.79,r*.61),(z+h*.82,r*.66),(z+h*.855,r*.61),(z+h*.86,r*.55)],'brass')
    m.turn(x,y,[(z+h*.855,r*.62),(z+h*.875,r*.7),(z+h*.985,r*.70),(z+h,r*.59)],'cream' if office else 'deep')
    for j in [.105,.135,.66]:m.turn(x,y,[(z+h*j,r*.995),(z+h*(j+.011),r*.997)],'nickel')
    if office:
        m.path([(x+r*.7,y,z+h*.73),(x+r*1.35,y,z+h*.73),(x+r*1.55,y,z+h*.64),(x+r*1.5,y,z+h*.35),(x+r*1.25,y,z+h*.29),(x+r*.92,y,z+h*.32)],r*.125,'deep')
        for j in range(5):
            a=-1.68+j*.052
            m.rod((x+r*.987*cos(a),y+r*.987*sin(a),z+h*(.40+j*.01)),(x+r*.987*cos(a+.16),y+r*.987*sin(a+.16),z+h*(.43+j*.01)),.00065,'cream',5)
def desk():
    root=empty('E0062_Lectern');root['wg2b']='wg2b-0062';root['canon']='candidate'
    a=Part('D62_Carcass',root);b=a.box
    b(0,0,.790,1.10,.60,.038,'oak',.011);b(0,0,.768,1.085,.587,.016,'oak_edge',.008)
    for xx in [-.485,.485]:
        b(xx,.006,.395,.033,.48,.728,'teal',.007)
        for yy in [-.185,.185]:b(xx,yy,.034,.058,.066,.059,'rubber')
    b(0,.213,.496,.955,.028,.402,'cream');b(0,.223,.241,.956,.041,.065,'teal')
    for x in [-.45,.45]:
        for z in [.67,.42]:a.rod((x,.23,z),(x,.234,z),.005,'iron')
    b(.282,-.025,.719,.37,.429,.034,'oak_edge');b(.282,-.195,.674,.373,.315,.054,'deep')
    b(.282,-.365,.68,.38,.021,.076,'oak',.006)
    a.path([(.229,-.381,.687),(.229,-.397,.686),(.327,-.397,.686),(.327,-.382,.686)],.005,'nickel')
    # Sparse laminated oak grain follows the long axis and runs under, not over, desk objects.
    for j in range(19):
        x=-.515+.04*((7*j)%6);y=-.277+j*.029;length=.19+.074*((j*5)%8)
        pts=[(x+length*k/7,y+.0018*sin(k*.9+j*2.7)+.0013*sin(k*.6-j),.80915) for k in range(8)]
        a.path(pts,.00052 if j%4 else .00068,'grain',4)
    for j in range(5):a.rod((-.445+j*.142,-.297,.806),(-.426+j*.142,-.297,.806),.0007,'edge_wear',5)
    a.path([(.411,.187,.73),(.422,.19,.53),(.365,.18,.36),(.391,.184,.125),(.466,.19,.026),(.52,.204,.018)],.007,'rubber');a.build()
    p=Part('D62_DeskObjects',root);s=.811
    book(p,-.384,.135,s,.204,.151,.018,'teal');book(p,-.388,.129,s+.019,.19,.145,.013,'jade');book(p,-.384,.13,s+.032,.191,.15,.012,'paper')
    book(p,-.376,-.044,s,.192,.145,.014,'blue');book(p,-.37,-.042,s+.014,.187,.143,.013,'red');book(p,-.376,-.049,s+.027,.19,.139,.011,'jade')
    for j in range(5):p.box(-.381-j*.0007,.13+j*.01,s+.044,.065,.0011,.0007,'ink',0)
    book(p,.127,.167,s,.173,.198,.017,'blue')
    for j in range(4):p.box(.11,.137+j*.019,s+.018,.058,.001,.001,'cream',0)
    p.box(-.102,.197,s+.017,.117,.07,.032,'teal');p.box(-.101,.198,s+.033,.109,.063,.004,'deep')
    for i in range(6):p.rod((-.145+i*.015,.177,s+.038),(-.145+i*.015,.218-i*.001,s+.038),.005,'paper' if i!=2 else 'straw',10)
    p.box(-.198,.145,s+.009,.081,.042,.018,'linen');p.box(-.198,.145,s+.023,.076,.04,.013,'oak_edge')
    thermos(p,.406,.17,s,.036,.172);p.build()
    p=Part('D62_RollbookBase',root);p.box(.112,-.11,s+.003,.315,.203,.006,'red')
    for x in [.034,.19]:p.box(x,-.11,s+.009,.151,.195,.009,'paper')
    p.box(.112,-.11,s+.014,.005,.198,.007,'paper_edge')
    for j in range(7):p.box(.19,-.175+j*.02,s+.0148,.136,.0008,.0005,'ink',0)
    for j in [0,.032,.064,.097,.132]:p.box(.123+j,-.11,s+.0148,.0008,.145,.0005,'ink',0)
    for j in range(3):p.rod((.15,-.167+j*.04,s+.0155),(.157,-.16+j*.04,s+.0155),.0008,'red',4)
    p.build()
    h=empty('D62_RollPagePivot',(.112,-.11,s+.019),root)
    p=Part('D62_RollPage',h);p.box(.075,0,.0005,.15,.187,.001,'paper')
    for j in range(9):p.box(.075,-.078+j*.018,.0015,.133,.0009,.0006,'ink',0)
    for j in [0,.031,.061,.094,.132]:p.box(.009+j,0,.0015,.0008,.156,.0006,'ink',0)
    for j in range(4):p.rod((.05,-.061+j*.036,.002),(.054,-.057+j*.036,.002),.0009,'red',4)
    p.build();anim(h,1,0,-167,'TurnOneRegisterLeaf')
def cupboard():
    root=empty('E0109_JanitorCupboard');root['wg2b']='wg2b-0109';root['canon']='candidate'
    p=Part('C109_CabinetFrame',root);b=p.box
    b(0,.017,.058,.806,.41,.075,'deep');b(0,0,.104,.853,.432,.025,'teal')
    for xx in [-.414,.414]:b(xx,.004,.568,.024,.426,.935,'jade')
    b(0,.209,.564,.828,.023,.932,'teal');b(0,0,1.044,.868,.459,.03,'oak')
    b(.17,.006,.764,.464,.382,.024,'jade');b(-.066,.01,.56,.014,.385,.9,'jade');p.build()
    # Two partly-open hinged doors; left is the working leaf, shown from front.
    h=empty('C109_LeftHinge',(-.418,-.217,.105),root);p=Part('C109_LeftDoor',h)
    p.box(.173,0,.46,.345,.021,.919,'teal');p.box(.173,-.013,.512,.281,.008,.732,'jade',.008)
    p.path([(.285,-.01,.54),(.285,-.041,.54),(.285,-.041,.64),(.285,-.01,.64)],.006,'brass')
    for z in [.105,.785]:p.turn(.003,-.012,[(z,.011),(z+.082,.011)],'nickel',10)
    p.build();anim(h,2,-20,-105,'SwingCleaningDoor')
    h=empty('C109_RightDoorRest',(.41,-.217,.105),root);h.rotation_euler.z=math.radians(66)
    p=Part('C109_RightDoor',h);p.box(-.234,0,.46,.465,.021,.918,'teal');p.box(-.234,-.013,.511,.396,.008,.73,'jade')
    p.path([(-.385,-.012,.54),(-.385,-.043,.54),(-.385,-.043,.64),(-.385,-.012,.64)],.006,'brass');p.build()
    p=Part('C109_BroomMopDustpan',root)
    p.rod((-.316,.024,.245),(-.239,.097,.982),.011,'oak');p.box(-.32,.02,.227,.146,.051,.049,'oak_edge')
    for j in range(20):p.rod((-.384+j*.0063,.02,.216),(-.409+j*.009,.01+.002*(j%4),.127+(j%3)*.002),.0046,'straw',5)
    p.rod((-.172,.036,.232),(-.133,.135,.97),.01,'nickel');p.box(-.173,.029,.226,.091,.035,.027,'deep')
    for j in range(12):p.path([(-.214+j*.0075,.027,.222),(-.215+j*.008,.035+.014*sin(j),.154),(-.22+j*.008,.014,.122)],.0052,'linen',5)
    p.box(.148,.015,.126,.171,.138,.015,'red');p.box(.148,.078,.158,.171,.01,.071,'red')
    for xx in [.064,.232]:p.box(xx,.017,.146,.009,.133,.044,'red')
    p.rod((.148,.076,.165),(.173,.117,.58),.007,'nickel')
    p.build()
    p=Part('C109_BucketsAndRags',root)
    def bucket(x,y,z,r,h,out):
        p.turn(x,y,[(z,r*.72),(z+.015,r*.74),(z+h*.93,r),(z+h,r*1.025),(z+h+.007,r*.99),(z+h*.96,r*.94),(z+.01,r*.66)],out,24)
        p.turn(x,y,[(z+h*.48,r*.825),(z+h*.49,r*.827)],'water',24)
        p.path([(x+r*.97*cos(t),y+.015*sin(t),z+h*.85+r*sin(t)) for t in [i*pi/13 for i in range(14)]],.0027,'nickel')
    bucket(.294,-.008,.115,.087,.166,'blue');bucket(.645,-.09,0,.114,.206,'teal')
    for k,c in enumerate(['linen','cream','blue']):p.box(-.17+k*.003,.036,1.067+k*.011,.203-k*.011,.133,.011,c)
    for j in range(8):p.box(-.246+j*.022,-.028,1.093,.002,.006,.009,'cream',0)
    p.box(.234,.065,1.076,.132,.086,.036,'jade');p.box(.234,.065,1.098,.137,.09,.009,'paper')
    for j in range(3):p.box(.216,.04+j*.011,1.104,.067,.001,.001,'ink',0)
    p.build()
def office():
    r=empty('E0264_OfficeTeaSet');r['wg2b']='wg2b-0264';r['canon']='candidate';p=Part('T264_FlaskAndMug',r)
    thermos(p,-.087,.021,.003,.071,.295,True)
    p.turn(.087,-.028,[(.002,.035),(.007,.038),(.085,.047),(.092,.047),(.092,.043),(.086,.042),(.014,.032)],'cream',24)
    p.turn(.087,-.028,[(.075,.041),(.076,.041)],'oak_edge',24)
    p.path([(.126,-.026,.071),(.146,-.026,.077),(.157,-.026,.064),(.155,-.026,.041),(.143,-.026,.032),(.126,-.026,.036)],.004,'cream')
    p.build();p=Part('T264_LessonNotes',r);book(p,.14,.118,0,.142,.16,.014,'blue')
    for i in range(4):p.box(.124,.113+i*.012,.015,.042-.004*i,.0008,.0007,'cream',0)
    p.build()
for id,fn in [('0062',desk),('0109',cupboard),('0264',office)]:
    reset();fn();bpy.context.scene.frame_set(1);fname='E-'+id
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT/(fname+'.blend')),compress=True)
    bpy.ops.export_scene.gltf(filepath=str(OUT/(fname+'.glb')),export_format='GLB',export_extras=True,export_yup=True,export_animation_mode='ACTIVE_ACTIONS',export_apply=False)

