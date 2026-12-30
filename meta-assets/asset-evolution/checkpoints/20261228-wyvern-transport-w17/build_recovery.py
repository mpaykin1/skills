from pathlib import Path
import hashlib,json,zipfile
r=Path('.');old=r/'Wyvern-W16-Exact-Four-Recovery.zip';sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha(old.read_bytes())=='30dd4315fc4efcac000987d47fdd3f8ae078053ae35671699729944907a78cfd'
with zipfile.ZipFile(old) as oz:
 j=json.loads(oz.read('RECOVERY-MANIFEST.json'));assert len(j['files'])==824
 files=dict(j['files']);new={}
 for f in (r/'w17/github-stage').rglob('*'):
  if not f.is_file():continue
  rel='w17/'+f.relative_to(r/'w17/github-stage').as_posix();b=f.read_bytes();new[rel]=b;files[rel]={'sha256':sha(b),'bytes':len(b)}
 m={'purpose':'Owner-authorized W17 exact ASCII transport; all W16 source recipes and 824 prior manifest entries retained.','sourcePin':'905a6323d50ffa571c5c6c0ee0d68885c08521a6','sourceW16Library':'libfile_70bcf28d21388191a40aea859b50ebb9','sourceW16SHA':'30dd4315fc4efcac000987d47fdd3f8ae078053ae35671699729944907a78cfd','files':files,'restore':'Continue exact W16 recovery per w16/README.md; verify prior manifest and payload SHAs, generate four exact W16 HTMLs via w16/offline/build.py, then python w17/pack.py. Run W17 verification commands per w17/README.md.'}
 out=r/'Wyvern-W17-Exact-Four-Recovery.zip'
 with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
  for p,v in j['files'].items():
   b=oz.read(p);assert sha(b)==v['sha256'];z.writestr(p,b)
  for p,b in new.items():z.writestr(p,b)
  z.writestr('RECOVERY-MANIFEST.json',json.dumps(m,indent=2))
 with zipfile.ZipFile(out) as z:assert all(sha(z.read(p))==v['sha256'] for p,v in files.items())
 print('W17 reserve',len(files),out.stat().st_size,sha(out.read_bytes()))
