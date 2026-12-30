from pathlib import Path
import json,struct,copy,hashlib,numpy as np
P=Path(__file__).resolve().parent; O=P/'runtime-candidates';O.mkdir(exist_ok=True)
sha=lambda b: hashlib.sha256(b).hexdigest()
def read(b):
 n,k=struct.unpack_from('<II',b,12);assert k==0x4e4f534a and b[:4]==b'glTF' and len(b)==struct.unpack_from('<I',b,8)[0];j=json.loads(b[20:20+n]);return j,b[28+n:]
def raw(j,b,i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];dt={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']];k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];cs=np.dtype(dt).itemsize;return np.ndarray((a['count'],k),dtype=dt,buffer=b,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',cs*k),cs)).copy().tobytes()
def image(j,b,i):
 v=j['bufferViews'][j['images'][i]['bufferView']];return b[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]
for f in sorted((P/'source').glob('*.glb')):
 original=f.read_bytes();j,b=read(original);z=copy.deepcopy(j);assert all('skin' not in n for n in j['nodes']) and not j.get('animations') and not j.get('skins'); assert all('targets' not in p for m in j['meshes'] for p in m['primitives']);
 # Prove all texture infos use default UV0, including extension textures.
 def texcheck(v):
  if isinstance(v,dict):
   if 'index' in v: assert v.get('texCoord',0)==0 and not v.get('extensions'),v
   for a in v.values(): texcheck(a)
  elif isinstance(v,list):
   for a in v:texcheck(a)
 texcheck(j['materials']); assert not j.get('extensionsRequired');
 used=[]; pairs=[]
 for m in z['meshes']:
  for p in m['primitives']:
   for k in list(p['attributes']):
    if k in ('TEXCOORD_1','TEXCOORD_2'): del p['attributes'][k]
   used+=list(p['attributes'].values())+[p['indices']]
 used=sorted(set(used));mapa={x:i for i,x in enumerate(used)};z['accessors']=[];z['bufferViews']=[];data=bytearray()
 def add(raw, target=None):
  while len(data)%4:data.append(0)
  v={'buffer':0,'byteOffset':len(data),'byteLength':len(raw)}
  if target: v['target']=target
  data.extend(raw);z['bufferViews'].append(v);return len(z['bufferViews'])-1
 for i in used:
  a=copy.deepcopy(j['accessors'][i]);a['bufferView']=add(raw(j,b,i),j['bufferViews'][a['bufferView']].get('target'));a.pop('byteOffset',None);z['accessors'].append(a)
 for m in z['meshes']:
  for p in m['primitives']:
   p['attributes']={k:mapa[v] for k,v in p['attributes'].items()};p['indices']=mapa[p['indices']]
 for k,x in enumerate(z['images']):x['bufferView']=add(image(j,b,k))
 while len(data)%4:data.append(0)
 z['buffers']=[{'byteLength':len(data)}];jj=json.dumps(z,separators=(',',':'),ensure_ascii=False).encode();jj+=b' '*((-len(jj))%4);out=b'glTF'+struct.pack('<II',2,12+8+len(jj)+8+len(data))+struct.pack('<II',len(jj),0x4e4f534a)+jj+struct.pack('<II',len(data),0x004e4942)+data
 dst=O/f.name;dst.write_bytes(out);q,c=read(out)
 for i,a in mapa.items():assert raw(j,b,i)==raw(q,c,a)
 for i in range(len(j['images'])):assert image(j,b,i)==image(q,c,i)
 assert j['nodes']==q['nodes'] and j['materials']==q['materials'] and j['asset']==q['asset'] and j['textures']==q['textures']
 rec={'source':f.name,'sourceSHA':sha(original),'candidateSHA':sha(out),'before':len(original),'after':len(out),'saved':len(original)-len(out),'retainedAccExact':len(used),'imageBytesExact':len(j['images']),'removedUnusedUVAttrs':len(j['accessors'])-len(used),'sourceUnchanged':sha(f.read_bytes())==sha(original),'scope':'Runtime derivative removes unused UV1/2 only. Materials use UV0. Retained positions normals tangent UV0 indices and images byte-exact, original separate. Native/Blender visual and Khronos validation pending.'};(O/(f.stem+'.json')).write_text(json.dumps(rec,indent=2));print(rec,flush=True)
