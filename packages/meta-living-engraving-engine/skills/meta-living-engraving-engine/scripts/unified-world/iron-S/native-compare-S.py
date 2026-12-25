import numpy as np,json
A=np.load('native-protected-old.npz');B=np.load('native-protected-new.npz');assert set(A.files)==set(B.files)
res={};total=0
for k in A.files:
 a=A[k];b=B[k];assert a.shape==b.shape;d=np.abs(a-b);total+=a.shape[0];res[k]={'triangles':int(a.shape[0]),'position':float(np.max(d[:,:,:3])),'normal':float(np.max(d[:,:,3:6])),'UV':float(np.max(d[:,:,6:8])),'Color_srgb':float(np.max(d[:,:,8:12]))};assert res[k]['position']==res[k]['UV']==res[k]['Color_srgb']==0,(k,res[k])
out={'materials':len(res),'triangles':total,'max_position_error':max(x['position'] for x in res.values()),'max_normal_error':max(x['normal'] for x in res.values()),'max_uv_error':max(x['UV'] for x in res.values()),'max_color_srgb_byte_error':max(x['Color_srgb'] for x in res.values()),'per_material':res}
assert out['max_normal_error']<.001,json.dumps(out)
open('native-protected-proof.json','w').write(json.dumps(out,indent=2));print('NATIVE PROTECTED PASS',out['materials'],total,out['max_normal_error'])
