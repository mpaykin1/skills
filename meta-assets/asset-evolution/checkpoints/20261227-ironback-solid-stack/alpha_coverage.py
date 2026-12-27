from pathlib import Path
import numpy as np,json,sys
from scipy.ndimage import binary_erosion,binary_fill_holes,label
from PIL import Image
f=Path(sys.argv[1]);r=json.load(open(f/'receipt.json'));rows=[]
for e in r['entries']:
 for p in e['pairs']:
  a=np.array(Image.open(f/p['3d']['file']).convert('RGBA'))[:,:,3]>0;b=np.array(Image.open(f/p['stack']['file']).convert('RGBA'))[:,:,3]>0
  core=binary_erosion(a,iterations=1);holes=core&~b;true=binary_fill_holes(a)&~a
  rows.append(dict(pose=e['pose'],res=e['res'],view=p['v'],zoom=p['z'],el=p['el'],source=int(a.sum()),missing=int((a&~b).sum()),interior=int(core.sum()),interiorMissing=int(holes.sum()),holeComponents=int(label(holes)[1]),spurious=int((b&~a).sum()),trueHoles=int(true.sum()),trueHolesFilled=int((true&b).sum()),iou=float((a&b).sum()/(a|b).sum())))
print('pairs',len(rows))
for res in sorted({x['res'] for x in rows}):
 x=[a for a in rows if a['res']==res];print(res,{k:sum(a[k] for a in x) for k in ['source','missing','interior','interiorMissing','holeComponents','spurious','trueHoles','trueHolesFilled']},'minIoU',min(y['iou'] for y in x))
json.dump(rows,open(f/'alpha-coverage.json','w'),indent=2)
