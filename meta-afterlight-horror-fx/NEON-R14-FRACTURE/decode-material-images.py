"""Convert authorized source JPEG payloads to CPU sample arrays; no new art."""
from pathlib import Path
from PIL import Image
import json,hashlib
p=Path('source-materials');rows=[]
for name in ['city','factory']:
 f=p/(name+'.image');im=Image.open(f).convert('RGB');raw=im.tobytes();(p/(name+'.rgb')).write_bytes(raw);(p/(name+'.size')).write_text(json.dumps(im.size))
 rows.append({'id':name,'sourceImageSHA':hashlib.sha256(f.read_bytes()).hexdigest(),'rgbSHA':hashlib.sha256(raw).hexdigest(),'width':im.width,'height':im.height})
print(json.dumps(rows,indent=2))
