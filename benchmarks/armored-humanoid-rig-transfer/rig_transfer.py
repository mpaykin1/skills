"""Source-independent numerical tools for a fitted, licensed donor rig.

No reference geometry, texture, landmark coordinates or motion tracks are bundled.
The operator must supply authorized source geometry, per-model anatomical anchors,
and actual donor frames. These helpers are not a replacement for a verified donor.
"""
from dataclasses import dataclass
from hashlib import sha256
import numpy as np
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix,diags
from scipy.sparse.csgraph import connected_components

def _unit(v):
 v=np.asarray(v,dtype='float64');r=np.linalg.norm(v)
 if r<1e-12:raise ValueError('Degenerate direction')
 return v/r

def _rot(R):
 R=np.asarray(R,dtype='float64')
 if R.shape[-2:]!=(3,3) or np.max(abs(np.swapaxes(R,-1,-2)@R-np.eye(3)))>1e-6 or np.max(abs(np.linalg.det(R)-1.))>1e-6:
  raise ValueError('Expected proper rotation matrices; no mirroring')
 return R

def weld_surface(x,tri):
 """Weld identical positions for adjacency; return inverse map to *all* original vertices."""
 x=np.asarray(x,dtype='float64');tri=np.asarray(tri,dtype='int64')
 if x.ndim!=2 or x.shape[1]!=3 or tri.ndim!=2 or tri.shape[1]!=3 or tri.size==0 or np.any(tri<0) or np.any(tri>=len(x)) or not np.isfinite(x).all():
  raise ValueError('Invalid physical source geometry')
 w,inv=np.unique(x,axis=0,return_inverse=True)
 return w,inv[tri],inv

def harmonic_skin(points,faces,starts,ends,allowed=None,iterations=48):
 """Triangle-edge geodesic diffusion; per-model eligibility must be input, not inferred.
    Inputs are exact welded positions. Outputs are normalized dense weights on welded points.
    Keep UV normals and source triangles unchanged in export. This is a weight proposal, not a pass.
 """
 p=np.asarray(points,'float64');F=np.asarray(faces,'int64');A=np.asarray(starts,'float64');B=np.asarray(ends,'float64')
 if len(A)>255 or A.shape!=B.shape or A.shape[1]!=3 or len(A)<1:raise ValueError('Anchor shape/count')
 d=B-A;sq=np.sum(d*d,axis=1)
 if np.any(sq<1e-12):raise ValueError('Unfitted anatomical bone')
 if allowed is None:raise ValueError('Provide explicit per-model anatomical eligibility masks')
 elig=np.asarray(allowed,dtype=bool)
 if elig.shape!=(len(p),len(A)) or not elig.any(1).all():raise ValueError('Unsupported or unassigned body regions')
 D=p[:,None,:]-A[None];u=np.clip((D*d).sum(2)/sq,0.,1.);dist=np.linalg.norm(D-u[:,:,None]*d,axis=-1);dist[~elig]=np.inf
 W=np.eye(len(A))[dist.argmin(1)]
 E=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);E=np.unique(np.sort(E,axis=1),axis=0);E=E[E[:,0]!=E[:,1]]
 i=np.r_[E[:,0],E[:,1]];j=np.r_[E[:,1],E[:,0]];z=1/np.maximum(1e-9,np.linalg.norm(p[i]-p[j],axis=1))
 graph=coo_matrix((z,(i,j)),shape=(len(p),len(p))).tocsr();row=np.asarray(graph.sum(1)).ravel()
 if np.any(row==0):raise ValueError('Isolated vertex; source topology must be reviewed')
 graph=diags(1/row)@graph
 for _ in range(iterations):
  W=np.asarray(graph@W);W[~elig]=0;norm=W.sum(1,keepdims=True)
  if np.any(norm<=0):raise ValueError('Anatomical eligibility blocked physical topology')
  W/=norm
 return W

def top_four(W):
 W=np.asarray(W,'float64')
 if W.ndim!=2 or np.any(W<0) or not np.isfinite(W).all() or W.shape[1]>255 or np.any(W.sum(1)<=0):raise ValueError('Invalid weights')
 i=np.argsort(-W,axis=1,kind='stable')[:,:4];w=np.take_along_axis(W,i,axis=1)
 if w.shape[1]<4:
  pad=4-w.shape[1];i=np.pad(i,((0,0),(0,pad)));w=np.pad(w,((0,0),(0,pad)))
 w/=w.sum(1,keepdims=True)
 return i.astype('uint8'),w.astype('float32')

def normalized_unsigned(w,bits=8):
 """Integer largest remainder with exact integer sum in every vertex, stable output."""
 w=np.asarray(w,'float64')
 if bits not in (8,16) or w.ndim!=2 or w.shape[1]!=4 or np.any(w<0) or not np.isfinite(w).all() or np.any(w.sum(1)<=0):
  raise ValueError('Invalid normalized skin stream')
 w=w/w.sum(1,keepdims=True);m=(1<<bits)-1;raw=w*m;q=np.floor(raw).astype('int64')
 rank=np.argsort(-(raw-q),axis=1,kind='stable');left=m-q.sum(1)
 for i in range(4):q[np.arange(len(q)),rank[:,i]]+=left>i
 if not np.all(q.sum(1)==m):raise ArithmeticError('Weight sum invariant failed')
 return q.astype('uint8' if bits==8 else '<u2')

def rebase_donor_world(bind_R,donor_initial_R,donor_sample_R):
 """Retarget actual donor angular variation into target bind axes. No invented keys or motion."""
 return _rot(bind_R)@np.swapaxes(_rot(donor_initial_R),-1,-2)@_rot(donor_sample_R)

def knee_flex(hip,knee,ankle):
 return float(np.degrees(np.arccos(np.clip(_unit(np.asarray(hip)-knee)@_unit(np.asarray(knee)-ankle),-1,1))))

def neutral_ik(hip,ankle,upper_length,lower_length,pole):
 """Exact triangle solution for two fixed lengths, prescribed ankle and bend pole.
    Reject unreachable targets; calibrate hip height and both sole contacts separately.
 """
 A=float(upper_length);B=float(lower_length);H=np.array(hip,'float64');S=np.array(ankle,'float64');D=S-H;r=np.linalg.norm(D)
 if min(A,B)<=0 or r<abs(A-B)-1e-10 or r>A+B+1e-10 or r<1e-12:raise ValueError('Unreachable leg geometry')
 d=D/r;a=(A*A-B*B+r*r)/(2*r);k=np.sqrt(max(0.,A*A-a*a));z=np.asarray(pole,'float64');z=_unit(z-d*np.dot(z,d))
 return H+a*d+k*z

def skin_vertices(p,j,w,skin_matrices):
 """Actual LBS with 4x4 world-joint × inverse-bind matrices for each joint.
    Pass the matrices recovered from the finished GLB for post-compression validation.
 """
 p=np.asarray(p,'float64');J=np.asarray(j,'int64');W=np.asarray(w,'float64');M=np.asarray(skin_matrices,'float64')
 if J.shape!=W.shape or J.shape!=(len(p),4) or J.min()<0 or J.max()>=len(M) or np.any(W<0) or np.any(W.sum(1)<=0):
  raise ValueError('Invalid skin')
 W/=W.sum(1,keepdims=True);res=np.zeros_like(p)
 for k in range(4):r=M[J[:,k]];res+=W[:,k,None]*((r[:,:3,:3]@p[:,:,None])[:,:,0]+r[:,:3,3])
 return res

def repair_contact_weights(points,faces,weights,conflict_pairs,radius,rigid=False,allowed=None):
 """Local physical-contact weight constraint. Both involved triangle cores share one blend.
    No geometry or source motion is altered. Callers must prove no new intersections elsewhere.
 """
 V=np.asarray(points,'float64');F=np.asarray(faces,'int64');W=np.asarray(weights,'float64');P=np.asarray(conflict_pairs,'int64');out=W.copy()
 if not len(P):return out
 if radius<=0 or P.ndim!=2 or P.shape[1]!=2 or P.min()<0 or P.max()>=len(F):raise ValueError('Invalid contact input')
 v=np.unique(F[P]);tree=cKDTree(V);near=cKDTree(V[v]);links=np.array(list(near.query_pairs(radius*.85)),dtype=int).reshape(-1,2);id={k:i for i,k in enumerate(v)};u=np.array([[id[k]for k in z]for z in F[P].reshape(-1,6)])
 links=np.concatenate((links,np.column_stack((np.repeat(u[:,0],5),u[:,1:].ravel()))));n,l=connected_components(coo_matrix((np.ones(len(links)),(links[:,0],links[:,1])),shape=(len(v),len(v))),directed=False)
 alpha=np.zeros(len(V));acc=np.zeros_like(W)
 for i in range(n):
  seeds=v[l==i];loc=np.unique(np.concatenate(tree.query_ball_point(V[seeds],radius)));d=cKDTree(V[seeds]).query(V[loc])[0];r0=radius*.25;a=np.clip((radius-d)/(radius-r0),0,1);a=a*a*(3-2*a);val=W[seeds].mean(0)
  if allowed is not None:
   mask=np.asarray(allowed,bool)[seeds].all(0);val[~mask]=0
  if rigid:
   if val.max()<=0:raise ValueError('Conflicting anatomical regions')
   val=np.eye(W.shape[1])[val.argmax()]
  else:
   j,w=top_four(val[None]);val=np.zeros_like(val);np.add.at(val,j[0],w[0])
  acc[loc]+=a[:,None]*val;alpha[loc]+=a
 sel=np.flatnonzero(alpha>0)
 out[sel]=(1-np.minimum(1,alpha[sel,None]))*W[sel]+np.minimum(1,alpha[sel,None])*acc[sel]/alpha[sel,None]
 if allowed is not None:
  allow=np.asarray(allowed,bool);out[~allow]=0
 if np.any(out.sum(1)<=0):raise ValueError('No permitted weight remains')
 out/=out.sum(1,keepdims=True)
 # Explicit postcondition, important when neighborhoods overlap and constraints conflict.
 for a,b in P:
  u=out[F[[a,b]].ravel()]
  if np.max(abs(u-u[0]))>1e-6:raise ValueError('Overlapping local constraints unsolved; review contact patch')
 return out

def frozen_digests(streams):
 """Immutable compressed and/or decoded accessor streams, supplied by caller individually."""
 return {name:sha256(buf).hexdigest() for name,buf in sorted(streams.items())}

def assert_frozen_streams(before,after):
 if frozen_digests(before)!=frozen_digests(after):raise ValueError('Source stream changed during skin/clip packing')
