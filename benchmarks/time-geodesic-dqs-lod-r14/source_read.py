import struct,json,numpy as np
from pathlib import Path
from scipy.spatial.transform import Rotation
import matplotlib.pyplot as plt
P=Path(__file__).resolve().parent
D=P.parent/'time-engine-gauntlet/requested-sketchfab/runtime-candidates'
def read(file):
 b=file.read_bytes();n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);bin=b[28+n:];par={c:k for k,node in enumerate(j['nodes']) for c in node.get('children',[])}
 def mat(i):
  node=j['nodes'][i]
  if 'matrix' in node:M=np.array(node['matrix']).reshape(4,4).T
  else:
   M=np.eye(4);M[:3,:3]=Rotation.from_quat(node.get('rotation',[0,0,0,1])).as_matrix()@np.diag(node.get('scale',[1,1,1]));M[:3,3]=node.get('translation',[0,0,0])
  return mat(par[i])@M if i in par else M
 def acc(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];d={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']];k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];cs=np.dtype(d).itemsize;stride=v.get('byteStride',cs*k);return np.ndarray((a['count'],k),dtype=d,buffer=bin,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(stride,cs)).copy()
 parts=[]
 for i,node in enumerate(j['nodes']):
  if 'mesh' not in node:continue
  M=mat(i)
  for p in j['meshes'][node['mesh']]['primitives']:
   v=acc(p['attributes']['POSITION']);v=v@M[:3,:3].T+M[:3,3];ix=acc(p['indices']).reshape(-1,3);parts.append((i,v,ix,M))
 return j,parts
fig,axes=plt.subplots(2,2,figsize=(12,11))
for k,f in enumerate([D/'Robo-Hand-2K.glb',D/'SciFi-Hand-Glove-2K.glb']):
 j,parts=read(f);v=np.concatenate([q[1] for q in parts]);scale=(v[:,2].max()-v[:,2].min())/.7442566379424
 v/=scale
 print(f.name,'scale',scale,'nodes',len(j['nodes']),'parts',len(parts),'bbox',v.min(0),v.max(0))
 for ax,(a,b) in zip(axes[k],[(0,2),(1,2)]):
  ax.scatter(v[::3,a],v[::3,b],s=.3,alpha=.5);ax.set_xlim(-.15 if a==0 else -.01,.18 if a==0 else .21);ax.set_ylim(.02,-.43);ax.set_xticks(np.arange(-.15 if a==0 else 0,.20,.025));ax.set_yticks(np.arange(-.425,.025,.025));ax.grid();ax.set_aspect('equal');ax.set_title(f.name+' '+str((a,b)))
fig.tight_layout();fig.savefig(P/'points.png')
