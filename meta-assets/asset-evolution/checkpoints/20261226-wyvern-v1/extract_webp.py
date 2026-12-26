"""Lossless GLB texture re-encoding, exact RGBA round trip."""
import io,json,struct,sys
from pathlib import Path
from PIL import Image
b=Path(sys.argv[1]).read_bytes();n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);raw=b[28+n:]
out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
for idx,i in enumerate(j['images']):
 v=j['bufferViews'][i['bufferView']];o=v.get('byteOffset',0)
 img=Image.open(io.BytesIO(raw[o:o+v['byteLength']])).convert('RGBA');p=out/f'{idx}.webp'
 img.save(p,lossless=True,quality=10,method=0,exact=True)
 if img.tobytes()!=Image.open(p).convert('RGBA').tobytes():raise ValueError(f'Pixel mismatch {idx}')
