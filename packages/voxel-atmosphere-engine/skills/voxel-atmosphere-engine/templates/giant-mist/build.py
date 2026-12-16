#!/usr/bin/env python3
"""Copy the exact reference scene, or rebuild its offline HTML using pinned npm deps."""
import argparse, pathlib, shutil, subprocess, sys, tempfile
ROOT=pathlib.Path(__file__).resolve().parent
RUNTIME=ROOT.parents[3]/'runtime'

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--out',type=pathlib.Path,required=True)
    ap.add_argument('--rebuild',action='store_true')
    args=ap.parse_args()
    out=args.out.resolve()
    if out.exists():raise SystemExit('Destination exists; will not overwrite.')
    if not args.rebuild:
        out.parent.mkdir(parents=True,exist_ok=True)
        shutil.copy2(ROOT/'index.html',out)
        return
    npm=shutil.which('npm.cmd') or shutil.which('npm')
    if not npm or not shutil.which('node'):raise SystemExit('Node and npm required for rebuild.')
    with tempfile.TemporaryDirectory(prefix='giant-mist-') as tmp:
        p=pathlib.Path(tmp)
        for n in ('package.json','package-lock.json','scene_v27.js','monk_mesh_v27.json','giant_hand_v2.glb','pack_html_v27.py'):
            shutil.copy2(ROOT/n,p/n)
        shutil.copy2(RUNTIME/'giant_mist.js',p/'giant_mist.js')
        shutil.copytree(RUNTIME/'vendor',p/'vendor')
        s=p/'scene_v27.js'
        src=s.read_text(encoding='utf-8')
        marker="'../../../../runtime/giant_mist.js'"
        if src.count(marker)!=1:raise RuntimeError('Shared runtime import mismatch')
        s.write_text(src.replace(marker,"'./giant_mist.js'"),encoding='utf-8')
        subprocess.run([npm,'ci','--no-audit','--no-fund'],cwd=p,check=True)
        subprocess.run(['node','-e',"require('esbuild').buildSync({entryPoints:['scene_v27.js'],bundle:true,format:'iife',minify:true,outfile:'bundle_v27.js'})"],cwd=p,check=True)
        subprocess.run([sys.executable,'-X','utf8','pack_html_v27.py'],cwd=p,check=True)
        out.parent.mkdir(parents=True,exist_ok=True)
        shutil.copy2(p/'GiantMist_v27.html',out)
    print(out)
if __name__=='__main__':main()
