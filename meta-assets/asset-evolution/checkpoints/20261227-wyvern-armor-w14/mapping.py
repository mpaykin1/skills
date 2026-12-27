import numpy as np,json,pathlib
from scipy.spatial import cKDTree
root=pathlib.Path('.');proof=[]
for name in ['Ironback','Needlewing','Crownback','Reedclaw']:
 low=name.lower();spec=json.loads((root/'capture'/f'{low}.json').read_text());src=np.fromfile(root/'capture'/f'{low}.source.f32',dtype='<f4').reshape(-1,3);uv=np.fromfile(root/'capture'/f'{low}.uv.f32',dtype='<f4').reshape(-1,2);uv[:,1]=1-uv[:,1]
 target=np.fromfile(root/'target'/f'{name}.position.f32',dtype='<f4').reshape(-1,3);tu=np.fromfile(root/'target'/f'{name}.uv.f32',dtype='<f4').reshape(-1,2)
 wraps=np.zeros(len(src),np.float32);shape=np.full(len(src),-1,dtype=np.int16)
 for k,r in enumerate(spec['extras']):
  row=r['n'] if r['closed'] else r['n']+1;end=r['start']+(r['m']+1)*row;shape[r['start']:end]=k;wraps[r['start']:end:row]=r['wrap']
 d,idx=cKDTree(src).query(target,k=12);normal=np.linalg.norm(uv[idx]-tu[:,None,:],axis=2);uv2=uv[idx].copy();uv2[:,:,0]+=wraps[idx];wrapped=np.linalg.norm(uv2-tu[:,None,:],axis=2);seam=wrapped<normal;score=d+10*np.minimum(normal,wrapped);score[d>.0004]=1000+d[d>.0004];pick=np.argmin(score,axis=1);ri=np.arange(len(target));chosen=idx[ri,pick];seams=seam[ri,pick];err=d[ri,pick];assert d[:,0].max()<.0005
 chosen.astype('<u4').tofile(root/'capture'/f'{name}.map.u32');seams.astype('u1').tofile(root/'capture'/f'{name}.seam.u8')
 p={'name':name,'sourceCount':len(src),'extraSourceVertices':int(np.sum(shape>=0)),'legacyFallbackCount':len(target),'mappedExtra':int(np.sum(shape[chosen]>=0)),'maxNearestSourceError':float(d[:,0].max()),'maxSelectedError':float(err.max()),'seams':int(seams.sum()),'sourceRoles':{kind:int(sum((shape[chosen]==k).sum() for k,r in enumerate(spec['extras']) if r['kind']==kind)) for kind in ['lamella','sweep']}}
 proof.append(p);print(p)
(root/'capture'/'mapping-proof.json').write_text(json.dumps(proof,indent=2))
