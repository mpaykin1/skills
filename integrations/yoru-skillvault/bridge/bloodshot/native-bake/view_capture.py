"""Drive native Bloodshot headless viewer via upstream documented file IPC; no UI automation."""
import json,time,sys,hashlib
from pathlib import Path
ctrl,root,ref,cand=map(Path,sys.argv[1:])
ctrl=ctrl.resolve();root=root.resolve();root.mkdir(exist_ok=True,parents=True)
i=int(time.time())*100
def cmd(payload):
 global i
 i+=1;tag=f'{i:04d}';f=ctrl/'cmd'/(tag+'.json');t=f.with_suffix('.tmp');t.write_text(json.dumps(payload));t.rename(f)
 r=ctrl/'reply'/(tag+'.json');limit=time.monotonic()+30
 while not r.exists() and time.monotonic()<limit:time.sleep(.08)
 if not r.exists():raise TimeoutError(tag)
 p=json.loads(r.read_text());assert p.get('ok'),p
 return p
def state(expected,yaw=None,elevation=None):
 limit=time.monotonic()+45
 while time.monotonic()<limit:
  s=json.loads((ctrl/'state.json').read_text())
  if Path(s['item']['target']).resolve()==expected.resolve() and s['build_status']=='ready' and s['render']['w']>0 and s['render']['quality']=='settled' and (yaw is None or abs(((s['orbit']['yaw']-yaw+180)%360)-180)<.01) and (elevation is None or abs(s['orbit']['elevation']-elevation)<.01):
   return s
  if s['build_status']=='error':raise RuntimeError(s['build_detail'])
  time.sleep(.15)
 raise TimeoutError('viewer did not settle')
records=[]
for label,p in [('original',ref),('variant',cand)]:
 cmd({'op':'open','kind':'glb','target':str(p.resolve()),'title':'Foundry109 metal-only diagnostic'})
 state(p)
 for name,yaw,elevation in [('front',0,0),('right',90,0),('back',180,0),('left',-90,0),('top',0,80)]:
  cmd({'op':'camera','yaw':yaw,'elevation':elevation,'distance':1})
  time.sleep(.9)
  s=state(p,yaw,elevation)
  # A reply to a camera command is not proof of render; check settled state and exact requested pose.
  if abs(s['orbit']['elevation']-elevation)>.01 or abs(((s['orbit']['yaw']-yaw+180)%360)-180)>.01:raise ValueError('wrong view')
  dest=root/f'{label}-{name}.png';cmd({'op':'screenshot','path':str(dest)})
  if not dest.is_file() or dest.stat().st_size<1000:raise ValueError('no screenshot')
  records.append({'label':label,'view':name,'sha256':hashlib.sha256(dest.read_bytes()).hexdigest(),'part_count':s['part_count'],'orbit':s['orbit'],'render':s['render']})
(root/'native-views.json').write_text(json.dumps(records,indent=2))
cmd({'op':'quit'})
