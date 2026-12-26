import json
p=json.load(open('geometry-V-proof.json'));low=json.load(open('primary-V-light.json'));out={}
for c in p:
 if not c['high']or c['seed']!=next(x['seed']for x in p if x['family']==c['family']):continue
 f=c['family'];a={r['id']:r for r in low[f]};rows=[]
 for r in c['records']:
  b=a[r['id']];diff=max(abs(x-y)for x,y in zip(r['origin']+r['center']+r['normal']+[r['w'],r['h']],b['origin']+b['center']+b['normal']+[b['w'],b['h']]))
  if diff>=1e-6:rows.append(r)
 if rows:out[f]=rows
open('primary-V-high-extra.json','w').write(json.dumps(out));print('actual high-only source transforms',sum(len(v)for v in out.values()))
