import scipy.spatial as s,numpy as np,json,pathlib
proof=[]
for n in ['Ironback','Needlewing','Crownback','Reedclaw']:
 a=np.fromfile('capture/'+n.lower()+'.source.f32',dtype='<f4').reshape(-1,3)
 b=np.fromfile('target/'+n+'-POSITION.bin',dtype='<f4').reshape(-1,3)
 d,i=s.cKDTree(a).query(b)
 if not np.all(d<.0005):raise ValueError('source mismatch '+n)
 i.astype('<u4').tofile('capture/'+n+'.map.u32')
 spec=json.loads(pathlib.Path('capture/'+n.lower()+'.json').read_text());shape=np.full(len(a),-1,dtype=int)
 for k,r in enumerate(spec['records']):shape[r['start']:r['start']+44]=k
 proof.append({'name':n,'sourceCount':len(a),'exportedCount':len(b),'maxEuclideanMatchError':float(d.max()),'sourceScuteMatchRatio':float(np.mean(shape[i]>=0))})
pathlib.Path('capture/mapping-proof.json').write_text(json.dumps(proof,indent=2))
print(proof)
