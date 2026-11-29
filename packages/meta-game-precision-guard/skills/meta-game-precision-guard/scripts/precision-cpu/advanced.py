import numpy as np
import trimesh
from shapely import constrained_delaunay_triangles
from shapely.geometry import Polygon
from skimage.measure import label
from scipy.ndimage import binary_fill_holes


def planar_patch(vertices, faces, loop, tolerance, max_area):
    """Local planar hole candidate; only explicitly approved static geometry."""
    v=np.asarray(vertices,float); f=np.asarray(faces); loop=list(loop)
    if v.ndim!=2 or v.shape[1]!=3 or not np.isfinite(v).all() or f.ndim!=2 or f.shape[1]!=3 or f.dtype.kind not in 'iu' or not len(f) or f.min()<0 or f.max()>=len(v): raise ValueError('invalid mesh')
    if not 3<=len(loop)<=128 or len(set(loop))!=len(loop) or any(type(i)!=int or not 0<=i<len(v) for i in loop): raise ValueError('invalid loop')
    if not np.isfinite([tolerance,max_area]).all() or tolerance<=0 or max_area<=0: raise ValueError('invalid bounds')
    def topology(faces):
        m=trimesh.Trimesh(vertices=v,faces=faces,process=False)
        counts=np.bincount(m.edges_unique_inverse,minlength=len(m.edges_unique))
        if np.any(counts>2) or np.any(m.area_faces<=0) or not m.is_winding_consistent: raise ValueError('mesh not eligible')
        return {tuple(e) for e in m.edges_unique[counts==1]}
    before=topology(f); wanted={tuple(sorted((a,b))) for a,b in zip(loop,loop[1:]+loop[:1])}
    if not wanted<=before or any(sum(i in e for e in before)!=2 for i in loop): raise ValueError('not isolated boundary loop')
    p=v[loop]; center=p.mean(axis=0); _,_,axes=np.linalg.svd(p-center,full_matrices=False)
    if np.max(np.abs((p-center)@axes[2]))>tolerance: raise ValueError('nonplanar hole')
    xy=(p-center)@axes[:2].T; polygon=Polygon(xy)
    if not polygon.is_valid or not 0<polygon.area<=max_area: raise ValueError('invalid projected polygon')
    # Conservatively reject nearby nonincident faces; incident intersections still need review.
    other=f[~np.isin(f,loop).any(axis=1)]; t=v[other]
    if len(t) and np.any(np.all(t.max(axis=1)>=p.min(axis=0)-tolerance,axis=1)&np.all(t.min(axis=1)<=p.max(axis=0)+tolerance,axis=1)): raise ValueError('nearby nonincident geometry')
    lookup={tuple(q):i for q,i in zip(xy,loop)}
    if len(lookup)!=len(loop): raise ValueError('coincident projected vertices')
    patch=[]
    for tri in constrained_delaunay_triangles(polygon).geoms:
        coords=list(tri.exterior.coords)[:-1]
        if len(coords)!=3 or not polygon.covers(tri): raise ValueError('invalid triangulation')
        ids=[lookup[q] for q in coords]; patch.append(ids if tri.exterior.is_ccw else ids[::-1])
    if len(patch)!=len(loop)-2: raise ValueError('unexpected triangle count')
    original={(int(a),int(b)) for row in f for a,b in zip(row,np.roll(row,-1))}
    def orientation(fs):
        return all((int(b),int(a)) in original for row in fs for a,b in zip(row,np.roll(row,-1)) if tuple(sorted((a,b))) in wanted)
    if not orientation(patch): patch=[row[::-1] for row in patch]
    if not orientation(patch): raise ValueError('inconsistent boundary orientation')
    candidate=np.vstack((f,patch)); after=topology(candidate)
    if after!=before-wanted: raise ValueError('unexpected boundary change')
    return {'status':'PLANAR_PATCH_CANDIDATE_RUNTIME_UNVERIFIED','added_faces':patch,'faces':candidate.tolist(),'projected_area':polygon.area}


def silhouette(alpha, threshold, min_pixels):
    a=np.asarray(alpha)
    if a.ndim!=2 or not 1<=a.size<=4_000_000 or a.dtype.kind not in 'iuf' or not np.isfinite(a).all() or a.min()<0 or a.max()>255 or not 1<=threshold<=255 or min_pixels<1: raise ValueError('invalid alpha mask')
    mask=a>=threshold; fg=label(mask,connectivity=2); holes=label(binary_fill_holes(mask)&~mask,connectivity=1)
    def components(l):
        return [int(n) for n in np.bincount(l.ravel())[1:] if n>=min_pixels]
    return {'status':'SILHOUETTE_PROXY_RUNTIME_UNVERIFIED','component_areas':components(fg),'hole_areas':components(holes),'foreground_pixels':int(mask.sum())}


def intercept(times, layers, target, obstacles, radius, speed, accel, initial_velocity, reach, budget=100000):
    """Bounded discrete waypoint search; conservative expanded AABB clearance."""
    t=np.asarray(times,float); q=np.asarray(target,float); layers=[np.asarray(x,float) for x in layers]; boxes=np.asarray(obstacles,float).reshape(-1,2,3)
    vel0=np.asarray(initial_velocity,float)
    if t.ndim!=1 or not 2<=len(t)<=64 or len(layers)!=len(t) or q.shape!=(len(t),3) or vel0.shape!=(3,) or np.any(np.diff(t)<=0) or any(x.ndim!=2 or x.shape[1]!=3 or not 1<=len(x)<=128 for x in layers) or len(layers[0])!=1 or len(boxes)>256 or not all(np.isfinite(x).all() for x in [t,q,boxes,vel0,*layers]) or np.any(boxes[:,0]>boxes[:,1]) or not np.isfinite([radius,speed,accel,reach]).all() or min(radius,speed,accel,reach)<0 or np.linalg.norm(vel0)>speed or not 1<=budget<=100000: raise ValueError('invalid planning input')
    lo=boxes[:,0]-radius; hi=boxes[:,1]+radius
    def clear(a,b):
        d=b-a
        for l,h in zip(lo,hi):
            enter,exit=0.,1.
            for k in range(3):
                if d[k]==0:
                    if a[k]<l[k] or a[k]>h[k]: break
                else:
                    x,y=sorted(((l[k]-a[k])/d[k],(h[k]-a[k])/d[k])); enter=max(enter,x); exit=min(exit,y)
                    if enter>exit: break
            else: return False
        return True
    if not clear(layers[0][0],layers[0][0]): return {'status':'INITIAL_CLEARANCE_BLOCKED_RUNTIME_UNVERIFIED'}
    states={(-1,0):([0],vel0)}; count=0
    for k in range(1,len(t)):
        dt=t[k]-t[k-1]; next_states={}
        for (_,i),(path,prior) in states.items():
            a=layers[k-1][i]
            for j,b in enumerate(layers[k]):
                count+=1
                if count>budget: return {'status':'SEARCH_BUDGET_EXCEEDED_RUNTIME_UNVERIFIED','evaluated':count-1}
                v=(b-a)/dt; delta_dt=dt if k==1 else (dt+t[k-1]-t[k-2])/2
                if np.linalg.norm(v)>speed or np.linalg.norm(v-prior)>accel*delta_dt or not clear(a,b): continue
                newpath=path+[j]
                if np.linalg.norm(b-q[k])<=reach:
                    return {'status':'INTERCEPT_CANDIDATE_RUNTIME_UNVERIFIED','times':t[:k+1].tolist(),'points':[layers[h][idx].tolist() for h,idx in enumerate(newpath)],'evaluated':count}
                next_states.setdefault((i,j),(newpath,v))
        states=next_states
        if not states: break
    return {'status':'NO_DISCRETE_CANDIDATE_RUNTIME_UNVERIFIED','evaluated':count}
