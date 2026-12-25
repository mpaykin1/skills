"""Actual closed positive thickness, original support witnesses, conforming high/low surface endpoints."""
import json,numpy as np,math,hashlib
from pathlib import Path
def inside_dist(points,p,ind):
 tri=p[np.asarray(ind).reshape(-1,3)];a=tri[:,0];u=tri[:,1]-a;v=tri[:,2]-a;n=np.cross(u,v);nm=np.linalg.norm(n,axis=1);assert (nm>1e-10).all()
 d=points[:,None,:]-a[None,:,:];uu=(u*u).sum(1);uv=(u*v).sum(1);vv=(v*v).sum(1);du=(d*u).sum(2);dv=(d*v).sum(2);den=uu*vv-uv*uv;t=(du*vv-dv*uv)/den;w=(dv*uu-du*uv)/den;z=1-t-w;dist=np.abs((d*n).sum(2)/nm);dist=np.where(np.minimum(np.minimum(t,w),z)>=-1e-7,dist,np.inf);return float(dist.min(1).max())
def vol(p,ind):
 t=p[np.asarray(ind).reshape(-1,3)];return float(np.sum((t[:,0]*np.cross(t[:,1],t[:,2])).sum(1))/6)
proof={}
for seed in [6417,1923,8501]:
 a=json.load(open(f'accepted-{seed}.json'));allow={g['name']:set(g['faces']) for g in a['groups']};q=json.load(open(f'candidate-{seed}.json'));maxres=0;seam=0;minthick=1;minvol=1;bad=[];count=0;tris=0;hash=hashlib.sha256()
 for g in q['records']:
  for r in g['plates']:
   if r['fi'] not in allow[g['name']]:continue
   hi=np.array(r['high']['p']).reshape(-1,3);low=np.array(r['low']['p']).reshape(-1,3);target=np.array(r['high']['lowP']).reshape(-1,3);N=(len(hi)-2)//3;assert len(low)==2*N+2
   normal=np.array(r['anchorBottom'])-np.array(r['anchor']);normal/=np.linalg.norm(normal)
   t=(hi[:N]-hi[N:2*N])@normal;center=float((hi[2*N]-hi[2*N+1])@normal);mi=min(float(t.min()),center)
   for j in range(N):
    v=low[j]-low[2*N];k=float(np.dot(target[2*N+2+j]-low[2*N],v)/np.dot(v,v));bottom=low[2*N+1]*(1-k)+low[N+j]*k;mi=min(mi,float(np.dot(hi[2*N+2+j]-bottom,normal)))
   minthick=min(minthick,mi);seam=max(seam,float(np.max(np.abs(hi[:2*N]-low[:2*N]))));vh=vol(hi,r['high']['i']);vl=vol(low,r['low']['i']);minvol=min(minvol,vh,vl)
   cent=target[np.array(r['high']['i']).reshape(-1,3)].mean(1);res=inside_dist(cent,low,r['low']['i']);maxres=max(maxres,res)
   if mi<.0003 or vh<1e-9 or vl<1e-9 or res>1e-7:bad.append([g['name'],r['fi'],mi,vh,vl,res])
   count+=1;tris+=len(r['high']['i'])//3;hash.update(hi.tobytes())
 proof[str(seed)]={'accepted_plates':count,'high_triangles':tris,'minimum_projected_positive_thickness_m':minthick,'minimum_signed_volume_m3':minvol,'max_shared_outer_boundary_difference_m':seam,'max_morph_low_triangle_centroid_error_m':maxres,'geometry_hash':hash.hexdigest(),'bad':bad};print(seed,proof[str(seed)] | {'bad':bad[:8]},flush=True)
Path('geometry-proof-P.json').write_text(json.dumps(proof,indent=2));assert not any(a['bad'] for a in proof.values())
