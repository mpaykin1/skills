from mathutils.bvhtree import BVHTree
import numpy as np,json,time
from collections import Counter
from pathlib import Path
import sys
B=Path(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else Path.cwd()
thumb=int(sys.argv[sys.argv.index('--')+2]);clothID=int(sys.argv[sys.argv.index('--')+3])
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
def pairs(p):
 t=BVHTree.FromPolygons(p.tolist(),I.tolist(),all_triangles=True,epsilon=0);o=np.asarray(t.overlap(t),dtype=np.int64)
 if not len(o):return set()
 o=o[o[:,0]<o[:,1]];a=W[o[:,0]];b=W[o[:,1]];o=o[~(a[:,:,None]==b[:,None,:]).any(axis=(1,2))]
 return set(map(tuple,o.tolist()))
def counts(p):
 if not p:return {'total':0,'sameComponent':0,'crossComponent':0,'crossDigit':0,'componentPairs':[]}
 o=np.array(list(p),dtype=np.int64);x,y=face[o[:,0]],face[o[:,1]];g,h=d[o[:,0]],d[o[:,1]];l=Counter((min(int(a),int(b)),max(int(a),int(b))) for a,b in zip(x,y));return {'total':len(o),'sameComponent':int((x==y).sum()),'crossComponent':int((x!=y).sum()),'crossDigit':int(((g>=1)&(g<=5)&(h>=1)&(h<=5)&(g!=h)).sum()),'componentPairs':[[a,b,c]for (a,b),c in l.most_common(15)]}

from itertools import product
vcomp=np.load('vertex-component.npy')
a=np.fromfile(B/'baseline-1.bin',dtype='<f4').reshape(-1,3);b=np.fromfile(B/'candidate-1.bin',dtype='<f4').reshape(-1,3);base=pairs(a)
def rigid(x,y):
 cx=x.mean(0);cy=y.mean(0);U,S,V=np.linalg.svd((x-cx).T@(y-cy));r=U@V
 if np.linalg.det(r)<0:U[:,-1]*=-1;r=U@V
 return (x-cx)@r+cy
def variant(mode,alpha):
 q=a.copy();mask=(vcomp==thumb);cloth=(vcomp==clothID)
 if mode=='thumb-only':q[mask]=a[mask]+(b[mask]-a[mask])*alpha
 if mode=='thumb-rigid':q[mask]=a[mask]+(rigid(a[mask],b[mask])-a[mask])*alpha
 if mode=='thumb-cloth':q[mask|cloth]=a[mask|cloth]+(b[mask|cloth]-a[mask|cloth])*alpha
 if mode=='thumb-cloth-rigid':q[mask]=a[mask]+(rigid(a[mask],b[mask])-a[mask])*alpha;q[cloth]=a[cloth]+(b[cloth]-a[cloth])*alpha
 return q
r=[]
for mode in ['thumb-only','thumb-rigid','thumb-cloth','thumb-cloth-rigid']:
 for alpha in [.25,.5,1.]:
  q=variant(mode,alpha);p=pairs(q);x={'mode':mode,'alpha':alpha,'pairs':counts(p),'new':counts(p-base),'resolved':counts(base-p)};r.append(x);print(mode,alpha,x['new']['total'],x['new']['sameComponent'],x['new']['crossComponent'],x['new']['crossDigit'],flush=True)
  Path('coherent-audit.json').write_text(json.dumps(r,indent=2))
