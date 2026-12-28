"""Source-detail preserving regional architectural silhouette deformation.

Only real authorized, caller-supplied meshes; not a model extractor. Each step is a
continuous global piecewise-affine coordinate hinge, strictly monotone in the moved coordinate.
Exact partition of each source triangle across all hinge planes avoids the faceted
crossing risk of naively warping only vertices. Every output corner is traceable to
a source triangle and its barycentric coordinates. New UVs are the exact original
piecewise-linear texture parameterization (up to final float32 representation).
Original source self-intersections, nonmanifold edges and bad geometry are not
repaired or certified by this route. No new independent buildings or rebar created.
"""
from __future__ import annotations
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

def _source(P,I,N,UV):
    P=np.asarray(P,np.float32); I=np.asarray(I); N=np.asarray(N,np.float32); UV=np.asarray(UV,np.float32)
    if (P.ndim!=2 or P.shape[1]!=3 or N.shape!=P.shape or UV.shape!=(len(P),2)
        or I.ndim!=2 or I.shape[1]!=3 or not np.issubdtype(I.dtype,np.integer)
        or not len(I) or I.min()<0 or I.max()>=len(P)
        or not all(np.isfinite(a).all() for a in (P,N,UV))):
        raise ValueError("valid source position/index/normal/UV streams required")
    return P,I,N,UV

def silhouette_recipe(P,seed,style):
    """Three deliberately distinct regional profiles, initialized by deterministic seed.

    The anchor band is above all lowest contact points. Slopes/threshold depend
    only on normalized source bounds; no hand-authored source-specific geometry.
    """
    p=np.asarray(P,float);lo=p.min(0);hi=p.max(0);S=hi-lo
    if np.any(S<1e-5):raise ValueError("source must have 3D extent")
    r=np.random.default_rng(int(seed));H=S[1]
    # World-space hinge plane normal (-sx,1,-sz); thresholds are fractions of source H.
    # Contrasting profiles with moderate local material stretch.
    profiles={
        'long-rise':((.43,.20,-.22,.22),(-.24,.35,.18,-.12)),
        'low-sweep':((-.37,.21,-.20,.14),(.34,.37,.24,-.15)),
        'asymmetric-crown':((.40,.28,.14,-.22),(-.33,.45,-.14,.17)),
    }
    if style not in profiles:raise ValueError("unsupported profile")
    steps=[]
    for a,b,kx,kz in profiles[style]:
        a=float(a+r.uniform(-.018,.018));b=float(b+r.uniform(-.008,.008));kx=float(kx+r.uniform(-.022,.022));kz=float(kz+r.uniform(-.022,.022))
        sx=kx*H/S[0];sz=kz*H/S[2]
        # h = y - (loY+bH+sx(x-midX)+sz(z-midZ)).
        c=lo[1]+b*H-sx*(lo[0]+hi[0])*.5-sz*(lo[2]+hi[2])*.5
        steps.append({'amplitude':a,'offset':float(c),'slopeX':float(sx),'slopeZ':float(sz)})
    if style=='asymmetric-crown':
        # For asymmetric damaged skyline only: two gentle upper shears create
        # genuine leaning geometry. Lower actual source material stays fixed.
        sx=0.;sz=.06*H/S[2];c=lo[1]+.25*H-sz*(lo[2]+hi[2])*.5
        steps.append({'axis':0,'amplitude':float(r.uniform(.24,.26)),'offset':float(c),'slopeX':sx,'slopeZ':sz})
        sx=-.08*H/S[0];sz=0.;c=lo[1]+.34*H-sx*(lo[0]+hi[0])*.5
        steps.append({'axis':2,'amplitude':float(r.uniform(-.16,-.14)),'offset':float(c),'slopeX':sx,'slopeZ':sz})
    return {'steps':steps,'seed':int(seed),'profile':style,'supportMaxY':float(lo[1]+.025*H)}

def _mat(step):
    a=float(step['amplitude']);sx=float(step['slopeX']);sz=float(step['slopeZ']);c=float(step['offset'])
    axis=int(step.get('axis',1))
    if axis not in (0,1,2) or not np.isfinite([a,sx,sz,c]).all():raise ValueError("invalid coordinate hinge")
    g=np.array([-sx,1.,-sz]);A=np.eye(3);A[axis,:]+=a*g
    if 1.+a*g[axis]<=.001:raise ValueError("hinge must be strictly increasing in its moved coordinate")
    return a,g,c,A,axis

def _hinge(P,step):
    a,g,c,A,axis=_mat(step);Q=np.asarray(P,float).copy();Q[...,axis]+=a*np.maximum(P@g-c,0);return Q

def inverse_hinge(Q,step):
    """Analytic inverse of a strictly monotone coordinate hinge."""
    a,g,c,A,axis=_mat(step);P=np.asarray(Q,float).copy()
    P[...,axis]-=a*np.maximum(P@g-c,0)/(1.+a*g[axis]);return P

def _inter(a,b,da,db):
    # Symmetric endpoint form. UV seams with exactly welded positions therefore
    # receive identical new POSITIONs even if source triangle winding is reversed.
    return (da[...,None]*b-db[...,None]*a)/(da-db)[...,None]

def _partition(T,B,N,root,step):
    """All source triangles retained, split only if crossing the affine plane."""
    a,g,c,A,axis=_mat(step);inv=np.linalg.inv(A);d=T@g-c
    # Exact plane vertex edge cases: apply one common partition to closed halves.
    # A vertex exactly on plane may yield a zero-area child; drop only in param-space.
    pos=d>0;neg=d<0;mask=np.sum(pos,axis=1);cross=pos.any(1)&neg.any(1)
    outT=[];outB=[];outN=[];outR=[];card={'splitParents':int(cross.sum()),'sideTriangles':[0,0]}
    def add(t,b,n,r,side):
        area=np.linalg.det(b)
        keep=area>1e-15
        if np.any(area<-1e-13):raise RuntimeError("partition winding inversion")
        t,b,n,r=t[keep],b[keep],n[keep],r[keep]
        t=_hinge(t,step)
        if side:n=n@inv
        outT.append(t);outB.append(b);outN.append(n);outR.append(r);card['sideTriangles'][side]+=len(t)
    for side in (0,1):
        keep=~cross&(pos.any(1)==bool(side));add(T[keep],B[keep],N[keep],root[keep],side)
    # Actual source crossing triangles clipped by Sutherland-Hodgman along one plane.
    # Group by ternary sign pattern to make clipping vectorized over source triangles.
    code=(np.sign(d).astype(np.int8)+1)@np.array([1,3,9],np.int8)
    for h in np.unique(code[cross]):
        ids=np.flatnonzero(cross&(code==h));t,b,n,r,s=T[ids],B[ids],N[ids],root[ids],d[ids]
        for side in (0,1):
            inside=(s[0]>=0) if side else (s[0]<=0)
            pt=[];pb=[];pn=[]
            for j in range(3):
                k=(j+1)%3
                if inside[j]:pt.append(t[:,j]);pb.append(b[:,j]);pn.append(n[:,j])
                if s[0,j]*s[0,k]<0:
                    pt.append(_inter(t[:,j],t[:,k],s[:,j],s[:,k]));pb.append(_inter(b[:,j],b[:,k],s[:,j],s[:,k]));pn.append(_inter(n[:,j],n[:,k],s[:,j],s[:,k]))
            if len(pt)<3:continue
            for j in range(1,len(pt)-1):
                add(np.stack([pt[0],pt[j],pt[j+1]],1),np.stack([pb[0],pb[j],pb[j+1]],1),np.stack([pn[0],pn[j],pn[j+1]],1),r,side)
    return (*[np.concatenate(q) for q in (outT,outB,outN,outR)],card)

def _boundary_proof(P,I,T,root,B):
    """Check every final welded boundary edge lies on a genuinely open source edge.

    A Float32-split edge cannot appear as an invented hole. Original source branch
    or boundary defects are preserved, not silently healed. Degenerate source faces
    are excluded from edge counting in both meshes.
    """
    def edges(t):
        _,iv=np.unique(t.reshape(-1,3),axis=0,return_inverse=True);tri=iv.reshape(-1,3)
        good=(tri[:,0]!=tri[:,1])&(tri[:,1]!=tri[:,2])&(tri[:,2]!=tri[:,0])
        f=np.repeat(np.flatnonzero(good),3);slot=np.tile(np.arange(3),sum(good))
        E=np.sort(np.stack([tri[good].reshape(-1),np.roll(tri[good],-1,axis=1).reshape(-1)],1),1)
        U,idx,count=np.unique(E,axis=0,return_index=True,return_counts=True)
        return tri,U,count,f[idx[count==1]],slot[idx[count==1]]
    src,S,count,_,_=edges(P[I]);dest,D,dc,face,slot=edges(T)
    def comp_count(tri,E):
        n=int(tri.max())+1
        g=coo_matrix((np.ones(len(E),np.uint8),(E[:,0],E[:,1])),shape=(n,n)).tocsr()
        return int(connected_components(g,directed=False,return_labels=False))
    sc=comp_count(src,S);qc=comp_count(dest,D)
    actual=np.stack([B[face,slot],B[face,(slot+1)%3]],1)
    on=np.all(np.abs(actual)<=1e-10,axis=1)
    boundary=0;unexpected=0
    baseOpen=set(map(tuple,S[count==1]));baseAny=set(map(tuple,S[count!=2]))
    for k,(f,e) in enumerate(zip(face,slot)):
        zeros=np.flatnonzero(on[k])
        if len(zeros)!=1:unexpected+=1;continue
        z=zeros[0];r=src[root[f]];pair=tuple(sorted(r[np.arange(3)!=z]))
        if pair in baseOpen:boundary+=1
        else:unexpected+=1
    return {'sourceWeldedComponents':sc,'resultWeldedComponents':qc,'weldedComponentCountUnchanged':sc==qc,'sourceOpenEdges':int(np.sum(count==1)),'sourceNonmanifoldEdges':int(np.sum(count>2)),
            'resultOpenEdges':int(np.sum(dc==1)),'resultNonmanifoldEdges':int(np.sum(dc>2)),
            'resultBoundaryMappedToOriginal':boundary,'newUnexpectedOpenEdges':unexpected}

def generate_source_silhouette(P,I,N,UV,recipe,faceMaterial=None):
    """Return a candidate only if actual split geometry/UV/support/boundary proof passes."""
    P,I,N,UV=_source(P,I,N,UV)
    fm=None if faceMaterial is None else np.asarray(faceMaterial)
    if fm is not None and len(fm)!=len(I):raise ValueError("face material provenance mismatch")
    if not recipe['steps']:raise ValueError("empty deformation")
    T=P[I].astype(float);B=np.broadcast_to(np.eye(3),(len(I),3,3)).copy();Ns=N[I].astype(float);root=np.arange(len(I),dtype=np.int64)
    split=[];Js=[];lo=P.min(0);hi=P.max(0);support=P[P[:,1]<=recipe['supportMaxY']]
    if not len(support):raise ValueError("support band lacks real source geometry")
    # Each hinge fixes the actual original support vertices, hence the composition
    # does not move them; all triangles whose corners are below the threshold
    # are fixed pointwise. The unmodified foundation remains in place.
    support_proof=[]
    for step in recipe['steps']:
        a,g,c,A,axis=_mat(step)
        maxd=float(np.max(support@g-c));support_proof.append(maxd)
        if maxd>1e-12:return {'status':'HOLD','reason':'hinge touches protected source foundation'},None
        T,B,Ns,root,card=_partition(T,B,Ns,root,step);split.append(card);Js.append(float(np.linalg.det(A)))
    # All root triangles have strictly positive param-space land; entire UV and
    # source area support partition complete. Input UV is NEVER regenerated.
    det=np.linalg.det(B);coverage=np.bincount(root,weights=det,minlength=len(I));err=float(abs(coverage-1).max());UVq=np.einsum('tij,tjk->tik',B,UV[I[root]].astype(float))
    p0=np.einsum('tij,tjk->tik',B,P[I[root]].astype(float));R=p0.copy()
    for step in recipe['steps']:R=_hinge(R,step)
    equation=float(abs(R-T).max())
    ni=np.linalg.norm(Ns,axis=-1);NN=(Ns/np.maximum(ni[...,None],1e-15)).astype(np.float32)
    Q=T.astype(np.float32);E0=T[:,1:]-T[:,:1];E1=Q[:,1:].astype(float)-Q[:,:1].astype(float);oldA=np.cross(E0[:,0],E0[:,1]);newA=np.cross(E1[:,0],E1[:,1])
    LA=np.linalg.norm(oldA,axis=1);LQ=np.linalg.norm(newA,axis=1);Src=P[I].astype(float);sourceArea=np.linalg.norm(np.cross(Src[:,1]-Src[:,0],Src[:,2]-Src[:,0]),axis=1)
    valid=sourceArea[root]>1e-12
    newdeg=int(np.sum(valid&(LQ==0)));flip=int(np.sum(valid&(np.einsum('ij,ij->i',oldA,newA)<=0)))
    # Per-face linear texel stretch: singular values in tangent space, derived
    # using original source subtriangle and transformed triangle edges.
    # Exclude extremely small slivers for stable numeric tangent diagnostic only.
    Es=p0[:,1:]-p0[:,:1];ss=np.linalg.norm(np.cross(Es[:,0],Es[:,1]),axis=1)
    stable=(ss>1e-10)&(np.linalg.norm(Es[:,0],axis=1)>1e-7)
    old=Es[stable];new=E0[stable]
    u=old[:,0]/np.linalg.norm(old[:,0],axis=1)[:,None]
    ox=np.einsum('ij,ij->i',old[:,1],u);oy=np.linalg.norm(old[:,1]-ox[:,None]*u,axis=1)
    A0=new[:,0]/np.linalg.norm(old[:,0],axis=1)[:,None];A1=(new[:,1]-ox[:,None]*A0)/oy[:,None]
    gram=np.stack([np.stack([np.einsum('ij,ij->i',A0,A0),np.einsum('ij,ij->i',A0,A1)],1),np.stack([np.einsum('ij,ij->i',A0,A1),np.einsum('ij,ij->i',A1,A1)],1)],1)
    singular=np.sqrt(np.maximum(np.linalg.eigvalsh(gram),0))
    stretches=[float(np.percentile(singular[:,0],5)),float(np.percentile(singular[:,1],95))]
    # Check real vertex positions of original support exactly unchanged and source
    # corner attribute identity. All original source vertex appearances remain extant.
    origCorner=(B==1).sum(-1)==1
    sourceV=I[root][np.arange(len(root))[:,None],B.argmax(-1)]
    supportCorner=origCorner&(P[sourceV][:,:,1]<=recipe['supportMaxY'])
    supportExact=bool(np.array_equal(P[sourceV][supportCorner],Q[supportCorner]))
    uv32=UVq.astype(np.float32);uvExact=bool(np.array_equal(UV[sourceV][origCorner],uv32[origCorner]))
    boundary=_boundary_proof(P,I,Q,root,B)
    maxdev=float(abs(Q.astype(float)-T).max())
    inverse=Q.astype(float)
    for step in recipe['steps'][::-1]:inverse=inverse_hinge(inverse,step)
    inverseErr=float(abs(inverse-p0).max())
    status=(inverseErr<=np.linalg.norm(hi-lo)*1e-6 and boundary['weldedComponentCountUnchanged'] and det.min()>0 and err<1e-10 and equation<1e-10 and newdeg==0 and flip==0 and supportExact and uvExact and boundary['newUnexpectedOpenEdges']==0 and stretches[0]>.55 and stretches[1]<1.65)
    rec={'status':'PASS' if status else 'HOLD','sourceTriangles':len(I),'outTriangles':len(T),'sourceDegenerateTriangles':int(np.sum(sourceArea<=1e-12)),
        'newFloat32Degenerates':newdeg,'newFloat32OrientationFlips':flip,'rootCoverageMaxError':err,'mapEquationMaxError':equation,
        'sourceUVOriginalCornersExact':uvExact,'sourceUVInterpolationMaxFloat32Error':float(abs(uv32.astype(float)-UVq).max()),
        'foundationOriginalCornersExact':supportExact,'actualFoundationSourceVertices':len(support),'minimumHingeDeterminant':min(Js),
        'piecewiseMapFloat32Error':maxdev,'inverseFloat32MaxAbsError':inverseErr,'tangentStretchP05P95':stretches,'partition':split,**boundary}
    if not status:return rec,None
    # Exact dedup only on position/normal/UV; mapping retained per face corner, not
    # discarded. No decimation or texture loss. Material IDs per source face.
    stream=np.concatenate([Q,NN,uv32],-1).reshape(-1,8)
    U,inv=np.unique(stream,axis=0,return_inverse=True)
    return rec,{'P':U[:,:3].copy(),'N':U[:,3:6].copy(),'UV':U[:,6:8].copy(),'I':inv.reshape(-1,3).astype(np.uint32),'sourceFaceIds':root,'sourceBarycentric':B,'faceMaterial':None if fm is None else fm[root]}
