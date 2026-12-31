"""Projection regression without access to private Donghai source.
The anonymous rectangles are QA fixture geometry, not a Nyaumæ scene/model."""
import bpy,sys,json, math, os
from pathlib import Path
from mathutils import Vector
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from frame_subject import *
out=Path(sys.argv[sys.argv.index('--')+1]).resolve();out.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete()
sc=bpy.context.scene;sc.render.resolution_x=960;sc.render.resolution_y=540;sc.render.resolution_percentage=100
sc.render.engine='CYCLES';sc.cycles.samples=8;sc.cycles.use_denoising=False
sc.world.use_nodes=True;sc.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.32,.37,.46,1);sc.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.8
def shape(name,xyz,dim,color,parent=None,hide=False):
    bpy.ops.mesh.primitive_cube_add(size=1,location=xyz);o=bpy.context.object;o.name=name;o.dimensions=dim;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if parent:
        mat=o.matrix_world.copy();o.parent=parent;o.matrix_world=mat
    m=bpy.data.materials.new(name+' QA');m.diffuse_color=(*color,1);o.data.materials.append(m);o.hide_render=hide
    return o
parent=bpy.data.objects.new("QA Target Group",None);sc.collection.objects.link(parent);parent.location.x=.2
d=shape('QA upright',(.5,0,1.18),(.85,.15,2.36),(.10,.25,.35),parent)
s=shape('QA upper plate',(.56,-.02,2.65),(1.3,.16,.30),(.8,.42,.08),parent)
b=shape('QA foreground item',(.06,-.17,.12),(.48,.55,.24),(.8,.63,.21),parent)
hidden=shape('QA intentionally excluded',(-30,0,2),(2,2,2),(.5,.1,.2),parent,True)
floor=shape('QA floor',(0,0,-.04),(14,11,.07),(.12,.14,.17))
l=bpy.data.lights.new('QA studio','AREA');l.energy=300;l.shape='DISK';l.size=4
ob=bpy.data.objects.new('QA studio',l);sc.collection.objects.link(ob);ob.location=(-3,-4,6);ob.rotation_euler=(Vector((0,0,1))-ob.location).to_track_quat('-Z','Y').to_euler()
def make_cam(name,typ,loc,target):
    dat=bpy.data.cameras.new(name);cam=bpy.data.objects.new(name,dat);sc.collection.objects.link(cam);dat.type=typ;dat.lens=50;dat.ortho_scale=1.6;dat.clip_end=100;cam.location=loc;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();bpy.context.view_layer.update();return cam
c=make_cam('QA Perspective','PERSP',(0,-3.8,1.55),(0,0,1.52))
cam2=make_cam('QA Ortho','ORTHO',(0,-5,1.5),(0,0,1.5))
c.data.shift_x=.025;c.data.shift_y=-.03
bpy.context.view_layer.update();sc.camera=c
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out/'qa-source.blend'),compress=True)
checks=[]
def chk(name,p):checks.append((name,bool(p)));assert p,name
targets=subject_objects(sc,[parent])
chk('parent children expanded and hidden excluded',set(o.name for o in targets)=={d.name,s.name,b.name})
orig=c.matrix_world.copy();lens=c.data.lens;shift=(c.data.shift_x,c.data.shift_y)
n,r=fit_subjects(sc,c,targets)
chk('perspective initial actual crop',not r['before']['bounds']['framed'])
chk('perspective target all four margins',r['after']['bounds']['framed'] and all(o['framed'] for o in r['after']['objects'].values()))
chk('dolly backward positive',r['dollyMetres']>.01)
chk('lens and orientation unchanged',abs(n.data.lens-lens)<1e-7 and n.matrix_world.to_quaternion().rotation_difference(orig.to_quaternion()).angle<1e-4)
chk('input camera unchanged',c.matrix_world==orig and c.data.lens==lens and (c.data.shift_x,c.data.shift_y)==shift)
chk('candidate camera has separate data',c.data!=n.data)
nn,rr=fit_subjects(sc,cam2,targets)
chk('orthographic initial crop and fitted',not rr['before']['bounds']['framed'] and rr['after']['bounds']['framed'])
chk('ortho original untouched and new scale higher',nn.data.ortho_scale>cam2.data.ortho_scale and abs(cam2.data.ortho_scale-1.6)<1e-5)
try:fit_subjects(sc,c,targets,max_dolly=0)
except ValueError:chk('no fit when travel denied',True)
else:chk('no fit when travel denied',False)
ww,wr=widen(sc,c,.8);chk('fallback proof not falsely verified',round(ww.data.lens,3)==40 and wr['targetsVerified']==False)
chk('depth and guard measured',r['after']['bounds']['z0']>c.data.clip_start and r['after']['bounds']['z1']<c.data.clip_end)
record={'fixture':'anonymous framing QA rectangles; not user lamp, campus, or game output','checks':checks,'perspective':r,'ortho':rr,'fallback':wr}
(out/'fixture-checks.json').write_text(json.dumps(record,indent=2,ensure_ascii=False))
print("QA PASS",len(checks),json.dumps(r['before']['bounds']),json.dumps(r['after']['bounds']))

