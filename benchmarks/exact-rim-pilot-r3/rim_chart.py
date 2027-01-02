import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import spsolve

def chart(P,F,anchor=None,refdir=None):
 de=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);und=np.sort(de,axis=1);E,ind,count=np.unique(und,axis=0,return_index=True,return_counts=True)
 B=de[ind[count==1]];assert (count<=2).all()
 # The source disk has exactly one boundary loop. Require directed consistency
 # on the actual open rim and orient the chart by traversal, not a bounding circle guess.
 assert len(set(B[:,0]))==len(B) and len(set(B[:,1]))==len(B)
 nxt=dict(B.tolist());start=min(nxt)if anchor is None else min(nxt,key=lambda q:np.linalg.norm(P[q]-anchor))
 loop=[start];k=nxt[start]
 while k!=start:
  assert k not in loop;loop.append(k);k=nxt[k]
 assert len(loop)==len(B);loop=np.array(loop)
 # For the candidate use either direction aligned to source boundary tangent.
 if refdir is not None and np.dot(P[loop[1]]-P[loop[0]],refdir)<0:loop=np.r_[loop[0],loop[:0:-1]]
 length=np.linalg.norm(P[np.roll(loop,-1)]-P[loop],axis=1);theta=np.r_[0,np.cumsum(length[:-1])]/sum(length)*2*np.pi
 uv=np.zeros((len(P),2));uv[loop]=np.column_stack([np.cos(theta),np.sin(theta)])
 u,v=E.T;G=coo_matrix((np.ones(len(E)*2),(np.r_[u,v],np.r_[v,u])),shape=(len(P),len(P))).tocsr();deg=np.asarray(G.sum(axis=1)).ravel()
 L=coo_matrix((deg,(np.arange(len(P)),np.arange(len(P)))),shape=G.shape).tocsr()-G
 I=np.setdiff1d(np.arange(len(P)),loop);uv[I]=spsolve(L[I][:,I],-L[I][:,loop]@uv[loop])
 tri=uv[F];area=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0])
 if np.median(area)<0:F=F[:,[0,2,1]];area=-area
 assert min(area)>1e-10,(float(min(area)),int((area<=0).sum()))
 return uv,F,loop,theta

def source_rim_transition(source_positions, source_triangles, candidate_positions, candidate_triangles, radius=.84, diagonal=None):
    p=np.asarray(source_positions,float);f=np.asarray(source_triangles,int);v=np.asarray(candidate_positions,float);t=np.asarray(candidate_triangles,int)
    if not 0<radius<1:raise ValueError("radius")
    uv,f,O,ta=chart(p,f)
    cv,t,I,tb=chart(v,t,anchor=p[O[0]],refdir=p[O[1]]-p[O[0]])
    A=uv[f[:,0]];u=uv[f[:,1]]-A;w=uv[f[:,2]]-A
    det=np.cross(u,w)
    U=np.concatenate([cv*radius,uv[O]],axis=0);N=len(v);outer=N+np.arange(len(O));faces=t.tolist();a=b=0
    while a<len(O) or b<len(I):
        na=ta[a+1] if a+1<len(O) else 2*np.pi if a<len(O) else np.inf
        nb=tb[b+1] if b+1<len(I) else 2*np.pi if b<len(I) else np.inf
        if na<=nb:
            faces.append([outer[a%len(O)],outer[(a+1)%len(O)],I[b%len(I)]]);a+=1
        else:
            faces.append([outer[a%len(O)],I[(b+1)%len(I)],I[b%len(I)]]);b+=1
    F=np.array(faces)
    if diagonal is not None:
        start,old,new=diagonal
        if not np.array_equal(F[start:start+len(old)],old):raise ValueError("unexpected diagonal source")
        F[start:start+len(old)]=new
    tr=U[F];areas=np.cross(tr[:,1]-tr[:,0],tr[:,2]-tr[:,0])
    if min(areas)<=1e-10:raise ValueError("fold or degenerate chart triangle")
    xyz=[];mapface=[];mapweight=[]
    for q in cv*radius:
        d=q-A;a=np.cross(d,w)/det;b=np.cross(u,d)/det;c=1-a-b
        idx=np.argmax(np.minimum(np.minimum(a,b),c))
        if min(a[idx],b[idx],c[idx])< -1e-8:raise ValueError("outside source chart")
        weights=np.array([c[idx],a[idx],b[idx]]);xyz.append(weights@p[f[idx]]);mapface.append(idx);mapweight.append(weights)
    V=np.concatenate([np.array(xyz),p[O]],axis=0).astype(np.float32)
    if not np.array_equal(V[N:],np.asarray(source_positions,dtype=np.float32)[O]):raise AssertionError("rim")
    return dict(position=V,face=F.astype(np.uint32),chartUV=U,sourceRimIndices=O,sourceMapFace=np.array(mapface),sourceMapWeight=np.array(mapweight),sourceFace=f,sourceUV=uv)
