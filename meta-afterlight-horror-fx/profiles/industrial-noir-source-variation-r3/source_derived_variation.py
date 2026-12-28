"""Generic source-only whole-district reparameterization and safe-placement guard.

Requires NumPy. Inputs are caller-owned/authorized vertex/face streams and normalized fields.
No embedded meshes, assets, texture coordinates, or project-specific parameters.
Not a building separation method or an all-pairs continuous collision proof.
"""
from __future__ import annotations
import math
import numpy as np
def _mesh(P,I):
    P=np.asarray(P,dtype=np.float32).astype(np.float64);I=np.asarray(I)
    if P.ndim!=2 or P.shape[1]!=3 or I.ndim!=2 or I.shape[1]!=3 or not np.issubdtype(I.dtype,np.integer):raise ValueError('POSITION V×3 and integer triangle indices F×3 required')
    if not len(P) or not len(I) or not np.isfinite(P).all() or I.min()<0 or I.max()>=len(P):raise ValueError('invalid source streams')
    return P,I.astype(np.int64)
def _fields(fields,start,soft):
    f=np.asarray(fields,dtype=float).reshape((-1,5))
    if not np.isfinite(f).all() or np.any(f[:,2:4]<=0) or not math.isfinite(start) or not math.isfinite(soft) or soft<=0:raise ValueError('invalid normalized field')
    return f
def vertical_field(P,fields,start,soft):
    """y'=y+F(x,z)·g(y). X/Z invariant; smooth above start. Return Jacobian entries."""
    f=_fields(fields,start,soft);P=np.asarray(P,dtype=float);x,y,z=P.T
    F=np.zeros(len(P));Fx=F.copy();Fz=F.copy()
    for i,(cx,cz,sx,sz,a) in enumerate(f):
        dx=(x-cx)/sx;dz=(z-cz)/sz;ga=a*np.exp(-(dx*dx+dz*dz))
        A=17*x+9*z+i*1.9;B=13*z-7*x+i*.7;m=1+.17*np.sin(A)*np.sin(B)
        mx=.17*(17*np.cos(A)*np.sin(B)-7*np.sin(A)*np.cos(B));mz=.17*(9*np.cos(A)*np.sin(B)+13*np.sin(A)*np.cos(B))
        F+=ga*m;Fx+=ga*(-2*dx/sx*m+mx);Fz+=ga*(-2*dz/sz*m+mz)
    v=np.maximum(y-start,0);g=v*v/(v+soft);gp=v*(v+2*soft)/(v+soft)**2;Q=P.copy();Q[:,1]+=F*g
    return Q,1+F*gp,Fx*g,Fz*g
def projected_rays(P,I,seed=1,uniform=1200,vertex=400):
    """Exact source-triangle vertical projected-ray intersections, sorted by source height.
    Random and source-vertex samples coexist. This is sampled depth-order QA, not complete BVH.
    """
    if uniform<1 or vertex<0:raise ValueError('ray budgets')
    tri=P[I];lo=tri[:,:,[0,2]].min(axis=1);hi=tri[:,:,[0,2]].max(axis=1);a=tri[:,0][:,[0,2]];v1=tri[:,1][:,[0,2]]-a;v2=tri[:,2][:,[0,2]]-a;den=v1[:,0]*v2[:,1]-v1[:,1]*v2[:,0]
    rng=np.random.default_rng(seed);rays=[]
    for xz in np.vstack([rng.uniform(P[:,[0,2]].min(0),P[:,[0,2]].max(0),(uniform,2)),P[rng.integers(0,len(P),vertex)][:,[0,2]]]):
        ix=np.flatnonzero((lo[:,0]<=xz[0])&(hi[:,0]>=xz[0])&(lo[:,1]<=xz[1])&(hi[:,1]>=xz[1])&(abs(den)>1e-12))
        if not len(ix):continue
        t=xz-a[ix];u=(t[:,0]*v2[ix,1]-t[:,1]*v2[ix,0])/den[ix];v=(v1[ix,0]*t[:,1]-v1[ix,1]*t[:,0])/den[ix]
        ok=(u>=0)&(v>=0)&(u+v<=1);ix=ix[ok];u=u[ok];v=v[ok]
        if len(ix)<2:continue
        y=tri[ix,0,1]+u*(tri[ix,1,1]-tri[ix,0,1])+v*(tri[ix,2,1]-tri[ix,0,1]);s=np.argsort(y)
        rays.append((ix[s],u[s],v[s],y[s]))
    return rays
def audit_depth_order(Q,I,rays):
    """Compare source ray layers after deformation. Requires source-defined rays."""
    tri=np.asarray(Q)[I];checked=flips=0;worst=0.
    for ix,u,v,y in rays:
        t=tri[ix];yy=t[:,0,1]+u*(t[:,1,1]-t[:,0,1])+v*(t[:,2,1]-t[:,0,1]);gap=np.diff(y);ng=np.diff(yy);m=gap>1e-5
        checked+=int(m.sum());flips+=int(np.sum(m&(ng< -1e-6)))
        if np.any(m):worst=min(worst,float(ng[m].min()))
    return {'checked':checked,'flips':flips,'worstGap':worst}
def qualify_vertical(P,I,fields,start,soft,seed=1,ray_uniform=1200,ray_vertex=400,max_iterations=24):
    """Fail-closed, source-only vertical variant. A HOLD returns no output/recipe."""
    P,I=_mesh(P,I);f=_fields(fields,start,soft)
    if max_iterations<1 or max_iterations>64:raise ValueError('correction budget')
    analytic=1-sum(max(0,-a[-1])*1.17 for a in f)
    if analytic<=0:return {'status':'HOLD','reason':'non-positive analytic Jacobian bound','analyticJacobianMin':float(analytic)},None,None
    Q,J,_,_=vertical_field(P,f,start,soft)
    if J.min()<=0:return {'status':'HOLD','reason':'non-positive sampled Jacobian'},None,None
    old=P[I];cross=np.cross(old[:,1]-old[:,0],old[:,2]-old[:,0]);area=np.linalg.norm(cross,axis=1);valid=area>1e-12
    if not np.any(valid):return {'status':'HOLD','reason':'no valid source triangles'},None,None
    _,w= np.unique(P,axis=0,return_inverse=True);order=np.argsort(w);ends=np.r_[0,np.cumsum(np.bincount(w))]
    _,jj,xx,zz=vertical_field(old.mean(axis=1),f,start,soft);target=cross.copy();target[:,0]-=xx*cross[:,1]/jj;target[:,1]/=jj;target[:,2]-=zz*cross[:,1]/jj
    patched=set();history=[]
    for it in range(max_iterations):
        Q=Q.astype(np.float32).astype(float);t=Q[I];C=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);A=np.linalg.norm(C,axis=1)
        cs=np.sum(target*C,axis=1)/np.maximum(np.linalg.norm(target,axis=1)*A,1e-30)
        bad=np.flatnonzero(valid&((cs<=0)|(A<=1e-12)));history.append(int(len(bad)))
        if not len(bad):break
        # Apply a local rigid vertical translation to all exact-weld twins of fragile slivers.
        # Keep the original indexed faces; re-evaluate every face in actual Float32 precision.
        for k in bad:
            ids=I[k];delta=float(np.mean(Q[ids,1]-P[ids,1]))
            for g in np.unique(w[ids]):
                q=order[ends[g]:ends[g+1]];Q[q,1]=P[q,1]+delta;patched.update(map(int,q))
    # Recompute after last attempted corrections: never use stale geometric metrics.
    Q=Q.astype(np.float32).astype(float);t=Q[I];C=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);A=np.linalg.norm(C,axis=1);cs=np.sum(target*C,axis=1)/np.maximum(np.linalg.norm(target,axis=1)*A,1e-30)
    depth=audit_depth_order(Q,I,projected_rays(P,I,seed,ray_uniform,ray_vertex))
    r={'sourceTriangles':int(len(I)),'sourceVertices':int(len(P)),'sourceDegenerateFaces':int((~valid).sum()),'XZExact':bool(np.array_equal(P[:,[0,2]],Q[:,[0,2]])),'lowerExact':bool(np.array_equal(P[P[:,1]<=start],Q[P[:,1]<=start])),'analyticJacobianMin':float(analytic),'sampledJacobianMin':float(J.min()),'orientationNegativeHistory':history,'newDegenerateFaces':int(np.sum(valid&(A<=1e-12))),'orientationFlips':int(np.sum(valid&(cs<=0))),'minFaceCosine':float(cs[valid].min()),'projectedRayLayerComparisons':depth['checked'],'projectedRayOrderFlips':depth['flips'],'maxHeightChange':float(np.max(abs(Q[:,1]-P[:,1]))),'weldCorrections':len(patched)}
    ok=all([r['XZExact'],r['lowerExact'],r['analyticJacobianMin']>0,r['sampledJacobianMin']>0,r['newDegenerateFaces']==0,r['orientationFlips']==0,r['projectedRayOrderFlips']==0,r['projectedRayLayerComparisons']>0])
    r['status']='PASS' if ok else 'HOLD'
    return (r,Q.astype(np.float32),[[k,float(Q[k,1])] for k in sorted(patched)]) if ok else (r,None,None)
def pack_rows(rows,front,offsets,inter_row_gaps,minimum):
    """Pack actual transformed local AABB bounds with unequal row gaps, per-item jitters.
    rows: list of {items:[{lo:[x,y,z],hi:[x,y,z],jitterZ:number}],gaps:[...]}.
    Does not rotate/scale/deform source vertices itself; caller must compute correct bounds.
    """
    if len(rows)!=len(offsets) or len(inter_row_gaps)!=len(rows)-1 or not math.isfinite(front) or minimum<=0:raise ValueError('invalid packing inputs')
    all_bounds=[];positions=[];stats=[];last=None
    for j,row in enumerate(rows):
        items=row['items'];gaps=row['gaps']
        if not items or len(gaps)!=len(items)-1 or any(g<minimum for g in gaps):raise ValueError('insufficient intra-row separation')
        boxes=[(np.asarray(x['lo'],float),np.asarray(x['hi'],float)) for x in items]
        if any(a.shape!=(3,) or b.shape!=(3,) or not np.isfinite([a,b]).all() or np.any(b<a) for a,b in boxes):raise ValueError('invalid AABB')
        width=sum(b[0]-a[0] for a,b in boxes)+sum(gaps);x=-width*.5+offsets[j];z=front if last is None else last+inter_row_gaps[j-1]
        if last is not None and inter_row_gaps[j-1]<minimum:raise ValueError('insufficient inter-row gap')
        row_bounds=[]
        for k,((a,b),item) in enumerate(zip(boxes,items)):
            jitter=float(item.get('jitterZ',0))
            if not math.isfinite(jitter) or jitter<0:raise ValueError('jitter must preserve row clearance')
            p=np.array([x-a[0],0,z+jitter-a[2]]);positions.append(p.tolist());w=[(a+p).tolist(),(b+p).tolist()]
            all_bounds.append(w);row_bounds.append(w);x+=b[0]-a[0]+(gaps[k] if k<len(gaps) else 0)
        last=max(b[1][2] for b in row_bounds);stats.append({'minZ':min(b[0][2] for b in row_bounds),'maxZ':last,'width':float(width)})
    gaps=[]
    for i,A in enumerate(all_bounds):
        for j,B in enumerate(all_bounds[i+1:],i+1):
            a,b=np.asarray(A),np.asarray(B);g=np.maximum(b[0]-a[1],a[0]-b[1]);v=float(max(g[0],g[2]))
            if v<minimum-1e-8:raise ValueError('object AABB separation failed')
            gaps.append(v)
    return {'positions':positions,'bounds':all_bounds,'rows':stats,'pairGaps':gaps}
def corridor_clearance(bounds,points,min_clearance):
    """Conservative horizontal point-vs-actual-AABB clearance for an explicitly sampled corridor."""
    q=np.asarray(points,float);b=np.asarray(bounds,float)
    if q.ndim!=2 or q.shape[1]!=2 or b.ndim!=3 or b.shape[1:]!=(2,3) or not len(q) or not len(b) or min_clearance<=0:raise ValueError('invalid corridor')
    a=b[:,0][:,[0,2]];c=b[:,1][:,[0,2]];d=np.maximum(np.maximum(a[None]-q[:,None],q[:,None]-c[None]),0);val=float(np.min(np.linalg.norm(d,axis=2)))
    return {'pass':val>=min_clearance,'probes':len(q),'minimum':val}
def triangle_anchor(P,I,triangle,bary,normal_offset=0.):
    """Create world-space visual anchor on actual triangle; no arbitrary AABB-center proxy."""
    P,I=_mesh(P,I);w=np.asarray(bary,float)
    if not isinstance(triangle,(int,np.integer)) or not 0<=triangle<len(I) or w.shape!=(3,) or np.any(w<0) or not np.isfinite(w).all() or abs(w.sum()-1)>1e-7 or not math.isfinite(normal_offset):raise ValueError('invalid actual triangle anchor')
    t=P[I[triangle]];N=np.cross(t[1]-t[0],t[2]-t[0]);norm=np.linalg.norm(N)
    if norm<=1e-12:raise ValueError('degenerate source anchor triangle')
    return (w@t+N/norm*normal_offset).tolist()
def visual_anchor_visibility(meshes,eye,point,tolerance=.02):
    """Exact nearest triangle intersection along eye→anchor among actual world-space meshes.
    Matched only to current camera/sample; it cannot certify visibility during subsequent motion.
    """
    o=np.asarray(eye,float);p=np.asarray(point,float);d=p-o;L=float(np.linalg.norm(d))
    if o.shape!=(3,) or p.shape!=(3,) or not np.isfinite([o,p]).all() or L<=1e-10 or not math.isfinite(tolerance) or tolerance<0:raise ValueError('invalid anchor visibility query')
    d/=L;best=L;blocker=None
    for index,(P,I) in enumerate(meshes):
        P,I=_mesh(P,I);lo=P.min(0);hi=P.max(0);low=0.;high=best
        for k in range(3):
            if abs(d[k])<1e-12:
                if o[k]<lo[k] or o[k]>hi[k]:high=-1;break
            else:
                a=(lo[k]-o[k])/d[k];b=(hi[k]-o[k])/d[k];low=max(low,min(a,b));high=min(high,max(a,b))
        if high<low:continue
        t=P[I];V=t[:,0];E1=t[:,1]-V;E2=t[:,2]-V
        Q=np.cross(d,E2);det=np.einsum('ij,ij->i',E1,Q);ix=np.flatnonzero(abs(det)>1e-10)
        if not len(ix):continue
        v=o-V[ix];u=np.einsum('ij,ij->i',v,Q[ix])/det[ix];mask=(u>=0)&(u<=1);ix=ix[mask];v=v[mask];u=u[mask]
        if not len(ix):continue
        R=np.cross(v,E1[ix]);vv=(R*d).sum(1)/det[ix];mask=(vv>=0)&(u+vv<=1);ix=ix[mask];R=R[mask]
        if not len(ix):continue
        D=np.einsum('ij,ij->i',E2[ix],R)/det[ix];mask=D>1e-8;ix=ix[mask];D=D[mask]
        if len(D):
            j=int(D.argmin())
            if float(D[j])<best:best=float(D[j]);blocker={'mesh':index,'triangle':int(ix[j])}
    gap=L-best
    return {'visible':blocker is None or gap<=tolerance,'occlusionGap':gap,'blocker':blocker}
