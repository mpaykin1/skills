"""Attach exact validated existing CC0 donor animation clip bytes to Draco vertex order.
No generated motion curves. Source-only root displacement copied verbatim from clip endpoints.
"""
from pathlib import Path
import struct,json,hashlib,gzip,base64,os,sys
import numpy as np
from scipy.spatial import cKDTree
D=Path(os.environ['TITAN_DONOR_FINAL_DIR']);P=Path('packed');sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'titan-motion'));from admit_native_motion import verify
def parse(p):
 b=p.read_bytes();n=struct.unpack_from('<I',b,12)[0];return json.loads(b[20:20+n]),b[n+28:],b
def ac(j,b,i):
 q=j['accessors'][i];v=j['bufferViews'][q['bufferView']];n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[q['type']];dt={5126:'<f4',5123:'<u2',5125:'<u4'}[q['componentType']]
 assert not v.get('byteStride')
 return np.frombuffer(b,dt,count=q['count']*n,offset=v.get('byteOffset',0)+q.get('byteOffset',0)).reshape(q['count'],n)
def gz(b):return base64.b64encode(gzip.compress(b,9,mtime=0)).decode()
O={};R={}
for name in ['mountain-17','rootwood-83','foundry-109']:
 src=D/(name+'-licensed-walking.glb');admission=verify(str(src),str(D/(name+'-native-quality.json')));assert admission['status']=='NATIVE_SCOPED_DONOR_PASS' and not admission['author_fallback_allowed'],admission;j,b,allbytes=parse(src);pr=j['meshes'][0]['primitives'][0];p=ac(j,b,pr['attributes']['POSITION']);u=ac(j,b,pr['attributes']['TEXCOORD_0']);n=ac(j,b,pr['attributes']['NORMAL']);w=ac(j,b,pr['attributes']['WEIGHTS_0']);ji=ac(j,b,pr['attributes']['JOINTS_0'])
 assert np.all(w[:,0]==1) and np.all(w[:,1:]==0) and np.all(ji[:,1:]==0)
 dp=np.fromfile(P/(name+'-positions.bin'),'<f4').reshape(-1,3);du=np.fromfile(P/(name+'-uv.bin'),'<f4').reshape(-1,2);dn=np.fromfile(P/(name+'-normals.bin'),'<f4').reshape(-1,3)
 raw=np.concatenate([p,u,n],1);unique,index,inv=np.unique(raw,axis=0,return_index=True,return_inverse=True)
 assert np.array_equal(ji[index[inv],0],ji[:,0]),'ambiguous rigid joint ownership'
 dist,idx=cKDTree(unique).query(np.concatenate([dp,du,dn],1))
 assert dist.max()<.002
 outji=ji[index[idx],0].astype(np.uint8);assert outji.max()<20
 sk=j['skins'][0];bones=[]
 for k in sk['joints']:
  o=j['nodes'][k];bones.append({'name':o['name'],'t':o.get('translation',[0,0,0]),'r':o.get('rotation',[0,0,0,1]),'s':o.get('scale',[1,1,1]),'children':[sk['joints'].index(c) for c in o.get('children',[]) ]})
 invmat=ac(j,b,sk['inverseBindMatrices']).astype('<f4');binary=bytearray(invmat.tobytes());clips=[]
 for a in j['animations']:
  desc={'name':a['name'],'tracks':[],'duration':0}
  for c in a['channels']:
   s=a['samplers'][c['sampler']];t=ac(j,b,s['input']).astype('<f4');v=ac(j,b,s['output']).astype('<f4');node=j['nodes'][c['target']['node']]['name'];path=c['target']['path']
   assert s.get('interpolation','LINEAR')=='LINEAR' and len(t)==len(v)
   ti=len(binary);binary.extend(t.tobytes());vi=len(binary);binary.extend(v.tobytes());desc['duration']=max(desc['duration'],float(t[-1,0]));desc['tracks'].append({'bone':node,'path':path,'timesOffset':ti//4,'valuesOffset':vi//4,'count':len(t),'width':v.shape[1]})
   if node=='root' and path=='translation':desc['rootDelta']=(v[-1]-v[0]).tolist()
  clips.append(desc)
 assert [a['name'] for a in clips]==['Idle_A','Walk_Large','Walk_Cautious']
 O[name]={'bones':bones,'jointPayload':gz(outji.tobytes()),'animPayload':gz(bytes(binary)),'clips':clips,'source_sha256':hashlib.sha256(allbytes).hexdigest(),'binary_sha256':hashlib.sha256(binary).hexdigest()}
 R[name]={'joint_assignment_count':len(outji),'no_ambiguous_joint_mapping':True,'max_quantized_nearest_error':float(dist.max()),'motion_source_sha256':O[name]['source_sha256'],'payload_sha256':O[name]['binary_sha256'],'clips':[{'name':a['name'],'duration':a['duration'],'rootDelta':a['rootDelta'],'tracks':len(a['tracks'])} for a in clips]}
Path('animation-data.json').write_text(json.dumps(O,separators=(',',':')));Path('animation-transport-receipt.json').write_text(json.dumps(R,indent=2));print(json.dumps(R,indent=2))
