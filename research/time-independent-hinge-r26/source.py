import subprocess,json,numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from collections import Counter
def read(side,phases=None):
 raw=subprocess.check_output(['node','export.mjs',str(side)]+([json.dumps(phases)] if phases else []))
 n=int.from_bytes(raw[:4],'little');h=json.loads(raw[4:4+n]);p=4+n
 def take(dtype,shape):
  nonlocal p
  count=np.prod(shape,dtype=int);d=np.dtype(dtype);x=np.frombuffer(raw,dtype=d,count=count,offset=p).reshape(shape);p+=count*d.itemsize;return x
 N=h['vertices'];F=h['faces'];rest=take('<f4',(N,3));I=take('<u4',(F,3));w=take('<u4',(N,));lab=take('u1',(N,));weights=take('<u2',(N,4));j=take('u1',(N,4));frames=[]
 for phase in h['frames']:
  frames.append((phase,take('<f4',(4,4)).T,take('<f4',(N,3)),take('<f4',(N,3))))
 assert p==len(raw)
 nw=h['weld'];first=np.full(nw,N,int);np.minimum.at(first,w,np.arange(N));W=w[I]
 E=np.unique(np.sort(np.vstack([W[:,[0,1]],W[:,[1,2]],W[:,[2,0]]]),axis=1),axis=0)
 E=E[E[:,0]!=E[:,1]]
 G=coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(nw,nw)).tocsr()
 nc,comp=connected_components(G,directed=False)
 return h,rest,I,w,lab,weights,j,frames,first,W,E,G,comp
if __name__=='__main__':
 for side in [0,1]:
  h,rest,I,w,lab,weights,j,frames,first,W,E,G,comp=read(side)
  print('SIDE',side,h['vertices'],h['faces'],'components',comp.max()+1,'scale',h['scale'],'weld exact?',np.array_equal(rest[first][w],rest))
  for c in np.unique(comp):
   ids=np.flatnonzero(comp==c);counts=Counter(map(int,lab[first][ids]));total=len(ids)
   for digit in range(5):
    n=sum(counts[k] for k in range(1+digit*3,4+digit*3))
    if n>30 and n/total>.6:print('component',c,'digit',digit,'count',total,'labels',dict(counts),'ratio',round(n/total,3),'bounds',rest[first][ids].min(0),rest[first][ids].max(0))
