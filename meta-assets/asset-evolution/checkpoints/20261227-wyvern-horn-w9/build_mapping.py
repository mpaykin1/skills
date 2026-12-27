import scipy.spatial as s,numpy as np,json,pathlib
out=[]
for n in ['Ironback','Needlewing','Crownback','Reedclaw']:
 a=np.fromfile('capture-paths/'+n.lower()+'.source.f32',dtype='<f4').reshape(-1,3)
 b=np.fromfile('target/'+n+'-POSITION.bin',dtype='<f4').reshape(-1,3)
 if len(a)>65535:raise ValueError('uint16 source index budget')
 d,i=s.cKDTree(a).query(b)
 if not np.all(d<.0003):raise ValueError('source mismatch '+n)
 i.astype('<u2').tofile('capture/'+n+'.map.u16')
 out.append({'name':n,'sourceCount':len(a),'exportedCount':len(b),'maxEuclideanMatchError':float(d.max()),'uniqueSourceIndices':len(set(i))})
pathlib.Path('capture/mapping-proof.json').write_text(json.dumps(out,indent=2))
print(out)
