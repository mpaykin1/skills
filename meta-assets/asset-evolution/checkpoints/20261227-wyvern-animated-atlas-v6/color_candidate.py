"""Candidate only: full-resolution Q98 base color; exact normals/PBR/geometry."""
from pathlib import Path
from PIL import Image
import json,hashlib,io,os
import numpy as np
a=Path('shared');b=Path('shared-q98')
records={}
for g in sorted(a.glob('*.gltf')):
 j=json.loads(g.read_text());col=set()
 for m in j['materials']:
  t=m.get('pbrMetallicRoughness',{}).get('baseColorTexture')
  if t:
   tex=j['textures'][t['index']];col.add(tex.get('extensions',{}).get('EXT_texture_webp',{}).get('source',tex.get('source')))
 potentially_noncolor=set()
 for m in j['materials']:
  for t in [m.get('normalTexture'),m.get('occlusionTexture'),m.get('emissiveTexture'),m.get('pbrMetallicRoughness',{}).get('metallicRoughnessTexture')]:
   if t:
    tx=j['textures'][t['index']];potentially_noncolor.add(tx.get('extensions',{}).get('EXT_texture_webp',{}).get('source',tx.get('source')))
 for i,im in enumerate(j['images']):
  old=im['uri'];p=a/old
  if i in col and i not in potentially_noncolor:
   if old not in records:
    img=Image.open(p).convert('RGB');buf=io.BytesIO();img.save(buf,format='WEBP',quality=98,method=6,exact=True);data=buf.getvalue()
    h=hashlib.sha256(data).hexdigest();new='textures/'+h+'.webp';(b/new).write_bytes(data)
    x=np.array(img,dtype=np.float32);y=np.array(Image.open(io.BytesIO(data)),dtype=np.float32);d=np.abs(x-y)
    records[old]={'new':new,'bytes_before':p.stat().st_size,'bytes_after':len(data),'texture_mae':float(d.mean()),'texture_max':float(d.max())}
   im['uri']=records[old]['new']
  elif not (b/old).exists():os.link(p,b/old)
 for f in j['buffers']:
  if 'uri' in f and not (b/f['uri']).exists():os.link(a/f['uri'],b/f['uri'])
 (b/g.name).write_text(json.dumps(j,separators=(',',':')))
r={'color_maps':records,'raw_before':sum(p.stat().st_size for p in a.rglob('*') if p.is_file() and p.suffix!='.json'),'raw_after':sum(p.stat().st_size for p in b.rglob('*') if p.is_file()),'scope':'Q98 only color candidate, not approved'}
(b/'color-receipt.json').write_text(json.dumps(r,indent=2));print(json.dumps(r))
