import importlib.util,tempfile,json
from pathlib import Path
from dispatcher_snapshot import snapshot
from graph_scan import scan
import sys,os
# Actual existing dispatcher supplied by authorized installed package / live source.
spec=importlib.util.spec_from_file_location("dispatcher",sys.argv[1]);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
with tempfile.TemporaryDirectory() as tmp:
 base=Path(tmp);staging=base/'staging';staging.mkdir();lib=base/'library';lib.mkdir();calls=[]
 def adapter(project,phase,proposal):
  calls.append(phase)
  if phase=='assess':return {'task':'write isolated fixture','target':'fixture','priority':1}
  p=staging/'proof.txt';p.write_text('META Control Center integration fixture\n');return {'artifacts':[str(p)],'validated':True}
 ctx={'staging':str(staging),'project':'synthetic integration fixture'}
 for i in range(2):state=m.dispatch(ctx,{'fixture-skill':'1.0'},{'fixture-skill':adapter},lib,'proof-fixture',8)
 assert calls==['assess','execute']
 r=snapshot(lib,'proof-fixture');assert r['jobs'][0]['status']=='saved_local' and r['jobs'][0]['artifacts'][0]['readback']=='pass' and not r['published']
 # Real state corruption must be rejected.
 p=next((lib/'objects').glob('*/*'));p.write_text('tampered')
 try:snapshot(lib,'proof-fixture');raise AssertionError('tamper accepted')
 except ValueError as e:assert 'integrity' in str(e)
 # Graph changed file invalidation, static dependency, no dynamic execution.
 a=base/'graph';a.mkdir();(a/'SKILL.md').write_text('---\nname: demo-skill\n---\n');(a/'lib.py').write_text('import os\n');(a/'m.mjs').write_text("import './dep.mjs';\n");(a/'dep.mjs').write_text("export const x=1;\n")
 g1=scan(a,base/'cache.json',base/'one.json');g2=scan(a,base/'cache.json',base/'two.json');assert g1['stats']['parsed']==4 and g2['stats']['cacheReused']==4 and g1['stats']['localModuleEdges']==1
 (a/'lib.py').write_text('import sys\n');g3=scan(a,base/'cache.json',base/'three.json');assert g3['stats']['parsed']==1 and g3['stats']['cacheReused']==3
 print(json.dumps({'dispatcher':'actual installed code','executionCalls':calls,'readback':r['jobs'][0]['artifacts'][0]['readback'],'tamperedObjectRejected':True,'graphIncremental':g3['stats'],'scope':'synthetic local adapter; no owner game changes'}))
