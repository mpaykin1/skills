import numpy as np,json,pathlib
from scipy.spatial import cKDTree
root=pathlib.Path(__file__).resolve().parent
reports=[]
for name in ['Ironback','Needlewing','Crownback','Reedclaw']:
    low=name.lower();spec=json.loads((root/'capture'/f'{low}.json').read_text())
    src=np.fromfile(root/'capture'/f'{low}.source.f32',dtype='<f4').reshape(-1,3);uv=np.fromfile(root/'capture'/f'{low}.uv.f32',dtype='<f4').reshape(-1,2);uv[:,1]=1-uv[:,1]
    target=np.fromfile(root/'target'/f'{name}-POSITION.bin',dtype='<f4').reshape(-1,3);tu=np.fromfile(root/'target'/f'{name}-TEXCOORD_0.bin',dtype='<f4').reshape(-1,2)
    assert len(src)==spec['sourceVertices']
    d,idx=cKDTree(src).query(target,k=8);nearest=idx[:,0].copy();score=d.copy()
    # Source UV helps disambiguate the body seam duplicated at both azimuth edges or near poles.
    valid=d<=.0004
    score[valid]+=10*np.linalg.norm(uv[idx]-tu[:,None,:],axis=2)[valid];score[~valid]=1000+d[~valid]
    pick=np.argmin(score,axis=1);chosen=idx[np.arange(len(target)),pick];err=d[np.arange(len(target)),pick]
    shape=np.full(len(src),-1,dtype=np.int8)
    for k,r in enumerate(spec['records']):shape[r['start']:r['start']+(r['m']+1)*(r['n'] if r['closed'] else r['n']+1)]=k
    generated=(shape[chosen]>=0)&(err<=.0004)
    print(name,'max nearest',float(d[:,0].max()),'max selected',float(err.max()),'generated',int(generated.sum()),len(target),'uv',float(np.abs(tu[generated]-uv[chosen[generated]]).max()))
    assert float(d[:,0].max())<.0005
    chosen.astype('<u4').tofile(root/'capture'/f'{name}.map.u32');reports.append({'name':name,'sourceCount':len(src),'exportedCount':len(target),'generatedCandidateCount':int(generated.sum()),'maxNearestSourceError':float(d[:,0].max()),'maxChosenGeneratedSourceError':float(err[generated].max()),'sourceRoles':{spec['records'][k]['kind']:int(((shape[chosen]==k)&generated).sum()) for k in range(3)}})
(root/'capture'/'mapping-proof.json').write_text(json.dumps(reports,indent=2))
