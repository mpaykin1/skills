"""Conservative source-pose bounding boxes for picking/culling (all 915 actual donor sampled posed vertices)."""
import json,math,itertools
from pathlib import Path
q=json.load(open('handoff/W15-titan-world-ground-and-AABB-road.json'));out={}
for a in q['actors']:
 p=a['worldPlacement'];x,y,z=p['parentPosition'];s=p['parentScale'];r=math.radians(p['rotationDeg']);c=math.cos(r);n=math.sin(r);out[a['actor']]={}
 for clip,rec in a['clips'].items():
  points=[]
  for k in rec['samples']:
   lo,hi=k['worldAABB'];yy=y+k['rootYCorrectionUpM']
   for X,Y,Z in itertools.product(*zip(lo,hi)):
    X-=x;Y-=yy;Z-=z;points.append(((c*X-n*Z)/s,Y/s,(n*X+c*Z)/s))
  margin=.35
  out[a['actor']][clip]={'lo':[min(v[i]for v in points)-margin for i in range(3)],'hi':[max(v[i]for v in points)+margin for i in range(3)],'sourceSamples':len(rec['samples']),'marginLocalM':margin}
Path('actor-bounds-W.json').write_text(json.dumps(out,separators=(',',':')))
print('ACTUAL SOURCE SAMPLES',sum(r['sourceSamples']for a in out.values()for r in a.values()))
