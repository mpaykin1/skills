from pathlib import Path
import numpy as np,json
from scipy.spatial import cKDTree
r=Path(__file__).resolve().parent;rec=json.loads((r/'runtime-cpu-test-receipt-r2.json').read_text());rows=[]
for i,c in enumerate(rec['animations']):
 for s in c['snapshots']:
  p=round(s['phase']*100);a=np.fromfile(r/f'runtime-r2-{i}-{p}.xyz',dtype='<f4').reshape(-1,3);b=np.fromfile(r/f'blender-{i}-{p}.xyz',dtype='<f4').reshape(-1,3);assert len(a)==len(b)==3373;d=np.r_[cKDTree(a).query(b,k=1)[0],cKDTree(b).query(a,k=1)[0]]
  rows.append({'clip':c['name'],'phase':s['phase'],'sourceRendererVertices':len(a),'independentBlenderVertices':len(b),'symmetricNearestMaxMetres':float(np.max(d)),'symmetricNearestP95Metres':float(np.percentile(d,95)),'symmetricNearestMeanMetres':float(np.mean(d))})
print('all 36 max',max(q['symmetricNearestMaxMetres'] for q in rows),'worst P95',max(q['symmetricNearestP95Metres'] for q in rows));(r/'independent-skin-comparison.json').open('x').write(json.dumps(rows,indent=2))
