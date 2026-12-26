"""Independent native actual per-timber-part contact audit, including immediate neighbors and substrate."""
import json,gzip,numpy as np
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree

def tri(d):
 p=np.asarray(d['p'],np.float32).reshape(-1,3);i=np.asarray(d['i'] if d['i'] is not None else list(range(len(p))));return p[i].reshape(-1,3,3)
def bvh(t):
 v=t.reshape(-1,3);return BVHTree.FromPolygons([Vector(x) for x in v],[tuple(range(j*3,j*3+3)) for j in range(len(t))],all_triangles=True,epsilon=1e-7)
def normal(t):
 n=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);return n/np.linalg.norm(n,axis=1)[:,None]
def selfhits(t,B):
 keys=[{tuple(v) for v in x} for x in t];return {(a,b) for a,b in B.overlap(B) if a<b and not keys[a].intersection(keys[b])}
out=[]
for f in sorted(Path('native-data').glob('*.json.gz')):
 d=json.loads(gzip.decompress(f.read_bytes()));A={m:tri(x) for m,x in d['base'].items()};C={m:tri(x) for m,x in d['new'].items()};changed={r['partIndex']:r for r in d['weather']['records']};parts={};min_dot=1.;self_old=self_new=0;self_new_bad=[]
 for j,(a,b) in enumerate(zip(d['parts'],d['newParts'])):
  # Include all original neighboring solids; broadphase bounds skip distant parts.
  if a['count']<1:continue
  t=A[a['m']][a['start']:a['start']+a['count']];q=C[b['m']][b['start']:b['start']+b['count']]
  parts[j]=(t,q,bvh(t),bvh(q),np.min(t,axis=(0,1)),np.max(t,axis=(0,1)))
  if j in changed:
   r=changed[j];a0=r['fi'];rep=r['replacementCount'];ids=np.array([z if z<a0 else a0 if z<a0+rep else z-rep+1 for z in range(len(q))]);dots=np.sum(normal(t)[ids]*normal(q),axis=1);min_dot=min(min_dot,float(dots.min()));assert dots.min()>0,(f,j,dots.min());s1=selfhits(t,parts[j][2]);s2=selfhits(q,parts[j][3]);self_old+=len(s1);self_new+=len(s2)
   if len(s2)>len(s1):self_new_bad.append([j,len(s1),len(s2)])
 count=0;oldhit=newhit=0;newpairs=[]
 for j in changed:
  t,q,B0,B1,a,b=parts[j]
  for i,(x,y,C0,C1,c,e) in parts.items():
   if i==j or (i in changed and i<j) or np.any(a>e+1e-6) or np.any(c>b+1e-6):continue
   count+=1;old=bool(B0.overlap(C0));new=bool(B1.overlap(C1));oldhit+=old;newhit+=new
   if new and not old:newpairs.append([j,i,d['parts'][i]['kind']])
 assert not newpairs,(f,newpairs);assert not self_new_bad,(f,self_new_bad)
 out.append({'family':f.name.split('.')[0],'individual_changed_wood_parts':len(changed),'actual_neighbor_structure_bvh_pairs':count,'old_contact_pairs':oldhit,'new_contact_pairs':newhit,'introduced_contact_pairs':newpairs,'min_supporting_normal_dot':min_dot,'old_nonadjacent_self_pairs':self_old,'new_nonadjacent_self_pairs':self_new,'new_self_pair_counts':self_new_bad});print(out[-1],flush=True)
Path('actual-wood-contact-T.json').write_text(json.dumps(out,indent=2));print('WOOD INTERNAL CONTACT PASS',sum(x['actual_neighbor_structure_bvh_pairs'] for x in out),flush=True)
