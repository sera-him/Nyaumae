"""CLI for original Blender workspaces. Blender -b ORIGINAL.blend --disable-autoexec -P this_file -- [args].
Does not modify or save the input project. Use an empty/new output directory on E:/ or D:/.
By default inventories existing render cameras/objects; explicit --render or --copy-blend for output.
"""
import argparse,hashlib,json,os,sys
from pathlib import Path
import bpy
sys.path.insert(0,str(Path(__file__).resolve().parent))
from frame_subject import Margins,world_bounds,subject_objects,fit_subjects,widen,measure

def file_sha(path):
    if not path.is_file():return None
    h=hashlib.sha256()
    with path.open('rb') as f:
        for row in iter(lambda:f.read(1024**2),b''):h.update(row)
    return h.hexdigest()

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--blend',type=Path,help='Open an existing .blend when using standalone Python bpy. Auto scripts disabled.')
    parser.add_argument('--camera',help='Exact Blender camera name. Default: active camera.')
    parser.add_argument('--list',action='store_true',help='List actual cameras and current renderable objects. No output writes.')
    parser.add_argument('--subject',action='append',default=[],help='Exact Blender object name; recursively include actual child geometry. Repeat as needed.')
    parser.add_argument('--collection',action='append',default=[],help='Exact collection name. Repeat as needed.')
    parser.add_argument('--margin',type=float,nargs=4,default=[.08,.08,.09,.09],metavar=('LEFT','RIGHT','BOTTOM','TOP'))
    parser.add_argument('--max-dolly',type=float,help='Maximum backwards travel in Blender scene units (normally meters).')
    parser.add_argument('--wide',type=float,help='Alternative when target objects are unknown: widen proof only by factor; no margin guarantees.')
    parser.add_argument('--out',type=Path,help='New/empty folder EXTERNAL to original input file, for comparison proof.')
    parser.add_argument('--render',action='store_true',help='Render full candidate frame PNG with current scene settings.')
    parser.add_argument('--baseline',action='store_true',help='Also render original camera using original frame and crop settings.')
    parser.add_argument('--copy-blend',action='store_true',help='Save a separate candidate .blend file in --out (not into original file).')
    parser.add_argument('--draft',action='store_true',help='Reduce preview resolution and Cycles samples. Only if requested.')
    argv=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ([] if 'blender' in Path(sys.argv[0]).name.lower() else sys.argv[1:])
    a=parser.parse_args(argv)
    if a.blend:
        src=a.blend.resolve()
        if not src.is_file() or src.suffix.lower()!='.blend':parser.error('--blend must be an existing Blender file')
        bpy.ops.wm.open_mainfile(filepath=str(src),load_ui=False,use_scripts=False)
    scene=bpy.context.scene;original_file=Path(bpy.data.filepath).resolve() if bpy.data.filepath else None
    bpy.context.view_layer.update()
    camera=scene.objects.get(a.camera) if a.camera else scene.camera
    if a.camera and (camera is None or camera.type!='CAMERA'):parser.error("Exact camera was not found; run --list")
    if a.list or not (a.subject or a.collection or a.wide):
        cameras=[dict(name=o.name,type=o.data.type,lens=o.data.lens,position=list(o.matrix_world.translation)) for o in scene.objects if o.type=='CAMERA']
        inventory=dict(source=str(original_file),scene=scene.name,active=scene.camera.name if scene.camera else None,cameras=cameras,collections=[c.name for c in bpy.data.collections],objects=[])
        for o in scene.objects:
            if o.type=='CAMERA' or o.hide_render:continue
            if o.type not in ('MESH','CURVE','SURFACE','FONT','META','VOLUME','POINTCLOUD','CURVES','HAIR'):continue
            try:
                b=world_bounds([o],bpy.context.evaluated_depsgraph_get())
                m=measure(scene,camera,b)['bounds'] if camera and camera.data.type in ('PERSP','ORTHO') else None
            except (RuntimeError,ValueError,TypeError):m=None
            inventory['objects'].append(dict(name=o.name,parent=o.parent.name if o.parent else None,collections=[c.name for c in o.users_collection],projected=m))
        print('=== CAMERA_REVIEW_INVENTORY ===')
        print(json.dumps(inventory,ensure_ascii=False,indent=2))
        return
    if not camera:parser.error("No active camera; pass exact --camera after --list")
    if a.wide and (a.subject or a.collection):parser.error("Use target fit OR --wide, not both.")
    if a.baseline and not a.render:parser.error("--baseline requires --render")
    if (a.render or a.copy_blend) and not a.out:parser.error("Rendering/saving requires --out.")
    dest=a.out.resolve() if a.out else None
    if dest:
        if os.name=='nt' and dest.drive.upper() not in ('D:','E:'):parser.error("Choose a D:/ or E:/ output")
        if original_file and dest==original_file.parent:parser.error("Choose a fresh output subdirectory separated from original .blend")
        if dest.exists() and (not dest.is_dir() or any(dest.iterdir())):parser.error("Output directory must be new or empty (never overwrites)")
        if not dest.parent.exists():parser.error("Create/choose the parent directory first")
    before_sha=file_sha(original_file) if original_file and dest else None
    if a.wide:
        candidate,report=widen(scene,camera,a.wide)
    else:
        objects=[];collections=[]
        for s in a.subject:
            o=scene.objects.get(s)
            if o is None:parser.error(f"Exact object {s!r} not found, run --list")
            objects.append(o)
        for s in a.collection:
            c=bpy.data.collections.get(s)
            if c is None:parser.error(f"Exact collection {s!r} not found, run --list")
            collections.append(c)
        targets=subject_objects(scene,objects,collections)
        candidate,report=fit_subjects(scene,camera,targets,Margins(*a.margin),max_dolly=a.max_dolly)
    report['source']=str(original_file)
    report['inputSHA256Before']=before_sha
    report['originalRenderBorder']=dict(active=scene.render.use_border,
        cropped=scene.render.use_crop_to_border,min=[scene.render.border_min_x,scene.render.border_min_y],
        max=[scene.render.border_max_x,scene.render.border_max_y])
    if dest:
        dest.mkdir(exist_ok=True)
        # Keep baseline camera and border if rendering baseline. Candidate always uses full image.
        scene.render.image_settings.file_format='PNG'
        scene.render.use_file_extension=True
        if a.draft:
            scene.render.resolution_percentage=min(scene.render.resolution_percentage,60)
            if scene.render.engine=='CYCLES':scene.cycles.samples=min(scene.cycles.samples,16)
        def render(cam,name):
            path=dest/name
            scene.camera=cam;scene.render.filepath=str(path)
            bpy.ops.render.render(write_still=True)
            if not path.exists():raise RuntimeError(f"Expected render file not found: {path}")
        if a.baseline:render(camera,'original-frame.png')
        scene.camera=candidate
        scene.render.use_border=False;scene.render.use_crop_to_border=False
        if a.render:render(candidate,'candidate-full-frame.png')
        if a.copy_blend:
            bpy.context.preferences.filepaths.save_version=0
            bpy.ops.wm.save_as_mainfile(filepath=str(dest/'frame-candidate.blend'),copy=True,compress=True)
        report['inputSHA256After']=file_sha(original_file) if original_file else None
        if before_sha!=report['inputSHA256After']:raise RuntimeError("Source .blend changed during review; do not accept the output")
        (dest/'review.json').write_text(json.dumps(report,indent=2,ensure_ascii=False),encoding='utf-8')
    print('=== CAMERA_REVIEW_REPORT ===')
    print(json.dumps(report,ensure_ascii=False,indent=2))
if __name__=='__main__':main()

