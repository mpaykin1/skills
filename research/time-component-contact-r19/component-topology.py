import numpy as np,json,sys
from pathlib import Path
B=Path(sys.argv[1]);I=np.fromfile(B/'indices.bin',dtype='<u4').reshape(-1,3);w=np.fromfile(B/'weld.bin',dtype='<u4');c=np.load('face-component.npy');W=w[I];r=[]
for k in range(int(c.max())+1):
 tri=W[c==k];edges=np.stack([tri[:,[0,1]],tri[:,[1,2]],tri[:,[2,0]]],axis=1).reshape(-1,2);direction=(edges[:,0]<edges[:,1]).astype(np.int8)*2-1;ev=np.sort(edges,axis=1);e,inv,n=np.unique(ev,axis=0,return_inverse=True,return_counts=True);ori=np.bincount(inv,weights=direction);r.append({'component':k,'faces':len(tri),'boundary':int((n==1).sum()),'nonmanifold':int((n>2).sum()),'orientedMismatch':int(((n==2)&(ori!=0)).sum())})
Path('component-topology.json').write_text(json.dumps(r,indent=2))
