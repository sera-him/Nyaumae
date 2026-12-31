"""Non-destructive Blender camera framing. Blender 4.3+; no external modules.

Copy the camera, preserve its orientation, use its real evaluated scene projection.
Fit explicitly selected renderable geometry (world-space evaluated bounds).
This is an authoring aid, not an occlusion detector or game-camera substitute.
"""
from dataclasses import dataclass
from math import isfinite
from mathutils import Vector
import bpy
from bpy_extras.object_utils import world_to_camera_view

RENDER_TYPES={'MESH','CURVE','SURFACE','FONT','META','VOLUME','POINTCLOUD','CURVES','HAIR'}

@dataclass
class Margins:
    left:float=.08
    right:float=.08
    bottom:float=.09
    top:float=.09
    def validate(self):
        if min(self.left,self.right,self.bottom,self.top)<0 or self.left+self.right>=.99 or self.bottom+self.top>=.99:
            raise ValueError("Margins must be nonnegative and leave a nonzero image window")

def _renderable(o, scene_objects):
    if o.type not in RENDER_TYPES or o.hide_render or o.name not in scene_objects:
        return False
    if o.users_collection and all(c.hide_render for c in o.users_collection): return False
    return True

def subject_objects(scene, objects=(), collections=()):
    """Expand named parent objects / collections; never infer scene ownership from names."""
    visited={}
    def add(o):
        if o.name in visited:return
        visited[o.name]=o
        for c in o.children:add(c)
    for o in objects:add(o)
    for c in collections:
        for o in c.all_objects:add(o)
    return sorted((o for o in visited.values() if _renderable(o,scene.objects)),key=lambda o:o.name)

def world_bounds(objects, depsgraph):
    """AABB corners in evaluated object coordinates transformed to world.
    For instanced objects explicitly include the realized/visible render geometry.
    Does not use the mesh file's unmodified bounding box.
    """
    out={}
    for original in objects:
        obj=original.evaluated_get(depsgraph)
        corners=[obj.matrix_world @ Vector(v) for v in obj.bound_box]
        if all((v-corners[0]).length<1e-9 for v in corners):
            raise ValueError(f"{original.name}: no non-degenerate evaluated bound; choose actual render geometry")
        if not all(isfinite(x) for v in corners for x in v):
            raise ValueError(f"{original.name}: nonfinite bounds")
        out[original.name]=corners
    if not out:raise ValueError("No evaluable visible subjects; select the actual lamp, sign, door, and surrounding desired items")
    return out

def measure(scene, camera, bounds, margin=None):
    """Normalized frame coordinates: left,bottom=0; top,right=1. No crop clamping."""
    margin=margin or Margins()
    item={}
    for name, points in bounds.items():
        proj=[world_to_camera_view(scene,camera,p) for p in points]
        xs=[float(p.x) for p in proj];ys=[float(p.y) for p in proj];zs=[float(p.z) for p in proj]
        item[name]=dict(x0=min(xs),y0=min(ys),x1=max(xs),y1=max(ys),z0=min(zs),z1=max(zs))
    all_=dict(x0=min(v['x0'] for v in item.values()),y0=min(v['y0'] for v in item.values()),
              x1=max(v['x1'] for v in item.values()),y1=max(v['y1'] for v in item.values()),
              z0=min(v['z0'] for v in item.values()),z1=max(v['z1'] for v in item.values()))
    for v in [all_,*item.values()]:
        v['insideDepth']=v['z0']>camera.data.clip_start+1e-7 and v['z1']<camera.data.clip_end-1e-7
        v['framed']=bool(v['insideDepth'] and v['x0']>=margin.left-1e-6 and v['x1']<=1-margin.right+1e-6 and v['y0']>=margin.bottom-1e-6 and v['y1']<=1-margin.top+1e-6)
    return dict(bounds=all_,objects=item,margins=vars(margin))

def duplicate_camera(scene, original, name=None):
    if original is None or original.type!='CAMERA':
        raise ValueError("Original must be an existing camera")
    if original.data.type not in ('PERSP','ORTHO'):
        raise ValueError("Only existing perspective and orthographic cameras are supported")
    camera=original.copy()
    camera.data=original.data.copy()
    camera.name=name or (original.name+'__FRAME_REVIEW')
    mat=original.matrix_world.copy()
    camera.parent=None
    camera.animation_data_clear()
    camera.data.animation_data_clear()
    for constraint in list(camera.constraints): camera.constraints.remove(constraint)
    scene.collection.objects.link(camera)
    camera.matrix_world=mat
    bpy.context.view_layer.update()
    return camera

def fit_subjects(scene, original, targets, margin=None, max_shift=.36, max_dolly=None):
    """Returns (independent camera, report). Call from a working-memory scene.
    Never changes original camera, materials, meshes, object transforms, lights or save data.
    Camera orientation and perspective focal length are maintained; use backwards motion
    + lens shift to fit, or an increased ortho_scale for an orthographic camera.
    """
    margin=margin or Margins();margin.validate()
    if not isfinite(max_shift) or max_shift<0:raise ValueError("max_shift must be finite and nonnegative")
    bpy.context.view_layer.update()
    bounds=world_bounds(targets,bpy.context.evaluated_depsgraph_get())
    before=measure(scene,original,bounds,margin)
    camera=duplicate_camera(scene,original)
    base=camera.matrix_world.copy()
    back=base.to_quaternion()@Vector((0,0,1))
    sx,sy=camera.data.shift_x,camera.data.shift_y
    oscale=camera.data.ortho_scale;mode=camera.data.type
    goal_x=(margin.left+1-margin.right)/2
    goal_y=(margin.bottom+1-margin.top)/2
    def pose(parameter):
        camera.data.shift_x=sx;camera.data.shift_y=sy
        if mode=='PERSP':
            mat=base.copy();mat.translation=base.translation+back*parameter;camera.matrix_world=mat
        else:camera.data.ortho_scale=oscale*parameter
        bpy.context.view_layer.update()
        first=measure(scene,camera,bounds,margin)['bounds']
        if not first['insideDepth']:return None
        px=(first['x0']+first['x1'])/2
        py=(first['y0']+first['y1'])/2
        sample=next(iter(bounds.values()))[0]
        po=world_to_camera_view(scene,camera,sample)
        eps=.01
        camera.data.shift_x=sx+eps
        dx=(world_to_camera_view(scene,camera,sample).x-po.x)/eps
        camera.data.shift_x=sx;camera.data.shift_y=sy+eps
        dy=(world_to_camera_view(scene,camera,sample).y-po.y)/eps
        camera.data.shift_y=sy
        if abs(dx)<1e-6 or abs(dy)<1e-6:raise ValueError("Cannot adjust the existing lens shift safely")
        camera.data.shift_x=sx+max(-max_shift,min(max_shift,(goal_x-px)/dx))
        camera.data.shift_y=sy+max(-max_shift,min(max_shift,(goal_y-py)/dy))
        bpy.context.view_layer.update()
        return measure(scene,camera,bounds,margin)
    start=0.0 if mode=='PERSP' else 1.0
    if mode=='PERSP':
        # Cannot move farther than the existing clip range permits.
        clip_limit=camera.data.clip_end-before['bounds']['z1']-1e-4
        ceil=min(clip_limit,max_dolly) if max_dolly is not None else clip_limit
    else:ceil=128.
    if not isfinite(ceil) or ceil<start:raise ValueError("Invalid max dolly distance")
    cur=pose(start)
    if cur and cur['bounds']['framed']:parameter=start
    else:
        lo=start
        step=max(.01,abs(before['bounds']['z1'])*.06) if mode=='PERSP' else .12
        hi=min(ceil,lo+step)
        while True:
            trial=pose(hi)
            if trial and trial['bounds']['framed']:break
            if hi>=ceil-1e-8:
                raise ValueError("Target cannot be framed inside clip range/shift limit. Review actual subjects and camera aim.")
            lo=hi;step*=2;hi=min(ceil,hi+step)
        for _ in range(32):
            mid=(lo+hi)*.5
            t=pose(mid)
            if t and t['bounds']['framed']:hi=mid
            else:lo=mid
        # Leave a tiny explicit guard against floating point drift in the rasterizer.
        parameter=min(ceil,hi+max(1e-5,(hi-start)*.0004))
    after=pose(parameter)
    if not after or not after['bounds']['framed']:
        raise ValueError("No safe framing obtained")
    if mode=='PERSP' and camera.data.dof.use_dof and camera.data.dof.focus_object is None:
        camera.data.dof.focus_distance=original.data.dof.focus_distance+parameter
    report=dict(original=original.name,candidate=camera.name,method='dolly-and-shift' if mode=='PERSP' else 'orthographic-scale-and-shift',
                dollyMetres=parameter if mode=='PERSP' else 0.,orthoScale=camera.data.ortho_scale if mode=='ORTHO' else None,
                originalLens=original.data.lens,candidateLens=camera.data.lens,
                shift=[camera.data.shift_x,camera.data.shift_y], before=before, after=after,
                caveat='Evaluated bounding boxes passed; visual obstruction, accessibility, and runtime interactions were not tested.')
    return camera,report

def widen(scene,original,factor=.80):
    """No-target alternative. Visual review required; no subject-framing claim."""
    if not .25<=factor<1:raise ValueError("Widen factor must be >= .25 and <1")
    camera=duplicate_camera(scene,original)
    if camera.data.type=='PERSP':camera.data.lens=original.data.lens*factor
    else:camera.data.ortho_scale=original.data.ortho_scale/factor
    return camera,dict(original=original.name,candidate=camera.name,method='wide-proof-only',factor=factor,
                       targetsVerified=False,caveat='No named objects were selected. Inspect the full rendered subjects manually.')

