from PIL import Image
from pathlib import Path
import numpy as np,json
P=Path.cwd();R={}
for k in ['Stone','Wood','Foundry']:
 q={}
 for act in ['idle','walk','run','attack']:
  x=np.array(Image.open(P.parent/f'Violet{k}1-landscape-{act}.png').convert('RGB'))[40:540,0:800]
  y=np.array(Image.open(P/f'Violet{k}2-landscape-{act}.png').convert('RGB'))[40:540,0:800]
  # exclusion of title/controls only; unchanged landscape camera/pose and scene expected.
  d=np.abs(x.astype(np.int16)-y.astype(np.int16));q[act]={'exactPix':int(np.all(d==0,axis=2).sum()),'totalPix':x.shape[0]*x.shape[1],'MAE':float(d.mean()),'max':int(d.max())}
 R[k]=q
print(json.dumps(R,indent=2));(P/'native-parity.json').write_text(json.dumps(R,indent=2))
