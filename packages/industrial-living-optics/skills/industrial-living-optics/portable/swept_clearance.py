"""Conservative continuous swept-box broadphase.
This is a deterministic diagnostic/negative-control, not a substitute for the
authoritative collision solver, OBB/BVH narrowphase or actual game traversal.
Represent walls/door openings separately, not the whole hollow building AABB.
"""
from math import isfinite

def sweep_aabb(start,end,half_extent,low,high,tol=1e-7):
    """Segment across Minkowski-expanded static solid; first entry fraction or None.
    Extent envelope must conservatively cover all permitted orientations over the step.
    Touching a surface without penetrating is allowed within numerical tolerance.
    """
    if any(not isfinite(v) for xs in (start,end,half_extent,low,high) for v in xs):
        raise ValueError("nonfinite geometry")
    if not all(len(v)==3 for v in (start,end,half_extent,low,high)):
        raise ValueError("3D coordinates required")
    if any(h<0 or l>u for h,l,u in zip(half_extent,low,high)):
        raise ValueError("invalid extent")
    t0,t1=0.,1.
    for a,b,h,l,u in zip(start,end,half_extent,low,high):
        mn=l-h+tol;mx=u+h-tol;d=b-a
        if mn>=mx:return None
        if abs(d)<1e-12:
            if not mn<a<mx:return None
            continue
        aa,bb=(mn-a)/d,(mx-a)/d
        t0=max(t0,min(aa,bb));t1=min(t1,max(aa,bb))
        if t0>=t1:return None
    return t0 if t0<t1 else None

def route_hits(samples, half_extent, solids):
    result=[]
    for i,(a,b) in enumerate(zip(samples,samples[1:])):
        for obj in solids:
            t=sweep_aabb(a,b,half_extent,obj["low"],obj["high"])
            if t is not None:result.append({"segment":i,"object":obj["id"],"entry":t})
    return result
