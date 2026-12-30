from pathlib import Path
import json,zipfile,hashlib
r=Path('.');old=r/'Wyvern-W15-Exact-Four-Recovery.zip';sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha(old.read_bytes())=='92f911e64031540e775725170165d62f6efdb3ce4cb153825a458edbcb7c3ea6'
with zipfile.ZipFile(old) as oz:
 j=json.loads(oz.read('RECOVERY-MANIFEST.json'));assert len(j['files'])==737
 files=dict(j['files']);new={}
 for f in (r/'w16/github-stage').rglob('*'):
  if not f.is_file():continue
  rel='w16/'+f.relative_to(r/'w16/github-stage').as_posix();b=f.read_bytes();new[rel]=b;files[rel]={'sha256':sha(b),'bytes':len(b)}
 manifest={'purpose':'Owner-authorized W16 exact source-compatible corrective field repack; W15 exact original templates and all previous reserve preserved unchanged.','sourcePin':'905a6323d50ffa571c5c6c0ee0d68885c08521a6','sourceW15Library':'libfile_c7a9b98d5ee08191a1145d8eb01503b9','sourceW15SHA':'92f911e64031540e775725170165d62f6efdb3ce4cb153825a458edbcb7c3ea6','files':files,'restore':'Unzip; verify all SHA. Restore previous symlinks w12/proc-models -> ../w11/proc-models, w14/proc-models -> ../w13m/proc-models, w16/proc-models -> ../w15/proc-models, w16/qa/three -> ../../qa/three, w16/qa/meshopt_decoder.mjs -> ../../qa/meshopt_decoder.mjs. Reinstall pinned deps and materialize W13m/W14/W15/W16 recipes; regenerate original W15 hydrated reference if absent. Rebuild W14 scute and W15 eye worker, new W16 correction worker. See w16/README.md.'}
 out=r/'Wyvern-W16-Exact-Four-Recovery.zip'
 with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
  for path,v in j['files'].items():
   b=oz.read(path);assert sha(b)==v['sha256'];z.writestr(path,b)
  for path,b in new.items():z.writestr(path,b)
  z.writestr('RECOVERY-MANIFEST.json',json.dumps(manifest,indent=2))
 with zipfile.ZipFile(out) as z:assert all(sha(z.read(path))==v['sha256'] for path,v in files.items())
 print('W16 reserve',len(files),out.stat().st_size,sha(out.read_bytes()))
