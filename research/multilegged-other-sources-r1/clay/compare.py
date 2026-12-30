import json, pathlib, numpy as np
from PIL import Image
p=pathlib.Path.cwd();r=[]
for label in ['landscape','portrait']:
 for key in ['4-0-walk-0.30','6-0-attack-0.62']:
  a=np.asarray(Image.open(p/f'{label}-{key}-0.png').convert('RGB')).astype('i2')
  b=np.asarray(Image.open(p/f'{label}-{key}-1.png').convert('RGB')).astype('i2');d=abs(a-b)
  r.append({'label':label,'key':key,'mae':float(d.mean()),'p99':float(np.quantile(d,.99)),'changed>=3':int((d.max(2)>=3).sum())})
print(r);(p/'instancing-compare.json').write_text(json.dumps(r,indent=2))
