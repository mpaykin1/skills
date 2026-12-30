"""Original META bounded first-hit facade anchor cover using SciPy cKDTree."""
import numpy as np
from scipy.spatial import cKDTree

def solve(points, existing, eligible, weights, *, radius=2.5, min_separation=1.7, target=.85):
    """Return selected indices and initial/final coverage over fixed input samples.

    Distances are within one caller-supplied district. All samples, including
    ineligible mount points, remain in the denominator.
    """
    pts=np.asarray(points,dtype=float);previous=np.asarray(existing,dtype=float)
    ok=np.asarray(eligible,dtype=bool);w=np.asarray(weights,dtype=float)
    if pts.ndim!=2 or pts.shape[1]!=3 or not len(pts) or previous.ndim!=2 or previous.shape[1]!=3 or not len(previous):
        raise ValueError("points and existing must be nonempty Nx3 arrays")
    if ok.shape!=(len(pts),) or w.shape!=(len(pts),) or not np.isfinite(pts).all() or not np.isfinite(previous).all() or not np.isfinite(w).all() or (w<=0).any() or not (0<min_separation<=radius and 0<target<=1):
        raise ValueError("invalid finite weights, samples, masks or coverage parameters")
    d=cKDTree(previous).query(pts)[0];known=d<=radius;initial=int(known.sum());dist=d.copy()
    neighbors=cKDTree(pts).query_ball_point(pts,radius);selected=[]
    while known.mean()<target:
        scores=np.array([w[[j for j in nbr if not known[j]]].sum() if dist[i]>=min_separation and ok[i] else -1 for i,nbr in enumerate(neighbors)])
        i=int(np.argmax(scores))
        if scores[i]<=0:break
        selected.append((i,float(dist[i])))
        known[neighbors[i]]=True
        dist=np.minimum(dist,np.linalg.norm(pts-pts[i],axis=1))
    return dict(selected=selected,initial=initial,after=int(known.sum()),samples=len(pts),ratio=float(known.mean()))
