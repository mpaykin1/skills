"""Body-local directional sky visibility, Blender CPU. Original independent implementation.

All positions/normals are supplied in a single stable space per rigid group.
No scene parsing or owner-data discovery. Only explicit stable groups cast; others receive zero.
"""
import math
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

def bake(meshes, stable_groups, directions=48, origin_offset=.00065, min_hit=.00015):
    if not isinstance(directions,int) or not 8<=directions<=128 or not 0<min_hit<origin_offset:
        raise ValueError("invalid ray policy")
    if not meshes or not isinstance(stable_groups,(set,frozenset)) or not stable_groups: raise ValueError("explicit stable groups required")
    groups={}; seen=set()
    for item in meshes:
        key=item["key"]; group=item["group"]; radius=float(item["radius"])
        if not isinstance(key,str) or key in seen or not isinstance(group,str) or not math.isfinite(radius) or radius<=origin_offset:
            raise ValueError("invalid key/group/radius")
        seen.add(key)
        p=np.asarray(item["p"],dtype=float); n=np.asarray(item["norm"],dtype=float)
        i=np.asarray(item["i"]); protect=np.asarray(item["protected"])
        if p.ndim!=2 or p.shape[1]!=3 or n.shape!=p.shape or len(p)<3 or not np.isfinite(p).all() or not np.isfinite(n).all():
            raise ValueError("invalid geometry")
        if i.ndim!=2 or i.shape[1]!=3 or not np.issubdtype(i.dtype,np.integer) or len(i)<1 or i.min()<0 or i.max()>=len(p):
            raise ValueError("invalid topology")
        if protect.shape!=(len(p),) or protect.dtype!=np.bool_:
            raise ValueError("explicit protected boolean mask required")
        groups.setdefault(group,[]).append((key,p,n,i,protect,radius))
    dirs=[]
    for j in range(directions):
        v=(j+.5)/directions;phi=j*math.pi*(3-math.sqrt(5));r=math.sqrt(v)
        dirs.append((r*math.cos(phi),r*math.sin(phi),math.sqrt(1-v)))
    out={};receipt={}
    if not stable_groups.issubset(groups): raise ValueError("unknown stable group")
    for group,members in groups.items():
        if group not in stable_groups:
            for key,p,n,i,protect,radius in members:
                out[key]=np.zeros((len(p),2),dtype="u1");receipt[key]={"vertices":len(p),"rays":0,"hits":0,"protected":int(protect.sum())}
            continue
        verts=[];faces=[]
        for _,p,_,i,_,_ in members:
            faces.extend((i+len(verts)).tolist());verts.extend(p.tolist())
        tree=BVHTree.FromPolygons(verts,faces,all_triangles=True,epsilon=0.0)
        for key,p,n,i,protect,radius in members:
            packed=np.round(np.concatenate((p,n),axis=1)*1e5).astype('i8')
            _,first,inv=np.unique(packed,axis=0,return_index=True,return_inverse=True)
            values=np.zeros((len(first),2)); rays=hits=0
            for j,v in enumerate(first):
                norm=Vector(n[v])
                if norm.length<.5: continue
                norm.normalize();t=norm.cross(Vector((0,1,0)) if abs(norm.y)<.9 else Vector((1,0,0))).normalized();b=norm.cross(t).normalized()
                q=Vector(p[v])+norm*origin_offset
                iso=sky=totalweight=0.
                for x,y,z in dirs:
                    d=t*x+b*y+norm*z
                    weight=.22+.78*max(0.,d.y);totalweight+=weight
                    loc,nn,idx,dist=tree.ray_cast(q,d,radius);rays+=1
                    if loc is not None and dist is not None and dist>min_hit:
                        a=(max(0,1-dist/radius))**2;iso+=a;sky+=a*weight;hits+=1
                values[j]=iso/directions,sky/totalweight
            val=values[inv];val[protect]=0
            out[key]=np.rint(np.clip(val,0,1)*255).astype('u1')
            receipt[key]={"vertices":len(p),"rays":rays,"hits":hits,"protected":int(protect.sum())}
    return out,receipt
