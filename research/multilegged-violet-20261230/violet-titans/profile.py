import numpy as np, os, hashlib
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from pathlib import Path
S=Path(os.environ.get("VIOLET_SOURCE_DIR","../violet-hero-source"))
for line in Path(__file__).with_name("SOURCE_SHA256SUMS").read_text().splitlines():
 h,name=line.split(); actual=hashlib.sha256((S/name).read_bytes()).hexdigest()
 if h!=actual:raise ValueError("owner source checksum mismatch: "+name)
for f in ['mountain-17','rootwood-83','foundry-109']:
 p=np.fromfile(S/(f+'-pos.bin'),'float32').reshape(-1,3); i=np.fromfile(S/(f+'-idx.bin'),'uint32').reshape(-1,3)
 q=p/p[:,1].max();_,inv=np.unique(np.round(q*100000).astype('int64'),axis=0,return_inverse=True); a=inv[i];r=a.flatten();c=a[:,[1,2,0]].flatten();n,l=connected_components(coo_matrix((np.ones(len(r)),(r,c)),shape=(inv.max()+1,)*2),directed=False);l=l[inv]
 np.save(f+'-components.npy',l)
 print(f,'components',n)
 counts=np.bincount(l)
 for k in np.argsort(counts)[-28:][::-1]:
  v=q[l==k]; print(k,len(v),np.round(v.mean(0),2),np.round(v.min(0),2),np.round(v.max(0),2))
