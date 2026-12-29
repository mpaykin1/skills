from pathlib import Path
from PIL import Image
import json,base64,io,gzip,hashlib
P=Path
proof=[]
def image_uri(p,q,size=None):
 a=Image.open(p).convert('RGB')
 if size and a.width>size:a.thumbnail((size,size),Image.Resampling.LANCZOS)
 b=io.BytesIO();a.save(b,format='WEBP',quality=q,method=6,exact=True);return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
def gz(p):
 a=p.read_bytes();b=gzip.compress(a,9);assert gzip.decompress(b)==a;proof.append({'file':str(p),'before':len(a),'after':len(b),'sha256':hashlib.sha256(a).hexdigest(),'exact':True});return 'gz:'+base64.b64encode(b).decode()
data={'models':{},'maps':{}}
for name in ['Lantern_01','WoodenChair_01','WoodenTable_02']:
 b=P('assets')/name;j=json.load(open(b/(name+'.gltf')))
 for x in j['buffers']:x['uri']=gz(b/x['uri'])
 for x in j['images']:
  u=x['uri'];x['uri']=image_uri(b/u,89 if 'nor_gl' in u else 88,512 if 'arm' in u else 1024)
 data['models'][name]=j
for name in ['damaged_plaster','old_wood_floor','wood_table_worn','dark_paneled_wood']:
 data['maps'][name]={k:image_uri(P('assets')/name/(k+'.jpg'),89 if k=='nor_gl' else 87,512 if k=='rough' else 1024) for k in ['diff','nor_gl','rough']}
P('data-compact.json').write_text(json.dumps(data,separators=(',',':')))
json.dump(proof,open('source/geometry-gzip-proof.json','w'),indent=2)
print('data bytes',P('data-compact.json').stat().st_size)
