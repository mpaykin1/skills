from pathlib import Path
import json,zipfile,hashlib
r=Path('.');old=r/'Wyvern-W13-Exact-Four-Recovery.zip';sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha(old.read_bytes())=='882c1ab36393078f97265bd18839656db93685f27f8c2d807309815047a8308f'
with zipfile.ZipFile(old) as oz:
 j=json.loads(oz.read('RECOVERY-MANIFEST.json'));assert len(j['files'])==590
 files=dict(j['files']);new={}
 for f in (r/'w14/github-stage').rglob('*'):
  if not f.is_file():continue
  rel='w14/'+f.relative_to(r/'w14/github-stage').as_posix();b=f.read_bytes();new[rel]=b;files[rel]={'sha256':sha(b),'bytes':len(b)}
 f=r/'w14/build_recovery.py';rel='w14/build_recovery.py';new[rel]=f.read_bytes();files[rel]={'sha256':sha(new[rel]),'bytes':len(new[rel])}
 manifest={'purpose':'Owner-authorized exact W14 source armor fallback+scute source spec; prior W13 reserve preserved unchanged.','sourcePin':'905a6323d50ffa571c5c6c0ee0d68885c08521a6','sourceW13Library':'libfile_8079460382e48191bd23994d3503a34f','sourceW13SHA':'882c1ab36393078f97265bd18839656db93685f27f8c2d807309815047a8308f','files':files,'restore':'Unzip; verify every SHA. Recreate w12/proc-models -> ../w11/proc-models, w14/proc-models -> ../w13m/proc-models, w14/upstream -> ../w9/upstream, w14/qa/three -> ../../qa/three, w14/qa/meshopt_decoder.mjs -> ../../qa/meshopt_decoder.mjs. Reinstall previously pinned deps, materialize all prior recipe streams and w14/materialize.py. Then node w14/hydrate_node.mjs from w14; exact all W13. Source instructions in w14/README.md.'}
 out=r/'Wyvern-W14-Exact-Four-Recovery.zip'
 with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
  for path,v in j['files'].items():
   b=oz.read(path);assert sha(b)==v['sha256'];z.writestr(path,b)
  for path,b in new.items():z.writestr(path,b)
  z.writestr('RECOVERY-MANIFEST.json',json.dumps(manifest,indent=2))
 with zipfile.ZipFile(out) as z:
  assert all(sha(z.read(path))==v['sha256'] for path,v in files.items())
 print('W14 reserve',len(files),out.stat().st_size,sha(out.read_bytes()))
