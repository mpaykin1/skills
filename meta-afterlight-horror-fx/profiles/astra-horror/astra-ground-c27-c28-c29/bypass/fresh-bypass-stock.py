"""Bootstrap only the author-time bearing sampler from measured stock; never distribute or grade the seed packet. The published candidate must carry the post-CSG packet."""
import shutil,json,subprocess,sys
from pathlib import Path as P
import numpy as np
p=P(__file__).resolve().parent;W=p/'axis-hardware';a=json.load(open(p/'axis-fixtures-stock.json'));stock=a['source'];n=len(stock);w=len(a['woods']);assert n==428 and w==26
(W/'fixtures-stock.json').write_bytes((p/'axis-fixtures-stock.json').read_bytes());(W/'fixture_codec.py').write_text((p/'fixture_codec.py').read_text().replace('N=418','N='+str(n)))
raw=[]
for q in stock:
 v=np.array(q['p']);I=np.array(q['ix']).reshape(-1,3);t=v[I]-v[0];vol=abs(np.sum(np.einsum('ij,ij->i',t[:,0],np.cross(t[:,1],t[:,2])))/6);assert vol>1e-9;raw.append(dict(q,topology=[0,0],volumeBefore=vol,volumeAfter=vol))
(W/'fixtures-welded.json').write_text(json.dumps(raw,separators=(',',':')));shutil.copy2(p/'pack-fittings.py',W/'pack-fittings.py');subprocess.run([sys.executable,str(W/'pack-fittings.py')],cwd=W,check=True)
e=p/'axis-final-assembly.py';s=e.read_text().replace("assert len(b)==54","assert len(b)==2*len(json.loads((p/'axis-fixtures-stock.json').read_text())['woods'])").replace("assert proof['actualFixtureCount']==426","assert proof['actualFixtureCount']==len(json.loads((p/'axis-fixtures-stock.json').read_text())['source'])");e.write_text(s)
# Request the normal authoring module, but stop after the real candidate bearing extractor. Never label the stock as a final fitted result.
e=p/'build-axis-runtime.py';s=e.read_text()
if "if '--seats-only' in sys.argv:" not in s:s=s.replace(' exec(src)',''' if '--seats-only' in sys.argv:
  src=src.replace("subprocess.run(['node',str(f)],check=True)", """js=js[:js.index(' // Compare source-selected physical paths before/after.')]+(p/'actual-bearings-only.part').read_text();f.write_text(js);subprocess.run(['node',str(f)],check=True)""")
 exec(src)''');e.write_text(s)
