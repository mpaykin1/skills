from pathlib import Path
import json, zipfile
root=Path(__file__).resolve().parent
out=root/'build'
out.mkdir(exist_ok=True)
for p in sorted((root/'recipes').glob('*.json')):
 r=json.loads(p.read_text())
 source=root/'sources'/r['name']
 dest=out/(r['name']+'-'+r['to_version']+'.zip')
 m=source/'plugin.json'
 if not m.exists(): m=source/'.codex-plugin/plugin.json'
 assert json.loads(m.read_text())['version']==r['to_version']
 assert 'Mandatory META CHECKPOINT GUARD v1.2' in (source/r['entrypoint']).read_text()
 assert 'START_HERE.md' in (source/'skills/meta-checkpoint-guard/SKILL.md').read_text()
 with zipfile.ZipFile(dest,'w',zipfile.ZIP_DEFLATED) as z:
  for f in sorted(source.rglob('*')):
   if f.is_file(): z.write(f,f.relative_to(source))
 print(dest.name, dest.stat().st_size)
