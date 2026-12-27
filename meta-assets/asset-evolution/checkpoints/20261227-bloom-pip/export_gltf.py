from pathlib import Path
import struct,json,hashlib,numpy as np
from scipy.spatial.transform import Rotation
out=Path('export');out.mkdir(exist_ok=True);raw=Path('source/Work/Pip.raw');step=Path('source/Content/Loom/Steps.bin')
R=np.array([[1,0,0],[0,0,1],[0,-1,0]],float)
g={'asset':{'version':'2.0','generator':'META Bloom MIT source bridge','extras':{'source':'Pallav Agarwal, Bloom MIT, be6d376e87b141282d7ee442d70b2b8987cfa9a0','note':'Geometry and authored joint transforms are original; browser materials are approximated, not Unreal custom shader.'}},'scene':0,'scenes':[{'nodes':[]}],'nodes':[],'meshes':[],'materials':[{'name':'Felt-source-color','doubleSided':True,'pbrMetallicRoughness':{'baseColorFactor':[1,1,1,1],'metallicFactor':0,'roughnessFactor':.91}},{'name':'Worsted-source-color','doubleSided':True,'pbrMetallicRoughness':{'baseColorFactor':[1,1,1,1],'metallicFactor':0,'roughnessFactor':.84}}],'buffers':[],'bufferViews':[],'accessors':[],'animations':[]}
blob=bytearray()
def accessor(a,type,component,target=None,bounds=False):
 a=np.ascontiguousarray(a);blob.extend(bytes((-len(blob))%4));v={'buffer':0,'byteOffset':len(blob),'byteLength':a.nbytes};blob.extend(a.tobytes())
 if target:v['target']=target
 g['bufferViews'].append(v);d={'bufferView':len(g['bufferViews'])-1,'componentType':component,'count':len(a),'type':type}
 if bounds:
  x=a.reshape(len(a),-1);d['min']=x.min(0).tolist();d['max']=x.max(0).tolist()
 g['accessors'].append(d);return len(g['accessors'])-1
joints={}
pieces=[]
with raw.open('rb') as f:
 magic,n=struct.unpack('<4sI',f.read(8));assert magic==b'LOM1'
 for k in range(n):
  key,nv,nf,layer,*origin=struct.unpack('<48sIIIfff',f.read(72));key=key.decode().strip('\0');v=np.fromfile(f,dtype='<f4',count=nv*18).reshape(nv,18);i=np.fromfile(f,dtype='<u4',count=nf*3).reshape(-1,3)
  if key not in joints:
   joints[key]=len(g['nodes']);g['scenes'][0]['nodes'].append(len(g['nodes']));g['nodes'].append({'name':key,'translation':(R@origin).tolist(),'children':[]})
  pos=((v[:,:3]-origin)@R.T).astype('<f4');norm=(v[:,3:6]@R.T);norm/=np.maximum(np.linalg.norm(norm,axis=1,keepdims=True),1e-12);norm=norm.astype('<f4');color=(np.clip(v[:,14:17],0,1)**2.18).astype('<f4');uv=v[:,6:8].astype('<f4')
  prim={'attributes':{'POSITION':accessor(pos,'VEC3',5126,34962,True),'NORMAL':accessor(norm,'VEC3',5126,34962),'COLOR_0':accessor(color,'VEC3',5126,34962),'TEXCOORD_0':accessor(uv,'VEC2',5126,34962)},'indices':accessor(i.ravel(),'SCALAR',5125,34963,True),'material':min(1,layer)}
  mid=len(g['meshes']);g['meshes'].append({'name':key+'-layer'+str(layer),'primitives':[prim]});child=len(g['nodes']);g['nodes'].append({'name':key+'-layer'+str(layer),'mesh':mid});g['nodes'][joints[key]]['children'].append(child);pieces.append({'name':key,'layer':layer,'vertices':nv,'triangles':nf})
 assert not f.read()
names=['Idle','Walk','Jump','TurnAndOpenArms','Run']
with step.open('rb') as f:
 magic,n,c=struct.unpack('<4sII',f.read(12));assert magic==b'BT01' and c==5;labels=[f.read(24).decode().strip('\x00') for _ in range(n)];assert set(labels)==set(joints)
 for ci in range(c):
  count=struct.unpack('<I',f.read(4))[0];a=np.fromfile(f,dtype='<f4',count=count*n*10).reshape(count,n,10)
  times=np.arange(count,dtype='<f4')/24.;ti=accessor(times,'SCALAR',5126,bounds=True);clip={'name':names[ci],'channels':[],'samplers':[]}
  for k,label in enumerate(labels):
   t=(a[:,k,:3]@R.T).astype('<f4');rot=Rotation.from_quat(a[:,k,3:7]);q=Rotation.from_matrix(R@rot.as_matrix()@R.T).as_quat().astype('<f4');# shortest-path representation
   for i in range(1,len(q)):
    if np.dot(q[i],q[i-1])<0:q[i]*=-1
   sc=a[:,k,7:10][:,[0,2,1]].astype('<f4')
   for name,values,kind in [('translation',t,'VEC3'),('rotation',q,'VEC4'),('scale',sc,'VEC3')]:
    ai=accessor(values,kind,5126);clip['channels'].append({'sampler':len(clip['samplers']),'target':{'node':joints[label],'path':name}});clip['samplers'].append({'input':ti,'output':ai,'interpolation':'LINEAR'})
  g['animations'].append(clip)
 assert not f.read()
g['buffers']=[{'byteLength':len(blob),'uri':'Pip.bin'}];(out/'Pip.bin').write_bytes(blob);(out/'Pip.gltf').write_text(json.dumps(g,separators=(',',':')))
print('pieces',len(pieces),'verts',sum(x['vertices'] for x in pieces),'tri',sum(x['triangles'] for x in pieces),'clips',[x['name'] for x in g['animations']],'bytes',len(blob))
json.dump({'sourceRawSHA256':hashlib.sha256(raw.read_bytes()).hexdigest(),'sourceStepsSHA256':hashlib.sha256(step.read_bytes()).hexdigest(),'pieces':pieces,'clips':names,'rigNodes':len(joints)},open(out/'receipt.json','w'),indent=2)
