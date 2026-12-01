from pathlib import Path
import json, zipfile
root=Path(__file__).resolve().parent
out=root/'build-redacted'
out.mkdir(exist_ok=True)
count=0
for p in sorted((root/'recipes').glob('*.json')):
 r=json.loads(p.read_text())
 if not r.get('private_fields'): continue
 source=root/'sources'/r['name']
 dest=out/(r['name']+'-'+r['to_version']+'-redacted.zip')
 for f in r['private_fields']:
  assert json.loads((source/f['path']).read_text())['author']['email']=='__META_PRIVATE_AUTHOR_EMAIL__'
  assert json.loads((source/f['path']).read_text())['version']==r['to_version']
 assert 'Mandatory META CHECKPOINT GUARD v1.2' in (source/r['entrypoint']).read_text()
 assert 'START_HERE.md' in (source/'skills/meta-checkpoint-guard/SKILL.md').read_text()
 with zipfile.ZipFile(dest,'w',zipfile.ZIP_DEFLATED) as z:
  for f in sorted(source.rglob('*')):
   if f.is_file(): z.write(f,f.relative_to(source))
 count+=1
 print(dest.name, dest.stat().st_size)
assert count==14, count
