import json,gzip,numpy as np,hashlib
from pathlib import Path
A=np.load('saved-wood-old.npz');B=np.load('saved-wood-new.npz');out=[]
for f in sorted(Path('native-data').glob('*.json.gz')):
 name=f.name.split('.')[0];d=json.loads(gzip.decompress(f.read_bytes()));changed={r['partIndex'] for r in d['weather']['records']};n=0;maxn=0.
 for j,(a,b) in enumerate(zip(d['parts'],d['newParts'])):
  if a['m']!='wood' or j in changed:continue
  x=A[name][a['start']:a['start']+a['count']];y=B[name][b['start']:b['start']+b['count'],:,:12];assert x.shape==y.shape;D=np.abs(x-y);assert np.max(D[:,:,:3])==np.max(D[:,:,6:8])==np.max(D[:,:,8:12])==0,(name,j);maxn=max(maxn,float(np.max(D[:,:,3:6])));n+=len(x)
 out.append({'family':name,'protected_wood_triangles':n,'position_UV_Color_srgb_exact':True,'native_normal_codec_max_error':maxn})
assert len(out)==8 and max(x['native_normal_codec_max_error'] for x in out)<.001;old=json.load(open('saved-wood-old.json'));new=json.load(open('saved-wood-new.json'));assert all(x['grain_corner_vector_error']==0 and x['position_error']==0 for x in new);p={'families':out,'protected_wood_triangles':sum(x['protected_wood_triangles'] for x in out),'actual_saved_grain_corner_values':sum(x['actual_grain_corner_values'] for x in new),'max_saved_grain_error':max(x['grain_corner_vector_error'] for x in new),'max_wood_normal_codec_error':max(x['native_normal_codec_max_error'] for x in out),'actual_array_sha256':{p:hashlib.sha256(Path(p).read_bytes()).hexdigest() for p in ['saved-wood-old.npz','saved-wood-new.npz']}};Path('native-saved-wood-proof.json').write_text(json.dumps(p,indent=2));print('SAVED WOOD EXACT',p['protected_wood_triangles'],p['actual_saved_grain_corner_values'],p['max_wood_normal_codec_error'])
