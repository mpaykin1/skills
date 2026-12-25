"""Independent primitive mesh topology, actual anchors, camera path, shape variety audit."""
import json,sys,hashlib,math
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
p=Path(sys.argv[1]);r=json.load(open(p));stats={'seed':r['stats']['seed'],'triangles':0,'vertices':0,'degenerate':0,'index_invalid':0,'nonfinite':0,'open_edges':0,'nonmanifold_edges':0,'inverted_components':0,'closed_components':0,'inconsistent_edges':0,'anchor_count':0,'anchor_errors':0,'anchor_max_centerline_error_m':0,'camera_min_vertex_distance_m':None}
mesh={}
for g in r['groups']:
 pos=np.array(g['p'],np.float64).reshape(-1,3);idx=np.array(g['i'],np.int64).reshape(-1,3);stats['vertices']+=len(pos);stats['triangles']+=len(idx)
 stats['index_invalid']+=int(np.sum(idx<0)+np.sum(idx>=len(pos)));stats['nonfinite']+=int(np.sum(~np.isfinite(pos)))
 assert not stats['index_invalid']
 tr=pos[idx];n=np.cross(tr[:,1]-tr[:,0],tr[:,2]-tr[:,0]);stats['degenerate']+=int(np.sum(np.linalg.norm(n,axis=1)<1e-10))
 if g['kind']!='ground':
  directed=np.concatenate([idx[:,[0,1]],idx[:,[1,2]],idx[:,[2,0]]]);e=np.sort(directed,axis=1);u,inv,c=np.unique(e,axis=0,return_inverse=True,return_counts=True);stats['open_edges']+=int(np.sum(c==1));stats['nonmanifold_edges']+=int(np.sum(c>2));bal=np.bincount(inv,weights=np.where(directed[:,0]<directed[:,1],1,-1));stats['inconsistent_edges']+=int(np.sum(bal!=0))
  adj=coo_matrix((np.ones(len(u)),(u[:,0],u[:,1])),shape=(len(pos),len(pos))).tocsr();num,lab=connected_components(adj,directed=False);vol=np.einsum('ij,ij->i',tr[:,0],np.cross(tr[:,1],tr[:,2]))/6;vols=np.bincount(lab[idx[:,0]],weights=vol,minlength=num);stats['inverted_components']+=int(np.sum(vols<=0));stats['closed_components']+=num
  mesh[g['name']]=pos
for a in r.get('anchors',[]):
 q=np.array(a['q']);s,t=np.array(a['segment']);d=t-s;u=np.dot(q-s,d)/np.dot(d,d);err=np.linalg.norm(q-(s+d*np.clip(u,0,1)));stats['anchor_max_centerline_error_m']=max(stats['anchor_max_centerline_error_m'],float(err))
 ring=mesh[a['group']][a['vertex']:a['vertex']+4];cen=ring.mean(axis=0);stats['anchor_count']+=1
 if err>1e-9 or np.linalg.norm(cen-q)>0.002 or not(0<=u<=1):stats['anchor_errors']+=1
pos=np.concatenate(list(mesh.values()));tree=cKDTree(pos);t=np.linspace(0,2*np.pi/.105,1200);k=(np.sin(t*.105-np.pi/2)+1)*.5;route=np.stack([.22*np.sin(t*.21),-8.5+7.4*k,1.75+.13*np.sin(t*.11)],1);stats['camera_min_vertex_distance_m']=float(tree.query(route)[0].min());stats['sha256']=hashlib.sha256(p.read_bytes()).hexdigest()
print(json.dumps(stats));assert not any(stats[x] for x in ['degenerate','nonfinite','index_invalid','open_edges','nonmanifold_edges','inconsistent_edges','inverted_components','anchor_errors']);assert stats['anchor_count']==r['stats']['filaments'] and stats['camera_min_vertex_distance_m']>.15
