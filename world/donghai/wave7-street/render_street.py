"""Render actual editable GLB source, not illustration. Scene modification is QA only."""
import os,bpy,json,math
from pathlib import Path
from mathutils import Vector,Quaternion
out=Path(os.environ['STREET_EVIDENCE']);out.mkdir(exist_ok=True,parents=True)
s=bpy.context.scene
meshes={o.name:{'verts':len(o.data.vertices),'polygons':len(o.data.polygons),'materials':[m.name for m in o.data.materials]} for o in bpy.data.objects if o.type=='MESH'}
assert len(meshes)==36 and all(k.startswith('W26S_')for k in meshes)
assert all(i.packed_file for i in bpy.data.images if i.source=='FILE')
(out/'blend-reopen.json').write_text(json.dumps({'version':bpy.app.version_string,'meshes':meshes,'packedImages':[i.name for i in bpy.data.images if i.packed_file]},indent=2))
def gl(p):return Vector((p[0],-p[2],p[1]))
def area(name,loc,target,power,size,color):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(name,d);s.collection.objects.link(o);o.location=gl(loc);o.rotation_euler=(gl(target)-o.location).to_track_quat('-Z','Y').to_euler()
area('QA sky',(-5,14,-4),(0,0,0),2400,12,(1,.94,.79));area('QA fill',(7,13,8),(0,0,0),1600,16,(.66,.8,1))
d=bpy.data.lights.new('QA sunlight','SUN');d.energy=1.55;d.angle=.13;sun=bpy.data.objects.new('QA sunlight',d);s.collection.objects.link(sun);sun.rotation_euler=(gl((0,0,0))-gl((-7,13,-5))).to_track_quat('-Z','Y').to_euler()
c=bpy.data.cameras.new('QA actual camera');cam=bpy.data.objects.new('QA actual camera',c);s.collection.objects.link(cam);s.camera=cam
s.render.engine='CYCLES';s.cycles.samples=6;s.cycles.max_bounces=4;s.cycles.use_denoising=False
s.render.threads_mode='FIXED';s.render.threads=1;s.render.resolution_x=760;s.render.resolution_y=495;s.render.resolution_percentage=100;s.render.image_settings.file_format='JPEG';s.render.image_settings.quality=88
wet=bpy.data.objects['W26S_PuddleWet_0161'];rip=bpy.data.objects['W26S_RainRipple_0161'];lid=bpy.data.objects['W26S_BinLidGreen_0010'];lid.rotation_mode='QUATERNION'
def show(name,eye,target,lens=32,rain=False,open=False):
 wet.hide_render=rip.hide_render=not rain
 # Runtime glTF Z maps Blender -Y; same physical lid hinge.
 lid.rotation_quaternion=Quaternion((0,-1,0),math.pi*.45 if open else 0)
 cam.location=gl(eye);cam.rotation_euler=(gl(target)-cam.location).to_track_quat('-Z','Y').to_euler();c.lens=lens
 s.render.filepath=str(out/(name+'.jpg'));bpy.ops.render.render(write_still=True)
show('overview',(8,15,-17),(0,2.0,-.1),30)
show('north-entry',(0,1.68,-12.3),(0,1.6,-1),29)
show('street-south',(-.9,1.68,10.8),(0,1.7,-1),30)
show('lightwell-entry',(-5.18,1.35,2.10),(-9.30,2.40,2.10),17)
show('bicycle-row',(4.05,1.42,-2.55),(5.28,.87,1.25),25)
show('bins-open',(-4.1,1.32,-8.57),(-5.42,.68,-7.8),36,open=True)
show('tree-grate',(-3.12,1.52,-5.03),(-4.18,.35,-5.66),35)
show('wet-puddle',(-1.46,1.22,.53),(-2.64,.02,1.12),33,rain=True)
show('pickable-petal',(4.99,.26,-3.89),(4.88,.139,-3.79),44)
