import numpy as np
import trimesh
from scipy.spatial import cKDTree
from shapely.geometry import MultiPoint, Point
import networkx as nx
import itertools, random

def mesh_audit(vertices, faces, attachments, tolerance):
    v=np.asarray(vertices,dtype=float); f=np.asarray(faces,dtype=int)
    if v.ndim!=2 or v.shape[1]!=3 or f.ndim!=2 or f.shape[1]!=3 or not len(f) or not np.isfinite(v).all() or f.min()<0 or f.max()>=len(v) or tolerance<0: raise ValueError('invalid mesh')
    m=trimesh.Trimesh(vertices=v,faces=f,process=False)
    counts=np.bincount(m.edges_unique_inverse,minlength=len(m.edges_unique))
    gaps={}
    for name,a,b in attachments:
        a=np.asarray(a,dtype=int); b=np.asarray(b,dtype=int)
        if not len(a) or not len(b) or min(a.min(),b.min())<0 or max(a.max(),b.max())>=len(v): raise ValueError('invalid attachment')
        distance=float(cKDTree(v[b]).query(v[a])[0].min())
        gaps[name]={'sampled_gap':distance,'within':distance<=tolerance}
    return {'boundary_edges':m.edges_unique[counts==1].tolist(),'nonmanifold_edges':m.edges_unique[counts>2].tolist(),'degenerate_faces':np.flatnonzero(m.area_faces<=1e-15).tolist(),'attachments':gaps,'status':'GEOMETRY_PROXY_RUNTIME_UNVERIFIED'}

def support(points, ground, com, tolerance, stable_required=True):
    p=np.asarray(points,float); g=np.asarray(ground,float); c=np.asarray(com,float)
    if p.ndim!=2 or p.shape[1]!=3 or g.shape!=(len(p),) or c.shape!=(3,) or not len(p) or tolerance<0 or not all(np.isfinite(x).all() for x in (p,g,c)): raise ValueError('invalid support samples')
    d=p[:,1]-g; contacts=p[np.abs(d)<=tolerance][:,[0,2]]
    hull=MultiPoint(contacts.tolist()).convex_hull if len(contacts) else None
    stable=bool(hull is not None and hull.geom_type=='Polygon' and hull.covers(Point(c[0],c[2])))
    return {'gaps':d.tolist(),'all_contacts':bool(np.all(np.abs(d)<=tolerance)),'static_com_inside':stable,'ok_proxy':bool(np.all(np.abs(d)<=tolerance) and (stable or not stable_required)),'status':'SUPPORT_PROXY_RUNTIME_UNVERIFIED'}

def trajectory(times, positions, target=None):
    t=np.asarray(times,float); p=np.asarray(positions,float)
    if t.ndim!=1 or len(t)<4 or p.shape!=(len(t),3) or not np.isfinite(t).all() or not np.isfinite(p).all() or np.any(np.diff(t)<=0): raise ValueError('invalid trajectory')
    vel=np.diff(p,axis=0)/np.diff(t)[:,None]; speed=np.linalg.norm(vel,axis=1)
    accel=np.diff(vel,axis=0)/((np.diff(t)[1:]+np.diff(t)[:-1])/2)[:,None]
    result={'max_speed':float(speed.max()),'max_accel':float(np.linalg.norm(accel,axis=1).max()),'rise':float(p[:,1].max()-p[0,1]),'horizontal_displacement':float(np.linalg.norm((p[-1]-p[0])[[0,2]])),'status':'MOTION_PROXY_RUNTIME_UNVERIFIED'}
    if target is not None:
        q=np.asarray(target,float)
        if q.shape!=p.shape or not np.isfinite(q).all(): raise ValueError('invalid target')
        d=np.linalg.norm(q-p,axis=1); result.update(separation=d.tolist(),closing_speed=(-np.diff(d)/np.diff(t)).tolist())
    return result

def constrained_grid(width,height,tiles,adjacency,fixed,walkable,start,goal,seed,budget=10000):
    if not 1<=width*height<=64 or width<1 or height<1 or not 1<=len(tiles)<=32 or len(set(tiles))!=len(tiles) or not 1<=budget<=100000: raise ValueError('invalid grid limits')
    cells=list(itertools.product(range(width),range(height))); dirs=[(1,0,'E'),(-1,0,'W'),(0,1,'S'),(0,-1,'N')]; domain=set(tiles)
    if not set(walkable)<=domain or start not in cells or goal not in cells: raise ValueError('invalid route')
    if any(c not in cells or v not in domain for c,v in fixed.items()): raise ValueError('invalid fixed tile')
    rng=random.Random(seed); n=0
    def neighbors(c):
        for dx,dy,d in dirs:
            b=(c[0]+dx,c[1]+dy)
            if b in cellset: yield b,d
    cellset=set(cells)
    def solve(dom):
        nonlocal n
        n+=1
        if n>budget: return None
        changed=True
        while changed:
            changed=False
            for a in cells:
                for b,d in neighbors(a):
                    s={x for x in dom[a] if any((x,y) in adjacency[d] for y in dom[b])}
                    if not s: return None
                    if s!=dom[a]: dom[a]=s; changed=True
        if all(len(v)==1 for v in dom.values()):
            ans={c:next(iter(v)) for c,v in dom.items()}; graph=nx.Graph(); graph.add_nodes_from(c for c in cells if ans[c] in walkable)
            graph.add_edges_from((a,b) for a in graph.nodes for b,_ in neighbors(a) if b in graph)
            return ans if start in graph and goal in graph and nx.has_path(graph,start,goal) else None
        c=min((c for c in cells if len(dom[c])>1),key=lambda c:len(dom[c])); options=sorted(dom[c]); rng.shuffle(options)
        for x in options:
            if n>=budget: break
            nxt={k:set(v) for k,v in dom.items()}; nxt[c]={x}; out=solve(nxt)
            if out is not None: return out
        return None
    ans=solve({c:{fixed[c]} if c in fixed else set(domain) for c in cells})
    return {'status':'GRID_CANDIDATE_RUNTIME_UNVERIFIED' if ans is not None else 'NO_CANDIDATE_WITHIN_BUDGET','nodes':n,'grid':[[ans[x,y] for x in range(width)] for y in range(height)] if ans else None}


def repair_triangle(vertices, faces, approved_loop, max_area):
    # Only explicitly approved geometry-only missing triangular face.
    v=np.asarray(vertices,float); f=np.asarray(faces,int); loop=tuple(int(i) for i in approved_loop)
    if len(loop)!=3 or len(set(loop))!=3 or not np.isfinite(max_area) or max_area<=0: raise ValueError('invalid approved patch')
    before=mesh_audit(v,f,[],0); boundary={tuple(sorted(e)) for e in before['boundary_edges']}
    if before['nonmanifold_edges'] or before['degenerate_faces']: raise ValueError('source not eligible')
    wanted={tuple(sorted((loop[i],loop[(i+1)%3]))) for i in range(3)}
    if not wanted<=boundary or any(sum(i in e for e in boundary)!=2 for i in loop): raise ValueError('not an isolated triangular boundary')
    oriented={(int(row[i]),int(row[(i+1)%3])) for row in f for i in range(3)}
    candidates=[loop,loop[::-1]]
    patch=next((p for p in candidates if all((p[(i+1)%3],p[i]) in oriented for i in range(3))),None)
    if patch is None: raise ValueError('boundary orientation inconsistent')
    a,b,c=v[list(patch)]; area=float(np.linalg.norm(np.cross(b-a,c-a))/2)
    if not 0<area<=max_area: raise ValueError('patch exceeds approved area')
    candidate=np.vstack([f,patch]); after=mesh_audit(v,candidate,[],0)
    if {tuple(sorted(e)) for e in after['boundary_edges']} != boundary-wanted or after['nonmanifold_edges'] or after['degenerate_faces']: raise ValueError('repair regression')
    return {'status':'STATIC_PATCH_CANDIDATE_RUNTIME_UNVERIFIED','faces':candidate.tolist(),'added_face':list(patch),'area':area}
