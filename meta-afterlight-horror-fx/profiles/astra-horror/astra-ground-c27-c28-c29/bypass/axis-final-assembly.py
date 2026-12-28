"""Machine the actual selected *final* structural bearing solids out of intersecting actual mounting chairs, never waive them. All original geometry semantics retained."""
from pathlib import Path as P
import json, subprocess,sys,os
p=P(__file__).resolve().parent;d=p/'axis-hardware'
b=json.loads((d/'bearings-world.json').read_text());assert len(b)==2*len(json.loads((p/'axis-fixtures-stock.json').read_text())['woods']),('expected two proven seats per each wooden sleeper',len(b))
s=(p/'carve-fittings.py').read_text().replace("allQ=d['rails']+d['woods']+d['source']","allQ=d['rails']+d['woods']+json.loads((P/'bearings-world.json').read_text())+d['source']").replace("'wood':1,'fishplate'","'wood':1,'bearing':1,'fishplate'");(d/'carve-fittings.py').write_text(s)
s=(p/'pack-fittings.py').read_text().replace('if small.any():','tr32=tr.astype(np.float32);small |= np.linalg.norm(np.cross(tr32[:,1]-tr32[:,0],tr32[:,2]-tr32[:,0]),axis=1)<1e-11\n if small.any():');(d/'pack-fittings.py').write_text(s)
for name,cmd in [('axis-recut.log',['blender','-b','-t','1','--factory-startup','-P','carve-fittings.py']),('axis-clean.log',['blender','-b','-t','1','--factory-startup','-P','repair-cut-surface.py']),('axis-weld.log',[sys.executable,'stitch-fittings.py']),('axis-vpack.log',[sys.executable,'pack-fittings.py']),('axis-full-csg.log',['blender','-b','-t','1','--factory-startup','-P','audit-solid-fittings.py'])]:
 if cmd[0]=='blender':cmd[-1]=str(d/cmd[-1])
 with open(d/name,'w') as out:subprocess.run(cmd,cwd=d,env={**os.environ,'PWD':str(d)},stdout=out,stderr=subprocess.STDOUT,check=True)
proof=json.loads((d/'seat-solid-proof.json').read_text());assert proof['actualFixtureCount']==len(json.loads((p/'axis-fixtures-stock.json').read_text())['source']);print(proof['actualFixtureCount'],'true inputs checked',proof['closedFailures'],proof['above1mm3'])
