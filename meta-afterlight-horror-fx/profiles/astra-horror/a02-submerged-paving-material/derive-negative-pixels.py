"""Derive private exact native A/B residual pixel observations without any threshold."""
from PIL import Image
import numpy as np,json,argparse,pathlib
p=argparse.ArgumentParser();p.add_argument('--native',type=pathlib.Path,required=True);p.add_argument('--out',type=pathlib.Path,required=True);q=p.parse_args()
a=np.asarray(Image.open(q.native/'transmission-disabled-paving-on.png').convert('RGB'),dtype=np.int16);b=np.asarray(Image.open(q.native/'transmission-disabled-paving-off.png').convert('RGB'),dtype=np.int16)
assert a.shape==b.shape
d=np.abs(a-b).max(axis=2);y,x=np.where(d>0)
out=[{'x':int(i),'y':int(j),'u':(i+.5)/a.shape[1],'v':(j+.5)/a.shape[0],'delta':int(d[j,i]),'on':a[j,i].tolist(),'off':b[j,i].tolist()} for j,i in zip(y,x)]
q.out.write_text(json.dumps(out,indent=2))
print(len(out))
