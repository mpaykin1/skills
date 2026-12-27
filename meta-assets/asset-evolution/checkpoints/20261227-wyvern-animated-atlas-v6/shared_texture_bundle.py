"""Shared exact WebP runtime package from already validated, self-contained Meshopt GLBs.
Repack images as relative shared paths; maintain all geometry, motion and morph accessors.
"""
import hashlib,json,struct,sys
from pathlib import Path
def sha(b):return hashlib.sha256(b).hexdigest()
def read(p):
 b=p.read_bytes();m,v,l,n,t=struct.unpack_from('<4sIIII',b);assert (m,v,l,t)==(b'glTF',2,len(b),0x4e4f534a);return json.loads(b[20:20+n]),b[28+n:]
def build(srcfiles,out):
 out.mkdir(exist_ok=True,parents=True);(out/'textures').mkdir(exist_ok=True);(out/'geometry').mkdir(exist_ok=True);records=[];seen={}
 for p in srcfiles:
  j,b=read(p);assert set(j['extensionsRequired'])<= {'EXT_meshopt_compression','EXT_texture_webp'}
  image_views={i['bufferView'] for i in j['images']}
  assert not any(a.get('bufferView') in image_views or a.get('sparse') for a in j['accessors'])
  for i in j['images']:
   v=j['bufferViews'][i.pop('bufferView')];assert v['buffer']==0 and i['mimeType']=='image/webp';data=b[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']];h=sha(data)
   q=out/'textures'/f'{h}.webp'
   if q.exists():assert q.read_bytes()==data
   else:q.write_bytes(data)
   i['uri']=f'textures/{h}.webp';seen[h]=len(data)
  views=[];idx={};new=bytearray()
  def add(data):
   new.extend(b'\0'*(-len(new)%4));a=len(new);new.extend(data);return a
  source_bytes=0
  for k,v in enumerate(j['bufferViews']):
   if k in image_views:continue
   idx[k]=len(views);views.append(v)
   if 'EXT_meshopt_compression' in v.get('extensions',{}):
    ext=v['extensions']['EXT_meshopt_compression'];assert ext['buffer']==0;data=b[ext.get('byteOffset',0):ext.get('byteOffset',0)+ext['byteLength']];ext['byteOffset']=add(data)
   else:
    assert v['buffer']==0;data=b[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']];v['byteOffset']=add(data)
   source_bytes+=len(data)
  for a in j['accessors']:
   if 'bufferView'in a:a['bufferView']=idx[a['bufferView']]
  j['bufferViews']=views;j['buffers'][0]={'byteLength':len(new),'uri':f'geometry/{p.stem}.bin'}
  (out/'geometry'/f'{p.stem}.bin').write_bytes(new)
  (out/f'{p.stem}.gltf').write_text(json.dumps(j,separators=(',',':')))
  records.append({'source':p.name,'source_sha256':sha(p.read_bytes()),'source_bytes':p.stat().st_size,'geometry_bytes':len(new),'geometry_sha256':sha(new),'gltf_sha256':sha((out/f'{p.stem}.gltf').read_bytes()),'animations':len(j['animations']),'image_count':len(j['images'])})
 total=sum(p.stat().st_size for p in out.rglob('*') if p.is_file())
 r={'models':records,'shared_texture_count':len(seen),'shared_texture_bytes':sum(seen.values()),'standalone_total_bytes':sum(x['source_bytes'] for x in records),'shared_runtime_bytes_excluding_receipt':total,'texture_hashes':seen,'scope':'exact shared WebP bytes and original logical accessors, require native loading and comparison'}
 (out/'manifest.json').write_text(json.dumps(r,indent=2))
 return r
if __name__=='__main__': print(json.dumps(build([Path(p) for p in sys.argv[2:]],Path(sys.argv[1])),indent=2))
