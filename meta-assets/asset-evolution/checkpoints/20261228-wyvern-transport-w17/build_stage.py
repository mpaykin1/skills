from pathlib import Path
import shutil,json,zipfile,hashlib
r=Path(__file__).resolve().parent;stage=r/'github-stage'
paths=['README.md','SKILL-SUPPLEMENT.md','LICENSE-Tailfin','decode.js','pack.py','verify.cjs','test_fuzz.py','fuzz-proof.json','packing-proof.json','proof.json','build_proof.py','build_stage.py','build_recovery.py','offline/verify_pairs.cjs','offline/verify_diagnostic.cjs','offline/diagnostic-runtime.mjs','offline/verify.cjs','offline/verify_auto.cjs','offline/pairs-proof.json','offline/diagnostic-proof.json','offline/auto-receipt.json']+[f'offline/{n}-{s}.json' for n in ['Ironback','Needlewing','Crownback','Reedclaw'] for s in ['size','receipt']]
# no large HTML, binaries, private prior source or screenshots in Git source overlay; exact rebuild recipe.
for f in paths:
 d=stage/f;d.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(r/f,d)
out=r/'Model-Compression-W17-Source-Overlay.zip'
with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
 for f in sorted(paths):z.write(stage/f,'skills/model-compression/wyvern-transport-w17/'+f)
print('stage',len(paths),'overlay',out.stat().st_size,hashlib.sha256(out.read_bytes()).hexdigest())
