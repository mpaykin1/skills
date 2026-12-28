"""Selected scalar MallangPhysics functions translated from pinned MIT source.
The direct port is not the engine's complete GPU contact/volume solver."""
import numpy as np
def c2(q):
 q=np.asarray(q,dtype=np.float32);x=np.clip(q,0,1);w=(1-x)**2;return np.where(q<1,w*w*(1+4*x),0).astype(np.float32)
def attach(d,r):
 return c2(np.clip(np.abs(d)/np.maximum(r,1e-3)*2-1,0,1))
def gate(x):
 return (np.asarray(x)>0).astype(np.float32)
def softlimit(x,L,start):
 x=np.asarray(x,dtype=np.float32);L=np.asarray(L,dtype=np.float32);k=np.clip(start,0,1)*L;span=L-k
 t=np.minimum((x-k)/np.maximum(2*span,1e-12),1)
 return np.where((L<=0)|(x<=0),0,np.where(x<=k,x,np.where(span<=1e-6,L,k+span*(2*t-t*t)))).astype(np.float32)
def press(x,exact):
 return softlimit(x,1.3*np.asarray(exact),1/1.3)
def smoothcap(v,L,start=.7):
 n=np.linalg.norm(v,axis=-1);c=softlimit(n,L,start);return np.where((L>1e-5)[...,None],v*np.where(n>c,c/np.maximum(n,1e-5),1)[...,None],0).astype(np.float32)
