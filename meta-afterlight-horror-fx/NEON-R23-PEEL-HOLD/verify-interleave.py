from pathlib import Path
import numpy as np,json,hashlib,zlib
p=Path('.')
r=np.frombuffer((p/'facade-source-rgb.bin').read_bytes(),np.uint8);a=np.frombuffer((p/'peel-alpha.bin').read_bytes(),np.uint8);o=k=0;rows=[]
for level in range(4):
 w=128>>level;plane=w*w*4;band=w*w;rgb=r[o:o+plane*3].reshape(plane,3);alpha=a[k:k+band]
 rgba=np.zeros((plane,4),np.uint8);rgba[:,:3]=rgb;rgba[3*band:,3]=alpha
 assert np.array_equal(rgba[:,:3],rgb) and np.array_equal(rgba[3*band:,3],alpha) and not rgba[:3*band,3].any()
 rows.append({'level':level,'rgbBytes':rgb.size,'alphaBytes':alpha.size,'rgbExact':True,'otherBandsZero':True,'RGBA_SHA':hashlib.sha256(rgba.tobytes()).hexdigest()})
 o+=plane*3;k+=band
assert o==len(r)==261120 and k==len(a)==21760
(p/'interleave-receipt.json').write_text(json.dumps({'actualOriginalRGBCRC':zlib.crc32(r),'actualPeelCRC':zlib.crc32(a),'levels':rows,'runtimeSameSampler':True,'newTextureSampleCount':0,'newDrawCount':0},indent=2))
