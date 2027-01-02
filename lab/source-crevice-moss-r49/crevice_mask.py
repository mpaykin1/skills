"""Source-only spatially limited concave-edge receiver mask; no assets bundled."""
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree
import base64,zlib

def get_concave_edges(vertices,faces,*,min_length=.1,max_length=2.,min_separation=.01,max_dot=.75,min_dot=-.9,min_area=.002):
    p=np.asarray(vertices,dtype=np.float64);f=np.asarray(faces,dtype=np.int64)
    if p.ndim!=2 or p.shape[1]!=3 or f.ndim!=2 or f.shape[1]!=3 or not np.isfinite(p).all() or len(f)==0 or f.min()<0 or f.max()>=len(p):raise ValueError("invalid mesh")
    t=p[f];n=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);area=np.linalg.norm(n,axis=1);n/=np.maximum(area[:,None],1e-12)
    e=np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);fi=np.tile(np.arange(len(f)),3);op=np.concatenate([f[:,2],f[:,0],f[:,1]])
    good=(area[fi]>1e-9)&(e[:,0]!=e[:,1]);e,fi,op=e[good],fi[good],op[good];key=np.sort(e,1);order=np.lexsort((key[:,1],key[:,0]));e,fi,op,key=e[order],fi[order],op[order],key[order]
    if not len(key):return []
    b=np.r_[0,np.flatnonzero(np.any(key[1:]!=key[:-1],axis=1))+1,len(key)];j=b[:-1][np.diff(b)==2];j=j[(e[j,0]==e[j+1,1])&(e[j,1]==e[j+1,0])]
    x,y=p[e[j,0]],p[e[j,1]];mid=(x+y)*.5;length=np.linalg.norm(y-x,axis=1);a,b=n[fi[j]],n[fi[j+1]];dot=(a*b).sum(1);da=((p[op[j+1]]-mid)*a).sum(1);db=((p[op[j]]-mid)*b).sum(1)
    valid=(da>min_separation)&(db>min_separation)&(dot<max_dot)&(dot>min_dot)&(length>min_length)&(length<max_length)&(np.minimum(area[fi[j]],area[fi[j+1]])>min_area)
    return [{"vertices":tuple(map(int,e[j[k]])),"faces":(int(fi[j[k]]),int(fi[j[k]+1])),"mid":mid[k],"dot":float(dot[k]),"length":float(length[k]),"separation":(float(da[k]),float(db[k]))} for k in np.flatnonzero(valid)]

def geodesic_mask(vertices,faces,seed_records,*,reach,max_triangle_edge):
    """seed_records: iterable of (welded vertex id, allowed radius, strength).
    Returns uint8 value per welded vertex. Veto any vertex incident to an
    overlong triangle, so interpolation cannot extend into an undersampled face."""
    p=np.asarray(vertices,float);f=np.asarray(faces,np.int64)
    if not np.isfinite(reach) or reach<=0 or not np.isfinite(max_triangle_edge) or max_triangle_edge<=0:raise ValueError("invalid bounds")
    t=p[f];longest=np.maximum.reduce([np.linalg.norm(t[:,1]-t[:,0],axis=1),np.linalg.norm(t[:,2]-t[:,1],axis=1),np.linalg.norm(t[:,0]-t[:,2],axis=1)])
    veto=np.zeros(len(p),bool);veto[np.unique(f[longest>max_triangle_edge])]=True
    E=np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);E.sort(1);E=np.unique(E,axis=0);E=E[E[:,0]!=E[:,1]];u,v=E.T;ll=np.linalg.norm(p[u]-p[v],axis=1)
    G=coo_matrix((np.r_[ll,ll],(np.r_[u,v],np.r_[v,u])),shape=(len(p),len(p))).tocsr();seeds={}
    for j,r,s in seed_records:
        if not 0<=j<len(p) or not 0<r<=reach or not 0<s<=1:raise ValueError("invalid seed")
        if not veto[j] and (j not in seeds or r*s>seeds[j][0]*seeds[j][1]):seeds[j]=(r,s)
    value=np.zeros(len(p),np.uint8)
    if not seeds:return value
    ids=np.array(sorted(seeds));dist,pred,source=dijkstra(G,indices=ids,min_only=True,return_predecessors=True,limit=reach)
    idx=np.flatnonzero(np.isfinite(dist)&~veto);radius=np.array([seeds[int(source[j])][0] for j in idx]);strength=np.array([seeds[int(source[j])][1] for j in idx]);q=np.clip(dist[idx]/radius,0,1);value[idx]=np.rint((1-q*q*(3-2*q))*strength*255).astype('u1')
    hit=value>0
    assert np.all(dist[hit]<=reach+1e-9) and not np.any(hit&veto) and not np.any(longest[hit[f].any(1)]>max_triangle_edge)
    return value

def encode(mask):
    m=np.asarray(mask)
    if m.dtype!=np.uint8 or m.ndim!=1:raise ValueError("mask format")
    def b64(a):return base64.b64encode(a.tobytes()).decode()
    return {"count":len(m),"active":int(np.count_nonzero(m)),"bits":b64(np.packbits(m>0,bitorder="little")),"values":b64(m[m>0]),"crc":zlib.crc32(m.tobytes())&0xffffffff}
