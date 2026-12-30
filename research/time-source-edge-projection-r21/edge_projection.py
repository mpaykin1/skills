"""Source-welded, bounded displacement projection for offline contact QA.

No contact detection is implied: callers must supply movable welded edges,
baseline states and independently verify actual triangle contacts.
"""
import numpy as np

class EdgeProjection:
    def __init__(self, source, edges, movable, *, max_delta=.006,
                 local_limit=.085, final_limit=.099, sweeps=32):
        source=np.asarray(source,dtype=np.float64)
        edges=np.asarray(edges)
        movable=np.asarray(movable)
        if (source.ndim!=2 or source.shape[1]!=3 or not np.isfinite(source).all()
            or movable.shape!=(len(source),) or movable.dtype!=np.bool_
            or edges.ndim!=2 or edges.shape[1]!=2 or edges.dtype.kind not in 'iu'
            or not len(edges) or np.any(edges<0) or np.any(edges>=len(source))
            or np.any(edges[:,0]>=edges[:,1]) or len(np.unique(edges,axis=0))!=len(edges)
            or not movable[edges].all()):
            raise ValueError("invalid source/pinned-edge contract")
        if not (np.isfinite([max_delta,local_limit,final_limit]).all() and
                0<max_delta and 0<local_limit<=final_limit<1 and
                isinstance(sweeps,int) and 1<=sweeps<=128):
            raise ValueError("invalid projection bounds")
        self.source=source.copy();self.edges=edges.astype(np.int64,copy=True)
        self.movable=movable.copy();self.max_delta=float(max_delta)
        self.local_limit=float(local_limit);self.final_limit=float(final_limit)
        self.sweeps=sweeps
        self.lengths=np.linalg.norm(source[edges[:,0]]-source[edges[:,1]],axis=1)
        if not np.all(self.lengths>0):raise ValueError("zero length welded edge")
        used=np.zeros(len(source),np.uint64);colors=[]
        for aa,bb in self.edges:
            u=int(used[aa]|used[bb]);cc=0
            while u & (1<<cc):cc+=1
            if cc>=63:raise ValueError("edge color capacity exceeded")
            used[aa]|=np.uint64(1<<cc);used[bb]|=np.uint64(1<<cc);colors.append(cc)
        colors=np.asarray(colors)
        self.groups=[np.flatnonzero(colors==c) for c in np.unique(colors)]
    def project(self,z):
        z=np.asarray(z,dtype=np.float64)
        if z.shape!=self.source.shape or not np.isfinite(z).all():raise ValueError("invalid proposal")
        v=z-self.source
        length=np.linalg.norm(v,axis=1)
        v*=np.minimum(1,self.max_delta/np.maximum(length,1e-15))[:,None];v[~self.movable]=0
        for _ in range(self.sweeps):
            for g in self.groups:
                t,u=self.edges[g].T;dv=v[t]-v[u];dl=np.linalg.norm(dv,axis=1)
                excess=np.maximum(0,dl-self.local_limit*self.lengths[g])
                d=.5*dv*(excess/np.maximum(dl,1e-15))[:,None]
                v[t]-=d;v[u]+=d
        v*=np.minimum(1,self.max_delta/np.maximum(np.linalg.norm(v,axis=1),1e-15))[:,None]
        dl=np.linalg.norm(v[self.edges[:,0]]-v[self.edges[:,1]],axis=1)/self.lengths
        v*=min(1,self.final_limit/max(dl.max(),1e-15))
        out=self.source+v
        if not np.array_equal(out[~self.movable],self.source[~self.movable]):
            raise AssertionError("pinned source changed")
        return out
