import sys,inspect,json
from pathlib import Path
import numpy as np
sys.path.insert(0,str(Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path(__file__).resolve().parent.parent))
from street_lantern_forge import Model
ops=['loft','ring','sweep','plate','leaf','glass']
orig={k:getattr(Model,k) for k in ops+['add']}
def conv(x):
 if isinstance(x,np.ndarray):return conv(x.tolist())
 if isinstance(x,(tuple,list)):return [conv(v) for v in x]
 if isinstance(x,(np.floating,float)):return float(x)
 if isinstance(x,np.integer):return int(x)
 return x
def wrap(k):
 fn=orig[k];sig=inspect.signature(fn)
 def f(self,*args,**kwargs):
  if k=='add' and self._record_depth:return fn(self,*args,**kwargs)
  a=sig.bind(self,*args,**kwargs);a.apply_defaults();vals=[conv(v) for key,v in a.arguments.items() if key not in ('self','name')]
  self._record.append([k,*vals]);self._record_depth+=1
  try:return fn(self,*args,**kwargs)
  finally:self._record_depth-=1
 return f
for k in ops+['add']:setattr(Model,k,wrap(k))
out={}
for name in ['vesper-19','briar-83','foundry-109','vesper-26','briar-102','foundry-144']:
 fam,seed=name.split('-');m=Model(fam,int(seed));m._record=[];m._record_depth=0;m.build()
 out[name]={'phase':m.phase,'seg':m.seg,'ops':m._record}
 print(name,len(m._record),len(m.parts),len(json.dumps(m._record)))
Path(sys.argv[2] if len(sys.argv)>2 else 'lamp-commands.json').write_text(json.dumps(out,separators=(',',':')))
