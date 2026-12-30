from pathlib import Path
from PIL import Image
import numpy as np,json
p=Path('native');r=[]
for label in ['landscape','portrait']:
 for key in ['4-walk-0.300','6-jump-0.907']:
  a=np.array(Image.open(p/f'{label}-{key}-0.png').convert('RGB'),dtype=np.int16);b=np.array(Image.open(p/f'{label}-{key}-1.png').convert('RGB'),dtype=np.int16);d=np.abs(a-b)
  row={'orientation':label,'key':key,'mae':float(d.mean()),'p99':float(np.quantile(d,.99)),'changedPixelsGE3':int((d.max(2)>=3).sum()),'pixels':a.shape[0]*a.shape[1]}
  assert row['mae']<.01 and row['p99']==0;r.append(row)
Path('instancing-compare.json').write_text(json.dumps(r,indent=2));print(r)
