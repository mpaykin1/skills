"""Procedural variation of actual authorized source geometry. No embedded source assets.

Coordinates may be any finite units; caller must supply topology, normals, material streams,
rights/provenance, and source-specific support/path metadata. No blind cut, proxy or primitives.
"""
from __future__ import annotations
import math, hashlib, numpy as np
def source_mesh(P,I,N=None):
 P=np.asarray(P,dtype=np.float32);I=np.asarray(I)
 if P.ndim!=2 or P.shape[1]!=3 or I.ndim!=2 or I.shape[1]!=3 or not np.issubdtype(I.dtype,np.integer) or not len(P) or not len(I) or not np.isfinite(P).all() or I.min()<0 or I.max()>=len(P):raise ValueError('valid source POSITION/triangle streams required')
 if N is not None:
  N=np.asarray(N,dtype=np.float32)
  if N.shape!=P.shape or not np.isfinite(N).all():raise ValueError('normal stream mismatch')
 return P,I,N
def _jacobian(fn,P,steps):
 P=np.asarray(P,float);J=[]
 for k in range(3):
  p=np.zeros(3);p[k]=steps[k];J.append((fn(P+p)-fn(P-p))/(2*steps[k]))
 return J
def _cofactor(J,n):
 x,y,z=J;return np.cross(y,z)*n[:,0,None]+np.cross(z,x)*n[:,1,None]+np.cross(x,y)*n[:,2,None]
def audit_warp(P,I,fn,normal=None,protectBelow=None):
 """All real faces at output float32 and sampled Jacobian. Fail closed; returns no invalid mesh."""
 P,I,N=source_mesh(P,I,normal);p=P.astype(float);Q=np.asarray(fn(p),dtype=np.float32)
 if Q.shape!=P.shape or not np.isfinite(Q).all():return {'status':'HOLD','reason':'nonfinite source mapping'},None,None
 steps=np.maximum(np.ptp(p,axis=0)*1e-5,1e-6);old=p[I];t=Q[I].astype(float);c=np.cross(old[:,1]-old[:,0],old[:,2]-old[:,0]);a=np.linalg.norm(c,axis=1);valid=a>1e-12
 if not np.any(valid):return {'status':'HOLD','reason':'no nondegenerate source triangle'},None,None
 J=_jacobian(fn,old.mean(1),steps);det=np.einsum('ij,ij->i',J[0],np.cross(J[1],J[2]));expected=_cofactor(J,c)
 C=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);A=np.linalg.norm(C,axis=1);cos=np.einsum('ij,ij->i',expected,C)/np.maximum(np.linalg.norm(expected,axis=1)*A,1e-30)
 lowerExact=protectBelow is None or np.array_equal(P[P[:,1]<=protectBelow],Q[P[:,1]<=protectBelow]);normOut=None
 if N is not None:
  j=_jacobian(fn,p,steps);nn=_cofactor(j,N.astype(float));lenN=np.linalg.norm(nn,axis=1);normOut=(nn/np.maximum(lenN[:,None],1e-20)).astype(np.float32);normOut[lenN<1e-12]=N[lenN<1e-12]
 rec={'sourceVertices':len(P),'triangles':len(I),'sourceDegenerateFaces':int(np.sum(~valid)),'newDegenerateFaces':int(np.sum(valid&(A<=1e-12))),'orientationFlips':int(np.sum(valid&(cos<=0))),'minFaceCosine':float(cos[valid].min()),'minJacobian':float(det.min()),'protectedLowerExact':bool(lowerExact),'maxDisplacement':float(np.max(np.linalg.norm(Q-p,axis=1))),'sourceBounds': [p.min(0).tolist(),p.max(0).tolist()],'candidateBounds':[Q.min(0).tolist(),Q.max(0).tolist()]}
 rec['status']='PASS' if rec['newDegenerateFaces']==0 and rec['orientationFlips']==0 and rec['minJacobian']>0 and lowerExact and rec['maxDisplacement']>0 else 'HOLD'
 return (rec,Q,normOut) if rec['status']=='PASS' else (rec,None,None)
def attrs_exact(source,candidate):
 return source.keys()==candidate.keys() and all(np.asarray(source[k]).dtype==np.asarray(candidate[k]).dtype and np.array_equal(source[k],candidate[k]) for k in source)
def source_recipe(family,seed,P):
 """Seeded bounded shape changes on original source, not simple recolor or primitive assembly."""
 p=np.asarray(P,dtype=float);lo=p.min(0);hi=p.max(0);span=np.maximum(hi-lo,1e-6);H=span[1];rng=np.random.default_rng(int(seed));cfg={}
 if family=='car':
  cutoff=.30;cfg={'sx':float(rng.uniform(-.055,.055)),'sz':float(rng.uniform(-.045,.055)),'vertical':float(rng.uniform(-.07,.075)),'bendX':float(rng.uniform(-.012,.012)),'bendZ':float(rng.uniform(-.018,.018)),'dent':-float(rng.uniform(.035,.085)),'dentY':float(rng.uniform(.52,.78)),'dentZ':float(rng.uniform(-.28,.28))}
 elif family=='lamp':
  cutoff=.08;cfg={'sx':float(rng.uniform(-.045,.10)),'sz':float(rng.uniform(-.045,.10)),'vertical':float(rng.uniform(-.08,.12)),'bendX':float(rng.choice([-1,1])*rng.uniform(.095,.20)),'bendZ':float(rng.uniform(-.08,.08)),'dent':0.,'dentY':.6,'dentZ':0.}
 elif family=='tree':
  cutoff=.09;cfg={'sx':float(rng.uniform(-.16,.23)),'sz':float(rng.uniform(-.17,.24)),'vertical':float(rng.uniform(-.12,.19)),'bendX':float(rng.uniform(-.08,.08)),'bendZ':float(rng.uniform(-.08,.08)),'dent':0.,'dentY':.7,'dentZ':0.}
 elif family=='house':
  cutoff=.04;cfg={'sx':float(rng.uniform(-.08,.12)),'sz':float(rng.uniform(-.09,.12)),'vertical':float(rng.uniform(-.14,.23)),'bendX':float(rng.uniform(-.025,.025)),'bendZ':float(rng.uniform(-.02,.02)),'dent':0.,'dentY':.7,'dentZ':0.}
 else:raise ValueError('unsupported source family')
 return {'family':family,'seed':int(seed),'cutoff':cutoff,'bounds':[lo.tolist(),hi.tolist()],**cfg}
def shape_mapper(recipe):
 """Triangular coordinate map: monotonic Y, positive Z factor, positive X factor.
 The protected lower geometry is mathematically unchanged; all components deform together.
 """
 lo,hi=map(np.asarray,recipe['bounds']);span=np.maximum(hi-lo,1e-6);cx=(lo[0]+hi[0])*.5;cz=(lo[2]+hi[2])*.5;H=span[1];cut=recipe['cutoff']
 def fn(p):
  p=np.asarray(p,float);x,y,z=p.T;u=(y-lo[1])/H;g=np.maximum(0,(u-cut)/(1-cut))**2;zn=(z-cz)/span[2]
  dent=recipe['dent']*np.exp(-((u-recipe['dentY'])/.19)**2-((zn-recipe['dentZ'])/.22)**2)*np.minimum(1,g*5.)
  X=cx+(x-cx)*(1+recipe['sx']*g+dent)+recipe['bendX']*H*g
  Y=y+recipe['vertical']*H*g
  Z=cz+(z-cz)*(1+recipe['sz']*g)+recipe['bendZ']*H*g
  q=np.stack([X,Y,Z],axis=1);q[u<=cut]=p[u<=cut];return q
 return fn,lo[1]+cut*H
def road_recipe(P,topX,topY,seed,targetLength,worldWidth,heightScale):
 p=np.asarray(P);lo=p.min(0);hi=p.max(0)
 if targetLength<=0 or worldWidth<=0 or heightScale<=0 or hi[0]<=lo[0] or hi[2]<=lo[2] or len(topX)<3 or len(topX)!=len(topY):raise ValueError('road parameters')
 rng=np.random.default_rng(int(seed));L=float(targetLength);a1=L*float(rng.uniform(.043,.069));a2=L*float(rng.uniform(.006,.013));f1=2*math.pi/L*float(rng.uniform(.83,1.05));f2=f1*float(rng.uniform(1.65,1.95));phase=float(rng.uniform(-.8,.8));return {'family':'road','seed':int(seed),'xmin':float(lo[0]),'xmax':float(hi[0]),'z0':-L/2,'z1':L/2,'widthScale':worldWidth/float(hi[2]-lo[2]),'heightScale':float(heightScale),'a1':a1,'a2':a2,'f1':f1,'f2':f2,'phase':phase,'topX':list(map(float,topX)),'topY':list(map(float,topY))}
def road_mapper(r):
 def center(z):return r['a1']*np.sin(z*r['f1'])+r['a2']*np.sin(z*r['f2']+r['phase'])
 def deriv(z):return r['a1']*r['f1']*np.cos(z*r['f1'])+r['a2']*r['f2']*np.cos(z*r['f2']+r['phase'])
 def fn(p):
  x,y,z=np.asarray(p,float).T;Z=r['z0']+(r['z1']-r['z0'])*(x-r['xmin'])/(r['xmax']-r['xmin']);D=deriv(Z);s=np.sqrt(1+D*D);L=z*r['widthScale'];Y=(y-np.interp(x,r['topX'],r['topY']))*r['heightScale']+.10*np.sin(Z*.067)
  return np.stack([center(Z)-L/s,Y,Z+L*D/s],axis=1)
 return fn,center
def vertical_surface_hits(P,I,points):
 """Exact actual triangle vertical rays. Return highest source/variant surface per XZ sample."""
 p=np.asarray(P);tri=p[I].astype(float);xz=tri[:,:,[0,2]];a=xz[:,0];u=xz[:,1]-a;v=xz[:,2]-a;den=u[:,0]*v[:,1]-u[:,1]*v[:,0];lo=xz.min(1);hi=xz.max(1);out=[]
 for x,z in np.asarray(points):
  ix=np.flatnonzero((lo[:,0]<=x)&(hi[:,0]>=x)&(lo[:,1]<=z)&(hi[:,1]>=z)&(abs(den)>1e-12))
  d=np.array([x,z])-a[ix];uu=(d[:,0]*v[ix,1]-d[:,1]*v[ix,0])/den[ix];vv=(u[ix,0]*d[:,1]-u[ix,1]*d[:,0])/den[ix]
  m=(uu>=0)&(vv>=0)&(uu+vv<=1);ix=ix[m];uu=uu[m];vv=vv[m]
  y=tri[ix,0,1]+uu*(tri[ix,1,1]-tri[ix,0,1])+vv*(tri[ix,2,1]-tri[ix,0,1]);out.append(float(y.max()) if len(y) else None)
 return out
def affine_on_ground(P,seed,scale_bounds=((.85,1.15),(.82,1.18),(.9,1.2)),yaw_range=(-math.pi,math.pi)):
 """Source component variation with positive affine Jacobian and actual bottom support, no new mesh."""
 p=np.asarray(P,float);lo=p.min(0);hi=p.max(0);center=(lo+hi)*.5;rng=np.random.default_rng(int(seed));S=np.array([rng.uniform(*a) for a in scale_bounds]);theta=float(rng.uniform(*yaw_range));c,s=math.cos(theta),math.sin(theta)
 if np.any(S<=0):raise ValueError('nonpositive affine scale')
 def fn(q):
  q=(np.asarray(q,float)-np.array([center[0],lo[1],center[2]]))*S
  return np.stack([c*q[:,0]-s*q[:,2],q[:,1],s*q[:,0]+c*q[:,2]],axis=1)
 return fn,{'seed':int(seed),'scale':S.tolist(),'yaw':theta}
def place_nonoverlapping(bounds,gap=.05,seed=1):
 """Source-derived group placement checked with actual transformed AABBs, positive separations."""
 rng=np.random.default_rng(int(seed));pos=[];placed=[]
 def clear(a,b):return max(b[0][0]-a[1][0],a[0][0]-b[1][0],b[0][2]-a[1][2],a[0][2]-b[1][2])
 for k,b in enumerate(bounds):
  b=np.asarray(b,float);center=(b[0]+b[1])*.5;rad=max(b[1,0]-b[0,0],b[1,2]-b[0,2])
  accepted=None
  for j in range(4000):
   if j==0 and k==0:x=z=0.
   else:
    a=float(rng.uniform(0,2*math.pi));r=(rad+gap)*(1+math.sqrt(k+1)+j*.025);x=math.cos(a)*r;z=math.sin(a)*r
   t=np.array([x-center[0],-b[0,1],z-center[2]]);v=b+t
   if all(clear(v,o)>=gap-1e-9 for o in placed):accepted=t;placed.append(v);pos.append(t.tolist());break
  if accepted is None:return {'status':'HOLD','placed':len(placed)},None
 d=[clear(a,b) for i,a in enumerate(placed) for b in placed[i+1:]]
 return {'status':'PASS','count':len(placed),'minGap':min(d) if d else None,'bounds':[x.tolist() for x in placed]},pos
def exact_disconnected_components(P,I):
    """Existing topology components only: weld identical source positions, never cut a fused mesh."""
    P,I,_=source_mesh(P,I);_,inv=np.unique(P,axis=0,return_inverse=True);n=int(inv.max())+1
    parent=np.arange(n,dtype=np.int64);rank=np.zeros(n,np.int8)
    def find(x):
        while parent[x]!=x:
            parent[x]=parent[parent[x]];x=parent[x]
        return x
    def union(a,b):
        a,b=find(int(a)),find(int(b))
        if a==b:return
        if rank[a]<rank[b]:a,b=b,a
        parent[b]=a
        if rank[a]==rank[b]:rank[a]+=1
    T=inv[I]
    for a,b,c in T:union(a,b);union(a,c)
    roots=np.array([find(int(i)) for i in T[:,0]],np.int64);_,labels=np.unique(roots,return_inverse=True)
    return labels
def extract_existing_component(P,I,faceLabels,component,N=None,attrs=None):
    P,I,N=source_mesh(P,I,N);labels=np.asarray(faceLabels)
    if len(labels)!=len(I):raise ValueError('component label stream mismatch')
    faces=np.flatnonzero(labels==component)
    if len(faces)==0:raise ValueError('nonexistent source component')
    old=I[faces];verts=np.unique(old);local=np.searchsorted(verts,old).astype(np.uint32)
    assert np.array_equal(verts[local],old)
    A={k:np.asarray(a)[verts].copy() for k,a in (attrs or {}).items()}
    return {'P':P[verts].copy(),'I':local,'N':None if N is None else N[verts].copy(),'attrs':A,'sourceVertexIds':verts,'sourceFaceIds':faces}
def calibrate_actual_road_profile(P,I,axis_samples=65,edge_margin=.025,lateral=0.):
    """Only actual source vertical hits. Missing central support = HOLD, not fabricated interpolation."""
    P,I,_=source_mesh(P,I);x0=float(P[:,0].min());x1=float(P[:,0].max())
    if axis_samples<3 or not 0<=edge_margin<.4 or x1<=x0:raise ValueError('road source profile parameters')
    dx=(x1-x0)*edge_margin;X=np.linspace(x0+dx,x1-dx,axis_samples);hits=vertical_surface_hits(P,I,np.stack([X,np.full_like(X,lateral)],axis=1))
    if any(x is None for x in hits):return {'status':'HOLD','actualHits':sum(x is not None for x in hits),'samples':len(hits)},None
    Y=np.asarray(hits,float);Y=np.convolve(np.r_[Y[0],Y,Y[-1]],np.array([.25,.5,.25]),mode='valid')
    return {'status':'PASS','actualHits':len(hits),'samples':len(hits)},{'topX':X.tolist(),'topY':Y.tolist()}
def generate_static_family(P,I,N,attrs,family,seed,protectedVertexIds=None,protectedMargin=None):
    """Qualified source family variant; preserve index and attributes. Wheels/contact may be explicitly protected."""
    P,I,N=source_mesh(P,I,N);recipe=source_recipe(family,seed,P);protected=np.asarray([] if protectedVertexIds is None else protectedVertexIds,dtype=np.int64)
    if len(protected):
        if protected.min()<0 or protected.max()>=len(P):raise ValueError('protected source vertex map')
        h=np.ptp(P[:,1]);margin=.005*h if protectedMargin is None else float(protectedMargin)
        if not math.isfinite(margin) or margin<0:raise ValueError('protected margin')
        cut=float((P[protected,1].max()-P[:,1].min()+margin)/max(h,1e-8))
        recipe['cutoff']=max(recipe['cutoff'],cut)
        if recipe['cutoff']>=.85:return {'status':'HOLD','reason':'protected source geometry leaves insufficient variation area'},None
    fn,cut=shape_mapper(recipe);r,Q,n=audit_warp(P,I,fn,N,cut)
    if Q is None:return r,None
    if len(protected) and not np.array_equal(P[protected],Q[protected]):return {'status':'HOLD','reason':'explicit protected source vertices changed'},None
    A={k:np.asarray(v).copy() for k,v in attrs.items()};assert attrs_exact(attrs,A)
    return {**r,'sourceAttributesExact':True,'protectedVertexCount':len(protected)},{'P':Q,'I':I.copy(),'N':n,'attrs':A,'recipe':recipe,'sourceVertexIds':np.arange(len(P)),'sourceFaceIds':np.arange(len(I))}
def generate_existing_rubble_cluster(components,seed,count=8,gap=.025):
    """Place original, caller-confirmed detached stone/rubble pieces. No artificial stone primitive."""
    if count<2 or len(components)<count or gap<=0:raise ValueError('insufficient confirmed existing source rubble components')
    rng=np.random.default_rng(int(seed));ids=rng.choice(len(components),size=count,replace=False);parts=[];bounds=[]
    for k,j in enumerate(ids):
        s=components[j];fn,recipe=affine_on_ground(s['P'],int(seed)*100+k,((.85,1.55),(.80,1.35),(.85,1.40)))
        r,Q,N=audit_warp(s['P'],s['I'],fn,s.get('N'))
        if Q is None:return {'status':'HOLD','reason':'actual source stone orientation gate'},None
        A={k2:np.asarray(v).copy() for k2,v in s['attrs'].items()}
        parts.append({'P':Q,'N':N,'I':np.asarray(s['I']).copy(),'attrs':A,'sourceVertexIds':np.asarray(s['sourceVertexIds']).copy(),'sourceFaceIds':np.asarray(s['sourceFaceIds']).copy(),'recipe':recipe})
        bounds.append([Q.min(0),Q.max(0)])
    r,t=place_nonoverlapping(bounds,gap,int(seed))
    if t is None:return {'status':'HOLD','reason':'actual source component placement collision'},None
    for p,x in zip(parts,t):p['P']=p['P']+np.asarray(x,np.float32)
    return {'status':'PASS','parts':len(parts),'minActualAABBGap':r['minGap']},{'selectedCallerComponents':ids.tolist(),'parts':parts,'placements':t}
