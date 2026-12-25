import numpy as np,json,struct,hashlib,glob
from pathlib import Path
from scipy.spatial import cKDTree
from PIL import Image
D=Path('exports-polished');P=Path('packed');R={}
def parse(p):
 a=Path(p).read_bytes();n=struct.unpack_from('<I',a,12)[0];return json.loads(a[20:20+n]),a[n+28:]
def bv(j,b,i):
 q=j['bufferViews'][i];return b[q.get('byteOffset',0):q.get('byteOffset',0)+q['byteLength']]
def ac(j,b,i):
 q=j['accessors'][i];n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[q['type']];dt={5125:'<u4',5123:'<u2',5126:'<f4'}[q['componentType']]
 return np.frombuffer(bv(j,b,q['bufferView']),dt,count=q['count']*n,offset=q.get('byteOffset',0)).reshape(-1,n)
def canonical(f):
 n=np.argmin(f,axis=1);z=np.take_along_axis(f,(n[:,None]+np.arange(3))%3,axis=1);return z[np.lexsort((z[:,2],z[:,1],z[:,0]))]
def min_angle(a,b,c):
 u=a-b;v=c-b;return np.degrees(np.arccos(np.clip(np.dot(u,v)/np.linalg.norm(u)/np.linalg.norm(v),-1,1)))
for name in ['mountain-17','rootwood-83','foundry-109']:
 j,b=parse(D/(name+'-high.glb'));pr=j['meshes'][0]['primitives'][0]
 p=ac(j,b,pr['attributes']['POSITION']);u=ac(j,b,pr['attributes']['TEXCOORD_0']);n=ac(j,b,pr['attributes']['NORMAL']);f=ac(j,b,pr['indices']).reshape(-1,3)
 dp=np.fromfile(P/(name+'-positions.bin'),'<f4').reshape(-1,3);du=np.fromfile(P/(name+'-uv.bin'),'<f4').reshape(-1,2);dn=np.fromfile(P/(name+'-normals.bin'),'<f4').reshape(-1,3);df=np.fromfile(P/(name+'-indices.bin'),'<u4').reshape(-1,3)
 a=np.concatenate([p,u,n],axis=1);uniq,idx=np.unique(a,axis=0,return_inverse=True);tree=cKDTree(uniq);dd,ix=tree.query(np.concatenate([dp,du,dn],axis=1))
 eq=bool(np.array_equal(canonical(idx[f]),canonical(ix[df])));pos=float(np.linalg.norm(dp-uniq[ix,:3],axis=1).max());uv=float(np.abs(du-uniq[ix,3:5]).max());ang=float(np.degrees(np.arccos(np.clip((dn*uniq[ix,5:]).sum(1)/(np.linalg.norm(dn,axis=1)*np.linalg.norm(uniq[ix,5:],axis=1)),-1,1))).max());dg=int(np.count_nonzero(np.linalg.norm(np.cross(dp[df[:,1]]-dp[df[:,0]],dp[df[:,2]]-dp[df[:,0]]),axis=1)<1e-9));ft=json.load(open(D/(name+'-high-receipt.json')));rig=ft['bone_neutral_centers_m'];angles=[min_angle(*[np.asarray(rig[side+'_'+part]) for part in ('thigh','shin','foot')]) for side in ('L','R')]
 h,q=parse(P/(name+'-HQ.glb'));tex=all(bv(h,q,h['images'][i]['bufferView'])==bv(j,b,j['images'][i]['bufferView']) for i in range(4))
 lod=[json.load(open(D/(name+'-'+l+'-receipt.json'))) for l in ['high','medium','low']]
 out={'source_triangles':len(f),'decoded_triangles':len(df),'exact_valid_corner_tuple_equivalence':eq,'max_position_error_meter':pos,'max_uv_component_error':uv,'max_normal_angle_error_degrees':ang,'degenerate_decoded':dg,'nonfinite_decoded':int(np.count_nonzero(~np.isfinite(dp)))+int(np.count_nonzero(~np.isfinite(du)))+int(np.count_nonzero(~np.isfinite(dn))),'hq_all4_maps_byte_exact':tex,'neutral_knee_angle_deg':angles,'minimum_sole_meter':ft['bounds_m'][0][1],'lod_triangles':[a['triangles'] for a in lod],'lod_total_parts':[a['parts'] for a in lod],'lod_same_joint_positions':all(z['bone_neutral_centers_m']==rig for z in lod),'lod_low_reduction_pct':100*(1-lod[2]['triangles']/lod[0]['triangles'])};R[name]=out
 assert eq and tex and pos<.00003 and uv<.000005 and ang<.08 and dg==0 and out['nonfinite_decoded']==0 and min(angles)>175 and ft['bounds_m'][0][1]>=0 and out['lod_same_joint_positions']
R['lossless_world_maps']={n:bool(np.array_equal(np.asarray(Image.open(D/('shared-'+n+'.png')).convert('RGB')),np.asarray(Image.open(P/(n+'.webp')).convert('RGB')))) for n in ['orm','emission']};assert all(R['lossless_world_maps'].values())
(Path('math-audit.json')).write_text(json.dumps(R,indent=2));print(json.dumps(R,indent=2))
