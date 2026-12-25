"""Conservative surface placement: no overlap between added isolated solid rocks or root ridges."""
import json,math,random
from pathlib import Path
from enrich import surface,roadx
def fix(q):
 rng=random.Random(q['seed']+9020);roots=[]
 def droot(a,b):return min(math.dist(x[:2],y[:2])-x[3]-y[3] for x in a for y in b)
 for p in q['roots']:
  if all(droot(p,b)>.18 for b in roots):roots.append(p)
 def rad(a):return max(a['scale'][:2])*(1+q['rock_shapes'][a['shape']]['rough']*1.45)+.025
 def ok(a,rocks):
  x,y,z=a['p'];r=rad(a)
  if abs(x-roadx(y))<2.03+r or min(math.hypot(max(lo[0]-x,x-hi[0],0),max(lo[1]-y,y-hi[1],0)) for _,lo,hi in q['boxes'])<r+.30:return False
  if any(math.hypot(x-u,y-v)<ar+r+.08 for u,v,ar in q['anchors']):return False
  if any(math.dist(a['p'][:2],b['p'][:2])<r+rad(b) for b in rocks):return False
  if any(math.hypot(x-u,y-v)<r+rr+.18 for p in roots for u,v,_,rr in p):return False
  return True
 rocks=[]
 for a in sorted(q['rocks'],key=rad,reverse=True):
  if not ok(a,rocks):
   ox,oy=a['p'][:2];found=False
   for j in range(120):
    y=oy+rng.uniform(-2.8,2.8) if j<50 else rng.uniform(-15,76)
    x=ox+rng.uniform(-1.5,1.5) if j<50 else roadx(y)+rng.choice([-1,1])*rng.uniform(3,7.4)
    a['p']=[x,y,surface(q,x,y)+a['scale'][2]*.25]
    if ok(a,rocks):found=True;break
   if not found:continue
  rocks.append(a)
 litter=[a for a in q['litter'] if all(math.dist(a['p'][:2],b['p'][:2])>=rad(b) for b in rocks)]
 q['rocks']=rocks;q['roots']=roots;q['litter']=litter;q['stats'].update(rocks=len(rocks),ground_ridges=len(roots),root_nodes=sum(map(len,roots)),litter=len(litter),conservative_rock_pairs=len(rocks)*(len(rocks)-1)//2,rock_pair_overlap=0,root_pair_overlap=0)
 return q
if __name__=='__main__':
 for f in Path('.').glob('seed-*/terrain-config.json'):
  q=fix(json.load(open(f)));f.write_text(json.dumps(q,separators=(',',':')));print(q['stats'])
