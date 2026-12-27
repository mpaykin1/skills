import pathlib as p,zipfile,hashlib,json,os
root=p.Path('.');files={}
def add(s):
 f=root/s
 if f.is_file():files[s]={'sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'bytes':f.stat().st_size}
for part in ['w7','w8','w9','w10','anatomy-forge','w11','w12']:
 for f in (root/part).rglob('*'):
  if not f.is_file() or f.is_symlink():continue
  rel=f.relative_to(root).as_posix();bad=('node_modules/','/hydrated/','/geometry/','/near-frames/','/far-frames/','/macro-frames/','/capture/','/target/','/lod85/','/quant85/','/morph14/','/quant16/','/final-proc/','/proc-models/','/plugin-stage/')
  if any(x in rel for x in bad):continue
  if f.suffix in ['.png','.jpg','.html','.log','.zip','.bundle.js'] and not (f.name=='index.html'):continue
  if f.stat().st_size>1500000:continue
  add(rel)
# Independent exact original packed models and metadata, not temporary derived geometry.
for f in (root/'w11/proc-models').rglob('*'):
 if f.is_file():add(f.relative_to(root).as_posix())
# Native proof and original source recipe files are useful; no raw source mesh duplication.
for f in (root/'w12/capture').glob('*proof.json'):add(f.relative_to(root).as_posix())
for f in (root/'w12/qa').glob('*proof.json'):add(f.relative_to(root).as_posix())
for f in (root/'w12/qa').glob('*pixels.json'):add(f.relative_to(root).as_posix())
for f in (root/'w12/offline').glob('*receipt.json'):add(f.relative_to(root).as_posix())
add('w11/expected-receipt.json');add('w12/recovery-proof.json')
manifest={'purpose':'Owner-authorized MIT Tailfin exact W12 four-family recovery reserve. Restore original W11 packed models, W12 source Hide recipes; no extra audio/assets.','sourcePin':'905a6323d50ffa571c5c6c0ee0d68885c08521a6','sourceW6Library':'libfile_46eb28fb0088819188a3050e5fbd74b3','sourceW11HTML':'libfile_c1b37c333258819192b48a3152b2259e','files':files,'restore':'unzip; ln -s ../w11/proc-models w12/proc-models; install pinned Node deps; original W11 packed SHA in w12/recovery-proof.json; materialize recipes if binary missing; hydrate W12 and verify.'}
with zipfile.ZipFile('Wyvern-W12-Exact-Four-Recovery.zip','w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
 for f in files:z.write(root/f,f)
 z.writestr('RECOVERY-MANIFEST.json',json.dumps(manifest,indent=2))
with zipfile.ZipFile('Wyvern-W12-Exact-Four-Recovery.zip') as z:
 for f,v in files.items():assert hashlib.sha256(z.read(f)).hexdigest()==v['sha256']
print(len(files),p.Path('Wyvern-W12-Exact-Four-Recovery.zip').stat().st_size)
