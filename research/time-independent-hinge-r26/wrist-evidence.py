from source import read
import numpy as np,json
from pathlib import Path
out=[]
for side in [0,1]:
 h,rest,I,w,lab,weights,j,frames,first,W,E,G,comp=read(side)
 root=np.sum(np.where(j==0,weights,0),axis=1)==65535
 wrist=(lab==16)&~root
 assert np.count_nonzero(root)>0 and np.count_nonzero(wrist)>0
 qs=[]
 for phase,M,q,full in frames:
  m=M[:3,:3];angle=np.rad2deg(np.arccos(np.clip((np.trace(m)-1)/2,-1,1)))
  assert np.array_equal(q[root],rest[root]) and np.array_equal(full[root],rest[root])
  qs.append({'phase':phase,'sourceWristRotationDegrees':float(angle),'wristCentroidMoveNormalized':float(np.linalg.norm(q[wrist].mean(0)-rest[wrist].mean(0))/h['scale']),'rootExact':True})
 out.append({'side':side,'sourceSHA':h['sha'],'rootOnlySourceVertices':int(root.sum()),'wristSourceVertices':int(wrist.sum()),'frames':qs})
Path('wrist-evidence.json').write_text(json.dumps({'scope':'actual existing source R15 wrist transform and fixed root; no new wrist animation claim','hands':out},indent=2))
print(json.dumps(out))
