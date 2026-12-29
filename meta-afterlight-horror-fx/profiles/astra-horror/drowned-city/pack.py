from pathlib import Path
from PIL import Image
import io,base64,json,hashlib
P=Path
for mode in ['hq','compact']:
 out={}
 for name in ['rock_wall_02','concrete_floor_02','rusty_metal_04','damaged_plaster']:
  d={}
  for k in ['diff','nor_gl','rough']+(['metal'] if name=='rusty_metal_04' else []):
   p=P('assets')/name/(k+'.jpg')
   if mode=='hq' or (name=='rock_wall_02' and k in ['diff','nor_gl']) or (name=='concrete_floor_02' and k=='nor_gl'): b=p.read_bytes();mime='jpeg'
   else:
    a=Image.open(p).convert('RGB')
    if k in ['rough','metal'] and name!='damaged_plaster':a.thumbnail((512,512),Image.Resampling.LANCZOS)
    f=io.BytesIO();a.save(f,'WEBP',quality=(98 if k in ['diff','nor_gl'] else 93) if name=='damaged_plaster' else (93 if k=='nor_gl' else 88),method=6,exact=True);b=f.getvalue();mime='webp'
   d[k]='data:image/'+mime+';base64,'+base64.b64encode(b).decode()
  out[name]=d
 P('maps-'+mode+'.json').write_text(json.dumps(out,separators=(',',':')))
 print(mode,P('maps-'+mode+'.json').stat().st_size)
