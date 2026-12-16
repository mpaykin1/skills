#!/usr/bin/env python3
"""Create an EMBERGROVE starter game, with an original Blockbench-compatible art workflow."""
import argparse
import pathlib
import shutil
import subprocess
import sys

ROOT=pathlib.Path(__file__).resolve().parents[1]
def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--out',type=pathlib.Path,required=True)
    ap.add_argument('--seed',type=int,default=214)
    ap.add_argument('--title',default='EMBERGROVE')
    ap.add_argument('--giant-mist',action='store_true',help='Enable optional depth-aware volumetric mist')
    ap.add_argument('--preset',choices=['embergrove','giant-mist'],default='embergrove')
    ap.add_argument('--rebuild-preset',action='store_true',help='Rebuild Giant Mist from original source')
    args=ap.parse_args()
    if args.out.exists() and any(args.out.iterdir()):
        raise SystemExit('Destination must be an empty directory (will not overwrite user files)')
    if args.preset=='giant-mist':
        command=[sys.executable,str(ROOT/'templates'/'giant-mist'/'build.py'),'--out',str(args.out/'index.html')]
        if args.rebuild_preset:command.append('--rebuild')
        subprocess.check_call(command)
        print('Open directly:',args.out/'index.html')
        return
    if args.rebuild_preset:raise SystemExit('--rebuild-preset requires --preset giant-mist')
    template=ROOT/'templates'/'embergrove'
    shutil.copytree(template,args.out,dirs_exist_ok=True)
    if args.giant_mist:
        runtime=ROOT.parents[1]/'runtime'
        dst=args.out/'fx'/'giant-mist-runtime'
        dst.mkdir(parents=True,exist_ok=True)
        shutil.copy2(runtime/'giant_mist.js',dst/'giant_mist.js')
        shutil.copytree(runtime/'vendor',dst/'vendor',dirs_exist_ok=True)
        host=args.out/'fx'/'giant-mist-pass.js'
        host_source=host.read_text(encoding='utf-8')
        upstream_import='../../../../../runtime/giant_mist.js'
        if host_source.count(upstream_import)!=1: raise RuntimeError('Mist source import missing')
        host.write_text(host_source.replace(upstream_import,'./giant-mist-runtime/giant_mist.js'),encoding='utf-8')
        game=args.out/'game.js'
        source=game.read_text(encoding='utf-8')
        marker='const ENABLE_GIANT_MIST = false;'
        if source.count(marker)!=1: raise RuntimeError('Mist activation marker missing')
        game.write_text(source.replace(marker,'const ENABLE_GIANT_MIST = true;'),encoding='utf-8')
    subprocess.check_call([sys.executable,str(ROOT/'scripts'/'generate_forest.py'),'--out',str(args.out/'assets'),'--seed',str(args.seed)])
    # Rebuild the interoperable Goxel .vox assets as Three.js GLBs for this seed.
    subprocess.check_call([sys.executable, str(ROOT/'scripts'/'generate_relics.py'),
                           '--out',str(args.out/'assets'),'--seed',str(args.seed)])
    # Animation is attached to the original GLB geometry; this is not a
    # replacement sketch or a swapped hero. The Blender bridge can author the
    # same clips, including an editable .blend when Blender is installed.
    for asset, motion in [('moon_gate','breathe'),('moon_crystals','hover')]:
        subprocess.check_call([sys.executable,str(ROOT/'scripts'/'glb_motion.py'),
                               '--input',str(args.out/'assets'/f'{asset}.glb'),
                               '--out',str(args.out/'assets'/f'{asset}_animated.glb'),
                               '--motion',motion])
    # Independent Pixelorama PNG pixel-art module and voxel palette sync.
    pixel=args.out/'assets'/'pixelorama'
    subprocess.check_call([sys.executable,str(ROOT/'scripts'/'pixelorama_assets.py'),'--out',str(pixel)])
    for name,scale,motion in [('moon_gate',.14,'breathe'),('moon_crystals',.115,'hover')]:
        subprocess.check_call([sys.executable,str(ROOT/'scripts'/'pixel_palette_vox.py'),
                               '--input',str(args.out/'assets'/f'{name}.vox'),
                               '--palette',str(pixel/'palette.json'),'--out',str(args.out/'assets'),
                               '--scale',str(scale)])
        subprocess.check_call([sys.executable,str(ROOT/'scripts'/'glb_motion.py'),
                               '--input',str(args.out/'assets'/f'{name}_pixelorama.glb'),
                               '--out',str(args.out/'assets'/f'{name}_pixelorama_animated.glb'),
                               '--motion',motion])
    # Prefer verified meshoptimizer/gltfpack 1.3.0 compression, then fall back to
    # the previous glTF Transform lossless pipeline; either may be unavailable.
    subprocess.check_call([sys.executable,str(ROOT/'scripts'/'meshoptimizer_bridge.py'),
                           '--game',str(args.out),'--mode','meshopt'])
    import json
    manifest=json.loads((args.out/'assets'/'optimized'/'manifest.json').read_text())
    if not manifest.get('assets'):
        subprocess.check_call([sys.executable,str(ROOT/'scripts'/'gltf_optimize.py'),
                               '--game',str(args.out),'--profile','safe'])
    print('Game:',args.out/'index.html')
    print('Open by static HTTP server: python -m http.server 8000 --directory',args.out)
    print('The HTML imports Three.js 0.187.0 from CDN; browser internet required.')
if __name__=='__main__':main()
