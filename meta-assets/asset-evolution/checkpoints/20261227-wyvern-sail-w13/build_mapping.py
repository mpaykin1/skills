import json,numpy as np,pathlib
from scipy.spatial import cKDTree
root=pathlib.Path(__file__).resolve().parent;proof=[]
for name in ['Ironback','Needlewing','Crownback','Reedclaw']:
 low=name.lower();sp=root/'capture'/f'{low}.json';spec=json.loads(sp.read_text());src=np.fromfile(root/'capture'/f'{low}.source.f32',dtype='<f4').reshape(-1,3);uv=np.fromfile(root/'capture'/f'{low}.uv.f32',dtype='<f4').reshape(-1,2);uv[:,1]=1-uv[:,1]
 target=np.fromfile(root/'target'/f'{name}-POSITION.bin',dtype='<f4').reshape(-1,3);tu=np.fromfile(root/'target'/f'{name}-TEXCOORD_0.bin',dtype='<f4').reshape(-1,2);tw=np.fromfile(root/'target'/f'{name}-WEIGHTS_0.bin',dtype='<f4').reshape(-1,4);tj=np.fromfile(root/'target'/f'{name}-JOINTS_0.bin',dtype='u1').reshape(-1,4)
 j=json.loads((root/'../w12/hydrated'/f'{name}-Animated-Atlas.gltf').read_text());names=[j['nodes'][i]['name'] for i in j['skins'][0]['joints']];bm=[names.index(b) if b in names else -1 for b in spec['sourceBoneNames']];spec['sourceBoneToJoint']=bm;spec['jointCount']=len(names);sp.write_text(json.dumps(spec,separators=(',',':')))
 sourceW=np.fromfile(root/'capture'/f'{low}.weights.u16',dtype='<u2').reshape(len(src),-1);tree=cKDTree(src);d,idx=tree.query(target,k=12);score=d+10*np.linalg.norm(uv[idx]-tu[:,None,:],axis=2);score[d>.0005]=1000+d[d>.0005];pick=np.argmin(score,axis=1);ri=np.arange(len(target));chosen=idx[ri,pick];err=d[ri,pick];euv=np.linalg.norm(uv[chosen]-tu,axis=1)
 for i in np.flatnonzero(euv>.0001):
  ids=np.array(tree.query_ball_point(target[i],.0005),np.int64)
  if len(ids):
   ds=np.linalg.norm(src[ids]-target[i],axis=1);us=np.linalg.norm(uv[ids]-tu[i],axis=1);kk=np.argmin(ds+10*us);chosen[i]=ids[kk];err[i]=ds[kk]
 euv=np.linalg.norm(uv[chosen]-tu,axis=1);assert float(d[:,0].max())<.0005;chosen.astype('<u4').tofile(root/'capture'/f'{name}.map.u32')
 # actual source quantized group weights normalized per vertex; compare target by real joint name.
 srcToJoint={i:k for i,k in enumerate(bm) if k>=0};sourceRows=sourceW[chosen];tot=sourceRows.sum(axis=1).astype(np.float32);targetSets=np.zeros((len(target),len(names)),np.float32);rr=np.arange(len(target));
 for a in range(4):targetSets[rr,tj[:,a]]+=tw[:,a]
 srcSets=np.zeros_like(targetSets)
 for i,k in srcToJoint.items():srcSets[:,k]=sourceRows[:,i]/tot
 diff=np.abs(srcSets-targetSets);p={'name':name,'sourceCount':len(src),'mapped':len(target),'maxNearestSourceError':float(d[:,0].max()),'maxSelectedError':float(err.max()),'maxUVDifference':float(euv.max()),'uvMismatches':int((euv>.0001).sum()),'sourceSkinMax':float(diff.max()),'sourceSkinMismatchedVertices':int((diff.max(axis=1)>1e-6).sum()),'targetJointNames':len(names),'sourceJointCount':len(bm),'missingSourceJointCount':sum(x<0 for x in bm)};print(p);proof.append(p)
(root/'capture'/'mapping-proof.json').write_text(json.dumps(proof,indent=2))
