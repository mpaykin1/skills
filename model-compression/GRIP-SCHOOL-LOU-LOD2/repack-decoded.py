from pathlib import Path
import json, struct, hashlib, copy
from PIL import Image
base=Path(__file__).parent
for tag in ('HQ','LOD1','LOD2'):
 p=base/(tag+'-decoded'); j=json.loads((p/'source.json').read_text()); tex=json.loads((p/'textures.json').read_text()); raw=bytearray()
 def append(b):
  while len(raw)%4:raw.append(0)
  start=len(raw);raw.extend(b);return start
 imviews={x['bufferView']:i for i,x in enumerate(j['images'])}
 for i,v in enumerate(j['bufferViews']):
  if i in imviews:
   idx=imviews[i];t=tex[idx];a=Image.frombytes('RGBA',(t['width'],t['height']),(p/f'tex-{idx}.rgba').read_bytes());n=p/f'tex-{idx}.png';
   if not t['hasAlpha']:a=a.convert('RGB')
   with n.open('xb') as f:a.save(f,format='PNG',compress_level=6)
   b=n.read_bytes(); im=j['images'][idx];im['mimeType']='image/png'
  else:b=(p/f'view-{i}.bin').read_bytes()
  v['buffer']=0;v['byteOffset']=append(b);v['byteLength']=len(b)
  v.pop('extensions',None)
 for t in j['textures']:
  t['source']=t['extensions']['KHR_texture_basisu']['source'];t.pop('extensions',None)
 j['buffers']=[{'byteLength':len(raw)}];j['extensionsRequired']=['KHR_mesh_quantization'];j['extensionsUsed']=['KHR_mesh_quantization'];
 data=json.dumps(j,separators=(',',':')).encode();data+=b' '*( (-len(data))%4 );raw.extend(b'\0' *((-len(raw))%4));out=struct.pack('<III',0x46546c67,2,28+len(data)+len(raw))+struct.pack('<II',len(data),0x4e4f534a)+data+struct.pack('<II',len(raw),0x004e4942)+raw
 with (p/'cpu-audit-decoded.glb').open('xb') as f:f.write(out)
 print(tag,len(out),hashlib.sha256(out).hexdigest())
