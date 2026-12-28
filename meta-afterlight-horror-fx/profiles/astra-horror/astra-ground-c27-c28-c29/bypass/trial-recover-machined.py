"""Check the original pre-upload physical machining vertices vs quantized runtime on only fittings with true nonadjacent collisions."""
from pathlib import Path as P
import json,gzip,subprocess,sys,re
p=P(__file__).resolve().parent;t=p.parent/'a02-astra-ground-shell-repair'/'metal-test';t.mkdir(parents=True,exist_ok=True)
old=json.loads(gzip.decompress((p/'axis-hardware/fixtures-welded.json.verified.gz').read_bytes()));bad=json.loads((p/'bank-self-bvh.json').read_text());ids=[int(w['name'].split()[-1]) for w in bad['witnesses'] if w['name'].startswith('fixtures / machined')];test=[]
for i in ids:
 a=old[i];test.append(dict(kind='fixtures',name='fixtures / machined '+a['tag']+' '+str(i),p=a['p'],ix=a['ix']))
(t/'bank-self.input.gz').write_bytes(gzip.compress(json.dumps(test).encode(),mtime=0));(t/'bank-self-bvh.py').write_bytes((p/'bank-self-bvh.py').read_bytes());subprocess.run(['blender','-b','-t','1','--factory-startup','--python-exit-code','1','-P',str(t/'bank-self-bvh.py')],cwd=t,check=True)
(t/'classify-self-pairs.py').write_bytes((p/'classify-self-pairs.py').read_bytes());subprocess.run([sys.executable,str(t/'classify-self-pairs.py')],cwd=t,check=True)
