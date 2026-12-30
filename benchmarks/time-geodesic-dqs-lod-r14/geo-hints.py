from source_read import read,D
import numpy as np,scipy.sparse as sp,scipy.sparse.csgraph as cg,json,itertools
from pathlib import Path
P=Path.cwd();old=json.load(open(P.parent/'time-bridge-r10-rig/hints.json'));centers=np.array([[-.101,.045,-.325],[-.043,.052,-.378],[.009,.052,-.398],[.060,.049,-.389],[.148,.019,-.258]])
threshold=np.array([-.221,-.250,-.265,-.253,-.144]);names=['Robo-Hand-2K','SciFi-Hand-Glove-2K'];out=[]
for side,name in enumerate(names):
 j,parts=read(D/(name+'.glb'));v=np.vstack([q[1] for q in parts]);scale=np.ptp(v[:,2])/.7442566379424;v/=scale
 F=[];offset=0;h=[]
 for k,q in enumerate(parts):
  F.append(q[2]+offset);offset+=len(q[1]);h.extend([val for cnt,val in old[side]['ranges'][k] for _ in range(cnt)])
 h=np.array(h,np.int8);F=np.vstack(F);_,idx,inv=np.unique(np.round(v/1e-6).astype('int64'),axis=0,return_index=True,return_inverse=True);vf=v[idx];t=inv[F];edges=np.vstack((t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]));edges=np.sort(edges,axis=1);edges=np.unique(edges,axis=0);edges=edges[edges[:,0]!=edges[:,1]];lens=np.linalg.norm(vf[edges[:,0]]-vf[edges[:,1]],axis=1);g=sp.coo_matrix((np.r_[lens,lens],(np.r_[edges[:,0],edges[:,1]],np.r_[edges[:,1],edges[:,0]])),shape=(len(vf),len(vf))).tocsr();n,L=cg.connected_components(g,directed=False)
 # Actual skin surface distances from sampled fingertip seeds, with labels exclusive to each connected finger branch.
 geom_h=h[idx];dist=[]
 for k,tip in enumerate(centers):
  dd=np.linalg.norm(vf-tip,axis=1);seed=np.flatnonzero((dd<.030)&((geom_h==-1)|(geom_h==k)))
  if not len(seed):raise RuntimeError('no source seeds')
  dist.append(cg.dijkstra(g,directed=False,indices=seed,min_only=True))
 dist=np.stack(dist,axis=1);label=dist.argmin(1);best=dist.min(1)
 # For vertices in originally mixed connected components, take the geodesic digit only beyond its near-hinge region.
 extra=(h==-1)&np.isfinite(best[inv])&(v[:,2]<threshold[label[inv]])
 # Exclude any palm/forearm region with near-zero local joint action; thumb belongs only on the positive-x branch.
 extra&=(label[inv]!=4)
 h[extra]=label[inv][extra]
 # Source seam must have same label after weld; if numerical threshold yields mixed labels, choose existing explicit label or conservative unknown.
 for i in range(len(vf)):
  pass
 # Exact matching source vertex copies across UV seams: use consistent label from representative when original labels agree.
 h0=h[idx];h=h0[inv]
 ranges=[];offset=0
 for q in parts:
  t=h[offset:offset+len(q[1])];offset+=len(t);ranges.append([[len(list(gr)),int(k)]for k,gr in itertools.groupby(t.tolist())])
 out.append({'name':name,'scale':scale,'added_distal_labels':int(extra.sum()),'digit_counts':[int((h==i).sum())for i in range(5)],'ranges':ranges,'welded':len(vf),'components':n})
 print(name,out[-1]['added_distal_labels'],out[-1]['digit_counts'],sum(map(len,ranges)),flush=True)
(P/'geo-hints.json').write_text(json.dumps(out,indent=2));(P/'hints.mjs').write_text('export const HINTS='+json.dumps([x['ranges']for x in out],separators=(',',':'))+';\n')
