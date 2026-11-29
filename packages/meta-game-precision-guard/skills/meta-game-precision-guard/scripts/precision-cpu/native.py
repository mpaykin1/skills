import numpy as np
import trimesh
import vtk
from vtk.util.numpy_support import numpy_to_vtk, numpy_to_vtkIdTypeArray
import sympy as sp


def mesh(v, f):
    v=np.asarray(v,dtype=np.float64); f=np.asarray(f)
    if v.ndim!=2 or v.shape[1]!=3 or not 3<=len(v)<=200000 or not np.isfinite(v).all() or f.ndim!=2 or f.shape[1]!=3 or not 1<=len(f)<=400000 or f.dtype.kind not in 'iu' or f.min()<0 or f.max()>=len(v):
        raise ValueError('invalid triangular mesh')
    f=f.astype(np.int64); pts=vtk.vtkPoints(); pts.SetData(numpy_to_vtk(v,deep=True)); cells=vtk.vtkCellArray()
    cells.SetData(numpy_to_vtkIdTypeArray(np.arange(0,3*len(f)+1,3,dtype=np.int64),deep=True),numpy_to_vtkIdTypeArray(f.ravel(),deep=True))
    pd=vtk.vtkPolyData(); pd.SetPoints(pts); pd.SetPolys(cells)
    return v,f,pd


def edge_counts(pd):
    counts={}
    for kind in ('Boundary','NonManifold'):
        e=vtk.vtkFeatureEdges(); e.SetInputData(pd); e.BoundaryEdgesOff(); e.NonManifoldEdgesOff(); e.FeatureEdgesOff(); e.ManifoldEdgesOff(); getattr(e,kind+'EdgesOn')(); e.Update(); counts[kind]=e.GetOutput().GetNumberOfCells()
    return counts


def clearance(vertices,faces,points):
    _,_,pd=mesh(vertices,faces); q=np.asarray(points,float)
    if q.ndim!=2 or q.shape[1]!=3 or not 1<=len(q)<=10000 or not np.isfinite(q).all(): raise ValueError('invalid points')
    loc=vtk.vtkStaticCellLocator(); loc.SetDataSet(pd); loc.BuildLocator(); out=[]
    for p in q:
        xyz=[0.,0.,0.]; cid=vtk.reference(0); sub=vtk.reference(0); d2=vtk.reference(0.)
        loc.FindClosestPoint(p,xyz,cid,sub,d2)
        if int(cid)<0 or float(d2)<0: raise ValueError('locator failed')
        out.append({'distance':float(d2)**.5,'point':xyz,'face':int(cid)})
    return {'status':'SURFACE_DISTANCE_RUNTIME_UNVERIFIED','edges':edge_counts(pd),'samples':out}


def boundary(v,f):
    m=trimesh.Trimesh(vertices=v,faces=f,process=False); n=np.bincount(m.edges_unique_inverse,minlength=len(m.edges_unique))
    if (n>2).any() or (m.area_faces<=0).any() or not m.is_winding_consistent: raise ValueError('invalid source topology')
    return {tuple(x) for x in m.edges_unique[n==1]}


def patch(vertices,faces,loop,max_radius,max_area):
    v,f,pd=mesh(vertices,faces)
    if not 3<=len(loop)<=128 or len(set(loop))!=len(loop) or any(type(i)!=int or not 0<=i<len(v) for i in loop) or not np.isfinite([max_radius,max_area]).all() or min(max_radius,max_area)<=0: raise ValueError('invalid approved boundary')
    before=boundary(v,f); wanted={tuple(sorted((a,b))) for a,b in zip(loop,loop[1:]+loop[:1])}
    if not wanted<=before or any(sum(i in e for e in before)!=2 for i in loop): raise ValueError('not isolated boundary')
    filt=vtk.vtkFillHolesFilter(); filt.SetInputData(pd); filt.SetHoleSize(max_radius); filt.Update(); result=filt.GetOutput()
    if result.GetNumberOfPoints()!=len(v) or any(not np.array_equal(result.GetPoint(i),p) for i,p in enumerate(v)): raise ValueError('points changed')
    all_faces=[]
    for i in range(result.GetNumberOfCells()):
        cell=result.GetCell(i)
        if cell.GetNumberOfPoints()!=3: raise ValueError('not triangular')
        all_faces.append([cell.GetPointId(j) for j in range(3)])
    if all_faces[:len(f)]!=f.tolist(): raise ValueError('original faces changed')
    added=[row for row in all_faces[len(f):] if set(row)<=set(loop)]
    if len(added)!=len(loop)-2: raise ValueError('requested boundary not filled')
    original={(int(a),int(b)) for row in f for a,b in zip(row,np.roll(row,-1))}
    def oriented(rows):
        return all((int(b),int(a)) in original for row in rows for a,b in zip(row,np.roll(row,-1)) if tuple(sorted((a,b))) in wanted)
    if not oriented(added): added=[row[::-1] for row in added]
    if not oriented(added): raise ValueError('inconsistent patch orientation')
    candidate=np.vstack([f,added]); area=float(trimesh.Trimesh(vertices=v,faces=added,process=False).area)
    if not 0<area<=max_area or boundary(v,candidate)!=before-wanted: raise ValueError('patch regression')
    _,_,new_pd=mesh(v,candidate); a,b=edge_counts(pd),edge_counts(new_pd)
    if a['Boundary']-b['Boundary']!=len(loop) or b['NonManifold']!=0: raise ValueError('VTK edge parity failed')
    other=f[~np.isin(f,loop).any(axis=1)]
    if len(other):
        _,_,p1=mesh(v,added); _,_,p2=mesh(v,other); coll=vtk.vtkCollisionDetectionFilter(); coll.SetInputData(0,p1); coll.SetInputData(1,p2); coll.SetMatrix(0,vtk.vtkMatrix4x4()); coll.SetMatrix(1,vtk.vtkMatrix4x4()); coll.SetCollisionModeToAllContacts(); coll.Update()
        if coll.GetNumberOfContacts(): raise ValueError('patch contacts nonincident original faces')
    return {'status':'NONPLANAR_PATCH_CANDIDATE_RUNTIME_UNVERIFIED','added_faces':added,'faces':candidate.tolist(),'area':area,'before_edges':a,'after_edges':b}


def ballistic(origin,target,target_velocity,gravity,speed_limit,durations,min_up):
    """Exact rational arithmetic at approved candidate durations, Y-up."""
    def rat(x):
        if type(x) not in (int,float) or not np.isfinite(x) or abs(x)>1e6: raise ValueError('invalid number')
        return sp.Rational(str(x))
    def vec(v):
        if len(v)!=3: raise ValueError('invalid vector')
        return sp.Matrix([rat(x) for x in v])
    p,q,w=map(vec,(origin,target,target_velocity)); g=rat(gravity); cap=rat(speed_limit); up=rat(min_up)
    if g<=0 or cap<=0 or up<0 or not 1<=len(durations)<=128: raise ValueError('invalid limits')
    a=sp.Matrix([0,-g,0]); out=[]
    for t in sorted(set(map(rat,durations))):
        if t<=0: raise ValueError('nonpositive duration')
        v=(q+w*t-p-a*t*t/2)/t
        if v.dot(v)<=cap**2 and v[1]>=up:
            end=p+v*t+a*t*t/2
            if end!=q+w*t: raise ValueError('equation mismatch')
            out.append({'duration':float(t),'velocity':[float(x) for x in v],'exact_velocity':[str(x) for x in v],'speed':float(sp.sqrt(v.dot(v)))})
    return {'status':'BALLISTIC_CANDIDATE_RUNTIME_UNVERIFIED' if out else 'NO_SAMPLED_CANDIDATE_RUNTIME_UNVERIFIED','candidates':out}
