"""Independent 0059 library-corner host; Blender 4.3. No original campus GLB edits.
blender -b -t 2 -P build.py -- verified_e1/source/build.py output/assets texture_dir
"""
import bpy,sys,math
from pathlib import Path
from math import pi,sin,cos
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:];base=Path(args[0]);OUT=Path(args[1]);ART=Path(args[2]);s=base.read_text()
exec(s[s.index('import bpy'):s.index("for id,fn in [('0062',desk)")].replace("OUT=Path(sys.argv[sys.argv.index('--')+1]).resolve()","OUT=Path(sys.argv[sys.argv.index('--')+2]).resolve()"))
OUT=Path(args[1]).resolve(); ART=Path(args[2]).resolve()
reset()
for n,c,r,m in [('wall','E6DCC6',.92,0),('lowerwall','758E86',.82,0),('tile','C8C3AE',.76,0),('tilealt','D8CCB6',.78,0),('roof','8D6851',.72,0),('glass','AECBC9',.19,0),('cork','B19A78',.87,0),('white','F5EFE2',.9,0),('paperblue','849E9F',.86,0),('basket','B59B67',.82,0),('lamp','F8ECC9',.42,0),('redbrown','866754',.68,0),('shade','576E68',.53,.17),('brightsilver','B9BEB8',.34,.65)]:
    mats[n]=mat(n,c,r,m)
g=mats['glass'].node_tree.nodes.get('Principled BSDF');g.inputs['Alpha'].default_value=.23;mats['glass'].surface_render_method='DITHERED'
def print_plane(parent,name,texture,verts):
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],[(0,1,2,3)]);mesh.update()
    uv=mesh.uv_layers.new();uvs=[(0,0),(1,0),(1,1),(0,1)]
    for li in mesh.polygons[0].loop_indices:uv.data[li].uv=uvs[mesh.loops[li].vertex_index]
    ob=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(ob);ob.parent=parent
    m=bpy.data.materials.new('Print_'+texture);m.use_nodes=True;n=m.node_tree.nodes.new('ShaderNodeTexImage');n.image=bpy.data.images.load(str(ART/(texture+'.png')),check_existing=True);n.image.pack()
    q=m.node_tree.nodes.get('Principled BSDF');q.inputs['Roughness'].default_value=.88;m.node_tree.links.new(n.outputs['Color'],q.inputs['Base Color']);mesh.materials.append(m);return ob
def face(parent,name,tex,x,y,z,w,h):
    return print_plane(parent,name,tex,[(x-w*.5,y,z-h*.5),(x+w*.5,y,z-h*.5),(x+w*.5,y,z+h*.5),(x-w*.5,y,z+h*.5)])
def page(parent,name,tex,x,y,z,w,d):
    return print_plane(parent,name,tex,[(x-w*.5,y-d*.5,z),(x+w*.5,y-d*.5,z),(x+w*.5,y+d*.5,z),(x-w*.5,y+d*.5,z)])
root=empty('E3ReadingCorner');root['source']='wg2b-0059';root['status']='candidate host; not authored school identity'
def block(p,x,y,z,w,d,h,material):
    p.poly([[(x-w*.5,y-d*.5,z+dz),(x+w*.5,y-d*.5,z+dz),(x+w*.5,y+d*.5,z+dz),(x-w*.5,y+d*.5,z+dz)] for dz in [-h*.5,h*.5]],material)
def architecture():
    p=Part('LibraryFloorAndThreshold',root)
    p.box(0,.075,-.047,5.46,4.81,.12,'tile',.008)
    for i in range(12):
        for j in range(11):
            x=-2.50+.455*i;y=-2.12+.442*j
            block(p,x,y,.015,.450,.436,.018,'tile' if (i+2*j)%5 else 'tilealt')
    p.box(1.64,-2.48,.009,1.40,.33,.033,'brightsilver',.005)
    for i in range(5):p.box(1.64,-2.34-i*.049,.028,1.33,.008,.004,'iron',.001)
    # Small metal-trimmed mat set inside the front entry.
    p.box(1.75,-1.79,.027,.79,.42,.012,'shade',.008)
    for i in range(13):p.box(1.75,-1.98+i*.030,.035,.75,.008,.003,'lowerwall',0)
    p.build()
    p=Part('LibraryWallOpenings',root);b=p.box
    # Front and back. The front has a genuine 1.27m door void and large glazed reading windows.
    xL,xR=-2.73,2.73
    for x,w in [(-2.47,.52),(.68,.64),(2.50,.40)]:
        b(x,-2.35,1.30,w,.16,2.6,'wall')
        b(x,-2.35,.37,w+.012,.171,.74,'lowerwall')
    b(-.90,-2.35,.43,2.64,.16,.86,'wall');b(-.90,-2.26,.38,2.64,.015,.75,'lowerwall')
    b(-.89,-2.35,2.44,2.67,.16,.32,'wall');b(1.65,-2.35,2.405,1.30,.16,.39,'wall')
    b(0,2.45,.50,5.42,.16,1.0,'wall');b(0,2.365,.42,5.35,.012,.83,'lowerwall')
    b(0,2.45,2.40,5.42,.16,.40,'wall')
    for x in [-2.54,-.85,.85,2.54]:b(x,2.45,1.56,.24,.16,1.22,'wall')
    for x in [xL,xR]:
        b(x,.05,.47,.16,4.80,.94,'wall');b(x,.05,2.43,.16,4.80,.34,'wall')
        for y in [-2.20,.07,2.30]:b(x,y,1.54,.16,.25,1.24,'wall')
        # Lower walls and trim on both faces; no opaque mesh through the aperture.
        b(x-(.085 if x>0 else -.085),.045,.43,.012,4.77,.82,'lowerwall')
        b(x-(.091 if x>0 else -.091),.045,.10,.026,4.77,.15,'deep')
    p.build()
    p=Part('LibraryGlazedFrames',root)
    def win(x,y,z,w,h,side=False):
        if not side:
            p.box(x,y,z,w,.014,h,'glass',0)
            for a in [-w*.5,w*.5]:p.box(x+a,y,z,.039,.13,h+.09,'oak_edge')
            for a in [-h*.5,h*.5]:p.box(x,y,z+a,w+.06,.13,.042,'oak_edge')
            for j in range(1,4):p.box(x-w/2+w*j/4,y,z,.028,.104,h,'oak')
            p.box(x,y,z,w,.098,.038,'oak')
            p.box(x,y-.022,z-h/2-.027,w+.16,.22,.061,'oak',.005)
        else:
            p.box(x,y,z,.014,w,h,'glass',0)
            for a in [-w*.5,w*.5]:p.box(x,y+a,z,.13,.039,h+.09,'oak_edge')
            for a in [-h*.5,h*.5]:p.box(x,y,z+a,.13,w+.06,.042,'oak_edge')
            for j in range(1,3):p.box(x,y-w/2+w*j/3,z,.10,.028,h,'oak')
            p.box(x,y,z,.098,w,.038,'oak')
            p.box(x,y,z-h/2-.027,.22,w+.16,.061,'oak',.005)
    win(-.91,-2.35,1.54,2.59,1.34)
    for x in [-1.70,0,1.70]:win(x,2.45,1.56,1.46,1.10)
    for x in [-2.73,2.73]:
        for y in [-1.066,1.18]:win(x,y,1.56,1.98,1.16,True)
    p.build()
    p=Part('LibraryRoofAndCoveredEntry',root)
    # Modest annex, overhang shading, sloping standing-seam roof and eave gutter.
    p.box(0,.04,2.636,5.65,5.12,.13,'oak_edge')
    for k in range(20):
        x=-2.91+k*.306
        ring=[(x-.16,-2.78,2.77),(x+.16,-2.78,2.77),(x+.16,2.72,2.91),(x-.16,2.72,2.91)]
        p.poly([ring,[(a,b,c+.036) for a,b,c in ring]],'roof')
        p.rod((x,-2.78,2.823),(x,2.72,2.963),.015,'redbrown',8)
    for x in [-2.69,2.69]:p.box(x,-2.55,2.60,.12,.44,.15,'oak_edge')
    p.rod((-2.94,-2.79,2.72),(2.94,-2.79,2.72),.032,'brightsilver',12)
    p.path([(2.91,-2.79,2.72),(2.64,-2.72,2.62),(2.64,-2.63,.20),(2.55,-2.68,.10)],.025,'brightsilver')
    for x in [-1.55,0,1.55]:
        p.box(x,.06,2.56,.96,.15,.08,'shade',.008)
        p.box(x,.06,2.51,.89,.11,.025,'lamp',.003)
    p.build()
    p=Part('RoomDoorFrame',root)
    for x in [1.035,2.295]:
        p.box(x,-2.349,1.10,.055,.22,2.2,'oak_edge',.006)
    p.box(1.665,-2.35,2.20,1.32,.22,.065,'oak_edge')
    p.box(1.66,-2.437,2.43,1.06,.048,.24,'oak_edge',.007)
    face(root,'LibrarySign','room',1.66,-2.464,2.43,.99,.218);p.build()
def door():
    h=empty('LibraryDoorHinge',(2.289,-2.339,.024),root);p=Part('LibraryDoorLeaf',h)
    p.box(.09,0,1.078,.18,.064,2.153,'oak',.007);p.box(1.142,0,1.078,.18,.064,2.153,'oak',.007)
    p.box(.614,0,.39,.901,.064,.75,'oak');p.box(.614,0,.39,.84,.074,.685,'oak_edge',.008)
    p.box(.614,-.036,.39,.759,.012,.60,'oak',.005)
    p.box(.614,0,1.970,.90,.064,.36,'oak')
    for y in [-.036,.036]:
        p.box(.614,y,1.30,.90,.018,.04,'oak_edge')
        for x in [.185,1.044]:p.box(x,y,1.25,.027,.017,.94,'oak_edge')
        p.box(1.09,y,1.02,.064,.026,.15,'brass')
        p.path([(1.09,y*1.45,1.03),(1.09,y*2.4,1.03),(.988,y*2.4,1.03)],.014,'brass',10)
        p.box(.614,y,.107,1.09,.006,.133,'brightsilver')
    p.box(.614,0,1.313,.86,.012,.94,'glass',0)
    for z in [.23,1.85]:p.rod((0,0,z),(0,0,z+.075),.013,'iron',12)
    p.v=[(-x,y,z) for x,y,z in p.v];p.fs=[tuple(reversed(f)) for f in p.fs];p.build()
def shelves():
    p=Part('LowBookshelves',root)
    # 0059: low shelving units with reading volumes and three open tiers.
    for center in [-1.59,-.11,1.37]:
        for dx in [-.70,.70]:p.box(center+dx,2.19,.601,.032,.36,1.18,'oak_edge')
        p.box(center,2.35,.602,1.37,.035,1.18,'oak')
        for z in [.09,.42,.755,1.19]:p.box(center,2.19,z,1.40,.39,.034,'oak',.004)
        for row,z in enumerate([.108,.438,.773]):
            x=center-.62
            for n in range(14 if row!=2 else 12):
                w=.047+((n*23+row*7)%31)*.0018
                h=.18+((n*17+row*11)%92)*.001
                if x+w>center+.65:break
                c=['teal','red','blue','paperblue','cream','oak_edge','jade'][(n+row+int(center*5))%7]
                block(p,x+w/2,2.17,z+h/2,w,.278,h,c)
                block(p,x+w/2,2.029,z+h*.27,w*.75,.004,.012,'paper_edge')
                block(p,x+w/2,2.029,z+h*.77,w*.74,.004,.009,'paper_edge')
                x+=w+.007
            # end book support
            if row==0:p.box(center+.63,2.18,z+.10,.025,.24,.20,'iron')
        p.box(center,1.989,.266,1.10,.012,.007,'eye' if 'eye' in mats else 'edge_wear',0)
    # Original 0059 specifically pairs low shelf with long seat and floor return basket.
    p.box(-2.31,2.18,1.243,.29,.21,.075,'oak_edge')
    face(root,'ShelvesPrint','shelves',-2.31,2.071,1.243,.27,.072)
    p.build()
    # Real open, wicker-like return basket with rim, perforations; no phantom inventory.
    p=Part('ReturnBasket',root);x,y=2.13,1.66
    p.box(x,y,.033,.444,.40,.052,'oak_edge',.008)
    for faceaxis in ['x','y']:
        for k in range(11 if faceaxis=='x' else 10):
            if faceaxis=='x':
                xx=x-.20+k*.04
                for yy in [y-.19,y+.19]:p.rod((xx,yy,.057),(xx,yy,.311),.008,'basket',6)
            else:
                yy=y-.18+k*.04
                for xx in [x-.217,x+.217]:p.rod((xx,yy,.057),(xx,yy,.311),.008,'basket',6)
    for z in [.076,.116,.156,.196,.236,.276,.316]:
        p.path([(x-.216,y-.19,z),(x+.216,y-.19,z),(x+.216,y+.19,z),(x-.216,y+.19,z),(x-.216,y-.19,z)],.010,'basket',7)
    p.path([(x-.225,y-.198,.327),(x+.225,y-.198,.327),(x+.225,y+.198,.327),(x-.225,y+.198,.327),(x-.225,y-.198,.327)],.019,'oak_edge',8)
    p.box(x,y-.211,.24,.268,.021,.125,'shade',.005)
    face(root,'BasketPrint','basket',x,y-.223,.24,.25,.111)
    p.build()
def reader_folio():
    r=empty('StudyFolio',(.33,-.19,.774),root);p=Part('FolioCoversAndLeaves',r)
    p.box(0,0,.006,.247,.155,.012,'teal',.003)
    for x in [-.061,.061]:p.box(x,0,.017,.115,.149,.012,'paper',.001)
    p.box(0,0,.024,.006,.149,.01,'paper_edge')
    page(r,'FolioSamplePrint','folio',-.061,0,.024,.110,.143)
    # Printed stationary lower sheet; moving right sheet above.
    for i in range(7):p.box(.064,-.061+i*.019,.024,.087,.001,.001,'ink',0)
    p.build()
    h=empty('StudyPagePivot',(0,0,.027),r);p=Part('StudyPage',h)
    p.box(.059,0,.002,.117,.147,.003,'paper')
    for i in range(7):p.box(.062,-.061+i*.019,.004,.093,.001,.001,'ink',0)
    p.box(.104,.063,.006,.012,.011,.004,'paper_edge',0);p.build()
    # Separate loan/return test booklet originally rests on the shelf top.
    r=empty('PracticeLoanBook',(.54,2.18,1.21),root);p=Part('LoanBookMesh',r)
    book(p,0,0,0,.157,.218,.021,'teal');page(r,'BookSampleCover','book',0,0,.022,.146,.207);p.build()
architecture();door();shelves();reader_folio();
scene=bpy.context.scene;scene.frame_set(1);path=OUT/'E3-0059-reading-host'
bpy.ops.wm.save_as_mainfile(filepath=str(path)+'.blend',compress=True)
bpy.ops.export_scene.gltf(filepath=str(path)+'.glb',export_format='GLB',export_extras=True,export_yup=True)

