from pathlib import Path
from PIL import Image
import json,base64,io,hashlib
P=Path
def image_uri(p,quality=92):
 a=Image.open(p).convert('RGB');b=io.BytesIO();a.save(b,format='WEBP',quality=quality,method=6);return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
def uri(p):return 'data:application/octet-stream;base64,'+base64.b64encode(p.read_bytes()).decode()
data={'models':{},'maps':{}}
for name in ['Lantern_01','WoodenChair_01','WoodenTable_02']:
 b=P('assets')/name; j=json.load(open(b/(name+'.gltf')))
 for x in j['buffers']:x['uri']=uri(b/x['uri'])
 for x in j['images']:x['uri']=image_uri(b/x['uri'],94 if 'nor_gl' in x['uri'] else 92)
 data['models'][name]=j
for name in ['damaged_plaster','old_wood_floor','wood_table_worn','dark_paneled_wood']:
 data['maps'][name]={k:image_uri(P('assets')/name/(k+'.jpg'),94 if k=='nor_gl' else 90) for k in ['diff','nor_gl','rough']}
P('data.json').write_text(json.dumps(data,separators=(',',':')))
print('data bytes',P('data.json').stat().st_size)
