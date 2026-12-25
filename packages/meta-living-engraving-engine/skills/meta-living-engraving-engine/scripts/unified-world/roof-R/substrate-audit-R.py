import json,gzip,numpy as np
from pathlib import Path
out=[]
def tri(d):
 p=np.asarray(d['p'],np.float32).reshape(-1,3);n=np.asarray(d['n'],np.float32).reshape(-1,3);u=np.asarray(d['uv'],np.float32).reshape(-1,2);z=np.concatenate([p,n,u],axis=1);i=np.asarray(d['i'] if d['i'] is not None else list(range(len(p))));return z[i].reshape(-1,3,8)
for f in sorted(Path('native-data').glob('*.json.gz')):
 d=json.loads(gzip.decompress(f.read_bytes()));A={m:tri(x) for m,x in d['base'].items()};B={m:tri(x) for m,x in d['new'].items()};parts=0;nt=0
 for a,b in zip(d['parts'],d['newParts']):
  if a['kind']!='roof':continue
  x=A[a['m']][a['start']:a['start']+a['count']];y=B[b['m']][b['start']:b['start']+b['count']];assert np.array_equal(x,y);parts+=1;nt+=len(x)
 assert parts>0;out.append({'family':f.name.split('.')[0],'true_structural_roof_parts':parts,'actual_substrate_triangles_exact':nt})
assert len(out)==8;Path('substrate-R-proof.json').write_text(json.dumps(out,indent=2));print('ROOF SUBSTRATE PASS',sum(x['true_structural_roof_parts'] for x in out),sum(x['actual_substrate_triangles_exact'] for x in out))
