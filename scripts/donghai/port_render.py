"""Render selected saved views from port.blend without touching the game assets.

    python scripts/donghai/port_render.py --small ashlar bore links floats
    blender -b -P scripts/donghai/port_render.py -- boats ferry
"""
from pathlib import Path
import sys
import bpy

ROOT=Path(__file__).resolve().parents[2]
params=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
small='--small' in params
dest=ROOT/('tmp/donghai' if small else 'docs/donghai')
dest.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.open_mainfile(filepath=str(ROOT/'world/donghai/port.blend'),load_ui=False)
scene=bpy.context.scene
scene.render.threads_mode='FIXED'
scene.render.threads=2
scene.cycles.samples=3 if small else 7
scene.cycles.max_bounces=3
scene.cycles.use_denoising=True
scene.render.resolution_percentage=100
for label in params:
    if label=='--small':continue
    obj=scene.objects[label]
    if obj.type!='CAMERA':raise ValueError(label)
    scene.camera=obj
    w,h=obj['resolution']
    scale=min(1.,(488 if small else 1064)/w)
    scene.render.resolution_x,scene.render.resolution_y=round(w*scale),round(h*scale)
    scene.render.filepath=str(dest/('port-'+label+'.png'))
    bpy.ops.render.render(write_still=True)

