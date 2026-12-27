import sys,inspect,json,pathlib,hashlib
sys.path.insert(0,'Art')
from loom import Loom
orig=Loom.emit;rows=[]
def hook(self,v,f,layer=0):
 if layer==1:
  frame=inspect.currentframe().f_back
  assert frame.f_code.co_name=='curl'
  steps=frame.f_locals['steps']; n=len(v)//(2*(steps+1))
  assert len(v)==n*(steps+1)*2 and len(f)==n*steps*2
  rows.append([self.key,int(steps),n])
 return orig(self,v,f,layer)
Loom.emit=hook
import luna
pathlib.Path('../hair-layout.json').write_text(json.dumps(rows))
print('SHA',hashlib.sha256(pathlib.Path('Work/Luna.raw').read_bytes()).hexdigest())
