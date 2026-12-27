import numpy as np,json,pathlib
from scipy.spatial import cKDTree
r=pathlib.Path('.');proof=[]
for name in ['Ironback','Needlewing','Crownback','Reedclaw']:
 for mesh in ['Iris','Cornea']:
  low=name.lower()+'-'+mesh;n=name+'-'+mesh;spec=json.loads((r/'capture'/f'{low}.json').read_text());p=np.fromfile(r/'capture'/f'{low}.source.f32','<f4').reshape(-1,3);uv=np.fromfile(r/'capture'/f'{low}.uv.f32','<f4').reshape(-1,2);uv[:,1]=1-uv[:,1]
  target=np.fromfile(r/'target'/f'{n}-POSITION.bin','<f4').reshape(-1,3);tu=np.fromfile(r/'target'/f'{n}-TEXCOORD_0.bin','<f4').reshape(-1,2)
  wraps=np.zeros(len(p),np.float32);shape=np.full(len(p),-1,np.int16)
  for k,g in enumerate(spec['records']):
   row=g['n'] if g['closed'] else g['n']+1;end=g['start']+(g['m']+1)*row;shape[g['start']:end]=k;wraps[g['start']:end:row]=g['wrap']
  d,idx=cKDTree(p).query(target,k=12);normal=np.linalg.norm(uv[idx]-tu[:,None,:],axis=2);uv2=uv[idx].copy();uv2[:,:,0]+=wraps[idx];wrapped=np.linalg.norm(uv2-tu[:,None,:],axis=2);seam=wrapped<normal;score=d+10*np.minimum(normal,wrapped);score[d>.0004]=1000+d[d>.0004];pick=np.argmin(score,axis=1);ri=np.arange(len(target));chosen=idx[ri,pick];seams=seam[ri,pick];err=d[ri,pick];assert d[:,0].max()<.0005
  chosen.astype('<u4').tofile(r/'capture'/f'{n}.map.u32');seams.astype('u1').tofile(r/'capture'/f'{n}.seam.u8')
  o={'name':name,'mesh':mesh,'sourceCount':len(p),'targetCount':len(target),'maxNearestSourceError':float(d[:,0].max()),'maxSelectedSourceError':float(err.max()),'seams':int(seams.sum()),'sourceRoles':{kind:int(sum((shape[chosen]==k).sum() for k,g in enumerate(spec['records']) if g['kind']==kind)) for kind in set(g['kind'] for g in spec['records'])}}
  proof.append(o);print(o)
(r/'capture'/'mapping-proof.json').write_text(json.dumps(proof,indent=2))
