"""Source-neutral geometry helpers: curved structural roots and contact moss."""
import numpy as np
import math,heapq

def bezier(points,t):
    p=np.asarray(points,float)
    if p.ndim!=2 or p.shape[1]!=3 or len(p)<2 or not np.isfinite(p).all() or not 0<=t<=1:raise ValueError("invalid control points")
    q=p.copy()
    for _ in range(len(q)-1):q=q[:-1]*(1-t)+q[1:]*t
    return q[0]

def curvature_radii(center,radii,*,safety=.52,growth=1.30):
    center=np.asarray(center,float);radii=np.asarray(radii,float).copy()
    if center.ndim!=2 or center.shape[1]!=3 or len(center)!=len(radii) or len(radii)<3 or not np.isfinite(center).all() or not np.isfinite(radii).all() or (radii<=0).any() or not 0<safety<1 or growth<1:raise ValueError("invalid sweep")
    if np.min(np.linalg.norm(np.diff(center,axis=0),axis=1))<=1e-10:raise ValueError("collapsed sweep")
    for j in range(1,len(radii)-1):
        v0=center[j]-center[j-1];v1=center[j+1]-center[j];a0=np.linalg.norm(v0);a1=np.linalg.norm(v1);angle=math.acos(np.clip(np.dot(v0,v1)/(a0*a1),-1,1))
        R=min(a0,a1)/max(.001,2*math.sin(angle/2))
        radii[j]=min(radii[j],R*safety)
    for _ in range(2):
        for j in range(1,len(radii)):radii[j]=min(radii[j],radii[j-1]*growth)
        for j in range(len(radii)-2,-1,-1):radii[j]=min(radii[j],radii[j+1]*growth)
    return radii

def contact_moss(vertices,faces,seed_ids,reach):
    """Seeds must come from real approved source/part overlap faces, not random points."""
    p=np.asarray(vertices,float);f=np.asarray(faces,int);seeds=list(seed_ids)
    if p.ndim!=2 or p.shape[1]!=3 or f.ndim!=2 or f.shape[1]!=3 or not np.isfinite(p).all() or len(f)==0 or f.min()<0 or f.max()>=len(p) or not np.isfinite(reach) or reach<=0 or any(not 0<=i<len(p) for i in seeds):raise ValueError("invalid contact graph")
    v,inv=np.unique(p,axis=0,return_inverse=True);d=np.full(len(v),np.inf);q=[];edges=[{}for _ in v]
    for tri in inv[f]:
        for k in range(3):
            a,b=int(tri[k]),int(tri[(k+1)%3]);l=float(np.linalg.norm(v[a]-v[b]));edges[a][b]=l;edges[b][a]=l
    for k in seeds:
        u=int(inv[k]);d[u]=0;heapq.heappush(q,(0,u))
    while q:
        z,u=heapq.heappop(q)
        if z!=d[u]:continue
        for k,l in edges[u].items():
            w=z+l
            if w<d[k] and w<reach:d[k]=w;heapq.heappush(q,(w,k))
    t=np.clip(d/reach,0,1);m=np.rint((1-t*t*(3-2*t))*255).astype('u1')[inv]
    return m,d[inv]
