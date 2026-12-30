"""Build the calibrated source-derived Chitin multilegged demo from authorized original GLB."""
import argparse,base64,hashlib,pathlib,subprocess,sys
p=pathlib.Path(__file__).resolve().parent
ap=argparse.ArgumentParser();ap.add_argument("source",type=pathlib.Path);args=ap.parse_args()
data=args.source.read_bytes();h=hashlib.sha256(data).hexdigest()
expected="5b24827ca1acdd54c1b7164ef10d7d5f16f717f0c6622c2c5f7359eaf0a55c2b"
if h!=expected:raise SystemExit("HOLD: wrong source; recalibrate anatomical planes, axis, joints and verified rights instead of reusing Chitin landmarks")
(p/"asset.mjs").write_text('export const sourceGLB="'+base64.b64encode(data).decode()+'";\n')
subprocess.run([str(p/"node_modules/.bin/esbuild"),"viewer.mjs","--bundle","--format=iife","--target=es2020","--minify","--outfile=viewer.js"],cwd=p,check=True)
subprocess.run([sys.executable,"pack.py"],cwd=p,check=True)
