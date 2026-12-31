"""Build the standalone east quay with Blender 4.5 or its bpy wheel.

  blender -b -P scripts/donghai/port.py -- --render
  E:\tmp\nyaumae-bpy311\runtime\python.exe scripts/donghai/port.py --draft --render shop tackle

The blend file retains the production meshes, packed texture maps, previews and
named moving parts. The GLB is written before adding the studio cameras.
"""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from port_mesh import *
from port_shop import shop
from port_boats import build_boats
from port_yard import build_yard
from port_water import build_water
from port_finds import build_finds
from port_parallel_a import build_port_supplement
from port_parallel_a2 import build as build_port_supplement2

scene=init('东海市 · 渔船泊位与渔需店')
materials()
shop()
build_boats()
build_yard()
build_water()
build_finds()
build_port_supplement()
build_port_supplement2()
export('port')
studio(scene)
fill=bpy.data.lights.new('Tackle counter','AREA')
fill.energy=64.
fill.size=3.6
fill.color=(1.,.82,.69)
obj=bpy.data.objects.new('Tackle counter',fill)
scene.collection.objects.link(obj)
obj.location=gl((-3.441,2.192,4.3))
obj.rotation_euler=(gl((-4.316,1.095,4.3))-obj.location).to_track_quat('-Z','Y').to_euler()
save(scene,'port',{
    'quay':((19.256,13.24,19.456),(-1.328,1.04,-1.45),31,1400,960),
    'ferry':((4.59,1.081,4.72),(5.509,.218,5.928),44,864,544),
    'ashlar':((3.95,.201,-8.445),(3.213,-.218,-8.752),38,752,512),
    'floats':((-1.846,1.859,1.38),(-2.652,2.047,1.151),30,654,640),
    'links':((3.135,.088,9.351),(3.774,-.833,9.162),34,808,576),
    'bore':((.964,.677,7.508),(.643,.129,7.175),42,776,512),
    'tide':((3.189,.881,11.288),(4.658,-.817,10.77),33,1080,720),
    'beacon':((.361,3.431,-4.613),(2.061,2.912,-5.751),39,920,720),
    'yard':((-3.59,2.512,-.084),(-7.42,1.92,-7.72),28,1152,720),
    'seal':((-10.63,.938,-6.564),(-10.586,.783,-6.92),38,920,640),
    'slips':((-6.43,1.624,-5.04),(-5.15,1.228,-7.02),38,920,640),
    'boats':((2.03,2.01,6.96),(7.47,.461,.625),28,1216,760),
    'pocket':((3.967,.581,4.668),(5.086,-.263,3.631),39,950,720),
    'shop':((1.99,2.266,7.053),(-4.081,1.862,4.24),28,1100,720),
    'tackle':((-2.872,2.03,4.346),(-4.286,1.019,4.305),30,1080,680),
    'hooks':((-3.832,1.501,5.76),(-4.302,.985,5.726),39,960,640),
    'net':((-1.53,1.176,8.683),(-2.968,.021,7.62),39,980,680)
})

