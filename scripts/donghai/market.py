"""Build Old Market, Donghai. See docs/donghai/market.md for reproduction.

    python scripts/donghai/market_atlas.py
    <bpy-python> scripts/donghai/market.py --render street produce

Or run Blender 4.5 LTS in background with --python <this file> -- --render street.
"""
import sys
import argparse
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from market_mesh import *

def arguments():
    p=argparse.ArgumentParser()
    p.add_argument('--render',nargs='*',default=[])
    p.add_argument('--samples',type=int,default=6)
    p.add_argument('--size',type=int,default=1152)
    p.add_argument('--preview-only',action='store_true')
    p.add_argument('--stage', action='store_true', help='Write validation files in tmp/donghai before accepting a build')
    return p.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:])


def build():
    opt=arguments()
    if opt.stage:
        import market_mesh
        market_mesh.OUT=ROOT / "tmp/donghai/market-check.glb"
        market_mesh.BLEND=ROOT / "tmp/donghai/market-check.blend"
    setup()
    import market_lane
    market_lane.build()
    import market_trade, market_vendor, market_shops, market_details
    market_trade.build()
    market_vendor.build()
    market_shops.build()
    market_details.build()
    finish_geometry()
    # C's 15 separately editable addition meshes, in the original metre grid.
    # Stored outside public; export remains a single runtime market.glb.
    bpy.ops.import_scene.gltf(filepath=str(ROOT / 'world/donghai/c-market/c-market-corner.glb'))
    bpy.context.view_layer.update()
    if not opt.preview_only:
        # Stage an unbatched, freshly authored C1 export, then append C2's
        # stable component and perform exact-material static consolidation.
        import market_mesh
        import tempfile, hashlib, json, os
        from assemble_c2 import build as append_c2
        from static_market import batch as batch_market
        destination=market_mesh.OUT
        with tempfile.TemporaryDirectory(prefix='market-c2-',dir=destination.parent) as folder:
            root=Path(folder)
            base=root/'base.glb'
            market_mesh.OUT=base
            try:export()
            finally:market_mesh.OUT=destination
            appended=root/'appended.glb'
            staged=root/'market.glb'
            proof=root/'proof.json'
            append_c2(base,ROOT/'world/donghai/c-market/c-market-shops2.glb',appended,hashlib.sha256(base.read_bytes()).hexdigest())
            batch_market(appended,staged,proof)
            data=json.loads(proof.read_text())
            assert data['afterDraws']<=135 and data['trianglesPreserved']<230000 and staged.stat().st_size<16*1024*1024, 'Market C2 exceeds unchanged district model budget; output not replaced'
            os.replace(staged,destination)
    # Blender editing and studio render retain separate source meshes, never
    # reverse-engineer the merged runtime meshes.
    bpy.ops.import_scene.gltf(filepath=str(ROOT/'world/donghai/c-market/c-market-shops2-editable.glb'))
    bpy.context.view_layer.update()
    studio({
        'street':((.28,1.69,12.61),(-.25,2.51,1.3),23),
        'alley':((1.27,1.61,5.26),(-.86,1.83,-2),24),
        'produce':((-.10,1.59,1.84),(-1.99,1.18,.08),33),
        'pier':((.17,1.72,-3.97),(-3.15,1.12,-5.86),31),
        'shave':((-1.64,1.5,8.12),(-3.74,1.42,6.44),32),
        'shirt':((2.08,1.59,5.72),(3.75,1.39,6.7),35),
        'night':((.15,1.61,4.94),(2.37,1.66,2.34),27),
        'evening':((-.58,1.64,8.97),(1.2,1.93,2.88),25),
        'salon':((-4.72,1.928,7.777),(-7.415,1.56,6.522),22),
        'wash':((4.968,1.868,5.693),(7.625,1.544,6.862),22),
        'old-tile':((.536,.483,4.747),(.45,.115,4.47),47),
        'barber-tools':((-6.42,1.874,7.462),(-6.384,1.926,8.427),24),
        'iron':((6.673,1.855,6.591),(6.381,1.696,5.092),29),
        'roof':((.83,4.3,10.96),(-.4,2.15,1.44),25),
        'codes':((-.34,1.41,-7.8),(-4.1,1.32,-10.06),38),
        'loom':((.31,1.57,-.9),(1.82,.89,-1.72),44),
    },opt.render,opt.size,opt.samples,not opt.preview_only)

if __name__=='__main__':build()


