import pathlib as p,zipfile,hashlib,json
root=p.Path('.');files={}
def add(s):
 f=root/s
 if f.is_file():files[s]={'sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'bytes':f.stat().st_size}
# Preserve exact earlier W12 recovery archive contents (model templates and recipes) by copying all entries.
old=root/'Wyvern-W12-Exact-Four-Recovery.zip';oldz=zipfile.ZipFile(old);oldman=json.loads(oldz.read('RECOVERY-MANIFEST.json'));assert len(oldman['files'])==371
for f,v in oldman['files'].items():assert hashlib.sha256(oldz.read(f)).hexdigest()==v['sha256'];files[f]=v
# Current W13 base and W13m final code/compact recipes, exclude raw decoded arrays/redundant previews.
new=set()
for part in ['w13','w13m']:
 for f in (root/part).rglob('*'):
  if not f.is_file() or f.is_symlink():continue
  rel=f.relative_to(root).as_posix();bad=('/hydrated/','/geometry/','/near-frames/','/far-frames/','/macro-frames/','/sail-frames/','/limb-frames/','/capture/','/target/','/proc-models/','/plugin-stage/','/morph-exp/')
  if any(x in rel for x in bad):continue
  if f.suffix in ['.png','.jpg','.html','.log','.zip','.bundle.js','.raw'] and f.name!='index.html':continue
  if f.stat().st_size>1500000:continue
  add(rel);new.add(rel)
for part in ['w13','w13m']:
 for f in (root/part/'proc-models').rglob('*'):
  if f.is_file():rel=f.relative_to(root).as_posix();add(rel);new.add(rel)
for part in ['w13','w13m']:
 for pat in ['capture/*proof.json','qa/*proof.json','qa/*pixels.json','offline/*receipt.json']:
  for f in (root/part).glob(pat):rel=f.relative_to(root).as_posix();add(rel);new.add(rel)
manifest={'purpose':'Owner-authorized MIT Tailfin W13 exact source Sail and original correction fields. W12 reserve included unchanged, W13 and W13m packed templates and recipes included.','sourcePin':'905a6323d50ffa571c5c6c0ee0d68885c08521a6','sourceW12Library':'libfile_aef265406f1c8191988025950692eed3','sourceW12SHA':'06e5ec43be6513b12e2b7ac39a7f0ed3abf37d01499293035d3747b0f676a45a','files':files,'restore':'unzip; verify SHA manifest; previous w12/proc-models link to w11; materialize w13m recipes (raw morph worker data reconstructed from Zstd), reinstall pinned npm; final w13m/proc-models are exact; hydrate and verify.'}
with zipfile.ZipFile('Wyvern-W13-Exact-Four-Recovery.zip','w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
 for f in files:
  if f in new:z.write(root/f,f)
  else:z.writestr(f,oldz.read(f))
 z.writestr('RECOVERY-MANIFEST.json',json.dumps(manifest,indent=2))
with zipfile.ZipFile('Wyvern-W13-Exact-Four-Recovery.zip') as z:
 for f,v in files.items():assert hashlib.sha256(z.read(f)).hexdigest()==v['sha256']
print(len(files),p.Path('Wyvern-W13-Exact-Four-Recovery.zip').stat().st_size)
