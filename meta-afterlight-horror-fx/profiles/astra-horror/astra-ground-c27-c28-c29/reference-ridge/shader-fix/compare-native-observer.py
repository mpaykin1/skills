"""Compare the real runtime images and WebGL material uniforms between two native contexts; do not change or soften acceptance gates."""
from pathlib import Path as P
import numpy as np,json
from PIL import Image
p=P('native-diagnostic');old=P('../drowned-city-reference-round16/compact-hero.png')
def arr(f):return np.asarray(Image.open(f).convert('RGB'),dtype=np.int16)
def stats(a,b):
 m=np.max(np.abs(a-b),2);return {'pixels':int((m>0).sum()),'max':int(m.max()),'over3':int((m>=3).sum()),'rmse':float(np.mean((a.astype('f8')-b)**2)**.5)}
src=arr(old);out={'baseFile':'R16 frozen 844x490, t=1.15; independently open both immutable R16 and nativefixed candidate in the same sequential Chromium session.'}
for name in ('actual','stock','wet','micro','fog','stock-reon','actual-reon'):
 a=p/('candidate-'+name+'.webp');b=p/('immutable-'+name+'.webp')
 if a.exists() and b.exists():out[name]={'candidateVsFreshImmutable':stats(arr(a),arr(b)),'freshImmutableVsFrozenStock':stats(arr(b),src),'candidateVsFrozenStock':stats(arr(a),src)}
A,B=[p/(n+'.json')for n in ['candidate','immutable']]
if A.exists() and B.exists():
 a,b=map(lambda f:json.loads(f.read_text()),[A,B]);out['errorsExternal']=[(q['errors'],q['external']) for q in (a,b)]
 if 'atStock' in a and 'atStock' in b and 'tracks'in a['atStock'] and 'tracks'in b['atStock']:
  out['actualCompleteNativeProgramsFailed']=[q['atStock']['shaderError']for q in (a,b)];out['actualPixelRayOwners']=[q['atStock']['pointNames']for q in (a,b)]
  A1=a['atStock']['tracks'];B1=b['atStock']['tracks'];out['materialCounts']=[len(A1),len(B1)];out['materialOrder']=[[(v['n'],v['mat'],v['material']) for v in c]for c in [A1,B1]];out['changedActualMaterials']=[]
  for x,y in zip(A1,B1):
   diff={k:[x.get(k),y.get(k)]for k in x.keys()|y.keys() if k not in ('material','tex') and x.get(k)!=y.get(k)}
   for i,(m,n)in enumerate(zip(x['tex'],y['tex'])):
    if not m or not n:
     if m!=n:diff['tex'+str(i)]=[m,n]
    else:
     for k in m.keys()|n.keys():
      if k!='id'and m.get(k)!=n.get(k):diff['tex'+str(i)+k]=[m.get(k),n.get(k)]
   if diff:out['changedActualMaterials'].append({'mesh':[x['n'],y['n']],'different':diff})
(p/'strict-stock-comparison.json').write_text(json.dumps(out,indent=2));print(json.dumps({k:v for k,v in out.items()if k not in ['actualPixelRayOwners','materialOrder','changedActualMaterials']},indent=1));print('different render material keys',[(e['mesh'],list(e['different']))for e in out.get('changedActualMaterials',[])])
