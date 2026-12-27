"""Pose-dependent membrane tensile-strain correction for baked Wyvern gait.
CPU, glTF morph targets, seam-aware; preserves base geometry and existing animation."""
import argparse,math,json,hashlib
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation as R,Slerp
from gait import read,save,acc,matnodes
def main():
 ap=argparse.ArgumentParser();ap.add_argument('packed');ap.add_argument('decoded');ap.add_argument('out');ap.add_argument('--frames',type=int,default=16);ap.add_argument('--iterations',type=int,default=100);ap.add_argument('--rank',type=int,default=5);ap.add_argument('--relax-free-boundary',action='store_true');ap.add_argument('--probe',action='store_true');a=ap.parse_args()
 j,b=read(a.packed);d,db=read(a.decoded);assert j['nodes']==d['nodes'];names={n['name']:i for i,n in enumerate(j['nodes'])};mi=next(i for i,m in enumerate(d['meshes']) if m['name']=='Sail');node=next(i for i,n in enumerate(d['nodes']) if n.get('mesh')==mi);p=d['meshes'][mi]['primitives'][0];at=p['attributes'];P=acc(d,db,at['POSITION']).astype(float);N=acc(d,db,at['NORMAL']).astype(float);J=acc(d,db,at['JOINTS_0']);W=acc(d,db,at['WEIGHTS_0']);W=W.astype(float)/(np.iinfo(W.dtype).max if W.dtype.kind in 'ui' else 1);W/=W.sum(1,keepdims=True);T=acc(d,db,p['indices']).reshape(-1,3).astype(int);skin=d['skins'][d['nodes'][node]['skin']];joints=np.array(skin['joints']);ib=acc(d,db,skin['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
 # Weld rest-coincident vertices, keeping all original attributes/indices untouched.
 _,inv=np.unique(np.round(P,5),axis=0,return_inverse=True);inv=inv.reshape(-1);nv=inv.max()+1;cnt=np.bincount(inv,minlength=nv)
 def reduce(v):return np.stack([np.bincount(inv,weights=v[:,k],minlength=nv)/cnt for k in range(v.shape[1])],axis=1)
 Q=reduce(P);orig_edges=np.sort(np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]),axis=1);orig_edges=np.unique(orig_edges,axis=0);ol=np.linalg.norm(P[orig_edges[:,1]]-P[orig_edges[:,0]],axis=1);emask=ol>.025;orig_edges=orig_edges[emask];ol=ol[emask]
 E,ec=np.unique(np.sort(inv[np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]])],axis=1),axis=0,return_counts=True);L=np.linalg.norm(Q[E[:,0]]-Q[E[:,1]],axis=1);keep=L>1e-5;E=E[keep];L=L[keep];ec=ec[keep];u,v=E.T
 # Attachment + outer boundary anchors. The tail rudder (x near center) is not corrected.
 boundary=np.zeros(nv,bool);boundary[E[ec==1].reshape(-1)]=True
 rigidity=reduce(W.max(1)[:,None])[:,0];mob=np.clip((.999-rigidity)/.35,.02,1);fixed=boundary.copy()
 if a.relax_free_boundary:
  mob[boundary]*=.85;fixed=boundary&(rigidity>.995)
 mob[fixed]=0.;mob[np.abs(Q[:,0])<.6]=0.
 degree=np.bincount(np.r_[u,v],minlength=nv);den=(mob[u]+mob[v]);den=np.maximum(den,1e-12)
 clip=next(c for c in d['animations'] if c['name']=='QuadWalk_InPlace');tracks={};duration=0
 for ch in clip['channels']:
  sa=clip['samplers'][ch['sampler']];t=acc(d,db,sa['input'])[:,0];x=acc(d,db,sa['output']);target=ch['target'];duration=max(duration,float(t[-1]));tracks[(target['node'],target['path'])]=(t,x,Slerp(t,R.from_quat(x)) if target['path']=='rotation' else None)
 def pose(t):
  tr={};ro={}
  for (i,k),(tt,x,sl) in tracks.items():
   t1=np.clip(t,tt[0],tt[-1])
   if k=='rotation':ro[i]=sl(t1).as_quat()
   else:tr[i]=np.array([np.interp(t1,tt,x[:,i]) for i in range(x.shape[1])])
  m,_=matnodes(d['nodes'],tr,ro);B=np.stack([m[i] for i in joints])@ib
  M=np.einsum('nkij,nk->nij',B[J],W);V=np.einsum('nij,nj->ni',M[:,:3,:3],P)+M[:,:3,3]
  return V,M[:,:3,:3]
 def metrics(V):
  r=np.linalg.norm(V[orig_edges[:,1]]-V[orig_edges[:,0]],axis=1)/ol
  return np.array([float(np.quantile(r,.95)),float(np.quantile(r,.99)),float(r.max()),float(V[:,1].min())])
 def solve(V):
  X=reduce(V);z=X.copy()
  # Weighted tensile PBD: only overstretched edges are constrained, natural folds remain slack.
  for i in range(a.iterations):
   D=z[v]-z[u];length=np.linalg.norm(D,axis=1);excess=np.maximum(0,length-L*1.20)
   f=D*(excess/np.maximum(length,1e-9)/den)[:,None]
   # Signed projected displacement, averaged at each vertex.
   corr=np.column_stack([np.bincount(u,weights=f[:,k]*mob[u],minlength=nv)-np.bincount(v,weights=f[:,k]*mob[v],minlength=nv) for k in range(3)])
   z+=.94*corr/np.maximum(degree[:,None],1);z+=(X-z)*.0015
   z[:,1]=np.maximum(z[:,1],.02)
   z[fixed]=X[fixed]
  world=(z-X)[inv];return V+world,world
 def geomnorm(v):
  face=np.cross(v[T[:,1]]-v[T[:,0]],v[T[:,2]]-v[T[:,0]])
  z=np.column_stack([np.bincount(T.reshape(-1),weights=np.repeat(face[:,k],3),minlength=len(P)) for k in range(3)])
  return z/np.maximum(np.linalg.norm(z,axis=1)[:,None],1e-10)
 def to_local(M,world):
  # Damped inverse skin matrix, avoids ill-conditioned LBS singularities.
  return np.linalg.solve(np.swapaxes(M,1,2)@M+1e-7*np.eye(3),np.einsum('nji,nj->ni',M,world)[...,None])[...,0]
 t=np.linspace(0,duration,a.frames+1);shapes=[];base=[];solved=[];max_disp=0
 for k,tt in enumerate(t[:-1]):
  V,M=pose(tt);V2,delta=solve(V);base.append(metrics(V));solved.append(metrics(V2));max_disp=max(max_disp,np.linalg.norm(delta,axis=1).max())
  if k==0 or a.probe:print('phase',k,base[-1],solved[-1], 'disp',max_disp,flush=True)
  if a.probe:break
  # Morph position + normal; maintain original normal orientation through fold correction.
  local=to_local(M,delta);wn=np.einsum('nij,nj->ni',M,N);wn/=np.maximum(np.linalg.norm(wn,axis=1)[:,None],1e-9);wn2=wn+geomnorm(V2)-geomnorm(V);wn2/=np.maximum(np.linalg.norm(wn2,axis=1)[:,None],1e-9);nd=to_local(M,wn2-wn)
  shapes.append(np.concatenate([local.reshape(-1),nd.reshape(-1)]))
 if a.probe:return
 # PCA on sampled pose deltas. Map signed coefficients directly to glTF morph weights.
 A=np.asarray(shapes);mean=A.mean(0);Ac=A-mean;U,S,Vh=np.linalg.svd(Ac,full_matrices=False);rank=min(a.rank,len(S));basis=np.vstack([mean,Vh[:rank]*S[:rank,None]]);coef=np.column_stack([np.ones(len(A)),U[:,:rank]]);coef=np.vstack([coef,coef[0]])
 # Exact exported morph representation at keys and between keys.
 after=[];base2=[];max_gap=0
 for tt in np.linspace(0,duration,a.frames*4+1):
  V,M=pose(tt);c=np.array([np.interp(tt,t,coef[:,i]) for i in range(coef.shape[1])]);delta=(c@basis)[:P.size].reshape(-1,3);corrected=V+np.einsum('nij,nj->ni',M,delta)
  base2.append(metrics(V));after.append(metrics(corrected));max_gap=max(max_gap,float(np.max(np.linalg.norm(corrected-V,axis=1))))
 base2=np.array(base2);after=np.array(after);solved=np.array(solved)
 print('worst before',base2[:,:3].max(0),'after',after[:,:3].max(0),'minY',after[:,3].min(),'max displacement',max_gap,flush=True)
 if after[:,2].max()>base2[:,2].max()*.90 or after[:,3].min()<-.01:raise ValueError('corrective gate: insufficient tensile reduction or ground penetration')
 out=bytearray(b[:j['buffers'][0]['byteLength']]);orig=bytes(out)
 def add(x,typ):
  x=np.asarray(x,dtype='<f4');out.extend(b'\0'*(-len(out)%4));off=len(out);out.extend(x.tobytes());vi=len(j['bufferViews']);j['bufferViews'].append({'buffer':0,'byteOffset':off,'byteLength':x.nbytes});ac={'bufferView':vi,'componentType':5126,'count':len(x),'type':typ}
  if typ=='SCALAR':ac.update(min=[float(x.min())],max=[float(x.max())])
  elif typ=='VEC3':ac.update(min=x.min(0).tolist(),max=x.max(0).tolist())
  j['accessors'].append(ac);return len(j['accessors'])-1
 targets=[]
 for row in basis:
  targets.append({'POSITION':add(row[:P.size].reshape(-1,3),'VEC3'),'NORMAL':add(row[P.size:].reshape(-1,3),'VEC3')})
 j['meshes'][mi]['primitives'][0]['targets']=targets;j['meshes'][mi]['weights']=[0.]*len(targets);j['meshes'][mi].setdefault('extras',{})['targetNames']=['FoldMean']+['FoldMode'+str(i) for i in range(rank)]
 ti=add(t,'SCALAR');outa=add(coef.reshape(-1),'SCALAR')
 for c in j['animations']:
  if c['name'].startswith('QuadWalk'):
   sa=len(c['samplers']);c['samplers'].append({'input':ti,'output':outa,'interpolation':'LINEAR'});c['channels'].append({'sampler':sa,'target':{'node':node,'path':'weights'}})
   c.setdefault('extras',{})['membraneCorrective']='tension-limited pose morphs'
 j['buffers'][0]['byteLength']=len(out);assert bytes(out[:len(orig)])==orig;save(a.out,j,bytes(out))
 meta={'model':Path(a.out).name,'status':'corrective morph candidate; no self-collision or dynamic balance acceptance','morph_targets':len(targets),'sampled_poses':a.frames*4+1,'max_stretch_before':float(base2[:,2].max()),'max_stretch_after':float(after[:,2].max()),'p99_before':float(base2[:,1].max()),'p99_after':float(after[:,1].max()),'membrane_min_ground_y':float(after[:,3].min()),'max_corrective_displacement':max_gap,'base_buffers_preserved':True,'source_sha256':hashlib.sha256(Path(a.packed).read_bytes()).hexdigest(),'output_sha256':hashlib.sha256(Path(a.out).read_bytes()).hexdigest()}
 Path(a.out).with_suffix('.json').write_text(json.dumps(meta,indent=2));print(json.dumps(meta))
if __name__=='__main__':main()
