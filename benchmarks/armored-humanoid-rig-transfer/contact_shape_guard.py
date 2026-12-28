"""Portable local affine correction on actual contact-ineligible source triangles.

Use source-dependent accepted precision grid and bounded anatomical neighborhood.
No model data or example source landmarks here. Do not use this as an excuse to
conceal a new penetration: actual post-pack rest and dense animation QA is mandatory.
"""
import numpy as np
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

def preserve_contact_shape(points,faces,warped,jacobian,conflict_pairs,*,radius,affine_step,position_grid,minimum_det=.05):
 V=np.asarray(points,'float64');F=np.asarray(faces,'int64');X=np.asarray(warped,'float64').copy();J=np.asarray(jacobian,'float64').copy();P=np.asarray(conflict_pairs,'int64')
 if V.shape!=X.shape or J.shape!=(len(V),3,3) or min(radius,affine_step,position_grid,minimum_det)<=0:raise ValueError('Invalid contact patch parameters')
 if P.size==0:return X,J,{'patches':0,'affectedVertices':0,'minDeterminant':float(np.linalg.det(J).min())}
 if P.ndim!=2 or P.shape[1]!=2 or P.min()<0 or P.max()>=len(F):raise ValueError('Invalid conflict pair')
 seeds=np.unique(F[P]);sub=V[seeds];id={a:k for k,a in enumerate(seeds)};q=np.array([[id[s]for s in z]for z in F[P].reshape(-1,6)])
 # Coalesce potentially overlapping patch neighborhoods so true local constraints
 # are not silently weakened by mixing incompatible regions.
 edges=np.array(list(cKDTree(sub).query_pairs(radius*2.05)),int).reshape(-1,2);edges=np.concatenate((edges,np.column_stack((np.repeat(q[:,0],5),q[:,1:].ravel()))));C,L=connected_components(coo_matrix((np.ones(len(edges)),(edges[:,0],edges[:,1])),shape=(len(sub),len(sub))),directed=False)
 tree=cKDTree(V);affected=[];receipts=[]
 for k in range(C):
  ids=seeds[L==k];p=V[ids];sel=np.unique(np.concatenate(tree.query_ball_point(p,radius)));d,nn=cKDTree(p).query(V[sel]);u=np.clip((radius-d)/(radius*.70),0,1);a=u*u*(3-2*u);grad=np.zeros((len(sel),3));mask=(d>1e-12)&(u>0)&(u<1);grad[mask]=(-6*u[mask]*(1-u[mask])/(radius*.70))[:,None]*(V[sel[mask]]-p[nn[mask]])/d[mask,None]
  A=np.round(J[ids].mean(0)/affine_step)*affine_step
  if np.linalg.det(A)<=minimum_det:raise ValueError('Local affine determinant outside physical guard')
  shift=np.round(np.mean(X[ids]-V[ids]@A.T,axis=0)/position_grid)*position_grid
  goal=V[sel]@A.T+shift;delta=goal-X[sel];J[sel]=(1-a[:,None,None])*J[sel]+a[:,None,None]*A+delta[:,:,None]*grad[:,None,:];X[sel]+=a[:,None]*delta;affected.extend(sel.tolist());receipts.append((ids,A,shift))
 D=np.linalg.det(J)
 if not np.isfinite(D).all() or D.min()<=minimum_det:raise ValueError('Local blend introduced a fold')
 for ids,A,shift in receipts:
  result=V[ids]@A.T+shift
  if np.max(abs(X[ids]-result))>1e-10:raise ValueError('Contact patch core was not assigned a common transform')
 return X,J,{'patches':C,'affectedVertices':len(set(affected)),'minDeterminant':float(D.min()),'maxDeterminant':float(D.max()),'commonAffineCoreVerified':True}
