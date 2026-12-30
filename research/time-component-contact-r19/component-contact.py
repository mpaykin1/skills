from mathutils.bvhtree import BVHTree
import numpy as np,json,time
from collections import Counter
from pathlib import Path
import sys
B=Path(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else Path.cwd()
I=np.fromfile(B/'indices.bin',dtype='<u4').reshape(-1,3);w=np.fromfile(B/'weld.bin',dtype='<u4'); lab=np.fromfile(B/'jointlabel.bin',dtype='u1'); root=np.arange(w.max()+1,dtype=np.int64); size=np.ones(len(root),np.int32)
def find(x):
 while root[x]!=x:root[x]=root[root[x]];x=root[x]
 return x
def join(a,b):
 a=find(a);b=find(b)
 if a==b:return
 if size[a]<size[b]:a,b=b,a
 root[b]=a;size[a]+=size[b]
W=w[I]
for a,b,c in W:join(int(a),int(b));join(int(b),int(c))
roots=np.array([find(i)for i in range(len(root))]);unique,inv=np.unique(roots,return_inverse=True);vcomp=inv[w];face=vcomp[I[:,0]];assert np.all(vcomp[I]==face[:,None])
nc=np.bincount(face,minlength=len(unique));rank=np.argsort(-nc);top=[(int(k),int(nc[k]))for k in rank[:30]]
j=lab[I];digit=np.where(j==16,6,np.where(j==0,0,(j-1)//3+1));d=digit[:,0].copy();d[~(digit==digit[:,:1]).all(axis=1)]=255
a0=BVHTree.FromPolygons([(0,0,0),(2,0,0),(0,2,0)],[(0,1,2)],all_triangles=True)
b0=BVHTree.FromPolygons([(1.5,1.5,-.1),(1.5,1.5,.1),(2,2,0)],[(0,1,2)],all_triangles=True)
c0=BVHTree.FromPolygons([(.2,.2,-1),(.2,.2,1),(.3,.2,0)],[(0,1,2)],all_triangles=True)
assert not a0.overlap(b0) and a0.overlap(c0)

def pairs(p):
 t=BVHTree.FromPolygons(p.tolist(),I.tolist(),all_triangles=True,epsilon=0);o=np.asarray(t.overlap(t),dtype=np.int64)
 if not len(o):return set()
 o=o[o[:,0]<o[:,1]];a=W[o[:,0]];b=W[o[:,1]];o=o[~(a[:,:,None]==b[:,None,:]).any(axis=(1,2))]
 return set(map(tuple,o.tolist()))
def counts(p):
 if not p:return {'total':0,'sameComponent':0,'crossComponent':0,'crossDigit':0,'componentPairs':[]}
 o=np.array(list(p),dtype=np.int64);x,y=face[o[:,0]],face[o[:,1]];g,h=d[o[:,0]],d[o[:,1]];l=Counter((min(int(a),int(b)),max(int(a),int(b))) for a,b in zip(x,y));return {'total':len(o),'sameComponent':int((x==y).sum()),'crossComponent':int((x!=y).sum()),'crossDigit':int(((g>=1)&(g<=5)&(h>=1)&(h<=5)&(g!=h)).sum()),'componentPairs':[[a,b,c]for (a,b),c in l.most_common(15)]}
np.save('vertex-component.npy',vcomp);np.save('face-component.npy',face)
r={'components':len(unique),'largest':top,'phases':[],'scope':'actual source-weld topology, no semantic armor labels inferred; linear position blend is diagnostic only, not production rig'}
for phase in ['0.34375','0.59375','0.78125','1']:
 a=np.fromfile(B/f'baseline-{phase}.bin',dtype='<f4').reshape(-1,3);b=np.fromfile(B/f'candidate-{phase}.bin',dtype='<f4').reshape(-1,3);base=pairs(a);q={'phase':phase,'baseline':counts(base),'candidates':[]}
 for alpha in [.25,.5,.75,1.]:
  z=(a+(b-a)*alpha).astype(np.float32) if alpha<1 else b;c=pairs(z);new=c-base;ret=base-c;v={'alpha':alpha,'pairs':counts(c),'new':counts(new),'resolved':counts(ret)};q['candidates'].append(v);print(phase,alpha,v['new']['total'],v['new']['sameComponent'],v['new']['crossComponent'],v['new']['crossDigit'],flush=True)
 r['phases'].append(q);Path('component-audit.json').write_text(json.dumps(r,indent=2))
print('DONE',len(unique),top[:8],flush=True)
