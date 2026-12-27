from pathlib import Path
import json,zipfile,hashlib
r=Path('.');old=r/'Wyvern-W14-Exact-Four-Recovery.zip';sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha(old.read_bytes())=='8c8daffa6af0750555eb188c4aca210d19f11bca67aeb24b35761af535397980'
with zipfile.ZipFile(old) as oz:
 j=json.loads(oz.read('RECOVERY-MANIFEST.json'));assert len(j['files'])==664
 files=dict(j['files']);new={}
 for f in (r/'w15/github-stage').rglob('*'):
  if not f.is_file():continue
  rel='w15/'+f.relative_to(r/'w15/github-stage').as_posix();b=f.read_bytes();new[rel]=b;files[rel]={'sha256':sha(b),'bytes':len(b)}
 # exact new packed templates and actual binary payloads (private recovery only, no public model binaries)
 for f in (r/'w15/proc-models').rglob('*'):
  if not f.is_file():continue
  rel=f.relative_to(r).as_posix();b=f.read_bytes();new[rel]=b;files[rel]={'sha256':sha(b),'bytes':len(b)}
 manifest={'purpose':'Owner-authorized exact W15 native Iris/Cornea/mouth geometry; prior W14 recovery unchanged.','sourcePin':'905a6323d50ffa571c5c6c0ee0d68885c08521a6','sourceW14Library':'libfile_11b31f4157cc8191a6c2496f6d25c2c1','sourceW14SHA':'8c8daffa6af0750555eb188c4aca210d19f11bca67aeb24b35761af535397980','files':files,'restore':'Unzip; verify every SHA. Restore previous symlinks w12/proc-models -> ../w11/proc-models, w14/proc-models -> ../w13m/proc-models, w15/upstream -> ../w9/upstream, w15/qa/three -> ../../qa/three, w15/qa/meshopt_decoder.mjs -> ../../qa/meshopt_decoder.mjs. Reinstall pinned deps and materialize previous + w15 recipes; w15/proc-models exact new templates included. Rebuild prior w14 offline scute worker from source when building new W15 HTML. See w15/README.md.'}
 out=r/'Wyvern-W15-Exact-Four-Recovery.zip'
 with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
  for path,v in j['files'].items():
   b=oz.read(path);assert sha(b)==v['sha256'];z.writestr(path,b)
  for path,b in new.items():z.writestr(path,b)
  z.writestr('RECOVERY-MANIFEST.json',json.dumps(manifest,indent=2))
 with zipfile.ZipFile(out) as z:assert all(sha(z.read(path))==v['sha256'] for path,v in files.items())
 print('W15 reserve',len(files),out.stat().st_size,sha(out.read_bytes()))
