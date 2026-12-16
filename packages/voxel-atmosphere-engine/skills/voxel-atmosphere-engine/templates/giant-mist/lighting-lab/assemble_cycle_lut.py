from pathlib import Path
import cv2,numpy as np,base64,json
p=Path(__file__).parent
images=[]
for e in [2,20,65]:
 a=cv2.imread(str(p/f'cycle_{e}.png'))
 assert a is not None and a.shape[:2]==(256,512) and a.std()>8,e
 a=cv2.cvtColor(cv2.resize(a,(128,64),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2RGBA)
 images.append(np.ascontiguousarray(a[::-1]))
a=np.concatenate(images,axis=0)
(p/'takram_cycle_lut.json').write_text(json.dumps({'width':128,'height':192,'elevations':[2,20,65],'data':base64.b64encode(a.tobytes()).decode()},separators=(',',':')),encoding='utf8')
print('BAKED_SKY_ATLAS',a.nbytes,flush=True)
